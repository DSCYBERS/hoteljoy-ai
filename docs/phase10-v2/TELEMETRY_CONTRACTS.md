# TELEMETRY CONTRACTS & QUALITY INGESTION PIPELINE

### 1. Canonical Telemetry Envelope
All sensor data arriving from edge gateways must conform to the canonical JSON telemetry envelope:
```json
{
  "propertyId": "prop-manhattan-luxury-01",
  "edgeGatewayId": "gw-manhattan-primary-01",
  "batchId": "batch-1731940000000-8472",
  "emittedAt": "2026-11-18T14:00:00.000Z",
  "sequenceNumber": 104859,
  "readings": [
    {
      "nodeId": "sensor-rm-402-temp",
      "metricKey": "temperature_celsius",
      "value": 22.4,
      "unit": "C",
      "timestamp": "2026-11-18T13:59:59.850Z",
      "qualityScore": "VALID",
      "rawHex": "0x00E0",
      "metadata": {
        "sensorType": "NTC_10K_THERMISTOR",
        "precision": 0.1
      }
    }
  ]
}
```

### 2. Telemetry Quality Scoring (Data Cleanliness Engine)
Each reading is evaluated by the Ingestion Pipeline and tagged with a strict quality state:
- `VALID`: Reading falls within physical sensor range, timestamp is monotonic and within +/- 30s of clock, and variance is realistic.
- `STALE`: Value has remained completely flat across 12 consecutive polling cycles for an analog environmental metric (possible frozen sensor or disconnected analog-to-digital converter).
- `OUT_OF_RANGE`: Value exceeds physical reality bounds (e.g., Room temperature < -10°C or > 60°C; Relative humidity < 0% or > 100%).
- `CLOCK_DRIFT`: Telemetry timestamp diverges from synchronized Edge Gateway NTP time by more than 120 seconds.
- `INTERPOLATED`: Sensor was temporarily missing; value was estimated via linear interpolation from surrounding samples.
- `ANOMALOUS`: Rapid unphysical spike exceeding sensor slew rate (e.g., instantaneous jump of +10°C in 2 seconds).

### 3. Pipeline Ingestion Rules
- Readings with `OUT_OF_RANGE` or `ANOMALOUS` quality are quarantined into `telemetry_quality_findings` and excluded from HVAC feedback loops to prevent runaway heating/cooling.
- The Digital Twin maintains a rolling 60-minute window of valid readings for each node.
