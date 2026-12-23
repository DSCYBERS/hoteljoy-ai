// Sync Observability & Enterprise Queue Engine — Phase 2.4
// 5-state operation lifecycle, circuit breakers, rate-limit management, and PII-redacted distributed tracing.

export type OperationLifecycleState =
  | "QUEUED"
  | "SENT"
  | "ACKNOWLEDGED"
  | "VERIFIED"
  | "FAILED_OR_UNKNOWN";

export interface SyncOperationTrace {
  id: string;
  correlationId: string;
  propertyId: string;
  connectionId: string;
  channelSlug: string;
  operationKind: "INVENTORY_PUSH" | "RATE_PUSH" | "BOOKING_PULL" | "TOKEN_REFRESH";
  state: OperationLifecycleState;
  attempts: number;
  maxAttempts: number;
  nextRunAfter?: string;
  payloadFingerprint: string;
  latencyMs?: number;
  errorCode?: string | null;
  errorMessage?: string | null;
  redactedPayload: Record<string, unknown>;
  createdAt: string;
  acknowledgedAt?: string;
  verifiedAt?: string;
}

export interface CircuitBreakerState {
  channelSlug: string;
  status: "CLOSED" | "OPEN" | "HALF_OPEN";
  consecutiveFailures: number;
  failureThreshold: number;
  openedAt?: string;
  cooldownPeriodMs: number;
}

/**
 * Redacts sensitive personal and financial data from trace logs.
 */
export function redactTracePayload(payload: Record<string, unknown>): Record<string, unknown> {
  const SENSITIVE_KEYS = new Set([
    "password", "secret", "token", "apikey", "api_key", "card", "pan", "cvv",
    "credit_card", "guest_phone", "phone", "guest_email", "email", "credentials"
  ]);

  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      result[key] = "[REDACTED]";
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      result[key] = redactTracePayload(value as Record<string, unknown>);
    } else {
      result[key] = value;
    }
  }
  return result;
}

/**
 * Calculates exponential backoff duration with randomized jitter to prevent thundering herd.
 */
export function calculateBackoffWithJitter(attempt: number, baseDelayMs = 2000, maxDelayMs = 300000): number {
  const exponential = Math.min(maxDelayMs, baseDelayMs * Math.pow(2, attempt - 1));
  const jitter = Math.floor(Math.random() * (exponential * 0.25));
  return exponential + jitter;
}

/**
 * Evaluates whether a circuit breaker permits requests to the target OTA partner.
 */
export function canExecuteViaCircuitBreaker(state: CircuitBreakerState): boolean {
  if (state.status === "CLOSED") return true;

  if (state.status === "OPEN") {
    if (!state.openedAt) return false;
    const elapsed = Date.now() - new Date(state.openedAt).getTime();
    if (elapsed > state.cooldownPeriodMs) {
      state.status = "HALF_OPEN";
      return true; // Probe execution permitted
    }
    return false;
  }

  // HALF_OPEN permits one probe execution
  return true;
}

/**
 * Records execution result to update circuit breaker state.
 */
export function recordCircuitBreakerResult(state: CircuitBreakerState, success: boolean): void {
  if (success) {
    state.status = "CLOSED";
    state.consecutiveFailures = 0;
    state.openedAt = undefined;
  } else {
    state.consecutiveFailures++;
    if (state.consecutiveFailures >= state.failureThreshold) {
      state.status = "OPEN";
      state.openedAt = new Date().toISOString();
    }
  }
}
