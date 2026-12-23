# AI HOTEL OS — Demand Radar E2E & Unit Test Results

**Test Suite:** `tests/demand-radar-intelligence.test.ts`  
**Execution Timestamp:** 2026-11-19T05:23:30Z  
**Total Tests:** 13  
**Passing Tests:** 13 / 13 (100%)  
**Failing Tests:** 0

---

## 1. Test Execution Breakdown

| # | Test Name | Target Invariant | Status | Duration |
| :---: | :--- | :--- | :---: | :---: |
| 1 | `1.1: Source Registry Catalog` | Ticketmaster, PredictHQ, and Incredible India rate limits and attribution rules | **PASS** | 2ms |
| 2 | `2.1: Haversine Distance Calculation` | Accurate spherical distance between hotel and stadium | **PASS** | 0ms |
| 3 | `2.2: Venue Catchment Evaluation` | Distinguishes stadium (35km) and convention (28km) catchments | **PASS** | 0ms |
| 4 | `3.1: Audience Segment Classifier` | Classifies stay propensity, ALOS, and people per room | **PASS** | 0ms |
| 5 | `3.2: Event Deduplication & Corroboration` | Corroborates re-observed events without duplicate creation | **PASS** | 8ms |
| 6 | `4.1: Daily Forecast & Capacity Ceiling` | Total occupied rooms $\le 80$ sellable inventory; P10 $\le$ P50 $\le$ P90 | **PASS** | 11ms |
| 7 | `4.2: Backtest Error Metrics` | WAPE $< 10\%$, MAE $< 5$ rooms, Coverage $> 90\%$ | **PASS** | 2ms |
| 8 | `4.3: Feedback Loop Recalibration` | Adjusts property capture share with momentum learning rate | **PASS** | 0ms |
| 9 | `5.1: Revenue Proposal Approval Gate` | Unapproved proposals remain PROPOSED; unauthorized role rejected | **PASS** | 2ms |
| 10 | `5.2: Demand Alert Routing` | Compression warnings generated with source links and stay dates | **PASS** | 1ms |
| 11 | `6.1: Grounded AI Demand Analyst` | Explains demand rising citing verified source links | **PASS** | 4ms |
| 12 | `6.2: Audience Segmentation Privacy` | Explains aggregate travel hypotheses with privacy guarantee | **PASS** | 0ms |
| 13 | `7.1: Category Separation Benchmark` | Distinctly separates PMS bookings, Tourism stats, and Modeled demand | **PASS** | 0ms |
