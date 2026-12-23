# FIXED ASSETS & DEPRECIATION ENGINE SPECIFICATION

### 1. Fixed Asset Register
- **Asset Categories**: Buildings & Improvements, Plant & Machinery (Chillers, Boilers, Elevators), Kitchen Equipment, Furniture Fixtures & Equipment (FF&E), Operating OS & Hardware.
- **Capitalization Criteria**:
  - Capitalization threshold (e.g. $\ge \$1,000$ and useful life $\ge 2$ years).
  - Integrates with Phase 10 Smart Building equipment assets and Phase 4 maintenance assets.
- **Straight-Line Depreciation Formulation**:
  $$\text{Monthly Depreciation} = \frac{\text{Acquisition Cost} - \text{Residual Value}}{\text{Useful Life (Months)}}$$
- **Idempotency of Depreciation Runs**:
  - A depreciation run is executed per legal entity, asset category, and fiscal period.
  - Re-running the depreciation engine for an already posted period is rejected to prevent duplicate expense postings.
- **Disposal & Impairment**:
  - Records net book value, proceeds from sale, and recognizes gain/loss on disposal.
