-- ==============================================================================
-- PHASE 20: GLOBAL HOSPITALITY NETWORK INTELLIGENCE & OPTIMIZATION CLOUD
-- Migration: 20261118600000_phase20_network_intelligence_optimization.sql
-- ==============================================================================

-- 1. Network Definitions
CREATE TABLE IF NOT EXISTS network_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_code VARCHAR(64) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  governing_organization_id VARCHAR(64) NOT NULL,
  governing_legal_entity_id VARCHAR(64) NOT NULL,
  headquarters_region VARCHAR(64) NOT NULL DEFAULT 'US-EAST',
  default_currency VARCHAR(3) NOT NULL DEFAULT 'USD',
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, SUSPENDED, DECOMMISSIONED
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Network Participations (Properties in Network)
CREATE TABLE IF NOT EXISTS network_participations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  property_id VARCHAR(64) NOT NULL,
  tenant_id VARCHAR(64) NOT NULL,
  legal_entity_id VARCHAR(64) NOT NULL,
  participation_tier VARCHAR(32) NOT NULL DEFAULT 'STANDARD', -- CORE, STANDARD, LIMITED, OBSERVER
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE', -- INVITED, IDENTITY_REVIEW, ACTIVE, SUSPENDED, REVOKED, EXPIRED
  effective_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  effective_until TIMESTAMPTZ,
  approved_by VARCHAR(64) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_network_property UNIQUE (network_id, property_id)
);

-- 3. Network Legal Relationships
CREATE TABLE IF NOT EXISTS network_relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  source_property_id VARCHAR(64) NOT NULL,
  target_property_id VARCHAR(64) NOT NULL,
  relationship_type VARCHAR(64) NOT NULL, -- COMMON_OWNERSHIP, MANAGEMENT_AGREEMENT, FRANCHISE_RELATIONSHIP, SHARED_SERVICES_AGREEMENT, LIMITED_COLLABORATION_AGREEMENT
  legal_contract_ref VARCHAR(128) NOT NULL,
  effective_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  effective_until TIMESTAMPTZ,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Network Data Sharing Agreements
CREATE TABLE IF NOT EXISTS network_sharing_agreements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  purpose VARCHAR(64) NOT NULL, -- PORTFOLIO_REPORTING, INTERNAL_OPERATIONS, GUEST_REACCOMMODATION, etc.
  allowed_data_classes JSONB NOT NULL DEFAULT '[]'::jsonb,
  permitted_source_properties JSONB NOT NULL DEFAULT '[]'::jsonb,
  permitted_destination_properties JSONB NOT NULL DEFAULT '[]'::jsonb,
  requires_guest_consent BOOLEAN NOT NULL DEFAULT FALSE,
  requires_employee_consent BOOLEAN NOT NULL DEFAULT FALSE,
  requires_manager_approval BOOLEAN NOT NULL DEFAULT TRUE,
  k_anonymity_threshold INT NOT NULL DEFAULT 5,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Network Digital Twin Projections
CREATE TABLE IF NOT EXISTS network_twin_projections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  property_id VARCHAR(64) NOT NULL,
  total_rooms INT NOT NULL,
  available_rooms INT NOT NULL,
  occupied_rooms INT NOT NULL,
  out_of_order_rooms INT NOT NULL,
  clean_rooms INT NOT NULL,
  dirty_rooms INT NOT NULL,
  occupancy_rate NUMERIC(5, 2) NOT NULL,
  forecast_occupancy_7d JSONB NOT NULL DEFAULT '[]'::jsonb,
  open_work_orders INT NOT NULL DEFAULT 0,
  housekeeping_backlog_hours NUMERIC(6, 2) NOT NULL DEFAULT 0.0,
  on_duty_staff_count INT NOT NULL DEFAULT 0,
  energy_kwh_today NUMERIC(10, 2) NOT NULL DEFAULT 0.0,
  health_status VARCHAR(32) NOT NULL DEFAULT 'HEALTHY', -- HEALTHY, WARNING, CRITICAL, DEGRADED, UNKNOWN
  observed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  freshness_seconds INT NOT NULL DEFAULT 0,
  trust_status VARCHAR(32) NOT NULL DEFAULT 'VERIFIED'
);

-- 6. Network Twin Incidents & Disruptions
CREATE TABLE IF NOT EXISTS network_twin_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  property_id VARCHAR(64) NOT NULL,
  incident_type VARCHAR(64) NOT NULL, -- WATER_OUTAGE, POWER_OUTAGE, HVAC_FAILURE, STORM, OVERBOOKING
  severity VARCHAR(32) NOT NULL DEFAULT 'HIGH',
  affected_room_count INT NOT NULL DEFAULT 0,
  affected_guest_count INT NOT NULL DEFAULT 0,
  status VARCHAR(32) NOT NULL DEFAULT 'OPEN', -- OPEN, COORDINATING, CONTAINED, RESOLVED
  summary TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- 7. Network Federated Queries & Lineage
