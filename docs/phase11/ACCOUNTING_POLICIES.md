# HOSPITALITY ACCOUNTING POLICIES (USALI & IFRS) SPECIFICATION

### 1. USALI 12th Revised Edition Alignment
AI Hotel OS structures management reporting in alignment with the 12th Revised Edition of the Uniform System of Accounts for the Lodging Industry (USALI):
- **Operated Departments**:
  - Rooms Department (ADR, RevPAR, Room Labor, Linen, Cleaning Supplies).
  - Food & Beverage (Food Revenue, Beverage Revenue, Cost of Food Sales, Kitchen Labor).
  - Other Operated Departments (Spa, Parking, Laundry, Banquets).
- **Undistributed Operating Expenses**:
  - Administrative & General (A&G).
  - Information & Telecommunications Systems.
  - Sales & Marketing.
  - Property Operation & Maintenance (POM).
  - Energy & Utilities (Electricity, Gas, Water).
- **Key Performance Indicators**:
  - Gross Operating Profit (GOP).
  - Gross Operating Profit Per Available Room (GOPPAR).

### 2. Revenue Recognition (IFRS 15 Compliance)
- Revenue is recognized when (or as) the performance obligation is satisfied by transferring the promised hospitality service to the guest.
- Advance deposits remain on the balance sheet as contract liabilities (`GUEST_DEPOSIT_LIABILITY`) until the guest occupies the room or receives the service.
- Non-refundable cancellation fees are recognized as other income only upon formal reservation forfeiture.
