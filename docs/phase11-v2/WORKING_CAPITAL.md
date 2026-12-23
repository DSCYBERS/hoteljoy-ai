# Phase 11 V2: Working Capital & Aging Intelligence

### Working Capital Cycle
In hospitality, working capital dynamics differ from manufacturing:
- **DSO (Days Sales Outstanding):** Typically low for transient guests (immediate card settlement), but high for corporate corporate groups and airline contracts (30-60 days).
- **DPO (Days Payable Outstanding):** Hotel suppliers typically negotiated at Net 30 to Net 45.
- **DIO (Days Inventory Outstanding):** F&B perishables (3-5 days), dry goods/spirits (15-30 days), operating guest supplies (30-60 days).

### Working Capital KPI Engine
1. **Operating Cycle Days:** $DSO + DIO$
2. **Cash Conversion Cycle (CCC):** $DSO + DIO - DPO$
   - Target for efficient hotels: $< 15$ days, often negative for transient-heavy leisure hotels.
3. **Aging Intelligence:**
   - Granular buckets: Current, 1-30, 31-60, 61-90, 91-120, 120+ days.
   - Dynamic expected credit loss (ECL) calculation linked directly to the versioned accounting policy registry.
