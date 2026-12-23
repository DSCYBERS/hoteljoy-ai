# Phase 11 V2: Capital Investment Studio & Appraisal Engine

### Scope
Covers property improvement plans (PIPs), green/sustainability retrofits (heat pumps, solar arrays, smart thermostats), and guestroom soft/hard goods renovations.

### Deterministic Financial Appraisal Metrics

1. **Net Present Value (NPV):**
   $$NPV = \sum_{t=1}^N \frac{CF_t}{(1 + r)^t} - C_0$$
   Where $C_0$ is initial capital outlay, $CF_t$ are annual incremental cash flows, and $r$ is the discount rate / hurdle rate.

2. **Internal Rate of Return (IRR):**
   Calculated deterministically using bounded binary search / Newton-Raphson on exact integer basis points:
   $$\sum_{t=0}^N \frac{CF_t}{(1 + IRR)^t} = 0$$

3. **Payback Period:**
   Exact point in years and months where cumulative incremental cash inflows equal initial capital investment.

4. **Multi-Tier Capex Approval Gates:**
   - Tier 1 (< $25,000): Property General Manager & Chief Engineer.
   - Tier 2 ($25,000 - $100,000): Regional VP & Regional Controller.
   - Tier 3 (> $100,000): Owner / Asset Manager Board Approval required.
