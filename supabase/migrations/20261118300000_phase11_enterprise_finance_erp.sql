-- Migration: 20261118300000_phase11_enterprise_finance_erp.sql
-- Phase 11: Enterprise Hospitality Finance ERP, Double-Entry General Ledger, Procure-to-Pay, Fixed Assets & AI Profit Intelligence

CREATE TABLE IF NOT EXISTS financial_legal_entities (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    functional_currency TEXT NOT NULL DEFAULT 'USD',
    reporting_currency TEXT NOT NULL DEFAULT 'USD',
    tax_id TEXT,
    country TEXT NOT NULL DEFAULT 'US',
    fiscal_year_start_month INTEGER DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS financial_entity_property_assignments (
    id TEXT PRIMARY KEY,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL,
    effective_from DATE NOT NULL,
    effective_to DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fiscal_periods (
    id TEXT PRIMARY KEY,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id) ON DELETE CASCADE,
    fiscal_year INTEGER NOT NULL,
    period_number INTEGER NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'OPEN', -- OPEN, CLOSE_IN_PROGRESS, SOFT_CLOSED, HARD_CLOSED, REOPEN_REQUESTED, REOPEN_APPROVED
    closed_at TIMESTAMPTZ,
    closed_by TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chart_of_accounts (
    id TEXT PRIMARY KEY,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id) ON DELETE CASCADE,
    account_code TEXT NOT NULL,
    account_name TEXT NOT NULL,
    classification TEXT NOT NULL, -- ASSET, LIABILITY, EQUITY, REVENUE, COST_OF_SALES, OPERATING_EXPENSE, OTHER_INCOME, OTHER_EXPENSE
    normal_balance TEXT NOT NULL, -- DEBIT, CREDIT
    parent_account_id TEXT REFERENCES chart_of_accounts(id),
    department_code TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unq_entity_account_code UNIQUE (legal_entity_id, account_code)
);

CREATE TABLE IF NOT EXISTS journal_batches (
    id TEXT PRIMARY KEY,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL,
    batch_number TEXT NOT NULL UNIQUE,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, VALIDATING, APPROVED, POSTED, REVERSED
    created_at TIMESTAMPTZ DEFAULT NOW(),
    posted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS journal_entries (
    id TEXT PRIMARY KEY,
    batch_id TEXT REFERENCES journal_batches(id) ON DELETE CASCADE,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL,
    entry_number TEXT NOT NULL UNIQUE,
    business_date DATE NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    exchange_rate NUMERIC(12,6) DEFAULT 1.0,
    source_system TEXT NOT NULL, -- PMS, POS, NIGHT_AUDIT, PROCURE_TO_PAY, TREASURY, FIXED_ASSETS, MANUAL
    source_event_id TEXT NOT NULL,
    source_reference TEXT,
    status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, APPROVED, POSTED, REVERSED
    is_reversal BOOLEAN DEFAULT FALSE,
    reversed_entry_id TEXT REFERENCES journal_entries(id),
    reversal_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    posted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS journal_lines (
    id TEXT PRIMARY KEY,
    journal_entry_id TEXT NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
    account_id TEXT NOT NULL REFERENCES chart_of_accounts(id),
    account_code TEXT NOT NULL,
    line_number INTEGER NOT NULL,
    description TEXT,
    debit_minor BIGINT NOT NULL DEFAULT 0,
    credit_minor BIGINT NOT NULL DEFAULT 0,
    department_code TEXT,
    cost_center_code TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT chk_debit_credit_positive CHECK (debit_minor >= 0 AND credit_minor >= 0)
);

CREATE TABLE IF NOT EXISTS accounting_event_inbox (
    id TEXT PRIMARY KEY,
    idempotency_key TEXT NOT NULL UNIQUE, -- sourceSystem:sourceEventId:effectType
    legal_entity_id TEXT NOT NULL,
    journal_entry_id TEXT NOT NULL REFERENCES journal_entries(id),
    processed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vendors (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id),
    vendor_code TEXT NOT NULL,
    vendor_name TEXT NOT NULL,
    tax_id TEXT,
    payment_terms_days INTEGER DEFAULT 30,
    bank_account_number TEXT,
    bank_routing_code TEXT,
    bank_verified BOOLEAN DEFAULT FALSE,
    verified_by TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unq_entity_vendor_code UNIQUE (legal_entity_id, vendor_code)
);

CREATE TABLE IF NOT EXISTS purchase_requisitions (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    legal_entity_id TEXT NOT NULL,
    requisition_number TEXT NOT NULL UNIQUE,
    department_code TEXT NOT NULL,
    requester_id TEXT NOT NULL,
    total_amount_minor BIGINT NOT NULL,
    status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, SUBMITTED, APPROVED, REJECTED, PO_ISSUED
    budget_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS purchase_orders (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    legal_entity_id TEXT NOT NULL,
    vendor_id TEXT NOT NULL REFERENCES vendors(id),
    po_number TEXT NOT NULL UNIQUE,
    total_amount_minor BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, PENDING_APPROVAL, APPROVED, ISSUED, PARTIALLY_RECEIVED, RECEIVED, CLOSED, CANCELLED
    approved_by TEXT,
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS goods_receipts (
    id TEXT PRIMARY KEY,
    po_id TEXT NOT NULL REFERENCES purchase_orders(id),
    property_id TEXT NOT NULL,
    grn_number TEXT NOT NULL UNIQUE,
    received_date DATE NOT NULL,
    received_by TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'RECEIVED',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS supplier_invoices (
    id TEXT PRIMARY KEY,
    vendor_id TEXT NOT NULL REFERENCES vendors(id),
    po_id TEXT REFERENCES purchase_orders(id),
    grn_id TEXT REFERENCES goods_receipts(id),
    property_id TEXT NOT NULL,
    legal_entity_id TEXT NOT NULL,
    invoice_number TEXT NOT NULL,
    invoice_date DATE NOT NULL,
    total_amount_minor BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    match_status TEXT NOT NULL DEFAULT 'MATCHING', -- MATCHED, PRICE_VARIANCE, QUANTITY_VARIANCE, MISSING_RECEIPT, MISSING_PO
    status TEXT NOT NULL DEFAULT 'RECEIVED', -- RECEIVED, APPROVED, POSTED, PAID, DISPUTED
    payment_proposed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unq_vendor_invoice UNIQUE (vendor_id, invoice_number)
);

CREATE TABLE IF NOT EXISTS customer_receivable_accounts (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    legal_entity_id TEXT NOT NULL,
    corporate_name TEXT NOT NULL,
    tax_id TEXT,
    credit_limit_minor BIGINT NOT NULL,
    current_balance_minor BIGINT NOT NULL DEFAULT 0,
    payment_terms_days INTEGER DEFAULT 30,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS receivable_invoices (
    id TEXT PRIMARY KEY,
    customer_account_id TEXT NOT NULL REFERENCES customer_receivable_accounts(id),
    property_id TEXT NOT NULL,
    invoice_number TEXT NOT NULL UNIQUE,
    invoice_date DATE NOT NULL,
    due_date DATE NOT NULL,
    amount_minor BIGINT NOT NULL,
    paid_amount_minor BIGINT NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'UNPAID', -- UNPAID, PARTIALLY_PAID, PAID, OVERDUE, DISPUTED
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bank_accounts (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id),
    bank_name TEXT NOT NULL,
    account_number TEXT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    current_balance_minor BIGINT NOT NULL DEFAULT 0,
    gl_account_id TEXT REFERENCES chart_of_accounts(id),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bank_statement_imports (
    id TEXT PRIMARY KEY,
    bank_account_id TEXT NOT NULL REFERENCES bank_accounts(id),
    import_date TIMESTAMPTZ DEFAULT NOW(),
    filename TEXT NOT NULL,
    total_transactions INTEGER DEFAULT 0,
    reconciled_transactions INTEGER DEFAULT 0,
    status TEXT DEFAULT 'COMPLETED'
);

CREATE TABLE IF NOT EXISTS fixed_assets (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id),
    asset_code TEXT NOT NULL UNIQUE,
    asset_name TEXT NOT NULL,
    category TEXT NOT NULL, -- BUILDING, PLANT_MACHINERY, FF_AND_E, IT_HARDWARE
    acquisition_date DATE NOT NULL,
    acquisition_cost_minor BIGINT NOT NULL,
    residual_value_minor BIGINT NOT NULL DEFAULT 0,
    useful_life_months INTEGER NOT NULL,
    accumulated_depreciation_minor BIGINT NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, FULLY_DEPRECIATED, DISPOSED
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS asset_depreciation_runs (
    id TEXT PRIMARY KEY,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id),
    fiscal_period_id TEXT NOT NULL REFERENCES fiscal_periods(id),
    run_date DATE NOT NULL,
    total_depreciation_minor BIGINT NOT NULL,
    journal_entry_id TEXT REFERENCES journal_entries(id),
    status TEXT NOT NULL DEFAULT 'POSTED',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unq_depr_run UNIQUE (legal_entity_id, fiscal_period_id)
);

CREATE TABLE IF NOT EXISTS budgets (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id),
    fiscal_year INTEGER NOT NULL,
    department_code TEXT NOT NULL,
    account_code TEXT NOT NULL,
    budget_minor BIGINT NOT NULL,
    version INTEGER DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'APPROVED',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS consolidation_groups (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL,
    group_name TEXT NOT NULL,
    reporting_currency TEXT NOT NULL DEFAULT 'USD',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS intercompany_transactions (
    id TEXT PRIMARY KEY,
    from_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id),
    to_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id),
    transaction_ref TEXT NOT NULL UNIQUE,
    amount_minor BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    eliminated BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS financial_close_runs (
    id TEXT PRIMARY KEY,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id),
    fiscal_period_id TEXT NOT NULL REFERENCES fiscal_periods(id),
    checklist_status JSONB NOT NULL DEFAULT '{}'::jsonb,
    controller_approved BOOLEAN DEFAULT FALSE,
    approved_by TEXT,
    closed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_journal_entries_entity ON journal_entries(legal_entity_id);
CREATE INDEX IF NOT EXISTS idx_journal_entries_date ON journal_entries(business_date);
CREATE INDEX IF NOT EXISTS idx_journal_lines_entry ON journal_lines(journal_entry_id);
CREATE INDEX IF NOT EXISTS idx_journal_lines_account ON journal_lines(account_id);
CREATE INDEX IF NOT EXISTS idx_inbox_idempotency ON accounting_event_inbox(idempotency_key);
CREATE INDEX IF NOT EXISTS idx_supplier_invoices_vendor ON supplier_invoices(vendor_id);
CREATE INDEX IF NOT EXISTS idx_receivables_customer ON receivable_invoices(customer_account_id);
