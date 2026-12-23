# Revenue Command Center V2 — Pricing Policies & Bounds Constraints

## 1. Governance Principles
Dynamic pricing within AI Hotel OS operates strictly within hard and soft boundary guardrails defined by property management. Neither human users nor autonomous AI recommendations can bypass hard constraints without explicit General Manager / Director of Finance override authorization.

---

## 2. Hard Boundary Constraints

### 2.1 Absolute Floor & Ceiling Rates
Every room type must specify:
1. **Floor Rate ($R_{min}$)**: The minimum acceptable room charge per night. No proposal or automated rule may set a rate $< R_{min}$. This protects basic operational costs (housekeeping, utilities, linen amenities).
2. **Ceiling Rate ($R_{max}$)**: The maximum allowable charge. Protects brand reputation and prevents price-gouging alerts during demand spikes.

### 2.2 Maximum Single-Step Price Volatility
- **Maximum Daily Shift ($\Delta_{max}$)**: Rates may not change by more than $\pm 35\%$ in a single proposal step unless accompanied by an explicit multi-factor justification and senior management approval.

### 2.3 Channel Margin & Parity Rules
- **Direct Parity Guarantee**: Direct booking engine rates must never exceed OTA published rates for equivalent room types and cancellation policies. Direct rates may offer a parity discount (e.g. 5–10% member discount).
- **OTA Net Contribution**: OTA rates must account for channel commission ($C_{ota}$, typically 15–20%). Net revenue must remain $\ge R_{min} \times 1.05$.

---

## 3. Derived Rate Structures & Formulas
Derived rates maintain dynamic links to a parent base rate:
- **Single Occupancy**: Base Rate $\times 0.90$
- **Double Occupancy**: Base Rate (Standard)
- **Triple Occupancy**: Base Rate $+ \$30.00$
- **Bed & Breakfast Package**: Base Rate $+ \$22.00 \times \text{Guests}$
- **Non-Refundable Advance Purchase**: Base Rate $\times 0.88$ (12% non-refundable discount)

When a base rate changes, all derived rate plans automatically recalculate in the canonical rate service.

---

## 4. Length of Stay (LOS) & Advance Purchase Constraints
1. **Minimum Length of Stay (MinLOS)**: Applied during high compression periods (holidays, city conventions) to maximize total stay value.
2. **Close to Arrival (CTA) / Close to Departure (CTD)**: Operational restriction preventing check-in or check-out on specific peak turnover days.