CREATE TABLE IF NOT EXISTS network_federated_queries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  query_name VARCHAR(128) NOT NULL,
  requesting_principal VARCHAR(64) NOT NULL,
  business_purpose VARCHAR(64) NOT NULL,
  participating_regions JSONB NOT NULL DEFAULT '[]'::jsonb,
  queried_metrics JSONB NOT NULL DEFAULT '[]'::jsonb,
  aggregated_results JSONB NOT NULL DEFAULT '{}'::jsonb,
  k_anonymity_applied BOOLEAN NOT NULL DEFAULT TRUE,
  data_freshness_seconds INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Network Council AI Analyses
CREATE TABLE IF NOT EXISTS network_council_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  analyst_role VARCHAR(64) NOT NULL,
  topic VARCHAR(128) NOT NULL,
  input_snapshot_digest VARCHAR(64) NOT NULL,
  observed_facts JSONB NOT NULL DEFAULT '[]'::jsonb,
  calculated_results JSONB NOT NULL DEFAULT '{}'::jsonb,
  hypotheses JSONB NOT NULL DEFAULT '[]'::jsonb,
  recommendations JSONB NOT NULL DEFAULT '[]'::jsonb,
  missing_information JSONB NOT NULL DEFAULT '[]'::jsonb,
  confidence_score NUMERIC(4, 3) NOT NULL DEFAULT 1.000,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Network Optimization Scenarios
CREATE TABLE IF NOT EXISTS network_scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  scenario_type VARCHAR(64) NOT NULL, -- OCCUPANCY_SURGE, DISRUPTION_RECOVERY, WORKFORCE_SHORTAGE
  name VARCHAR(255) NOT NULL,
  input_parameters JSONB NOT NULL DEFAULT '{}'::jsonb,
  hard_constraints JSONB NOT NULL DEFAULT '[]'::jsonb,
  soft_objectives JSONB NOT NULL DEFAULT '[]'::jsonb,
  solver_outcome VARCHAR(32) NOT NULL DEFAULT 'FEASIBLE', -- FEASIBLE, INFEASIBLE, UNBOUNDED
  evaluated_options JSONB NOT NULL DEFAULT '[]'::jsonb,
  tradeoffs JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Network Decision Contracts
CREATE TABLE IF NOT EXISTS network_decision_contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  business_purpose VARCHAR(64) NOT NULL,
  proposed_payload JSONB NOT NULL,
  payload_digest VARCHAR(64) NOT NULL, -- SHA-256
  expected_resource_versions JSONB NOT NULL DEFAULT '{}'::jsonb,
  required_approver_roles JSONB NOT NULL DEFAULT '[]'::jsonb,
  signatures JSONB NOT NULL DEFAULT '[]'::jsonb,
  status VARCHAR(32) NOT NULL DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED, EXPIRED, EXECUTED, DRIFTED
  expires_at TIMESTAMPTZ NOT NULL,
  executed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Network Coordination Cases (Disruption & Guest Re-accommodation)
CREATE TABLE IF NOT EXISTS network_coordination_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  source_property_id VARCHAR(64) NOT NULL,
  receiving_property_id VARCHAR(64),
  incident_id UUID REFERENCES network_twin_incidents(id) ON DELETE SET NULL,
  guest_reservation_id VARCHAR(64) NOT NULL,
  guest_consent_obtained BOOLEAN NOT NULL DEFAULT FALSE,
  receiving_property_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(64) NOT NULL DEFAULT 'DETECTED', -- 14-state lifecycle
  commercial_terms JSONB NOT NULL DEFAULT '{}'::jsonb,
  idempotency_key VARCHAR(128) UNIQUE NOT NULL,
  reconciliation_evidence JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Cross-Property Workforce Requests
CREATE TABLE IF NOT EXISTS network_workforce_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  source_property_id VARCHAR(64) NOT NULL,
  target_property_id VARCHAR(64) NOT NULL,
  role_needed VARCHAR(64) NOT NULL,
  required_qualifications JSONB NOT NULL DEFAULT '[]'::jsonb,
  requested_dates JSONB NOT NULL,
  worker_id VARCHAR(64),
  source_manager_approved BOOLEAN NOT NULL DEFAULT FALSE,
  target_manager_approved BOOLEAN NOT NULL DEFAULT FALSE,
  worker_consented BOOLEAN NOT NULL DEFAULT FALSE,
  legal_policy_verified BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(64) NOT NULL DEFAULT 'REQUESTED',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for high-performance multi-property queries
CREATE INDEX IF NOT EXISTS idx_net_part_prop ON network_participations(property_id, tenant_id);
CREATE INDEX IF NOT EXISTS idx_net_twin_prop ON network_twin_projections(property_id, observed_at DESC);
CREATE INDEX IF NOT EXISTS idx_net_incidents_status ON network_twin_incidents(property_id, status);
CREATE INDEX IF NOT EXISTS idx_net_decisions_status ON network_decision_contracts(network_id, status);
CREATE INDEX IF NOT EXISTS idx_net_coord_status ON network_coordination_cases(network_id, status);
CREATE INDEX IF NOT EXISTS idx_net_wf_req_status ON network_workforce_requests(network_id, status);
