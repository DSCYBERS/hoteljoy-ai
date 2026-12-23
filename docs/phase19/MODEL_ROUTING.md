# Phase 19: AI Model Gateway & Routing Policy
## Provider Independence, Regional Data Sovereignty & Cost Ceilings

### 1. Multi-Provider Gateway Architecture

The Phase 19 Model Gateway abstracts underlying foundation models while enforcing strict enterprise controls:
- **Supported Providers**: Google Gemini (Direct / Vertex AI), Anthropic Claude, OpenAI, and local self-hosted models (via vLLM / Ollama).
- **Default Baseline**: `google/gemini-2.5-flash` for high-speed, cost-effective reasoning.
- **Advanced Reasoning Tier**: `anthropic/claude-3-5-sonnet` or `google/gemini-2.5-pro` for complex multi-factor synthesis.

---

### 2. Routing Policies

Routing decisions are calculated deterministically before dispatching requests:
1. **Jurisdictional Sovereignty**:
   - European Union hotel data must route exclusively to EU-hosted endpoints (e.g. `europe-west1`).
   - Fallback routing to US or Asian endpoints is strictly forbidden for EU properties under GDPR.
2. **Risk-Aligned Capability Routing**:
   - Simple tasks (e.g., summarizing room cleaning checklist) route to fast/cheap models.
   - High-impact R2/R3 workflow nodes route to models verified for zero tool-parameter hallucination.
3. **Budget Exhaustion Guard**:
   - If a tenant or property exceeds its monthly AI spend cap, the gateway stops non-critical runs with `BUDGET_EXCEEDED` rather than running up unapproved costs.
   - Core hotel operations (PMS check-in, keycard creation) are completely independent and continue without disruption.
