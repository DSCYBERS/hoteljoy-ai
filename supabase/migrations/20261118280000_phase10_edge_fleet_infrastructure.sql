-- ============================================================================
-- PHASE 10: Global Hotel AI Operating Network, Smart Property Infrastructure & Fleet Intelligence
-- Migration: 20261118280000_phase10_edge_fleet_infrastructure.sql
-- ============================================================================

-- 1. Edge Gateways
CREATE TABLE IF NOT EXISTS edge_gateways (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    name TEXT NOT NULL,
    hardware_model TEXT NOT NULL DEFAULT 'Antigravity-Edge-Box-Gen2',
    mac_address TEXT NOT NULL,
    firmware_version TEXT NOT NULL DEFAULT 'v2.4.1',
    status TEXT NOT NULL DEFAULT 'ONLINE' CHECK (status IN ('ONLINE', 'OFFLINE', 'DEGRADED', 'MAINTENANCE')),
    last_heartbeat_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    public_key TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_edge_gateways_property ON edge_gateways (property_id, tenant_id);

-- 2. Edge Connected Devices
CREATE TABLE IF NOT EXISTS edge_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gateway_id UUID REFERENCES edge_gateways(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    room_number TEXT,
    device_name TEXT NOT NULL,
    device_type TEXT NOT NULL CHECK (device_type IN (
        'THERMOSTAT', 'POWER_METER', 'WATER_METER', 'CHILLER',
        'LIGHTING_CONTROLLER', 'LIFE_SAFETY_FIRE_PANEL', 'DOOR_SENSOR', 'BOILER'
    )),
    protocol TEXT NOT NULL DEFAULT 'BACNET_IP' CHECK (protocol IN ('BACNET_IP', 'MQTT', 'MODBUS_TCP', 'ZIGBEE')),
    endpoint_address TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'OFFLINE', 'FAULT', 'UNCONFIGURED')),
    is_write_allowed BOOLEAN NOT NULL DEFAULT FALSE,
    capabilities JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_edge_devices_lookup ON edge_devices (property_id, device_type, room_number);

-- 3. Edge Telemetry Records
CREATE TABLE IF NOT EXISTS edge_telemetry_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gateway_id UUID REFERENCES edge_gateways(id) ON DELETE CASCADE,
    device_id UUID REFERENCES edge_devices(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    metric_name TEXT NOT NULL,
    metric_value NUMERIC(12, 4) NOT NULL,
    unit TEXT NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL,
    ingested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    data_provenance_hash TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_edge_telemetry_time ON edge_telemetry_records (property_id, metric_name, recorded_at DESC);

-- 4. Edge Actuation Commands
CREATE TABLE IF NOT EXISTS edge_actuation_commands (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gateway_id UUID REFERENCES edge_gateways(id) ON DELETE CASCADE,
    device_id UUID REFERENCES edge_devices(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    command_action TEXT NOT NULL,
    parameters JSONB NOT NULL DEFAULT '{}'::jsonb,
    nonce BIGINT NOT NULL,
    status TEXT NOT NULL DEFAULT 'QUEUED' CHECK (status IN ('QUEUED', 'DISPATCHED', 'APPLIED', 'REJECTED', 'EXPIRED')),
    authorized_by TEXT NOT NULL,
    proposal_id TEXT,
    signature TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    executed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_edge_commands_status ON edge_actuation_commands (property_id, status);

-- 5. Fleet Properties
CREATE TABLE IF NOT EXISTS fleet_properties (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    organization_id TEXT NOT NULL,
    property_name TEXT NOT NULL,
    property_code TEXT NOT NULL,
    room_count INT NOT NULL DEFAULT 120,
    climate_zone TEXT NOT NULL DEFAULT 'ASHRAE_4A',
    grid_emission_factor_kg_per_kwh NUMERIC(8, 4) NOT NULL DEFAULT 0.3850,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Fleet Energy Benchmarks
CREATE TABLE IF NOT EXISTS fleet_energy_benchmarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    total_kwh NUMERIC(12, 2) NOT NULL,
    occupied_room_nights INT NOT NULL,
    kwh_per_orn NUMERIC(8, 2) NOT NULL,
    water_liters_per_orn NUMERIC(8, 2) NOT NULL,
    carbon_kg_co2e NUMERIC(12, 2) NOT NULL,
    cost_usd NUMERIC(10, 2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fleet_benchmarks ON fleet_energy_benchmarks (tenant_id, property_id, period_start DESC);

-- 7. Equipment Anomaly Tickets
CREATE TABLE IF NOT EXISTS equipment_anomaly_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id TEXT NOT NULL,
    device_id UUID REFERENCES edge_devices(id) ON DELETE SET NULL,
    equipment_name TEXT NOT NULL,
    anomaly_type TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    confidence_score NUMERIC(5, 4) NOT NULL,
    telemetry_evidence JSONB NOT NULL DEFAULT '{}'::jsonb,
    recommended_action TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'PROPOSAL_CREATED', 'RESOLVED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_equipment_anomalies ON equipment_anomaly_tickets (property_id, status);
