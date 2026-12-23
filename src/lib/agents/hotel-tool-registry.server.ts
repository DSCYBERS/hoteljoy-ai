/**
 * Phase 19: Typed Hotel Tool Registry Server
 * 
 * Defines canonical domain tool contracts, risk tiers, permitted data classes,
 * and maintains the immutable prohibited tool blacklist.
 */

export type RiskTier = 'R0_READ_ONLY' | 'R1_PROPOSAL_ONLY' | 'R2_BOUNDED_ACTION' | 'R3_HIGH_IMPACT_APPROVAL' | 'R4_PROHIBITED';

export interface HotelToolContract {
  toolId: string;
  toolVersion: string;
  domainOwner: 'PMS' | 'HOUSEKEEPING' | 'MAINTENANCE' | 'FRONT_DESK' | 'WORKFORCE' | 'FINANCE' | 'REVENUE' | 'CONCIERGE';
  displayName: string;
  description: string;
  riskTier: RiskTier;
  allowedRoles: string[];
  requiredScopes: string[];
  inputSchema: Record<string, any>;
  outputSchema: Record<string, any>;
  permittedDataClasses: ('PUBLIC' | 'OPERATIONAL' | 'GUEST_PII' | 'FINANCIAL' | 'STAFF_HR')[];
  approvalPolicy: 'NONE' | 'PROPOSAL_REQUIRED' | 'DUAL_ADMIN_REQUIRED';
  rateLimitPerMinute: number;
}

export const PROHIBITED_TOOL_IDS = new Set([
  'ota.ari.publish',
  'ota.rates.modify',
  'payments.direct_disburse',
  'database.raw_execute',
  'system.shell.exec',
  'staff.wages.update',
  'iot.door.emergency_unlock',
]);

class HotelToolRegistryService {
  private tools = new Map<string, HotelToolContract>();

  constructor() {
    this.seedDefaultTools();
  }

  private seedDefaultTools() {
    // 1. Housekeeping Tasks Read (R0)
    this.registerTool({
      toolId: 'housekeeping.tasks.summary.read',
      toolVersion: '1.0.0',
      domainOwner: 'HOUSEKEEPING',
      displayName: 'Housekeeping Tasks Summary',
      description: 'Retrieves room cleaning statuses (dirty, clean, inspected) and turnaround times.',
      riskTier: 'R0_READ_ONLY',
      allowedRoles: ['HOTEL_GENERAL_MANAGER', 'HOUSEKEEPING_SUPERVISOR', 'OPERATIONS_MANAGER'],
      requiredScopes: ['hotel.housekeeping.summary.read'],
      inputSchema: {
        type: 'object',
        properties: { propertyId: { type: 'string' } },
        required: ['propertyId'],
      },
      outputSchema: {
        type: 'object',
        properties: {
          totalRooms: { type: 'number' },
          dirtyRooms: { type: 'number' },
          cleanRooms: { type: 'number' },
          inspectedRooms: { type: 'number' },
          averageTurnaroundMinutes: { type: 'number' },
        },
      },
      permittedDataClasses: ['OPERATIONAL'],
      approvalPolicy: 'NONE',
      rateLimitPerMinute: 120,
    });

    // 2. Workforce Coverage Read (R0)
    this.registerTool({
      toolId: 'workforce.coverage.summary.read',
      toolVersion: '1.0.0',
      domainOwner: 'WORKFORCE',
      displayName: 'Workforce Coverage Summary',
      description: 'Retrieves active on-duty staff counts and coverage gaps by department.',
      riskTier: 'R0_READ_ONLY',
      allowedRoles: ['HOTEL_GENERAL_MANAGER', 'HOUSEKEEPING_SUPERVISOR', 'HR_MANAGER'],
      requiredScopes: ['hotel.workforce.coverage.read'],
      inputSchema: {
        type: 'object',
        properties: { propertyId: { type: 'string' }, department: { type: 'string' } },
        required: ['propertyId'],
      },
      outputSchema: {
        type: 'object',
        properties: {
          onDutyCount: { type: 'number' },
          scheduledCount: { type: 'number' },
          coverageDeficit: { type: 'number' },
        },
      },
      permittedDataClasses: ['OPERATIONAL'],
      approvalPolicy: 'NONE',
      rateLimitPerMinute: 120,
    });

    // 3. Housekeeping Priority Propose (R1)
    this.registerTool({
      toolId: 'housekeeping.task_priority.propose',
      toolVersion: '1.0.0',
      domainOwner: 'HOUSEKEEPING',
      displayName: 'Propose Task Priority Reordering',
      description: 'Drafts a proposed re-ordering of dirty room cleaning priority based on VIP arrival ETA.',
      riskTier: 'R1_PROPOSAL_ONLY',
      allowedRoles: ['HOTEL_GENERAL_MANAGER', 'HOUSEKEEPING_SUPERVISOR'],
      requiredScopes: ['hotel.housekeeping.summary.read'],
      inputSchema: {
        type: 'object',
        properties: {
          propertyId: { type: 'string' },
          roomNumbers: { type: 'array', items: { type: 'string' } },
          targetPriority: { type: 'string', enum: ['HIGH', 'URGENT'] },
          reason: { type: 'string' },
        },
        required: ['propertyId', 'roomNumbers', 'targetPriority'],
      },
      outputSchema: {
        type: 'object',
        properties: {
          proposalCreated: { type: 'boolean' },
          proposalId: { type: 'string' },
        },
      },
      permittedDataClasses: ['OPERATIONAL'],
      approvalPolicy: 'PROPOSAL_REQUIRED',
      rateLimitPerMinute: 60,
    });

    // 4. Housekeeping Priority Update (R2 Action)
    this.registerTool({
      toolId: 'housekeeping.task.update_priority',
      toolVersion: '1.0.0',
      domainOwner: 'HOUSEKEEPING',
      displayName: 'Execute Task Priority Update',
      description: 'Applies approved priority re-ordering to canonical housekeeping task queue.',
      riskTier: 'R2_BOUNDED_ACTION',
      allowedRoles: ['HOTEL_GENERAL_MANAGER', 'HOUSEKEEPING_SUPERVISOR'],
      requiredScopes: ['hotel.housekeeping.task.request'],
      inputSchema: {
        type: 'object',
        properties: {
          propertyId: { type: 'string' },
          taskId: { type: 'string' },
          priority: { type: 'string', enum: ['STANDARD', 'HIGH', 'URGENT'] },
          approvalToken: { type: 'string' },
        },
        required: ['propertyId', 'taskId', 'priority', 'approvalToken'],
      },
      outputSchema: {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          updatedAt: { type: 'string' },
        },
      },
      permittedDataClasses: ['OPERATIONAL'],
      approvalPolicy: 'PROPOSAL_REQUIRED',
      rateLimitPerMinute: 30,
    });

