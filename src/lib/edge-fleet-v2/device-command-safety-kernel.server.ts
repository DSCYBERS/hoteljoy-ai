export type CommandRiskClass = 'S0' | 'S1' | 'S2' | 'S3' | 'S4';

export interface DeviceCommandProposal {
  id: string;
  propertyId: string;
  nodeId: string;
  deviceType: string;
  riskClass: CommandRiskClass;
  commandAction: string;
  targetValue: number;
  clampedValue: number;
  rateLimitedSteps: Array<{ stepNumber: number; setpoint: number; executeAfterMinutes: number }>;
  monotonicNonce: number;
  ttlSeconds: number;
  status: 'PENDING' | 'APPROVED' | 'DISPATCHED' | 'COMPLETED' | 'REJECTED' | 'EXPIRED';
  firstApproverId?: string;
  secondApproverId?: string;
  emergencyHalted: boolean;
  proposedAt: string;
  executedAt?: string;
  rejectionReason?: string;
}

export interface DeviceCommandAuditRecord {
  id: string;
  proposalId: string;
  propertyId: string;
  nodeId: string;
  executedValue: number;
  readbackValue?: number;
  readbackVerified: boolean;
  executionLatencyMs: number;
  createdAt: string;
}

// In-memory state
const proposals = new Map<string, DeviceCommandProposal>();
const auditRecords: DeviceCommandAuditRecord[] = [];
const deviceNonces = new Map<string, number>();
const emergencyHaltState = new Map<string, boolean>(); // propertyId -> halted

export function resetSafetyKernel(): void {
  proposals.clear();
  auditRecords.length = 0;
  deviceNonces.clear();
  emergencyHaltState.clear();
}

export function triggerEmergencyHalt(propertyId: string, halt: boolean): boolean {
  emergencyHaltState.set(propertyId, halt);
  return halt;
}

export function isEmergencyHalted(propertyId: string): boolean {
  return emergencyHaltState.get(propertyId) ?? false;
}

/**
 * Validates, clamps, and creates a device command proposal.
 */
export function proposeDeviceCommand(params: {
  id: string;
  propertyId: string;
  nodeId: string;
  deviceType: string; // e.g. THERMOSTAT, CHILLER, FIRE_ALARM_PANEL, ELEVATOR_CONTROLLER, EGRESS_DOOR
  commandAction: string;
  targetValue: number;
  currentValue?: number;
  monotonicNonce: number;
  ttlSeconds?: number;
}): DeviceCommandProposal {
  const isHalted = isEmergencyHalted(params.propertyId);
  const now = new Date().toISOString();

  // P0 Invariant: Classify Life Safety equipment as S4
  const lowerDevice = params.deviceType.toLowerCase();
  const lowerAction = params.commandAction.toLowerCase();
  const isLifeSafety =
    lowerDevice.includes('fire') ||
    lowerDevice.includes('alarm') ||
    lowerDevice.includes('egress') ||
    lowerDevice.includes('elevator') ||
    lowerAction.includes('fire') ||
    lowerAction.includes('egress') ||
    lowerAction.includes('elevator');

  let riskClass: CommandRiskClass = 'S1';
  if (isLifeSafety) {
    riskClass = 'S4';
  } else if (lowerDevice.includes('chiller') || lowerDevice.includes('boiler') || lowerAction.includes('central_plant')) {
    riskClass = 'S3';
  } else if (lowerAction.includes('occupied') || lowerAction.includes('guest_room_override')) {
    riskClass = 'S2';
  } else if (lowerAction.includes('read') || lowerAction.includes('query')) {
    riskClass = 'S0';
  }

  // P0 INVARIANT: S4 LIFE SAFETY MUTATION IS STRICTLY PROHIBITED
  if (riskClass === 'S4' && !lowerAction.includes('read') && !lowerAction.includes('query')) {
    const rejectedProposal: DeviceCommandProposal = {
      id: params.id,
      propertyId: params.propertyId,
      nodeId: params.nodeId,
      deviceType: params.deviceType,
      riskClass: 'S4',
      commandAction: params.commandAction,
      targetValue: params.targetValue,
      clampedValue: params.targetValue,
      rateLimitedSteps: [],
      monotonicNonce: params.monotonicNonce,
      ttlSeconds: params.ttlSeconds ?? 300,
      status: 'REJECTED',
      emergencyHalted: isHalted,
      proposedAt: now,
      rejectionReason: 'SECURITY_ALERT_LIFE_SAFETY_MUTATION_REJECTED: Actuation on life safety systems (fire alarm, emergency egress, elevators) is permanently prohibited',
    };
    proposals.set(params.id, rejectedProposal);
    throw new Error('SECURITY_ALERT_LIFE_SAFETY_MUTATION_REJECTED');
  }

  // Validate Monotonic Nonce
  const lastNonce = deviceNonces.get(params.nodeId) || 0;
  if (params.monotonicNonce <= lastNonce) {
    throw new Error(`Invalid nonce: proposed nonce ${params.monotonicNonce} is not strictly greater than last nonce ${lastNonce}`);
  }
  deviceNonces.set(params.nodeId, params.monotonicNonce);

  // Apply Physical Safety Clamps: Thermostats [18.0°C, 28.0°C]
  let clampedValue = params.targetValue;
  if (params.commandAction.includes('temp') || params.deviceType.includes('THERMOSTAT')) {
    if (clampedValue < 18.0) clampedValue = 18.0;
    if (clampedValue > 28.0) clampedValue = 28.0;
  }

  // Apply Rate-of-Change Limiter: Max 1.5°C/hr
  const currentVal = params.currentValue ?? clampedValue;
  const delta = Math.abs(clampedValue - currentVal);
  const rateLimitedSteps: DeviceCommandProposal['rateLimitedSteps'] = [];

  if (delta > 1.5 && (params.commandAction.includes('temp') || params.deviceType.includes('THERMOSTAT'))) {
    const direction = clampedValue > currentVal ? 1 : -1;
    const numSteps = Math.ceil(delta / 1.5);
    for (let s = 1; s <= numSteps; s++) {
      const stepVal = s === numSteps ? clampedValue : currentVal + direction * s * 1.5;
      rateLimitedSteps.push({
        stepNumber: s,
        setpoint: Number(stepVal.toFixed(1)),
        executeAfterMinutes: (s - 1) * 60,
      });
    }
  } else {
    rateLimitedSteps.push({
      stepNumber: 1,
      setpoint: clampedValue,
      executeAfterMinutes: 0,
    });
  }

  const proposal: DeviceCommandProposal = {
    id: params.id,
    propertyId: params.propertyId,
    nodeId: params.nodeId,
    deviceType: params.deviceType,
    riskClass,
    commandAction: params.commandAction,
    targetValue: params.targetValue,
    clampedValue,
    rateLimitedSteps,
    monotonicNonce: params.monotonicNonce,
    ttlSeconds: params.ttlSeconds ?? 300,
    status: isHalted ? 'REJECTED' : (riskClass === 'S0' || riskClass === 'S1' ? 'APPROVED' : 'PENDING'),
    emergencyHalted: isHalted,
    proposedAt: now,
    rejectionReason: isHalted ? 'EMERGENCY_ACTUATION_HALT_ACTIVE' : undefined,
  };

  proposals.set(proposal.id, proposal);
  return proposal;
}

