# PROCURE-TO-PAY & THREE-WAY MATCHING SPECIFICATION

### 1. Procurement Workflow
1. **Purchase Requisition (PR)**:
   - Initiated by department manager (e.g. Executive Chef requests food supplies).
   - Budget availability verified against approved departmental budget.
2. **Purchase Order (PO)**:
   - Created for approved vendor with line items, quantities, agreed unit prices, and delivery terms.
   - Status: `DRAFT` &rarr; `PENDING_APPROVAL` &rarr; `APPROVED` &rarr; `ISSUED` &rarr; `PARTIALLY_RECEIVED` &rarr; `RECEIVED` &rarr; `CLOSED`.
   - Segregation of duties: Requester cannot approve their own high-value PO ($> \$1,000$).
3. **Goods Receipt Note (GRN)**:
   - Warehouse / receiving clerk logs physical delivery with item quantities and inspection status.
   - Accounting entry: Debit `INVENTORY`, Credit `ACCRUED_UNBILLED_PURCHASES`.

### 2. Three-Way Matching Rules
Before any supplier invoice is eligible for payment approval, the system matches:
$$\text{Purchase Order (PO)} \iff \text{Goods Receipt (GRN)} \iff \text{Supplier Invoice}$$
- **Quantity Match**: Invoiced quantity $\le$ Received quantity.
- **Price Match**: Invoiced unit price $\le$ Agreed PO unit price (within configurable $2\%$ tolerance).
- **Match Statuses**: `MATCHED`, `PRICE_VARIANCE`, `QUANTITY_VARIANCE`, `MISSING_RECEIPT`, `MISSING_PO`.
- Disputed or unverified invoices are blocked from payment release.
