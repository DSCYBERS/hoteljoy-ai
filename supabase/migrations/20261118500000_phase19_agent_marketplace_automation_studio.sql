-- AI HOTEL OS — PHASE 19 MIGRATION
-- Global Hospitality AI Agent Marketplace & Enterprise Automation Studio
-- Agent definitions, versioned manifests, visual workflows, typed tools, durable checkpoints,
-- human approval snapshots, multi-agent delegations, knowledge sources, model profiles, and kill switches.

-- 1. Agent Definitions
CREATE TABLE IF NOT EXISTS ai_agent_definitions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  publisher_id TEXT NOT NULL,
  publisher_class TEXT NOT NULL CHECK (publisher_class IN ('FIRST_PARTY', 'HOTEL_OPERATOR', 'ENTERPRISE_GROUP', 'VERIFIED_DEVELOPER')),
  display_name TEXT NOT NULL,
  description TEXT NOT NULL,
  department TEXT NOT NULL CHECK (department IN ('FRONT_DESK', 'HOUSEKEEPING', 'MAINTENANCE', 'REVENUE', 'FINANCE', 'GENERAL_OPS')),
  risk_tier TEXT NOT NULL CHECK (risk_tier IN ('R0_READ_ONLY', 'R1_PROPOSAL_ONLY', 'R2_BOUNDED_ACTION', 'R3_HIGH_IMPACT_APPROVAL', 'R4_PROHIBITED')),
  current_version TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('DRAFT', 'CONFIGURING', 'VALIDATING', 'SANDBOX_TESTING', 'EVALUATION_REQUIRED', 'SECURITY_REVIEW', 'APPROVAL_PENDING', 'APPROVED', 'PILOT', 'ACTIVE', 'PAUSED', 'SUSPENDED', 'DEPRECATED', 'RETIRED')),
  audit_owner_user_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Agent Definition Versions & Manifests
CREATE TABLE IF NOT EXISTS ai_agent_versions (
  id TEXT PRIMARY KEY,
  agent_id TEXT NOT NULL REFERENCES ai_agent_definitions(id) ON DELETE CASCADE,
  version TEXT NOT NULL,
  manifest_json JSONB NOT NULL,
  workflow_definition_id TEXT,
  model_id TEXT NOT NULL,
  system_instructions TEXT NOT NULL,
  risk_tier TEXT NOT NULL,
  status TEXT NOT NULL,
  is_immutable BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(agent_id, version)
);

-- 3. Property Deployments & Scopes
CREATE TABLE IF NOT EXISTS ai_agent_deployments (
  id TEXT PRIMARY KEY,
  agent_id TEXT NOT NULL REFERENCES ai_agent_definitions(id),
  version TEXT NOT NULL,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('ACTIVE', 'PAUSED', 'REVOKED', 'SUSPENDED')),
  granted_scopes JSONB NOT NULL DEFAULT '[]'::jsonb,
  approved_by_user_id TEXT,
  approved_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(agent_id, tenant_id, property_id)
);

