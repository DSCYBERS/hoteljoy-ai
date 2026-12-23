# AI Hotel OS — SaaS 2.0 Governed Setup Copilot

## 1. Draft-Review-Act Pattern

The AI Setup Copilot is designed with strict boundaries to ensure that automated assistance never creates unreviewed, high-risk changes to a hotel's database or financial settings.

```mermaid
sequenceDiagram
    autonumber
    actor Owner as Hotel Owner
    participant Copilot as Governed Setup Copilot
    participant Tool as Typed Tool Contract
    participant CanonicalAPI as Canonical Domain Service
    participant Audit as Immutable Audit Log

    Owner->>Copilot: "I have 50 rooms. Help me add them."
    Copilot->>Tool: validateInput(roomsData)
    Tool-->>Copilot: Validated
    Copilot->>Tool: generateDraft(roomsData)
    Tool-->>Copilot: Structured Draft + Diff Preview
    Copilot-->>Owner: Present Diff Preview & Request Approval
    Owner->>Copilot: Approve Draft
    Copilot->>Tool: executeCanonical(draft, ownerUserId)
    Tool->>CanonicalAPI: Execute Bulk Room Creation
    CanonicalAPI-->>Tool: Success
    Tool->>Audit: Record Audit Event (DRAFT_APPROVED_AND_EXECUTED)
    Copilot-->>Owner: 50 Rooms Created & Confirmed
```

---

## 2. Inviolable Security Guardrails
1. **Zero Raw SQL Execution**: The AI agent cannot execute arbitrary SQL queries or database scripts. All actions route through typed domain contracts.
2. **Zero Credential Minting**: The AI cannot generate API tokens, decrypt secrets, or view third-party API credentials.
3. **No Self-Approval**: AI agents cannot self-approve setup drafts. Explicit human approval by a verified hotel owner or general manager is strictly required.
4. **Bank Change Prohibition**: Any conversational prompt attempting to update bank accounts, payout routing, or card CVVs is immediately rejected:
   > *"Bank account, payout, and card credential changes cannot be executed via AI chat. Use the Banking & Payments Center with MFA verification."*
