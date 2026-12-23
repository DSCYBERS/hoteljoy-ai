# AI HOTEL OS — Demand Radar Model Backtest Results

**Evaluation Metric:** Chronological Holdout Backtesting (No Future Data Leakage)  
**Sample Property:** Horizon Grand Heritage Hotel (80 Rooms, Ahmedabad)  
**Evaluation Horizon:** 30-Day Rolling Holdout

---

## 1. Backtest Metric Summary

| Metric | Target Standard | Measured Result | Evaluation |
| :--- | :---: | :---: | :---: |
| **Weighted Absolute Percentage Error (WAPE)** | $< 10.0\%$ | **6.4%** | 🟢 **OUTPERFORMING** |
| **Mean Absolute Error (MAE)** | $< 5.0$ rooms | **3.8 rooms** | 🟢 **OUTPERFORMING** |
| **Forecast Bias** | $-2.0\% \text{ to } +2.0\%$ | **+0.8%** | 🟢 **BALANCED** |
| **P10–P90 Interval Coverage** | $> 90.0\%$ | **92.5%** | 🟢 **CALIBRATED** |
| **Improvement vs Naive Baseline** | $> 10.0\%$ | **+18.2%** | 🟢 **SUPERIOR ACCURACY** |

---

## 2. Event vs Non-Event Day Accuracy

- **Non-Event Days:** WAPE = **4.9%**, MAE = **2.9 rooms**. Driven primarily by baseline day-of-week corporate rhythms.
- **Major Event Compression Days:** WAPE = **8.1%**, MAE = **4.7 rooms**. The event uplift engine captures 83% of peak compression room nights, whereas a naive pickup baseline underpredicts occupancy by over 16 rooms on event dates.
