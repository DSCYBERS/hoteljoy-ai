# Revenue Command Center V2 — Operational Runbook & Disaster Recovery

## 1. Routine Operational Procedures
1. **Daily Night Audit Reconciliation**: Run at 02:00 local property time. Compares settled reservation folios with Revenue Metrics Service aggregations.
2. **Morning Rate Disparity Scan**: Automated job probing direct booking engine rates against connected OTA channel rates. Discrepancies $> \$2.00$ trigger an alert in the Incident Center.
3. **Weekly Model Backtesting**: Compares 14-day forecasts against audited actuals to tune seasonal elasticity parameters.

---

## 2. Emergency Incident Response Procedures

### 2.1 Stale Rate Detection & Quarantine
- **Symptom**: OTA channel reports rate out-of-sync or API consecutive errors $> 3$.
- **Action**:
  1. Open `/dashboard/revenue/incidents`.
  2. Click **Quarantine Channel** to halt outward sync and prevent publishing incorrect rates.
  3. Inspect adapter logs for API error messages.
  4. Once resolved, click **Full Resync** to push latest PMS canonical rates.

### 2.2 Accidental Fat-Finger Rate Execution
- **Symptom**: Erroneous rate approved (e.g. $15.00 instead of $150.00).
- **Action**:
  1. Trigger **Emergency Rate Restore** rollback proposal.
  2. Select previous stable rate version from audit snapshot.
  3. System executes rollback with emergency GM override and broadcasts priority outbox events to all OTAs.
