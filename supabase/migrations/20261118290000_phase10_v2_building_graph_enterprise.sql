-- Migration: 20261118290000_phase10_v2_building_graph_enterprise.sql
-- Phase 10 V2: Building Knowledge Graph, Digital Twin 3.0, Continuous Commissioning & Deterministic Safety Kernel

CREATE TABLE IF NOT EXISTS building_graph_nodes (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    node_type TEXT NOT NULL, -- PROPERTY, BUILDING, FLOOR, HVAC_ZONE, ROOM, EQUIPMENT, METER, SENSOR, ACTUATOR
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    parent_node_id TEXT REFERENCES building_graph_nodes(id) ON DELETE SET NULL,
    spatial_level INTEGER DEFAULT 0,
    metadata JSONB DEFAULT '{}'::jsonb,
    status TEXT DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS building_graph_edges (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    source_node_id TEXT NOT NULL REFERENCES building_graph_nodes(id) ON DELETE CASCADE,
    target_node_id TEXT NOT NULL REFERENCES building_graph_nodes(id) ON DELETE CASCADE,
    relationship_type TEXT NOT NULL, -- LOCATED_IN, SERVES, FEEDS, CONTROLS, MONITORS, DEPENDS_ON
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS building_zones (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    name TEXT NOT NULL,
    zone_type TEXT NOT NULL, -- GUEST_ROOM_ZONE, PUBLIC_SPACE, BALLROOM, BACK_OF_HOUSE
    thermal_mass_factor NUMERIC(4,2) DEFAULT 1.0,
    default_cooling_setpoint NUMERIC(4,1) DEFAULT 22.0,
    default_heating_setpoint NUMERIC(4,1) DEFAULT 20.0,
    drift_tolerance NUMERIC(4,1) DEFAULT 2.5,
    current_status TEXT DEFAULT 'NORMAL',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS telemetry_schemas (
    id TEXT PRIMARY KEY,
    device_type TEXT NOT NULL,
    metric_keys TEXT[] NOT NULL,
    unit_mappings JSONB NOT NULL,
    min_value NUMERIC(10,2),
    max_value NUMERIC(10,2),
    max_slew_rate NUMERIC(10,2),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS telemetry_quality_findings (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    node_id TEXT NOT NULL,
    metric_key TEXT NOT NULL,
    value NUMERIC(12,4) NOT NULL,
    quality_score TEXT NOT NULL, -- VALID, STALE, OUT_OF_RANGE, CLOCK_DRIFT, INTERPOLATED, ANOMALOUS
    reason TEXT NOT NULL,
    raw_payload JSONB DEFAULT '{}'::jsonb,
    quarantined BOOLEAN DEFAULT FALSE,
    detected_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS continuous_commissioning_findings (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    rule_code TEXT NOT NULL, -- CX_01_SIMULTANEOUS_HEAT_COOL, CX_02_STUCK_DAMPER, CX_03_SENSOR_DRIFT, CX_04_MANUAL_OVERRIDE, CX_05_SHORT_CYCLING
    severity TEXT NOT NULL, -- LOW, MEDIUM, HIGH, CRITICAL
    equipment_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    estimated_waste_kwh NUMERIC(10,2) DEFAULT 0.0,
    estimated_cost_waste_usd NUMERIC(10,2) DEFAULT 0.0,
    status TEXT DEFAULT 'OPEN', -- OPEN, ACKNOWLEDGED, RESOLVED
    detected_at TIMESTAMPTZ DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS energy_baseline_versions (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    baseline_name TEXT NOT NULL,
    model_type TEXT NOT NULL, -- IPMVP_OPTION_C, IPMVP_OPTION_B
    cdd_base_temp NUMERIC(4,1) DEFAULT 18.3,
    hdd_base_temp NUMERIC(4,1) DEFAULT 18.3,
    beta_intercept NUMERIC(12,4) NOT NULL,
    beta_cdd NUMERIC(12,4) NOT NULL,
    beta_hdd NUMERIC(12,4) NOT NULL,
    beta_occupancy NUMERIC(12,4) NOT NULL,
    r_squared NUMERIC(4,3) NOT NULL,
    valid_from DATE NOT NULL,
    valid_to DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ipmvp_measurement_reviews (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    baseline_version_id TEXT NOT NULL REFERENCES energy_baseline_versions(id),
    reporting_period_start DATE NOT NULL,
    reporting_period_end DATE NOT NULL,
    actual_kwh NUMERIC(12,2) NOT NULL,
    baseline_adjusted_kwh NUMERIC(12,2) NOT NULL,
    saved_kwh NUMERIC(12,2) NOT NULL,
    saved_cost_usd NUMERIC(10,2) NOT NULL,
    fractional_uncertainty_pct NUMERIC(5,2) NOT NULL,
    high_uncertainty_flag BOOLEAN DEFAULT FALSE,
    verified_by TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS virtual_commissioning_scenarios (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    scenario_name TEXT NOT NULL,
    ambient_profile JSONB NOT NULL,
    strategy_config JSONB NOT NULL,
    simulated_kwh_reduction NUMERIC(10,2) NOT NULL,
    comfort_violation_count INTEGER DEFAULT 0,
    peak_kw_reduction NUMERIC(10,2) NOT NULL,
    status TEXT DEFAULT 'COMPLETED',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS device_command_proposals (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    node_id TEXT NOT NULL,
    risk_class TEXT NOT NULL, -- S0, S1, S2, S3, S4
    command_action TEXT NOT NULL,
    target_value NUMERIC(10,2) NOT NULL,
    clamped_value NUMERIC(10,2) NOT NULL,
    rate_limited_steps JSONB DEFAULT '[]'::jsonb,
    monotonic_nonce INTEGER NOT NULL,
    ttl_seconds INTEGER DEFAULT 300,
    status TEXT DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED, EXPIRED, DISPATCHED, COMPLETED
    first_approver_id TEXT,
    second_approver_id TEXT,
    emergency_halted BOOLEAN DEFAULT FALSE,
    proposed_at TIMESTAMPTZ DEFAULT NOW(),
    executed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS device_command_audit_records (
    id TEXT PRIMARY KEY,
    proposal_id TEXT NOT NULL REFERENCES device_command_proposals(id),
    property_id TEXT NOT NULL,
    node_id TEXT NOT NULL,
    executed_value NUMERIC(10,2) NOT NULL,
    readback_value NUMERIC(10,2),
    readback_verified BOOLEAN DEFAULT FALSE,
    execution_latency_ms INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bg_nodes_prop ON building_graph_nodes(property_id);
CREATE INDEX IF NOT EXISTS idx_bg_edges_source ON building_graph_edges(source_node_id);
CREATE INDEX IF NOT EXISTS idx_bg_edges_target ON building_graph_edges(target_node_id);
CREATE INDEX IF NOT EXISTS idx_telemetry_findings_prop ON telemetry_quality_findings(property_id);
CREATE INDEX IF NOT EXISTS idx_cx_findings_prop ON continuous_commissioning_findings(property_id);
CREATE INDEX IF NOT EXISTS idx_cmd_proposals_prop ON device_command_proposals(property_id);
