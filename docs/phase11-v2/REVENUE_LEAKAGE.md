# Phase 11 V2: Revenue Leakage & Exception Radar

### Threat Vector Detection

The Revenue Leakage Radar continuously scans operational and financial streams for missed revenues, over-commissions, and uncollected liabilities.

### Detection Scenarios
1. **Unposted Room Night Leakage:**
   - Active checked-in reservation with missing night audit room charge for a calendar night.
2. **Unapplied Guest Advance Deposits:**
   - Checked-out reservation where advance deposit was collected but never applied to folio charges, leaving an unliquidated liability and false AR balance.
3. **Duplicate Refund Candidates:**
   - Same credit card token, exact identical minor-unit refund amount processed within 48 hours across multiple folios.
4. **OTA Over-Commissioning:**
   - Channel commission deducted by OTA exceeds the contracted cap (e.g. 18% charged vs 15% contracted in the channel agreement).
5. **Orphan POS Charges:**
   - F&B or spa order marked as "Room Charge" but failed folio transfer, sitting in limbo without settlement.

### Severity & Workflow
- Findings categorized as `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`.
- Auto-generates recovery action plans with direct one-click resolution proposals for controllers.
