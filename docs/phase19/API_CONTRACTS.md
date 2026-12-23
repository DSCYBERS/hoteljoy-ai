# Phase 19: Backend API Contracts & Schemas
## Endpoints, Request/Response DTOs & Validation Rules

### 1. Agent Management APIs

#### `POST /api/v1/ai/agents`
Registers a new agent definition.
- **Request**:
  ```json
  {
    "agentId": "morning-ops-assistant",
    "displayName": "Morning Operations Assistant",
    "description": "Reviews overnight arrivals, departures and housekeeping delays.",
    "department": "GENERAL_OPS",
    "riskTier": "R1_PROPOSAL_ONLY",
    "publisherClass": "HOTEL_OPERATOR",
    "allowedPropertyIds": ["prop_horizon_bay"]
  }
  ```
- **Response (201 Created)**: Agent definition with initial `DRAFT` status.

#### `POST /api/v1/ai/workflows/compile`
Validates and compiles an editable workflow graph into an immutable plan.
- **Request**:
  ```json
  {
    "agentId": "morning-ops-assistant",
    "version": "1.0.0",
    "graph": {
      "nodes": [ ... ],
      "edges": [ ... ]
    }
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "isValid": true,
    "workflowPlanId": "plan_wfp_98234",
    "hash": "sha256_hash_value",
    "maxRiskTier": "R1_PROPOSAL_ONLY",
    "errors": []
  }
  ```

---

### 2. Execution & Approval APIs

#### `POST /api/v1/ai/runs`
Initiates a durable execution run.
- **Request**:
  ```json
  {
    "agentId": "morning-ops-assistant",
    "version": "1.0.0",
    "propertyId": "prop_horizon_bay",
    "triggerType": "MANUAL",
    "initiatingUserId": "usr_gm_01"
  }
  ```
- **Response (202 Accepted)**:
  ```json
  {
    "runId": "run_019_abc123",
    "status": "RUNNING",
    "checkpoints": []
  }
  ```

#### `POST /api/v1/ai/approvals/:id/approve`
Approves a pending action proposal with cryptographic hash verification.
- **Request**:
  ```json
  {
    "proposalId": "prop_appr_019",
    "approverUserId": "usr_gm_01",
    "approverRole": "HOTEL_GENERAL_MANAGER",
    "verifiedPayloadDigest": "9b72a...612d"
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "proposalId": "prop_appr_019",
    "status": "APPROVED",
    "executedCanonicalResult": { "taskId": "tsk_402", "priority": "HIGH" }
  }
  ```
