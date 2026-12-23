# AI HOTEL OS — PHASE 7 V2: INCIDENT RESPONSE & CUTOVER RECOVERY RUNBOOK

**Document Version**: 2.0.0-enterprise  
**Authors**: SRE Incident Commander, Cutover Engineer  

---

## 1. Cutover Emergency Decision Tree

When an anomaly or failure occurs during live cutover, the Implementation War Room executes the following recovery decision matrix:

```
                          [ CRITICAL CUTOVER EVENT ]
                                      │
                   Is live guest traffic already active?
                                     / \
                                    /   \
                                 NO       YES
                                 /         \
            [ RETRY_PRE_ACTIVATION ]     Can forward-fix resolve within 15 min?
            - Fix mapping / schema                 / \
            - Re-run delta sync                   /   \
                                               YES     NO
                                               /         \
                              [ FORWARD_FIX ]           [ CONTROLLED_ROLLBACK ]
                              - Hot-patch configuration  - Re-engage legacy system
                              - Clear worker lock        - Export live transactions
                              - Maintain single-writer   - Reconcile delta ledger
```

---

## 2. Emergency Rollback Execution Procedure

1. **Pause Inbound Direct Traffic**: Route direct booking domain to maintenance page.
2. **Trip Channel Circuit Breaker**: Set OTA Channel adapters to `PAUSED` to halt outbound ARI pushes.
3. **Capture Delta Snapshot**: Extract any reservations or guest payments confirmed in AI Hotel OS during the cutover window into a `quarantine_recovery_ledger`.
4. **Re-engage Incumbent Channel Manager**: Re-activate API publishing on incumbent channel manager.
5. **Re-engage Incumbent PMS**: Notify front desk staff to resume check-ins on incumbent system.
6. **Reconcile Quarantined Records**: Manually enter or API-replay the captured live reservations into the incumbent PMS so zero guests lose their booking.
