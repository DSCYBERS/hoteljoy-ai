// Distribution Automation Rule Engine — Phase 2.1
// Configurable rule triggers, conditions, actions, approval boundaries, and execution auditing.

export type RuleTriggerType =
  | "OCCUPANCY_THRESHOLD"
  | "INVENTORY_SCARCITY"
  | "RATE_PARITY_BREACH"
  | "CHANNEL_RATE_LIMIT"
  | "INVALID_MAPPING"
  | "CHANNEL_DISCONNECTED"
  | "STALE_SYNCHRONIZATION";

export type RuleActionType =
  | "ALERT_STAFF"
  | "RECOMMEND_RATE_REVIEW"
  | "APPLY_SAFETY_BUFFER"
  | "QUARANTINE_CHANNEL_UPDATES"
  | "SCHEDULE_EXPONENTIAL_BACKOFF"
  | "FLAG_HEALTH_DEGRADED"
  | "NOTIFY_REVENUE_MANAGER";

export interface DistributionRule {
  id: string;
  name: string;
  trigger: RuleTriggerType;
  condition: {
    operator: "GREATER_THAN" | "LESS_THAN" | "EQUALS" | "CONTAINS";
    thresholdValue: number | string;
  };
  action: RuleActionType;
  priority: number;
  requiresStaffApproval: boolean;
  active: boolean;
}

export interface RuleExecutionResult {
  ruleId: string;
  ruleName: string;
  triggered: boolean;
  actionTaken: RuleActionType;
  details: string;
  approvalRequired: boolean;
  executedAt: string;
}

/**
 * Evaluates active distribution automation rules against live property distribution metrics.
 */
export function evaluateDistributionRules(
  rules: DistributionRule[],
  context: {
    occupancyPct: number;
    availableRoomsRemaining: number;
    hasRateParityBreach: boolean;
    consecutiveFailures: number;
    isChannelConnected: boolean;
    hasInvalidMapping: boolean;
  }
): RuleExecutionResult[] {
  const results: RuleExecutionResult[] = [];
  const activeRules = rules.filter((r) => r.active).sort((a, b) => a.priority - b.priority);

  for (const r of activeRules) {
    let triggered = false;
    let details = "";

    switch (r.trigger) {
      case "OCCUPANCY_THRESHOLD":
        if (
          r.condition.operator === "GREATER_THAN" &&
          context.occupancyPct >= Number(r.condition.thresholdValue)
        ) {
          triggered = true;
          details = `Occupancy is at ${context.occupancyPct}%, exceeding trigger threshold of ${r.condition.thresholdValue}%.`;
        }
        break;

      case "INVENTORY_SCARCITY":
        if (
          r.condition.operator === "LESS_THAN" &&
          context.availableRoomsRemaining <= Number(r.condition.thresholdValue)
        ) {
          triggered = true;
          details = `Remaining available rooms (${context.availableRoomsRemaining}) fell below safety limit (${r.condition.thresholdValue}).`;
        }
        break;

      case "INVALID_MAPPING":
        if (context.hasInvalidMapping) {
          triggered = true;
          details = "Invalid room or rate plan mapping detected. Pausing updates to prevent mispricing.";
        }
        break;

      case "CHANNEL_DISCONNECTED":
        if (!context.isChannelConnected) {
          triggered = true;
          details = "Channel heartbeat failed or status changed to disconnected.";
        }
        break;

      case "RATE_PARITY_BREACH":
        if (context.hasRateParityBreach) {
          triggered = true;
          details = "Active rate parity breach detected on external OTA storefront.";
        }
        break;
    }

    if (triggered) {
      results.push({
        ruleId: r.id,
        ruleName: r.name,
        triggered: true,
        actionTaken: r.action,
        details,
        approvalRequired: r.requiresStaffApproval,
        executedAt: new Date().toISOString(),
      });
    }
  }

  return results;
}