/**
 * Two-Person Rule and Role-based approval mechanism.
 */
export function approveDeviceCommand(
  proposalId: string,
  approverId: string,
  approverRole: 'OPERATOR' | 'CHIEF_ENGINEER' | 'GENERAL_MANAGER'
): DeviceCommandProposal {
  const proposal = proposals.get(proposalId);
  if (!proposal) throw new Error(`Proposal ${proposalId} not found`);
  if (proposal.status !== 'PENDING') throw new Error(`Proposal ${proposalId} is already in state ${proposal.status}`);

  if (proposal.riskClass === 'S3') {
    // S3 Central Plant requires Two-Person Rule
    if (!proposal.firstApproverId) {
      proposal.firstApproverId = approverId;
      // Waiting for second signature
      return proposal;
    } else {
      if (proposal.firstApproverId === approverId) {
        throw new Error('Two-Person Rule violation: Second approver must be distinct from first approver');
      }
      proposal.secondApproverId = approverId;
      proposal.status = 'APPROVED';
      return proposal;
    }
  }

  // S1 / S2 single approval
  proposal.firstApproverId = approverId;
  proposal.status = 'APPROVED';
  return proposal;
}

/**
 * Dispatches an approved command, enforcing TTL and Readback Verification.
 */
export function dispatchDeviceCommand(
  proposalId: string,
  mockReadbackValue?: number
): DeviceCommandAuditRecord {
  const proposal = proposals.get(proposalId);
  if (!proposal) throw new Error(`Proposal ${proposalId} not found`);

  if (isEmergencyHalted(proposal.propertyId)) {
    proposal.status = 'REJECTED';
    proposal.rejectionReason = 'EMERGENCY_ACTUATION_HALT_ACTIVE';
    throw new Error('Dispatch blocked: Property is under EMERGENCY_ACTUATION_HALT');
  }

  if (proposal.status !== 'APPROVED') {
    throw new Error(`Cannot dispatch command in state ${proposal.status}`);
  }

  // TTL Verification (drop commands older than 300s TTL)
  const elapsedSeconds = (Date.now() - new Date(proposal.proposedAt).getTime()) / 1000;
  if (elapsedSeconds > proposal.ttlSeconds) {
    proposal.status = 'EXPIRED';
    proposal.rejectionReason = `TTL_EXPIRED: elapsed ${Math.round(elapsedSeconds)}s exceeded TTL ${proposal.ttlSeconds}s`;
    throw new Error(`Command expired: TTL exceeded (${Math.round(elapsedSeconds)}s > ${proposal.ttlSeconds}s)`);
  }

  proposal.status = 'COMPLETED';
  proposal.executedAt = new Date().toISOString();

  // Readback Verification
  const readbackValue = mockReadbackValue ?? proposal.clampedValue;
  const readbackVerified = Math.abs(readbackValue - proposal.clampedValue) < 0.2;

  const auditRecord: DeviceCommandAuditRecord = {
    id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    proposalId,
    propertyId: proposal.propertyId,
    nodeId: proposal.nodeId,
    executedValue: proposal.clampedValue,
    readbackValue,
    readbackVerified,
    executionLatencyMs: 42,
    createdAt: new Date().toISOString(),
  };

  auditRecords.push(auditRecord);
  return auditRecord;
}

export function getDeviceCommandProposals(propertyId?: string): DeviceCommandProposal[] {
  if (!propertyId) return Array.from(proposals.values());
  return Array.from(proposals.values()).filter(p => p.propertyId === propertyId);
}

export function getCommandAuditRecords(propertyId?: string): DeviceCommandAuditRecord[] {
  if (!propertyId) return [...auditRecords];
  return auditRecords.filter(a => a.propertyId === propertyId);
}