    // 4. Smart Room QR Concierge Bounded Tools
    this.registerTool({
      toolId: 'concierge.menu.read',
      toolVersion: '1.0.0',
      domainOwner: 'CONCIERGE',
      displayName: 'Read Room Dining Menu',
      description: 'Reads verified active menu items and categories for the guest property.',
      riskTier: 'R0_READ_ONLY',
      allowedRoles: ['GUEST_VERIFIED', 'RECEPTIONIST', 'HOTEL_GENERAL_MANAGER'],
      requiredScopes: ['concierge.menu.read'],
      inputSchema: { type: 'object', properties: { propertyId: { type: 'string' } }, required: ['propertyId'] },
      outputSchema: { type: 'object', properties: { items: { type: 'array' } } },
      permittedDataClasses: ['PUBLIC'],
      approvalPolicy: 'NONE',
      rateLimitPerMinute: 120,
    });

    this.registerTool({
      toolId: 'concierge.nearby.read',
      toolVersion: '1.0.0',
      domainOwner: 'CONCIERGE',
      displayName: 'Read Verified Nearby Attractions',
      description: 'Reads curated nearby landmarks, dining, and transit with verified distances.',
      riskTier: 'R0_READ_ONLY',
      allowedRoles: ['GUEST_VERIFIED', 'RECEPTIONIST', 'HOTEL_GENERAL_MANAGER'],
      requiredScopes: ['concierge.nearby.read'],
      inputSchema: { type: 'object', properties: { propertyId: { type: 'string' } }, required: ['propertyId'] },
      outputSchema: { type: 'object', properties: { places: { type: 'array' } } },
      permittedDataClasses: ['PUBLIC'],
      approvalPolicy: 'NONE',
      rateLimitPerMinute: 120,
    });

    this.registerTool({
      toolId: 'concierge.service_request.create',
      toolVersion: '1.0.0',
      domainOwner: 'CONCIERGE',
      displayName: 'Create Routed Room Request',
      description: 'Creates a room-scoped custom service request routed to the appropriate hotel department.',
      riskTier: 'R2_BOUNDED_ACTION',
      allowedRoles: ['GUEST_VERIFIED', 'RECEPTIONIST'],
      requiredScopes: ['concierge.request.create'],
      inputSchema: {
        type: 'object',
        properties: { reservationId: { type: 'string' }, title: { type: 'string' }, department: { type: 'string' } },
        required: ['reservationId', 'title'],
      },
      outputSchema: { type: 'object', properties: { requestId: { type: 'string' }, department: { type: 'string' } } },
      permittedDataClasses: ['OPERATIONAL'],
      approvalPolicy: 'NONE',
      rateLimitPerMinute: 20,
    });
  }

  public registerTool(tool: HotelToolContract): HotelToolContract {
    if (PROHIBITED_TOOL_IDS.has(tool.toolId) || tool.riskTier === 'R4_PROHIBITED') {
      throw new Error(`Security Violation: Tool ${tool.toolId} is blacklisted as an R4 prohibited capability`);
    }
    this.tools.set(tool.toolId, tool);
    return tool;
  }

  public getTool(toolId: string): HotelToolContract | undefined {
    return this.tools.get(toolId);
  }

  public listTools(): HotelToolContract[] {
    return Array.from(this.tools.values());
  }

  public getRegisteredToolIds(): Set<string> {
    return new Set(this.tools.keys());
  }

  public isProhibited(toolId: string): boolean {
    return PROHIBITED_TOOL_IDS.has(toolId);
  }

  public clear(): void {
    this.tools.clear();
    this.seedDefaultTools();
  }
}

export const hotelToolRegistry = new HotelToolRegistryService();
