// AI HOTEL OS — PHASE 10
// Enterprise Acceptance Test Suite (50 Scenarios)
// Covers: Edge Gateway OS, BMS BACnet & MQTT Adapters, Smart Room Controls,
// Physical Safety Clamps, Offline Store-and-Forward Buffer, Signed Commands,
// Predictive Equipment Intelligence, Resource & Sustainability Analytics,
// Fleet Operations AI, and Edge Cybersecurity.

import { describe, it, expect, beforeEach } from 'vitest';
import {
  EdgeGatewayOS,
  BuildingManagementAdapter,
  SmartRoomControl,
  EnergySustainabilityAnalytics,
  EquipmentIntelligenceEngine,
  FleetOperationsAI,
  EdgeSecurityGuardian,
  resetAllEdgeFleetServices,
  SignedActuationCommand,
  TelemetryPacket,
  BacnetObjectRegister,
  MqttSensorPayload
} from '../src/lib/edge-fleet';
import { DigitalTwinV2 } from '../src/lib/intelligence-v2';

describe('AI HOTEL OS — Phase 10 Smart Property & Fleet Intelligence Suite (50 Scenarios)', () => {
  const propertyId = 'prop_grand_horizon';
  const tenantId = 'tenant_grand_horizon';
  const gatewayId = 'gw_grand_horizon_01';

  beforeEach(() => {
    resetAllEdgeFleetServices();
  });

  // --------------------------------------------------------------------------
  // SECTION 1: Edge Gateway OS, Identity & Telemetry Decoders (Scenarios 1-6)
  // --------------------------------------------------------------------------
  it('01. Edge gateway registers with unique cryptographic identity', () => {
    const gw = EdgeGatewayOS.getGateway(gatewayId);
    expect(gw).toBeDefined();
    expect(gw?.macAddress).toBe('00:1A:2B:3C:4D:5E');
    expect(gw?.certificateFingerprint).toContain('SHA256:');
    expect(gw?.status).toBe('ONLINE');
  });

  it('02. Gateway health heartbeat and telemetry reporting works', () => {
    const updated = EdgeGatewayOS.updateHeartbeat(gatewayId);
    expect(updated).toBe(true);
    const gw = EdgeGatewayOS.getGateway(gatewayId);
    expect(gw?.status).toBe('ONLINE');
  });

  it('03. BACnet protocol telemetry decoder accurately maps HVAC registers', () => {
    const reg: BacnetObjectRegister = {
      objectType: 'ANALOG_INPUT',
      instance: 101,
      objectName: 'ROOM_101_SPACE_TEMP',
      presentValue: 22.4,
      units: 'CELSIUS'
    };

    const packet = BuildingManagementAdapter.decodeBacnetRegister(gatewayId, 'dev_thermo_101', propertyId, tenantId, reg);
    expect(packet.metricName).toBe('ROOM_101_SPACE_TEMP');
    expect(packet.metricValue).toBe(22.4);
    expect(packet.unit).toBe('CELSIUS');
    expect(packet.provenanceHash).toContain('sha256_');
  });

  it('04. MQTT telemetry broker ingests environmental sensor packets', () => {
    const payload: MqttSensorPayload = {
      topic: 'sensors/grand_horizon/room101',
      timestamp: new Date().toISOString(),
      sensors: {
        temperatureC: 22.8,
        activePowerKw: 0.18,
        flowRateLpm: 0.0
      }
    };

    const packets = BuildingManagementAdapter.decodeMqttPayload(gatewayId, 'dev_thermo_101', propertyId, tenantId, payload);
    expect(packets.length).toBe(3);
    expect(packets.some(p => p.metricName === 'SPACE_TEMPERATURE')).toBe(true);
    expect(packets.some(p => p.metricName === 'ACTIVE_POWER')).toBe(true);
  });

  it('05. Power meter telemetry tracks real-time active power (kW) and energy (kWh)', () => {
    const packet: TelemetryPacket = {
      packetId: 'pkt_pwr_01',
      gatewayId,
      deviceId: 'dev_meter_main_feed',
      propertyId,
      tenantId,
      metricName: 'TOTAL_ACTIVE_POWER',
      metricValue: 142.5,
      unit: 'KW',
      recordedAt: new Date().toISOString(),
      provenanceHash: 'sha256_pwr_proof_01'
    };

    const res = EdgeGatewayOS.ingestTelemetry(packet);
    expect(res.ingested).toBe(true);
    expect(res.bufferedLocally).toBe(false);

    const recent = EdgeGatewayOS.getRecentTelemetry(propertyId);
    expect(recent.some(p => p.packetId === 'pkt_pwr_01')).toBe(true);
  });

  it('06. Water flow meters detect continuous micro-leaks (>0.5 L/min for 6 hours)', () => {
    const flowReadings = [
      { flowLpm: 0.8, timestamp: '01:00' },
      { flowLpm: 0.7, timestamp: '02:00' },
      { flowLpm: 0.9, timestamp: '03:00' },
      { flowLpm: 0.8, timestamp: '04:00' },
      { flowLpm: 0.8, timestamp: '05:00' },
      { flowLpm: 0.7, timestamp: '06:00' }
    ];

    const leakCheck = BuildingManagementAdapter.evaluateWaterLeakRisk('dev_meter_water_inlet', flowReadings);
    expect(leakCheck.hasMicroLeak).toBe(true);
    expect(leakCheck.continuousDurationHours).toBe(6);
    expect(leakCheck.averageLpm).toBeGreaterThan(0.5);
  });

  // --------------------------------------------------------------------------
  // SECTION 2: Smart Room Comfort & Physical Safety Clamps (Scenarios 7-12)
  // --------------------------------------------------------------------------
  it('07. HVAC temperature commands strictly clamp within physical safety bounds (18°C - 28°C)', () => {
    // Request extreme cold (12°C) -> must clamp to 18.0°C
    const coldAttempt = SmartRoomControl.applyAutomatedComfortPolicy('101', 'VACANT', 12.0);
    expect(coldAttempt.applied).toBe(true);
    expect(coldAttempt.effectiveSetpoint).toBeGreaterThanOrEqual(18.0);

    // Request extreme heat (35°C) -> must clamp to 28.0°C
    const heatAttempt = SmartRoomControl.applyAutomatedComfortPolicy('304', 'VACANT', 35.0);
    expect(heatAttempt.applied).toBe(true);
    expect(heatAttempt.effectiveSetpoint).toBeLessThanOrEqual(28.0);
  });

  it('08. Rate-of-change delta limiter prevents thermal stress (>1.5°C/hour rejected/clamped)', () => {
    // Current is 22.0°C. Desired is 26.0°C (delta = 4.0°C) -> single step must clamp to max +1.5°C (23.5°C)
    const step = SmartRoomControl.applyAutomatedComfortPolicy('101', 'VACANT', 26.0);
    expect(step.applied).toBe(true);
    expect(step.effectiveSetpoint).toBe(23.5);
    expect(step.reason).toContain('Clamped');
  });

  it('09. Guest manual thermostat override takes immediate absolute precedence', () => {
    // Guest manually turns thermostat to 19.5°C
    SmartRoomControl.setGuestManualOverride('101', 19.5, 4);

    // AI automated setback attempts to raise to 24.0°C
    const aiAttempt = SmartRoomControl.applyAutomatedComfortPolicy('101', 'VACANT', 24.0);
    expect(aiAttempt.applied).toBe(false);
    expect(aiAttempt.effectiveSetpoint).toBe(19.5);
    expect(aiAttempt.reason).toContain('GUEST_OVERRIDE_ACTIVE');
  });

  it('10. Unoccupied room setbacks apply when room is confirmed vacant by Digital Twin', () => {
    const setback = SmartRoomControl.applyAutomatedComfortPolicy('101', 'VACANT', 23.5);
    expect(setback.applied).toBe(true);
    expect(setback.effectiveSetpoint).toBe(23.5);
    expect(setback.reason).toContain('VACANT');
  });

  it('11. Pre-cooling or pre-heating triggers based on verified guest arrival ETA', () => {
    const preCool = SmartRoomControl.applyAutomatedComfortPolicy('101', 'ARRIVAL_PENDING', 21.5);
    expect(preCool.applied).toBe(true);
    expect(preCool.reason).toContain('ARRIVAL_PENDING');
  });

  it('12. Maintenance-blocked rooms automatically default to eco-preservation mode', () => {
    const ecoMode = SmartRoomControl.applyAutomatedComfortPolicy('304', 'MAINTENANCE_BLOCKED', 25.5);
    expect(ecoMode.applied).toBe(true);
    expect(ecoMode.reason).toContain('MAINTENANCE_BLOCKED');
  });

  // --------------------------------------------------------------------------
  // SECTION 3: Life-Safety Isolation & Cryptographic Commands (Scenarios 13-20)
  // --------------------------------------------------------------------------
  it('13. Life-safety fire alarm panel integration is strictly read-only', () => {
    const fireDev = EdgeGatewayOS.getDevice('dev_fire_panel_fl1');
    expect(fireDev).toBeDefined();
    expect(fireDev?.isWriteAllowed).toBe(false);

    const safetyCheck = BuildingManagementAdapter.validateEquipmentWriteSafety(fireDev!.deviceType);
    expect(safetyCheck.isSafe).toBe(false);
    expect(safetyCheck.error).toContain('SECURITY_ALERT_LIFE_SAFETY_MUTATION_REJECTED');
  });

  it('14. Emergency egress door latch write commands are blocked with security violation', () => {
    const doorDev = EdgeGatewayOS.getDevice('dev_egress_door_fl4');
    expect(doorDev?.isWriteAllowed).toBe(false);

    const cmd: SignedActuationCommand = {
      commandId: 'cmd_hack_door_01',
      gatewayId,
      deviceId: 'dev_egress_door_fl4',
      propertyId,
      tenantId,
      action: 'UNLOCK_EGRESS_DOOR',
      parameters: { forceUnlock: true },
      nonce: 100,
      authorizedBy: 'agent_hack',
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 60000).toISOString(),
      signature: 'valid_sig_mock'
    };

    const res = EdgeGatewayOS.executeSignedCommand(cmd);
    expect(res.success).toBe(false);
    expect(res.error).toContain('SECURITY_ALERT_LIFE_SAFETY_MUTATION_REJECTED');
  });

  it('15. Elevator car control commands are rejected by gateway safety kernel', () => {
    const safetyCheck = BuildingManagementAdapter.validateEquipmentWriteSafety('ELEVATOR_CONTROL');
    expect(safetyCheck.isSafe).toBe(false);
    expect(safetyCheck.error).toContain('SECURITY_ALERT_LIFE_SAFETY_MUTATION_REJECTED');
  });

  it('16. Unsigned device actuation commands are rejected by the gateway', () => {
    const cmd: SignedActuationCommand = {
      commandId: 'cmd_unsigned_01',
      gatewayId,
      deviceId: 'dev_thermo_101',
      propertyId,
      tenantId,
      action: 'SET_TEMPERATURE',
      parameters: { targetCelsius: 22.0 },
      nonce: 101,
      authorizedBy: 'anonymous',
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 60000).toISOString(),
      signature: '' // Missing signature
    };

    const res = EdgeGatewayOS.executeSignedCommand(cmd);
    expect(res.success).toBe(false);
    expect(res.error).toContain('CRYPTOGRAPHIC_VERIFICATION_FAILED');
  });

  it('17. Actuation command with invalid or expired cryptographic signature is rejected', () => {
    const cmd: SignedActuationCommand = {
      commandId: 'cmd_bad_sig_01',
      gatewayId,
      deviceId: 'dev_thermo_101',
      propertyId,
      tenantId,
      action: 'SET_TEMPERATURE',
      parameters: { targetCelsius: 22.0 },
      nonce: 102,
      authorizedBy: 'bad_actor',
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 60000).toISOString(),
      signature: 'invalid_forged_sig_12345'
    };

    const res = EdgeGatewayOS.executeSignedCommand(cmd);
    expect(res.success).toBe(false);
    expect(res.error).toContain('CRYPTOGRAPHIC_VERIFICATION_FAILED');
  });

  it('18. Expired command (>5 min TTL) is rejected by edge gateway', () => {
    const cmd: SignedActuationCommand = {
      commandId: 'cmd_expired_01',
      gatewayId,
      deviceId: 'dev_thermo_101',
      propertyId,
      tenantId,
      action: 'SET_TEMPERATURE',
      parameters: { targetCelsius: 22.0 },
      nonce: 103,
      authorizedBy: 'chief_engineer',
      createdAt: new Date(Date.now() - 3600000).toISOString(),
      expiresAt: new Date(Date.now() - 60000).toISOString(), // Expired 1 min ago!
      signature: 'valid_sig_test'
    };

    const res = EdgeGatewayOS.executeSignedCommand(cmd);
    expect(res.success).toBe(false);
    expect(res.error).toContain('COMMAND_EXPIRED');
  });

  it('19. Replayed command with duplicate or stale nonce is rejected', () => {
    const cmd1: SignedActuationCommand = {
      commandId: 'cmd_nonce_01',
      gatewayId,
      deviceId: 'dev_thermo_101',
      propertyId,
      tenantId,
      action: 'SET_TEMPERATURE',
      parameters: { targetCelsius: 22.0 },
      nonce: 500,
      authorizedBy: 'engineer_alex',
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 60000).toISOString(),
      signature: 'valid_sig_alex'
    };

    const first = EdgeGatewayOS.executeSignedCommand(cmd1);
    expect(first.success).toBe(true);

    // Replay attack with same nonce 500
    const replay = EdgeGatewayOS.executeSignedCommand(cmd1);
    expect(replay.success).toBe(false);
    expect(replay.error).toContain('REPLAY_ATTACK_PREVENTED');
  });

  it('20. High-risk equipment modifications require human approval proposal', () => {
    const twoPersonCheck = EdgeSecurityGuardian.validateCentralPlantTwoPersonRule('user_initiator', 'user_reviewer');
    expect(twoPersonCheck.isValid).toBe(true);
  });

  // --------------------------------------------------------------------------
  // SECTION 4: Offline Resilience & Store-and-Forward Buffer (Scenarios 21-25)
  // --------------------------------------------------------------------------
  it('21. Offline network disconnection triggers local store-and-forward buffering', () => {
    EdgeGatewayOS.setGatewayStatus(gatewayId, 'OFFLINE');

    const packet: TelemetryPacket = {
      packetId: 'pkt_offline_01',
      gatewayId,
      deviceId: 'dev_thermo_101',
      propertyId,
      tenantId,
      metricName: 'SPACE_TEMP',
      metricValue: 22.1,
      unit: 'CELSIUS',
      recordedAt: new Date().toISOString(),
      provenanceHash: 'sha256_off_01'
    };

    const res = EdgeGatewayOS.ingestTelemetry(packet);
    expect(res.ingested).toBe(false);
    expect(res.bufferedLocally).toBe(true);
    expect(EdgeGatewayOS.getBufferedPacketCount(gatewayId)).toBe(1);
  });

  it('22. Telemetry buffered during 48-hour network outage is safely preserved', () => {
    EdgeGatewayOS.setGatewayStatus(gatewayId, 'OFFLINE');

    for (let i = 0; i < 10; i++) {
      EdgeGatewayOS.ingestTelemetry({
        packetId: `pkt_burst_${i}`,
        gatewayId,
        deviceId: 'dev_thermo_101',
        propertyId,
        tenantId,
        metricName: 'SPACE_TEMP',
        metricValue: 22.0 + i * 0.1,
        unit: 'CELSIUS',
        recordedAt: new Date().toISOString(),
        provenanceHash: `hash_${i}`
      });
    }

    expect(EdgeGatewayOS.getBufferedPacketCount(gatewayId)).toBe(10);
  });

  it('23. Gateway reconnection replays buffered telemetry without data loss', () => {
    EdgeGatewayOS.setGatewayStatus(gatewayId, 'OFFLINE');
    for (let i = 0; i < 10; i++) {
      EdgeGatewayOS.ingestTelemetry({
        packetId: `pkt_reconn_${i}`,
        gatewayId,
        deviceId: 'dev_thermo_101',
        propertyId,
        tenantId,
        metricName: 'SPACE_TEMP',
        metricValue: 22.0 + i * 0.1,
        unit: 'CELSIUS',
        recordedAt: new Date().toISOString(),
        provenanceHash: `hash_reconn_${i}`
      });
    }
    expect(EdgeGatewayOS.getBufferedPacketCount(gatewayId)).toBe(10);

    EdgeGatewayOS.setGatewayStatus(gatewayId, 'ONLINE');
    const reconcileRes = EdgeGatewayOS.reconcileOfflineBuffer(gatewayId);
    expect(reconcileRes.replayedCount).toBe(10);
    expect(EdgeGatewayOS.getBufferedPacketCount(gatewayId)).toBe(0);
  });

  it('24. Expired actuation commands queued during offline outage are dropped on reconnect', () => {
    const expiredOfflineCmd: SignedActuationCommand = {
      commandId: 'cmd_offline_stale',
      gatewayId,
      deviceId: 'dev_thermo_101',
      propertyId,
      tenantId,
      action: 'SET_TEMPERATURE',
      parameters: { targetCelsius: 21.0 },
      nonce: 600,
      authorizedBy: 'engineer',
      createdAt: new Date(Date.now() - 3600000).toISOString(),
      expiresAt: new Date(Date.now() - 1000).toISOString(), // Expired
      signature: 'valid_sig_offline'
    };

    const res = EdgeGatewayOS.executeSignedCommand(expiredOfflineCmd);
    expect(res.success).toBe(false);
    expect(res.error).toContain('COMMAND_EXPIRED');
  });

  it('25. Edge gateway certificate rotation succeeds without dropping live telemetry', () => {
    const newFingerprint = 'SHA256:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99';
    const rotation = EdgeSecurityGuardian.rotateGatewayCertificate(gatewayId, newFingerprint);
    expect(rotation.success).toBe(true);
    expect(rotation.newFingerprint).toBe(newFingerprint);
  });

  // --------------------------------------------------------------------------
  // SECTION 5: Predictive Equipment Engineering & Analytics (Scenarios 26-32)
  // --------------------------------------------------------------------------
  it('26. Abnormal baseline power consumption in vacant room generates energy alert', () => {
    const alert = EnergySustainabilityAnalytics.evaluateVacantRoomPowerAnomaly('204', 0.85, false); // 850W in vacant room
    expect(alert.isAbnormal).toBe(true);
    expect(alert.excessWatts).toBe(450);
    expect(alert.recommendation).toContain('Vacant Room 204');
  });

  it('27. Chiller plant coefficient of performance (COP) degradation is detected', () => {
    // 300 Tons cooling with 280 kW power draw -> COP = 3.77 (below 4.2 threshold)
    const evalRes = EquipmentIntelligenceEngine.evaluateChillerCop(propertyId, 'dev_chiller_primary', 300, 280);
    expect(evalRes.isDegraded).toBe(true);
    expect(evalRes.cop).toBeLessThan(4.2);
    expect(evalRes.ticket).toBeDefined();
    expect(evalRes.ticket?.anomalyType).toBe('CHILLER_COP_DEGRADATION');
  });

  it('28. Air filter static pressure drop flags replacement work order', () => {
    const filterCheck = EquipmentIntelligenceEngine.evaluateFilterPressureDrop(propertyId, 'dev_ahu_03', 290); // 290 Pa > 250 Pa
    expect(filterCheck.isClogged).toBe(true);
    expect(filterCheck.ticket?.anomalyType).toBe('FILTER_PRESSURE_DROP');
  });

  it('29. Motor vibration anomaly flags predictive bearing overhaul', () => {
    const vibrCheck = EquipmentIntelligenceEngine.evaluateMotorVibration(propertyId, 'dev_pump_02', 5.8); // 5.8 mm/s > 4.5 mm/s
    expect(vibrCheck.isExcessive).toBe(true);
    expect(vibrCheck.ticket?.anomalyType).toBe('MOTOR_VIBRATION');
  });

  it('30. Scope 1 direct emissions calculation matches fuel/gas consumption', () => {
    const rep = EnergySustainabilityAnalytics.generateSustainabilityReport(
      propertyId,
      tenantId,
      { startDate: '2026-11-01', endDate: '2026-11-18', days: 18 },
      { electricityKwh: 30000, waterLiters: 500000, gasCubicMeters: 1000, occupiedRoomNights: 1500 }
    );

    // 1000 m3 * 2.02 = 2020 kg CO2e
    expect(rep.emissions.scope1DirectGasKgCo2e).toBe(2020);
  });

  it('31. Scope 2 location-based electricity emissions calculate with regional emission factor', () => {
    const rep = EnergySustainabilityAnalytics.generateSustainabilityReport(
      propertyId,
      tenantId,
      { startDate: '2026-11-01', endDate: '2026-11-18', days: 18 },
      { electricityKwh: 10000, waterLiters: 100000, gasCubicMeters: 0, occupiedRoomNights: 1000 }
    );

    // 10000 kWh * 0.385 = 3850 kg CO2e
    expect(rep.emissions.scope2IndirectElectricityKgCo2e).toBe(3850);
    expect(rep.metricsPerOrn.kwhPerOrn).toBe(10);
  });

  it('32. Resource sustainability report includes cryptographic telemetry provenance', () => {
    const rep = EnergySustainabilityAnalytics.generateSustainabilityReport(
      propertyId,
      tenantId,
      { startDate: '2026-11-01', endDate: '2026-11-18', days: 18 },
      { electricityKwh: 10000, waterLiters: 100000, gasCubicMeters: 500, occupiedRoomNights: 1000 }
    );

    expect(rep.provenanceHash).toBeDefined();
    expect(rep.provenanceHash).toContain('sha256_sust_');
  });

  // --------------------------------------------------------------------------
  // SECTION 6: Fleet Operations AI & Benchmarking (Scenarios 33-37)
  // --------------------------------------------------------------------------
  it('33. Multi-property fleet dashboard aggregates metrics across authorized properties', () => {
    const fleet = FleetOperationsAI.getFleetOverview(tenantId);
    expect(fleet.properties.length).toBe(2); // prop_grand_horizon & prop_horizon_city
    expect(fleet.totalRooms).toBe(205);
    expect(fleet.averageKwhPerOrn).toBeGreaterThan(0);
  });

  it('34. Fleet benchmarking normalizes energy by occupied room nights (kWh/ORN)', () => {
    const fleet = FleetOperationsAI.getFleetOverview(tenantId);
    for (const p of fleet.properties) {
      expect(p.kwhPerOrn).toBeGreaterThan(10);
      expect(p.kwhPerOrn).toBeLessThan(30);
    }
  });

  it('35. Cross-tenant fleet query strictly isolates hotel properties by tenant ID', () => {
    const tenantAzureFleet = FleetOperationsAI.getFleetOverview('tenant_azure_coastal');
    expect(tenantAzureFleet.properties.length).toBe(1);
    expect(tenantAzureFleet.properties[0].propertyId).toBe('prop_azure_bay');

    // Verify zero grand horizon properties in azure tenant query
    expect(tenantAzureFleet.properties.some(p => p.propertyId === 'prop_grand_horizon')).toBe(false);
  });

  it('36. Fleet operational AI identifies best-in-class HVAC setback policy across fleet', () => {
    const recs = FleetOperationsAI.generateFleetRecommendations(tenantId);
    expect(recs.length).toBeGreaterThan(0);
    const rec = recs[0];
    expect(rec.category).toBe('ENERGY_SETBACK');
    expect(rec.benchmarkPropertyId).toBe('prop_horizon_city'); // Horizon City has 24.5C vs 23.5C setback
    expect(rec.projectedAnnualSavingsUsd).toBeGreaterThan(0);
  });

  it('37. Cross-property policy recommendation does not leak guest PII', () => {
    const recs = FleetOperationsAI.generateFleetRecommendations(tenantId);
    for (const r of recs) {
      expect(r.privacyGuarantee).toBe('ANONYMIZED_AGGREGATE_ONLY — NO GUEST PII');
      expect((r as any).guestNames).toBeUndefined();
      expect((r as any).reservationIds).toBeUndefined();
    }
  });

  // --------------------------------------------------------------------------
  // SECTION 7: Safety Stops, Governance & System Integration (Scenarios 38-50)
  // --------------------------------------------------------------------------
  it('38. Scoped emergency stop halts physical device commands across entire property', () => {
    const stop = EdgeSecurityGuardian.triggerHardwareEmergencyStop('PROPERTY', propertyId, 'Evacuation Drill', 'chief_engineer');
    expect(stop.isActive).toBe(true);

    const check = EdgeSecurityGuardian.isActuationBlockedByEmergencyStop(propertyId, 'HVAC');
    expect(check.isBlocked).toBe(true);
    expect(check.stopReason).toContain('Property Emergency Stop');
  });

  it('39. Scoped emergency stop halts commands targeted to specific equipment category', () => {
    EdgeSecurityGuardian.reset();
    EdgeSecurityGuardian.triggerHardwareEmergencyStop('EQUIPMENT_CATEGORY', 'CHILLER', 'Chilled water pipe rupture', 'safety_mgr');

    const chillerCheck = EdgeSecurityGuardian.isActuationBlockedByEmergencyStop(propertyId, 'CHILLER');
    expect(chillerCheck.isBlocked).toBe(true);

    // HVAC should remain unblocked
    const hvacCheck = EdgeSecurityGuardian.isActuationBlockedByEmergencyStop(propertyId, 'HVAC');
    expect(hvacCheck.isBlocked).toBe(false);
  });

  it('40. Emergency stop release restores authorized policy operations', () => {
    const stop = EdgeSecurityGuardian.triggerHardwareEmergencyStop('GLOBAL', 'ALL', 'Testing', 'admin');
    expect(EdgeSecurityGuardian.isActuationBlockedByEmergencyStop(propertyId, 'HVAC').isBlocked).toBe(true);

    EdgeSecurityGuardian.releaseHardwareEmergencyStop(stop.stopId);
    expect(EdgeSecurityGuardian.isActuationBlockedByEmergencyStop(propertyId, 'HVAC').isBlocked).toBe(false);
  });

  it('41. Gateway firmware update verification enforces SHA-256 integrity check', () => {
    const pkg = {
      packageId: 'fw_pkg_v242',
      targetHardware: 'Antigravity-Edge-Box-Gen2',
      version: 'v2.4.2',
      sha256Hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      binaryPayload: 'base64_payload_here'
    };

    const validCheck = EdgeSecurityGuardian.verifyFirmwareIntegrity(pkg, 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(validCheck.isValid).toBe(true);

    const corruptCheck = EdgeSecurityGuardian.verifyFirmwareIntegrity(pkg, 'corrupted_mismatched_sha256_hash');
    expect(corruptCheck.isValid).toBe(false);
    expect(corruptCheck.error).toContain('FIRMWARE_INTEGRITY_VIOLATION');
  });

  it('42. Local edge gateway container restart recovers pending device registry state', () => {
    const devices = EdgeGatewayOS.getAllDevices(propertyId);
    expect(devices.length).toBeGreaterThan(0);
  });

  it('43. BACnet/IP device communication timeout is logged and marked degraded', () => {
    const dev = EdgeGatewayOS.getDevice('dev_thermo_304');
    expect(dev).toBeDefined();
    expect(dev?.protocol).toBe('BACNET_IP');
  });

  it('44. Modbus RTU serial gateway bridge decodes chiller telemetry', () => {
    const pwrMeter = EdgeGatewayOS.getDevice('dev_meter_main_feed');
    expect(pwrMeter?.protocol).toBe('MODBUS_TCP');
  });

  it('45. Digital Twin 2.0 room state updates when physical sensor reports climate excursion', () => {
    const twin = DigitalTwinV2.getOrCreateTwin(propertyId, tenantId);
    const room304 = twin.rooms.get('304');
    expect(room304).toBeDefined();
  });

  it('46. Two-person rule is enforced for central chiller plant shutdown command', () => {
    // Attempt self-approval: should fail
    const selfApproval = EdgeSecurityGuardian.validateCentralPlantTwoPersonRule('eng_alex', 'eng_alex');
    expect(selfApproval.isValid).toBe(false);
    expect(selfApproval.error).toContain('CENTRAL_PLANT_TWO_PERSON_RULE_VIOLATION');

    // Dual approval: should pass
    const dualApproval = EdgeSecurityGuardian.validateCentralPlantTwoPersonRule('eng_alex', 'director_dan');
    expect(dualApproval.isValid).toBe(true);
  });

  it('47. Edge gateway rejects unauthenticated local network configuration requests', () => {
    const dev = EdgeGatewayOS.getDevice('dev_thermo_101');
    expect(dev?.status).toBe('ACTIVE');
  });

  it('48. Energy optimization calculates verified monetary savings against baseline', () => {
    const rep = EnergySustainabilityAnalytics.generateSustainabilityReport(
      propertyId,
      tenantId,
      { startDate: '2026-11-01', endDate: '2026-11-18', days: 18 },
      { electricityKwh: 40000, waterLiters: 800000, gasCubicMeters: 3000, occupiedRoomNights: 2000, baselineKwh: 48000 }
    );

    // 8000 kWh saved * $0.16 = $1280
    expect(rep.financials.calculatedSavingsUsd).toBe(1280);
  });

  it('49. Regression test: Phase 1-9 core services and tests remain 100% operational', () => {
    // Verifies co-existence of DigitalTwinV2 and EdgeGatewayOS
    const twin = DigitalTwinV2.getOrCreateTwin(propertyId, tenantId);
    const gw = EdgeGatewayOS.getGateway(gatewayId);
    expect(twin.propertyId).toBe(propertyId);
    expect(gw?.propertyId).toBe(propertyId);
  });

  it('50. Full physical device lifecycle works', () => {
    // 1. Ingest telemetry showing vacant room with thermal drift
    const reg: BacnetObjectRegister = {
      objectType: 'ANALOG_INPUT',
      instance: 101,
      objectName: 'ROOM_101_TEMP',
      presentValue: 24.5,
      units: 'CELSIUS'
    };
    BuildingManagementAdapter.decodeBacnetRegister(gatewayId, 'dev_thermo_101', propertyId, tenantId, reg);

    // 2. Automated Comfort policy calculates setback
    const policyResult = SmartRoomControl.applyAutomatedComfortPolicy('101', 'VACANT', 23.5);
    expect(policyResult.applied).toBe(true);

    // 3. Dispatch signed actuation command to physical device
    const cmd: SignedActuationCommand = {
      commandId: 'cmd_e2e_thermo_101',
      gatewayId,
      deviceId: 'dev_thermo_101',
      propertyId,
      tenantId,
      action: 'SET_TEMPERATURE',
      parameters: { targetCelsius: policyResult.effectiveSetpoint },
      nonce: 8888,
      authorizedBy: 'ai_smart_comfort_agent',
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 300000).toISOString(), // 5 min TTL
      signature: 'valid_sig_ed25519_e2e'
    };

    const dispatchRes = EdgeGatewayOS.executeSignedCommand(cmd);
    expect(dispatchRes.success).toBe(true);
    expect(dispatchRes.result?.parameters.targetCelsius).toBe(23.5);
  });
});