-- 4. Workflow Definitions & Compiled Plans
CREATE TABLE IF NOT EXISTS ai_agent_workflows (
  id TEXT PRIMARY KEY,
  agent_id TEXT NOT NULL REFERENCES ai_agent_definitions(id),
  version TEXT NOT NULL,
  graph_json JSONB NOT NULL,
  compiled_plan_json JSONB,
  plan_hash TEXT,
  max_risk_tier TEXT NOT NULL,
  is_valid BOOLEAN NOT NULL DEFAULT FALSE,
  compiled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Typed Hotel Tool Registry
CREATE TABLE IF NOT EXISTS ai_hotel_tool_registry (
  tool_id TEXT PRIMARY KEY,
  domain_owner TEXT NOT NULL,
  display_name TEXT NOT NULL,
  description TEXT NOT NULL,
  risk_tier TEXT NOT NULL,
  allowed_roles JSONB NOT NULL DEFAULT '[]'::jsonb,
  required_scopes JSONB NOT NULL DEFAULT '[]'::jsonb,
  input_schema JSONB NOT NULL,
  output_schema JSONB NOT NULL,
  permitted_data_classes JSONB NOT NULL DEFAULT '[]'::jsonb,
  approval_policy TEXT NOT NULL,
  rate_limit_per_minute INTEGER NOT NULL DEFAULT 60,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Durable Runs & State Checkpoints
CREATE TABLE IF NOT EXISTS ai_agent_runs (
  id TEXT PRIMARY KEY,
  agent_id TEXT NOT NULL REFERENCES ai_agent_definitions(id),
  version TEXT NOT NULL,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  trigger_type TEXT NOT NULL CHECK (trigger_type IN ('MANUAL', 'SCHEDULE', 'EVENT', 'DELEGATION')),
  status TEXT NOT NULL CHECK (status IN ('QUEUED', 'STARTING', 'RUNNING', 'WAITING_FOR_TOOL', 'WAITING_FOR_APPROVAL', 'WAITING_FOR_EVENT', 'PAUSED', 'RETRY_SCHEDULED', 'VERIFYING', 'COMPLETED', 'FAILED', 'CANCELLED', 'OUTCOME_UNKNOWN', 'RECONCILIATION_REQUIRED')),
  current_step_index INTEGER NOT NULL DEFAULT 0,
  current_node_id TEXT,
  total_tokens_consumed INTEGER NOT NULL DEFAULT 0,
  total_cost_minor_units INTEGER NOT NULL DEFAULT 0,
  initiating_user_id TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  failure_reason TEXT
);

CREATE TABLE IF NOT EXISTS ai_agent_run_checkpoints (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES ai_agent_runs(id) ON DELETE CASCADE,
  step_index INTEGER NOT NULL,
  node_id TEXT NOT NULL,
  node_inputs JSONB NOT NULL,
  node_outputs JSONB,
  executed_tool_calls JSONB NOT NULL DEFAULT '[]'::jsonb,
  checkpoint_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(run_id, step_index)
);

-- 7. Human Action Proposals & Snapshot Approvals
CREATE TABLE IF NOT EXISTS ai_action_proposals (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES ai_agent_runs(id),
  agent_id TEXT NOT NULL,
  agent_version TEXT NOT NULL,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  action_type TEXT NOT NULL,
  target_resource_id TEXT NOT NULL,
  expected_resource_version TEXT NOT NULL,
  proposed_payload JSONB NOT NULL,
  payload_digest TEXT NOT NULL,
  risk_tier TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'EXPIRED', 'EXECUTED_VERIFIED', 'REVOKED')),
  expires_at TIMESTAMPTZ NOT NULL,
  approved_by_user_id TEXT,
  approved_at TIMESTAMPTZ,
  execution_outcome JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Multi-Agent Delegations
CREATE TABLE IF NOT EXISTS ai_agent_delegations (
  id TEXT PRIMARY KEY,
  parent_run_id TEXT NOT NULL REFERENCES ai_agent_runs(id),
  sender_agent_id TEXT NOT NULL,
  receiver_agent_id TEXT NOT NULL,
  delegation_depth INTEGER NOT NULL DEFAULT 1,
  task_type TEXT NOT NULL,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  passed_payload JSONB NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('PENDING', 'ACCEPTED', 'COMPLETED', 'REJECTED', 'TIMEOUT')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Scoped Knowledge Sources (RAG)
CREATE TABLE IF NOT EXISTS ai_knowledge_sources (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('SOP', 'MENU', 'POLICY', 'MANUAL', 'FAQ')),
  title TEXT NOT NULL,
  version TEXT NOT NULL,
  content_text TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  effective_date DATE NOT NULL,
  expiration_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. AI Model Profiles & Usage Quotas
CREATE TABLE IF NOT EXISTS ai_model_profiles (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  model_name TEXT NOT NULL,
  allowed_regions JSONB NOT NULL,
  cost_per_million_input_tokens INTEGER NOT NULL,
  cost_per_million_output_tokens INTEGER NOT NULL,
  is_approved BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS ai_agent_usage_records (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  agent_id TEXT NOT NULL,
  run_id TEXT NOT NULL REFERENCES ai_agent_runs(id),
  model_id TEXT NOT NULL,
  input_tokens INTEGER NOT NULL,
  output_tokens INTEGER NOT NULL,
  cost_minor_units INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Multi-Tier Kill Switches
CREATE TABLE IF NOT EXISTS ai_kill_switches (
  id TEXT PRIMARY KEY,
  scope TEXT NOT NULL CHECK (scope IN ('GLOBAL_RUNTIME', 'TENANT', 'PROPERTY', 'AGENT_TYPE', 'AGENT_VERSION', 'TOOL')),
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  activated_by_user_id TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  activated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deactivated_at TIMESTAMPTZ
);

-- Indexes for high-throughput operational lookups
CREATE INDEX IF NOT EXISTS idx_ai_agent_definitions_tenant ON ai_agent_definitions(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_ai_agent_deployments_property ON ai_agent_deployments(tenant_id, property_id);
CREATE INDEX IF NOT EXISTS idx_ai_agent_runs_tenant ON ai_agent_runs(tenant_id, property_id, status);
CREATE INDEX IF NOT EXISTS idx_ai_action_proposals_status ON ai_action_proposals(tenant_id, property_id, status);
CREATE INDEX IF NOT EXISTS idx_ai_kill_switches_target ON ai_kill_switches(scope, target_id, is_active);
