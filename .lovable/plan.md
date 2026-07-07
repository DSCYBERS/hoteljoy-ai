# Indian GST, Corporate Billing & Compliance Module

Scope is huge — shipping it in one turn produces shallow code. Proposing **3 milestones**, each independently useful. M1 unblocks GST invoicing (highest-value); M2 adds corporate accounts + statements; M3 adds gov reports, notifications & dashboard.

## Assumptions (confirm or override)

- **Single-property first**, schema ready for multi-property (`property_id` nullable now, gated later).
- **GST rates**: hotel rooms use slab by tariff (0% <₹1000, 12% ₹1000–7500, 18% >₹7500). Restaurant 5%, Spa 18%, Laundry 18%, Banquet 18%. Configurable per service.
- **Hotel GSTIN / address / SAC** configured once in Settings (new `hotel_settings` table).
- **Intra vs inter-state**: split CGST+SGST vs IGST from guest state vs hotel state code.
- **Invoice numbering**: `INV/YYYY-YY/0001` per financial year, sequential, gap-free.
- Existing `invoices`, `payments`, `guests`, `reservations` tables extended — not replaced.

## Milestone 1 — GST Invoicing Core (this turn if approved)

**DB migration:**
- `hotel_settings` (gstin, legal_name, address, state_code, sac_code, invoice_prefix, terms)
- `service_catalog` (name, sac_hsn, default_rate, category: room/restaurant/laundry/spa/banquet/conference/minibar/other)
- Extend `invoices`: `invoice_number` (unique, gap-free via sequence fn), `financial_year`, `place_of_supply`, `is_interstate`, `taxable_amount`, `cgst`, `sgst`, `igst`, `discount`, `service_charge`, `qr_payload`, `pdf_url`, `bill_to_type` (guest/company), `company_id`, `version`
- `invoice_lines` (invoice_id, service_id, description, hsn_sac, qty, unit_price, discount, taxable, rate, cgst, sgst, igst, total)
- `invoice_versions` (snapshot JSON on edit)
- Sequence function `next_invoice_number(fy)` with row lock.

**Server fns (`src/lib/gst.functions.ts`):**
- `getHotelSettings` / `updateHotelSettings` (super_admin/owner)
- `listServices` / `upsertService`
- `createInvoice({ reservation_id?, bill_to, lines[] })` — computes GST split, generates number, writes lines + version
- `getInvoice(id)` with lines
- `listInvoices({ from, to, status, company_id?, q })`
- `voidInvoice` (creates new version, marks void)

**UI:**
- `/settings/gst` — hotel GSTIN + service catalog editor
- `/billing/invoices` — searchable table + filters (date, status, company, q)
- `/billing/invoices/$id` — invoice detail with PDF download
- New Invoice dialog: pick reservation OR walk-in, add lines from catalog, live GST calc
- PDF via `@react-pdf/renderer` server fn returning base64 + QR (`qrcode` lib) with UPI/payload

**RLS/grants**: accountant+ read all invoices; receptionist+ create; only owner/super_admin void.

## Milestone 2 — Corporate Accounts & Statements

- `companies` (name, gstin, pan, address, billing_address, contact, email, phone, payment_terms_days, credit_limit, notes)
- `company_contacts` (employees linked to company: emp_id, dept, cost_center)
- Extend `reservations`: `booking_type` enum, `company_id`, `employee_id`, `department`, `cost_center`, `po_number`, `billing_instructions`
- `corporate_statements` (company_id, period_start, period_end, total, pdf_url)
- Fns: consolidated monthly invoice, statement generator, credit-limit check on booking, outstanding receivables.
- UI: `/corporate/companies`, `/corporate/companies/$id` (contacts, invoices, statements, outstanding), booking form gains "Bill to company" section.

## Milestone 3 — Reports, Dashboard, Notifications

- Report fns + `/reports` page: Daily Occupancy, Check-ins/outs, Guest Register (Form-F-ready), Revenue, GST Sales (GSTR-1-shaped), Tax Summary, Corporate Sales, Monthly, Yearly, Audit.
- Export: PDF (react-pdf), Excel (`exceljs`), CSV.
- `/dashboard/corporate` — Corporate Revenue, GST Collected, Outstanding, Top Clients, Gov Bookings, Business Traveler stats (recharts).
- Notifications table + inbox bell: invoice generated, payment due (pg_cron daily), payment received, credit-limit exceeded, statement ready.

## What I will NOT change

- Existing auth, roles, dashboard shell, AI Manager, rooms/reservations CRUD (only additive columns).
- No new provider integrations (no e-invoice IRP portal — flagged as future work; requires GSP credentials).

## Questions before I start M1

1. **Approve phased approach** (M1 now, M2/M3 on your go)? Or force everything into one shallow turn?
2. **Hotel GSTIN / state**: I'll create Settings UI empty — you fill in. OK?
3. **E-invoicing (IRN/IRP portal)**: skip in M1 (needs paid GSP API + registration), or block M1 waiting for creds?

Reply "**go M1**" (with answers to Q2/Q3) and I'll ship Milestone 1.
