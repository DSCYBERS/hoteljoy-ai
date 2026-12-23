# Phase 11 V2: Financial Event to General Ledger Contracts

### Purpose
Guarantees deterministic, idempotent translation from operational domain events to double-entry general ledger journal entries without duplication.

### Core Event Mappings

| Operational Event | Debit Account | Credit Account | Idempotency Key Format |
|---|---|---|---|
| `FOLIO_ROOM_NIGHT_POSTED` | 11200 Guest Ledger AR | 41100 Rooms Revenue<br>21300 Occupancy Tax Payable | `gl_evt_room_${bookingId}_${date}` |
| `GUEST_DEPOSIT_COLLECTED` | 10100 Operating Bank Account | 21100 Guest Deposit Liability | `gl_evt_dep_${paymentId}` |
| `GUEST_DEPOSIT_APPLIED_CHECKIN` | 21100 Guest Deposit Liability | 11200 Guest Ledger AR | `gl_evt_dep_app_${bookingId}` |
| `POS_FNB_CHARGE_POSTED` | 11200 Guest Ledger AR (or 11150 Card Clearing) | 42100 F&B Revenue<br>21310 Sales Tax Payable | `gl_evt_pos_${orderId}` |
| `OTA_NET_SETTLEMENT_RECEIVED` | 10100 Operating Bank Account<br>52100 OTA Commission Expense | 11300 OTA Clearing Receivable | `gl_evt_ota_payout_${payoutId}` |
| `SUPPLIER_INVOICE_APPROVED` | 14100 Inventory Asset (or 5XXXX Expense) | 20100 Accounts Payable | `gl_evt_ap_inv_${invoiceId}` |
| `SUPPLIER_PAYMENT_DISBURSED` | 20100 Accounts Payable | 10100 Operating Bank Account | `gl_evt_ap_pay_${paymentRunId}` |
| `FIXED_ASSET_DEPRECIATION_RUN` | 61000 Depreciation Expense | 17900 Accumulated Depreciation | `gl_evt_depr_${assetId}_${period}` |

### Validation Rules
1. Exact zero balance check ($\sum Debit = \sum Credit$).
2. Valid effective fiscal period status (`OPEN`).
3. Currency consistency (all line items match parent journal functional currency).
4. Subledger reference tagging (`subledgerType`, `subledgerId`).
