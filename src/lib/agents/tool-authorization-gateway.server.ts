/**
 * Phase 19: Server-Side Tool Authorization Gateway
 * 
 * Enforces zero-trust validation before any agent invokes a hotel tool:
 * - Multi-tenant BOLA & BOPLA resource isolation
 * - Role-based authorization & scope intersection
 * - Sensitive field scrubbing (credit cards, passwords, salaries)
 * - Rate limiting and prohibited tool blocking
 */

import { hotelToolRegistry } from './hotel-tool-registry.server';

export interface ToolInvocationContext {
  agentId: string;
  agentVersion: string;
  tenantId: string;
  propertyId: string;
  initiatingUserId: string;
  callerRoles: string[];
  approvedScopes: string[];
  isSandbox?: boolean;
}

export interface ToolAuthorizationDecision {
  authorized: boolean;
  toolId: string;
  sanitizedInput?: Record<string, any>;
  denialReason?: string;
  riskTier?: string;
}

export class ToolAuthorizationGatewayService {
  private invocationCounters = new Map<string, { count: number; windowStart: number }>();

  public evaluateToolCall(
    context: ToolInvocationContext,
    toolId: string,
    rawInput: Record<string, any>
  ): ToolAuthorizationDecision {
    // 1. Prohibited Tool Blacklist
    if (hotelToolRegistry.isProhibited(toolId)) {
      return {
        authorized: false,
        toolId,
        denialReason: `Security Violation: Tool ${toolId} is blacklisted as an R4 prohibited capability.`,
      };
    }

    // 2. Tool Contract Lookup
    const toolContract = hotelToolRegistry.getTool(toolId);
    if (!toolContract) {
      return {
        authorized: false,
        toolId,
        denialReason: `Unknown Tool: Tool ${toolId} is not registered in the Hotel Tool Registry.`,
      };
    }

    // 3. Multi-Tenant BOLA Defense
    if (rawInput.tenantId && rawInput.tenantId !== context.tenantId) {
      return {
        authorized: false,
        toolId,
        denialReason: `BOLA Violation: Caller tenant ${context.tenantId} cannot access target tenant ${rawInput.tenantId}.`,
      };
    }

    // 4. Property Scope BOPLA Defense
    if (rawInput.propertyId && rawInput.propertyId !== context.propertyId) {
      return {
        authorized: false,
        toolId,
        denialReason: `BOPLA Violation: Caller property ${context.propertyId} cannot access target property ${rawInput.propertyId}.`,
      };
    }

    // 5. Scoped Role & Permission Check
    const hasMatchingRole = toolContract.allowedRoles.some((role) => context.callerRoles.includes(role));
    if (!hasMatchingRole && !context.isSandbox) {
      return {
        authorized: false,
        toolId,
        denialReason: `Role Authorization Denied: Caller roles [${context.callerRoles.join(', ')}] do not have access to ${toolId}.`,
      };
    }

    // 6. Required Scopes Verification
    const hasRequiredScopes = toolContract.requiredScopes.every((scope) => context.approvedScopes.includes(scope));
    if (!hasRequiredScopes) {
      return {
        authorized: false,
        toolId,
        denialReason: `Insufficient Scopes: Missing required scopes [${toolContract.requiredScopes.join(', ')}] for tool ${toolId}.`,
      };
    }

    // 7. Rate Limit Quota Check
    const rateLimitKey = `${context.agentId}:${toolId}`;
    const now = Date.now();
    const entry = this.invocationCounters.get(rateLimitKey) ?? { count: 0, windowStart: now };
    if (now - entry.windowStart > 60000) {
      entry.count = 1;
      entry.windowStart = now;
      this.invocationCounters.set(rateLimitKey, entry);
    } else {
      if (entry.count >= toolContract.rateLimitPerMinute) {
        return {
          authorized: false,
          toolId,
          denialReason: `Rate Limit Exceeded: Tool ${toolId} exceeded ${toolContract.rateLimitPerMinute} calls/min.`,
        };
      }
      entry.count += 1;
      this.invocationCounters.set(rateLimitKey, entry);
    }

    // 8. Sensitive Field Sanitization
    const sanitized = this.sanitizePayload(rawInput);

    return {
      authorized: true,
      toolId,
      sanitizedInput: sanitized,
      riskTier: toolContract.riskTier,
    };
  }

  public sanitizePayload(payload: Record<string, any>): Record<string, any> {
    const clean: Record<string, any> = {};
    const sensitiveKeys = ['creditcard', 'password', 'secret', 'cvv', 'pan', 'salary', 'wage', 'token'];

    for (const [k, v] of Object.entries(payload)) {
      const lower = k.toLowerCase();
      const isSensitive = sensitiveKeys.some((s) => lower.includes(s));
      if (isSensitive) {
        clean[k] = '[REDACTED_CONFIDENTIAL]';
      } else if (v && typeof v === 'object' && !Array.isArray(v)) {
        clean[k] = this.sanitizePayload(v);
      } else {
        clean[k] = v;
      }
    }
    return clean;
  }

  public clear(): void {
    this.invocationCounters.clear();
  }
}

export const toolAuthorizationGateway = new ToolAuthorizationGatewayService();
