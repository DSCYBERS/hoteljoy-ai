# Revenue Command Center V2 — Core Domain Rules & Financial Arithmetic

## 1. Scope & Purpose
This document specifies the exact domain models, definitions, exclusions, and financial formulas for the AI Hotel OS Revenue Management Subsystem. All reporting calculations, pricing recommendations, and forecasts MUST adhere strictly to these rules.

---

## 2. Room Inventory Categories & Denominators

### 2.1 Total Physical Inventory ($I_{total}$)
The absolute count of physical rooms established in the property configuration, regardless of operational condition.

### 2.2 Out-of-Order Rooms ($R_{OOO}$)
Rooms experiencing temporary hardware/maintenance defects, undergoing scheduled deep cleaning or standard repair.
- **Rule**: $R_{OOO}$ rooms **remain in the sellable denominator** unless their physical capacity is completely removed from the operating license.

### 2.3 Out-of-Service Rooms ($R_{OOS}$)
Rooms removed from operations for extended renovations, structural alterations, emergency fire damage, or seasonal wing shutdowns.
- **Rule**: $R_{OOS}$ rooms are **excluded from the sellable inventory denominator** ($I_{sellable} = I_{total} - R_{OOS}$).

### 2.4 House Use & Complimentary Rooms
- **House Use ($R_{house}$)**: Rooms occupied by hotel management, resident engineers, or operational crew.
- **Complimentary ($R_{comp}$)**: Rooms provided free of charge to VIPs, travel writers, or promotional partners.
- **Rule**: $R_{house}$ and $R_{comp}$ are counted as occupied rooms for physical utilization, but **excluded from revenue-producing room counts** when calculating Average Daily Rate (ADR) to prevent false yield deflation.

### 2.5 Day-Use Rooms ($R_{day}$)
Rooms booked and checked out on the same calendar date without overnight stay.
- **Rule**: Counted toward total room revenue and folio income, but treated separately from overnight occupancy metrics to avoid exceeding 100% capacity ratios.

---

## 3. Financial Metrics & Mathematical Formulas

### 3.1 Occupancy Rate (Occ %)
$$\text{Occupancy Rate} = \frac{\text{Occupied Rooms (Paid + House + Comp)}}{I_{total} - R_{OOS}} \times 100$$
- Must never divide by zero. If $I_{total} - R_{OOS} \le 0$, Occupancy = $0.00\%$.

### 3.2 Average Daily Rate (ADR)
$$\text{ADR} = \frac{\text{Total Room Revenue (Excluding Taxes & Incidentals)}}{\text{Total Paid Occupied Rooms}}$$
- House use and zero-dollar complimentary rooms are excluded from the denominator.

### 3.3 Revenue Per Available Room (RevPAR)
$$\text{RevPAR} = \frac{\text{Total Room Revenue}}{I_{total} - R_{OOS}} = \text{ADR} \times \left(\frac{\text{Paid Occupied Rooms}}{I_{total} - R_{OOS}}\right)$$

### 3.4 Total Revenue Per Available Room (TrevPAR)
$$\text{TrevPAR} = \frac{\text{Room Revenue} + \text{F\&B Revenue} + \text{Spa/Activities} + \text{Other Incidentals}}{I_{total} - R_{OOS}}$$

### 3.5 Net RevPAR (Post-Distribution Commission)
$$\text{Net RevPAR} = \frac{\text{Total Room Revenue} - \text{Total OTA Channel Commissions}}{I_{total} - R_{OOS}}$$

### 3.6 Gross Operating Profit Per Available Room (GopPAR)
$$\text{GopPAR} = \frac{\text{Gross Operating Profit (Total Revenue} - \text{Operating Expenses)}}{I_{total} - R_{OOS}}$$

---

## 4. Precision & Currency Arithmetic Standards
1. All monetary values stored and calculated in standard **integer cents / minor units** (e.g., $150.00 USD = `15000`) or fixed-decimal representation with 2 decimal places to eliminate IEEE 754 floating-point rounding errors.
2. Percentage metrics rounded to 2 decimal places (`XX.XX%`).
3. Currency consistency: Multi-property views must either normalize to the organization's base currency via daily exchange rate tables or clearly flag mixed currencies per property.
