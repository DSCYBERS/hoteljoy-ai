-- ============================================================================
-- AI HOTEL OS — PHASE 6 ENTERPRISE INFRASTRUCTURE MIGRATIONS
-- Infrastructure Control, Cybersecurity, High Availability & Autonomous Reliability
-- ============================================================================

-- 1. Nodes & Service Instances
CREATE TABLE IF NOT EXISTS infrastructure_nodes (
  id TEXT PRIMARY KEY,
  hostname TEXT NOT NULL,
  ip_address TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'PRIMARY', -- 'PRIMARY', 'STANDBY', 'WORKER', 'GATEWAY'
  cpu_cores INTEGER NOT NULL DEFAULT 4,
  memory_mb INTEGER NOT NULL DEFAULT 16384,
  disk_total_gb INTEGER NOT NULL DEFAULT 250,
  disk_free_gb INTEGER NOT NULL DEFAULT 180,
  status TEXT NOT NULL DEFAULT 'HEALTHY', -- 'HEALTHY', 'DEGRADED', 'DRAINING', 'OFFLINE'
  last_heartbeat TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS service_instances (
  id TEXT PRIMARY KEY,
  node_id TEXT REFERENCES infrastructure_nodes(id) ON DELETE SET NULL,
  service_type TEXT NOT NULL, -- 'WEB', 'API', 'WORKER', 'POSTGRES', 'CADDY', 'OTEL_COLLECTOR'
  version TEXT NOT NULL,
  port INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'HEALTHY', -- 'STARTING', 'HEALTHY', 'UNHEALTHY', 'DRAINING', 'STOPPED'
  uptime_seconds BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Backups & Disaster Recovery Drills
CREATE TABLE IF NOT EXISTS backup_executions (
  id TEXT PRIMARY KEY,
  backup_type TEXT NOT NULL DEFAULT 'FULL', -- 'FULL', 'WAL_ARCHIVE', 'COLD_SNAPSHOT'
  status TEXT NOT NULL DEFAULT 'COMPLETED', -- 'SCHEDULED', 'RUNNING', 'COMPLETED', 'VERIFIED', 'FAILED'
  size_bytes BIGINT NOT NULL DEFAULT 0,
  is_encrypted BOOLEAN NOT NULL DEFAULT TRUE,
  checksum_sha256 TEXT NOT NULL,
  storage_location TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS recovery_drills (
  id TEXT PRIMARY KEY,
  backup_id TEXT NOT NULL REFERENCES backup_executions(id) ON DELETE CASCADE,
  test_environment_id TEXT NOT NULL,
  restore_duration_ms INTEGER NOT NULL,
  schema_integrity_valid BOOLEAN NOT NULL DEFAULT TRUE,
  rpo_seconds INTEGER NOT NULL,
  rto_seconds INTEGER NOT NULL,
  verified_by TEXT NOT NULL,
  drilled_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. SLOs, Error Budgets & Telemetry
CREATE TABLE IF NOT EXISTS slo_definitions (
  id TEXT PRIMARY KEY,
  service_name TEXT NOT NULL,
  target_availability_percentage NUMERIC(5,2) NOT NULL DEFAULT 99.95,
  target_p95_latency_ms INTEGER NOT NULL DEFAULT 250,
  tier TEXT NOT NULL DEFAULT 'ENTERPRISE', -- 'STARTER', 'BUSINESS', 'ENTERPRISE'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS error_budget_records (
  id TEXT PRIMARY KEY,
  slo_id TEXT NOT NULL REFERENCES slo_definitions(id) ON DELETE CASCADE,
  budget_total_minutes INTEGER NOT NULL,
  budget_spent_minutes INTEGER NOT NULL DEFAULT 0,
  budget_remaining_percentage NUMERIC(5,2) NOT NULL DEFAULT 100.00,
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL
);

-- 4. Incident Command & Runbooks
CREATE TABLE IF NOT EXISTS platform_incidents (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'SEV3_MEDIUM', -- 'SEV1_CRITICAL', 'SEV2_HIGH', 'SEV3_MEDIUM', 'SEV4_LOW'
  status TEXT NOT NULL DEFAULT 'DETECTED', -- 'DETECTED', 'TRIAGED', 'INVESTIGATING', 'MITIGATING', 'MONITORING', 'RESOLVED', 'POSTMORTEM_COMPLETE'
  detection_source TEXT NOT NULL,
  assigned_to TEXT,
  root_cause TEXT,
  mitigation_plan TEXT,
  customer_impact TEXT,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS incident_runbooks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  trigger_condition TEXT NOT NULL,
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_automated BOOLEAN NOT NULL DEFAULT FALSE
);

-- 5. Security Alerts & Privileged Approvals
CREATE TABLE IF NOT EXISTS security_alerts (
  id TEXT PRIMARY KEY,
  alert_type TEXT NOT NULL, -- 'BOLA_ATTEMPT', 'BRUTE_FORCE', 'UNAUTHORIZED_EXPORT', 'PRIVILEGED_ESCALATION'
  severity TEXT NOT NULL DEFAULT 'HIGH', -- 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'
  source_ip TEXT,
  target_resource TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'NEW', -- 'NEW', 'INVESTIGATING', 'RESOLVED', 'FALSE_POSITIVE'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS privileged_approvals (
  id TEXT PRIMARY KEY,
  action_type TEXT NOT NULL, -- 'PRODUCTION_DB_RESTORE', 'BACKUP_DELETION', 'TENANT_DATA_WIPE', 'SECRET_ROTATION'
  requested_by TEXT NOT NULL,
  approved_by TEXT,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'APPROVED', 'REJECTED', 'EXECUTED'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  acted_at TIMESTAMPTZ
);

-- 6. OTA Connection Reliability Snapshots
CREATE TABLE IF NOT EXISTS ota_connection_health (
  id TEXT PRIMARY KEY,
  channel TEXT NOT NULL, -- 'BOOKING_COM', 'EXPEDIA', 'AGODA', 'AIRBNB'
  property_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPERATIONAL', -- 'OPERATIONAL', 'DEGRADED', 'PAUSED', 'FAILED'
  last_auth_success TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_ari_ack TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  pending_sync_count INTEGER NOT NULL DEFAULT 0,
  failed_request_count INTEGER NOT NULL DEFAULT 0,
  last_error_code TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Deployments & Release Management
CREATE TABLE IF NOT EXISTS deployment_releases (
  id TEXT PRIMARY KEY,
  version TEXT NOT NULL,
  commit_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT', -- 'DRAFT', 'PENDING_APPROVAL', 'DEPLOYING', 'ACTIVE', 'ROLLED_BACK'
  approved_by TEXT,
  deployed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance & quick operator lookups
CREATE INDEX IF NOT EXISTS idx_service_instances_type ON service_instances(service_type, status);
CREATE INDEX IF NOT EXISTS idx_backup_executions_status ON backup_executions(status, started_at);
CREATE INDEX IF NOT EXISTS idx_platform_incidents_status ON platform_incidents(status, severity);
CREATE INDEX IF NOT EXISTS idx_security_alerts_status ON security_alerts(status, severity);
CREATE INDEX IF NOT EXISTS idx_ota_health_channel ON ota_connection_health(channel, status);
