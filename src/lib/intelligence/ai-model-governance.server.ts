/**
 * Phase 14: AI Model Governance Center (NIST AI RMF 1.0)
 * Model registry, risk tiering, continuous drift/fairness evaluations,
 * and emergency single-action suspension kill-switch.
 */

export type ModelRiskTier = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type ModelLifecycleState = 'ACTIVE' | 'SUSPENDED' | 'RETIRED' | 'TESTING';

export interface GovernedAiModel {
  id: string;
  tenantId: string;
  name: string;
  version: string;
  riskTier: ModelRiskTier;
  owner: string;
  lifecycleState: ModelLifecycleState;
  purpose: string;
  registeredAt: string;
  suspendedAt?: string;
  suspensionReason?: string;
  suspendedBy?: string;
}

export interface ModelEvaluationRun {
  id: string;
  modelId: string;
  evaluationTimestamp: string;
  driftScore: number; // 0.0 - 1.0 (higher = worse)
  fairnessScore: number; // 0.0 - 1.0 (higher = better)
  accuracyScore: number; // 0.0 - 1.0
  hallucinationRate: number; // 0.0 - 1.0
  passed: boolean;
  notes?: string;
}

export class AiModelGovernanceService {
  private models: Map<string, GovernedAiModel> = new Map();
  private evaluationRuns: Map<string, ModelEvaluationRun[]> = new Map(); // key: modelId

  constructor() {
    this.seedDefaultModels();
  }

  public reset(): void {
    this.models.clear();
    this.evaluationRuns.clear();
    this.seedDefaultModels();
  }

  private seedDefaultModels(): void {
    const defaultModels: GovernedAiModel[] = [
      {
        id: 'model-dynamic-pricing-v2',
        tenantId: 'system',
        name: 'Dynamic Room Rate Optimizer',
        version: '2.4.1',
        riskTier: 'CRITICAL',
        owner: 'Revenue Science Team',
        lifecycleState: 'ACTIVE',
        purpose: 'Computes real-time room pricing based on occupancy pace and market demand',
        registeredAt: new Date().toISOString(),
      },
      {
        id: 'model-workforce-scheduler-v1',
        tenantId: 'system',
        name: 'Autonomous Shift Scheduler',
        version: '1.2.0',
        riskTier: 'HIGH',
        owner: 'Workforce Operations',
        lifecycleState: 'ACTIVE',
        purpose: 'Optimizes housekeeping and front-desk shift rosters',
        registeredAt: new Date().toISOString(),
      },
      {
        id: 'model-guest-concierge-v3',
        tenantId: 'system',
        name: 'Guest AI Concierge Assistant',
        version: '3.0.0',
        riskTier: 'MEDIUM',
        owner: 'Guest Experience Team',
        lifecycleState: 'ACTIVE',
        purpose: 'Answers guest inquiries and recommends dining/amenity bookings',
        registeredAt: new Date().toISOString(),
      },
    ];

    for (const m of defaultModels) {
      this.models.set(m.id, m);
    }
  }

  public registerModel(model: GovernedAiModel): GovernedAiModel {
    this.models.set(model.id, { ...model });
    return model;
  }

  public getModel(id: string): GovernedAiModel | undefined {
    return this.models.get(id);
  }

  public listModels(tenantId?: string): GovernedAiModel[] {
    return Array.from(this.models.values()).filter(
      (m) => !tenantId || m.tenantId === tenantId || m.tenantId === 'system'
    );
  }

  /**
   * Emergency single-action suspension kill-switch.
   * Immediately blocks all runtime inference calls for this model.
   */
  public emergencySuspendModel(modelId: string, reason: string, actorId: string): GovernedAiModel {
    const model = this.models.get(modelId);
    if (!model) {
      throw new Error(`AI Model ${modelId} not found`);
    }

    model.lifecycleState = 'SUSPENDED';
    model.suspendedAt = new Date().toISOString();
    model.suspensionReason = reason;
    model.suspendedBy = actorId;

    return model;
  }

  public reinstateModel(modelId: string, actorId: string): GovernedAiModel {
    const model = this.models.get(modelId);
    if (!model) {
      throw new Error(`AI Model ${modelId} not found`);
    }

    model.lifecycleState = 'ACTIVE';
    model.suspensionReason = undefined;
    model.suspendedBy = undefined;
    model.suspendedAt = undefined;

    return model;
  }

  public recordEvaluation(params: {
    id: string;
    modelId: string;
    driftScore: number;
    fairnessScore: number;
    accuracyScore: number;
    hallucinationRate: number;
    notes?: string;
  }): ModelEvaluationRun {
    const model = this.models.get(params.modelId);
    if (!model) {
      throw new Error(`Model ${params.modelId} not found`);
    }

    // Fail if drift > 0.35 or fairness < 0.80 or hallucination > 0.05
    const passed =
      params.driftScore <= 0.35 &&
      params.fairnessScore >= 0.80 &&
      params.hallucinationRate <= 0.05;

    const run: ModelEvaluationRun = {
      id: params.id,
      modelId: params.modelId,
      evaluationTimestamp: new Date().toISOString(),
      driftScore: params.driftScore,
      fairnessScore: params.fairnessScore,
      accuracyScore: params.accuracyScore,
      hallucinationRate: params.hallucinationRate,
      passed,
      notes: params.notes,
    };

    const list = this.evaluationRuns.get(params.modelId) || [];
    list.push(run);
    this.evaluationRuns.set(params.modelId, list);

    return run;
  }

  public canExecuteInference(modelId: string): { allowed: boolean; reason?: string } {
    const model = this.models.get(modelId);
    if (!model) {
      return { allowed: false, reason: `Model ${modelId} does not exist in AI Registry.` };
    }

    if (model.lifecycleState === 'SUSPENDED') {
      return {
        allowed: false,
        reason: `Model ${modelId} is currently SUSPENDED by kill-switch: ${model.suspensionReason || 'Safety suspension'} (Enacted by: ${model.suspendedBy || 'Admin'})`,
      };
    }

    if (model.lifecycleState === 'RETIRED') {
      return {
        allowed: false,
        reason: `Model ${modelId} is RETIRED and decommissioned.`,
      };
    }

    return { allowed: true };
  }
}

export const aiModelGovernanceService = new AiModelGovernanceService();
