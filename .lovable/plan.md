# Indian GST, Corporate Billing & Compliance Module

## Milestone 1 ✅ — GST Invoicing Core
- hotel_settings, service_catalog, invoice_lines, invoice_versions, invoice_sequences + next_invoice_number RPC.
- gst.functions.ts (settings, catalog, createInvoice with CGST/SGST/IGST split, PDF+UPI QR).
- /settings/gst, /billing/invoices, /billing/invoices/$id.

## Milestone 2 ✅ — Corporate Accounts & Statements
- companies, company_contacts, corporate_statements.
- reservations extended: booking_type, company_id, employee_id, employee_name, department, cost_center, po_number, billing_instructions.
- invoices extended: company_id, statement_id, due_date.
- corporate.functions.ts: listCompanies, upsertCompany, getCompany, upsertContact, deleteContact, checkCredit, generateStatement.
- /corporate/companies, /corporate/companies/$id (contacts, invoices, statements, outstanding, credit utilization).

## Milestone 3 ✅ — Reports, Dashboard, Notifications
- reports.functions.ts: gstSalesReport (GSTR-1 shape, B2B/B2C), revenueReport, corporateSalesReport, guestRegister (Form-F ready), corporateDashboard.
- /reports with CSV export per tab, /dashboard/corporate with recharts (30-day trend + top clients).
- notifications table + notifications.functions.ts + NotificationBell in top header (poll every 60s).

## Future (not shipped)
- E-invoicing (IRN/IRP via GSP) — needs paid provider credentials.
- PDF statements (react-pdf) — CSV shipped now.
- Excel export via exceljs — CSV shipped now.
- pg_cron daily "payment due" notifications.
