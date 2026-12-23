# Phase 22 — Master Schedule Engine & Critical Path Calculations

**Document ID:** `PHASE22-DOC-05`  
**Standard Compliance:** ISO 21502:2020 §7.4 (Schedule Management), Project Management Institute Practice Standard for Scheduling

---

## 1. Deterministic Schedule Algorithms

Schedule calculations in Phase 22 are 100% deterministic and computed via mathematical forward and backward pass algorithms. Under no circumstances is an LLM used to derive early dates, late dates, total float, or the critical path.

### Forward Pass (Early Dates):
For each activity $i$ with predecessors $P(i)$:
$$ES_i = \max_{j \in P(i)} (EF_j + \text{Lag}_{ji})$$
$$EF_i = ES_i + \text{Duration}_i - 1$$
*(Working calendar adjustments skip non-working days, weekends, and gazetted public holidays).*

### Backward Pass (Late Dates):
For each activity $i$ with successors $S(i)$:
$$LF_i = \min_{k \in S(i)} (LS_k - \text{Lag}_{ik})$$
$$LS_i = LF_i - \text{Duration}_i + 1$$

### Total Float & Critical Path:
$$TF_i = LS_i - ES_i = LF_i - EF_i$$
$$FF_i = \min_{k \in S(i)} (ES_k - \text{Lag}_{ik}) - EF_i$$

An activity is defined as **Critical** if and only if:
$$TF_i \le 0$$

### Dependency Validation Invariants:
1. **Acyclic Directed Graph (DAG):** Circular dependency cycles ($A \to B \to C \to A$) are detected via Tarjan's strongly connected components algorithm and rejected immediately with `CIRCULAR_DEPENDENCY_DETECTED`.
2. **Working Calendar Awareness:** Activities respect the project calendar (5-day or 6-day construction week, statutory holidays, and weather moratoriums).
3. **Milestone Integrity:** Milestones with zero duration cannot have positive float if constrained by contractual opening deadlines.
