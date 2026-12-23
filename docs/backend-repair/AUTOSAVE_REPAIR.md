# Authoritative Autosave Architecture & Concurrency Control

## 1. State Machine Specification
The Setup Center replaces arbitrary unconfirmed saves with a strict 7-state lifecycle:

```
[PRISTINE] ──(User Input)──> [EDITING] ──(Debounce 700ms)──> [DIRTY]
                                                                │
                                                        (Network Dispatch)
                                                                ▼
                                                            [SAVING]
                                                           ╱        ╲
                                                 (Success)╱          ╲(Error)
                                                         ▼            ▼
                                                      [SAVED]    [SAVE_FAILED]
                                                         │            │
                                                (Version Mismatch) (User Retry)
                                                         ▼            ▼
                                                     [CONFLICT]   [SAVING]
```

## 2. Timing & Debounce Strategy
- **Keystroke Latency:** 700ms trailing debounce prevents saturation of server RPCs.
- **Immediate Dispatch:** Direct mode changes, button clicks, and "Save Draft" clicks bypass the debounce timer and dispatch immediately.

## 3. Optimistic Concurrency & Conflict Prevention
- Every draft record in PostgreSQL `hotel_setup_drafts` carries a strict integer `version`.
- Client requests pass `expectedVersion`.
- If another session or worker updated the record concurrently, the server rejects the mutation with `{ success: false, conflict: true }`.
- The client transitions to `CONFLICT` and prompts the user to refresh their state before overwriting data.
