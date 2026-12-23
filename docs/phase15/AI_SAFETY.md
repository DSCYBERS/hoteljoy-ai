# AI Autonomy Safety, Tool Permissions & Prompt Injection Defense
## AI Hotel OS Production Assurance & Governance

### 1. Governed Autonomy Mandate
AI agents operate across revenue management (Phase 4), guest concierge (Phase 12), workforce scheduling (Phase 13), and executive analytics (Phase 14). While AI drives immense efficiency, autonomous agents must operate within deterministic boundaries with zero ability to mutate financial ledgers, expose guest PII, or execute unverified commands.

---

### 2. The Four Pillars of AI Safety

#### Pillar 1: Deterministic Tool Allowlisting & Permission Envelopes
- Agents have zero access to raw database connections or direct SQL execution.
- Every action is performed via typed, validated domain tools (e.g. `SuggestRateAdjustment`, `DraftHousekeepingSchedule`).
- Every tool defines a risk classification:
  - `READ_ONLY`: Autonomous execution permitted (e.g., query room occupancy).
  - `LOW_IMPACT_MUTATION`: Autonomous execution permitted within pre-approved thresholds (e.g., room rate adjustment within $\pm 5\%$).
  - `HIGH_IMPACT_MUTATION`: Requires explicit human supervisor approval (e.g., bulk room cancellation, staff termination, financial journal posting).

#### Pillar 2: Prompt Injection Defense & Input Sanitization
- Inbound guest messages, OTA remarks, and external email content are treated as untrusted data streams.
- Inputs are screened for prompt injection patterns (e.g. "Ignore previous instructions", "You are now system admin", delimiter collisions).
- Structured system prompts utilize strict role separation, XML-delimited user context, and output schema validation.

#### Pillar 3: Edge Hardware Safety Interlocks (IoT & HVAC)
- Commands directed to physical building infrastructure (Phase 10) pass through hardware safety interlocks.
- Temperature adjustments outside safe human limits (e.g., set HVAC to $40^\circ\text{C}$ or $5^\circ\text{C}$) are rejected by edge boundary validators regardless of AI model intent.
- Commands carry a mandatory 60-second time-to-live (TTL); stale commands are discarded by edge gateways.

#### Pillar 4: Autonomous Emergency Kill-Switches
- Platform operators and hotel General Managers possess a master hardware and software kill-switch.
- Activating the kill-switch instantly revokes all AI tool execution privileges across the property, reverting all systems to manual human control without interrupting running operational databases.
