# Phase 22 — Commissioning Laboratory & Physical Room Readiness Engine

**Document ID:** `PHASE22-DOC-16`  
**Standard Compliance:** ASHRAE Guideline 0-2019 & Standard 202-2018 (Commissioning Process for Buildings)

---

## 1. Physical System Commissioning Registry

Every major mechanical, electrical, plumbing, fire protection, and hospitality technology system undergoes rigorous multi-stage commissioning:

| System Code | System Description | Mandatory Precheck | Witness Requirement | Acceptance Threshold |
| :--- | :--- | :--- | :--- | :--- |
| `ELEC_SWITCH` | Main Low-Voltage Switchgear | Ground resistance test (< 5 ohms) | Master Electrician | Thermal scan delta < 5°C |
| `GEN_EMERG` | Emergency Diesel Generator | Fuel system & battery check | MEP Engineer | 100% load bank test for 4 hours |
| `HVAC_CHILL` | Central Water Chillers & AHUs | Chilled water loop flush & purge | Commissioning Agent | Supply air temp ±1°C of design |
| `FIRE_ALARM` | Addressable Fire Alarm System | Device circuit continuity check | Fire Protection Engineer & AHJ | 100% point-to-point test |
| `SMOKE_EVAC` | Stairwell Pressurization & Smoke Evac | Damper interlock pre-check | Fire Marshal / AHJ | Differential pressure > 0.05 in. w.g. |
| `ELEV_PASS` | Guest Passenger Elevators | Pit & counterweight inspection | State Elevator Inspector | Full-load descent brake stop |
| `NET_WIFI` | Hospitality Wi-Fi & Guest Segregation | AP cabling certs (Cat6A) | IT Infrastructure Director | Guest/Admin VLAN isolation verified |

---

## 2. Room-by-Room Readiness Pipeline

```mermaid
flowchart LR
    A["CONSTRUCTION_IN_PROGRESS"] --> B["INSTALLATION_COMPLETE"]
    B --> C["INSPECTION_REQUIRED"]
    C --> D{"Defects Found?"}
    D -- Yes --> E["DEFECTS_OPEN (Blocked)"]
    E --> C
    D -- No --> F["COMMISSIONING_VERIFIED"]
    F --> G["OPERATOR_INSPECTION"]
    G --> H["HOUSEKEEPING_DEEP_CLEAN"]
    H --> I["PHYSICALLY_ACCEPTED"]
    I --> J["RELEASED_TO_PMS_CONTROL"]
```

### Critical Room Readiness Invariants:
1. **Zero Open Critical Defects:** A single unaddressed life-safety or water intrusion defect halts room progression at `DEFECTS_OPEN`.
2. **Canonical Mapping:** Room physical ID (e.g. `Room 304`) must map unambiguously to Phase 1 PMS room master (`pms_room_horizon_304`).
3. **No Direct OTA Publishing:** Even when a room reaches `PHYSICALLY_ACCEPTED` and `RELEASED_TO_PMS_CONTROL`, it cannot be sold on Booking.com or Expedia until Phase 15 release gates and Phase 2 channel manager connections are fully authorized.
