-- ============================================================================
-- Phase 13: Enterprise Hotel Workforce OS, Staff Intelligence & HCM
-- Migration: 20261118340000_phase13_workforce_hcm_os.sql
-- ============================================================================

-- 1. Employee Person Master Data & Personas
CREATE TABLE IF NOT EXISTS employee_persons (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  legal_name TEXT NOT NULL,
  preferred_name TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  date_of_birth DATE,
  national_tax_id_encrypted TEXT,
  emergency_contact JSONB,
  status TEXT NOT NULL DEFAULT 'ACTIVE', -- 'ACTIVE', 'INACTIVE', 'ARCHIVED'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Employment Relationships (Legal Entity Contract)
CREATE TABLE IF NOT EXISTS employment_relationships (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  legal_entity_id TEXT NOT NULL,
  employee_person_id TEXT NOT NULL REFERENCES employee_persons(id) ON DELETE CASCADE,
  application_user_id TEXT,
  employment_status TEXT NOT NULL DEFAULT 'CANDIDATE', -- 'CANDIDATE', 'OFFER_PENDING', 'ONBOARDING', 'ACTIVE', 'ON_LEAVE', 'SUSPENDED_UNDER_POLICY', 'NOTICE_PERIOD', 'OFFBOARDING', 'SEPARATED', 'ARCHIVED'
  contract_type TEXT NOT NULL DEFAULT 'FULL_TIME', -- 'FULL_TIME', 'PART_TIME', 'SEASONAL', 'CONTRACTOR'
  base_hourly_rate_cents INTEGER NOT NULL DEFAULT 0,
  overtime_multiplier_bps INTEGER NOT NULL DEFAULT 15000, -- 1.5x = 15000 basis points
  start_date DATE NOT NULL,
  end_date DATE,
  notice_period_days INTEGER NOT NULL DEFAULT 30,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Property & Department Assignments
CREATE TABLE IF NOT EXISTS employee_property_assignments (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  employment_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  is_primary BOOLEAN NOT NULL DEFAULT TRUE,
  start_date DATE NOT NULL,
  end_date DATE,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS employee_department_assignments (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  employment_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  department TEXT NOT NULL, -- 'FRONT_DESK', 'HOUSEKEEPING', 'FOOD_AND_BEVERAGE', 'KITCHEN', 'MAINTENANCE', 'ENGINEERING', 'SECURITY', 'SPA', 'FINANCE', 'HR', 'MANAGEMENT'
  role_title TEXT NOT NULL,
  is_supervisor BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Labor Policies-as-Code
CREATE TABLE IF NOT EXISTS workforce_policies (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  jurisdiction TEXT NOT NULL, -- 'INDIA_LABOUR_CODES_2025', 'EU_WORKING_TIME', 'US_FLSA', 'GLOBAL_HOSPITALITY_ILO172'
  legal_reference TEXT NOT NULL,
  max_daily_hours REAL NOT NULL DEFAULT 10.0,
  max_weekly_hours REAL NOT NULL DEFAULT 48.0,
  min_rest_interval_hours REAL NOT NULL DEFAULT 11.0,
  max_consecutive_days INTEGER NOT NULL DEFAULT 6,
  meal_break_minutes INTEGER NOT NULL DEFAULT 30,
  meal_break_after_hours REAL NOT NULL DEFAULT 5.0,
  effective_from DATE NOT NULL,
  effective_to DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Shift Templates & Rosters
CREATE TABLE IF NOT EXISTS shift_templates (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  department TEXT NOT NULL,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  start_time TEXT NOT NULL, -- '07:00'
  end_time TEXT NOT NULL, -- '15:00'
  duration_hours REAL NOT NULL DEFAULT 8.0,
  is_overnight BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shift_rosters (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  department TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT', -- 'DRAFT', 'VALIDATING', 'CONFLICTED', 'PENDING_APPROVAL', 'APPROVED', 'PUBLISHED', 'AMENDED', 'CANCELLED', 'ARCHIVED'
  version INTEGER NOT NULL DEFAULT 1,
  published_at TIMESTAMPTZ,
  approved_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS roster_assignments (
  id TEXT PRIMARY KEY,
  roster_id TEXT NOT NULL REFERENCES shift_rosters(id) ON DELETE CASCADE,
  employment_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  shift_template_id TEXT NOT NULL REFERENCES shift_templates(id) ON DELETE CASCADE,
  shift_date DATE NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  role_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'SCHEDULED', -- 'SCHEDULED', 'SWAPPED', 'CANCELLED', 'COMPLETED'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shift_swap_requests (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  roster_id TEXT NOT NULL REFERENCES shift_rosters(id) ON DELETE CASCADE,
  source_assignment_id TEXT NOT NULL REFERENCES roster_assignments(id) ON DELETE CASCADE,
  source_employee_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  target_employee_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  target_assignment_id TEXT REFERENCES roster_assignments(id) ON DELETE SET NULL,
  peer_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'PENDING_PEER', -- 'PENDING_PEER', 'PENDING_MANAGER', 'APPROVED', 'REJECTED', 'CANCELLED'
  rejection_reason TEXT,
  manager_approved_by TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Time & Attendance Records (Raw Event Provenance)
CREATE TABLE IF NOT EXISTS attendance_events (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  employment_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL, -- 'CLOCK_IN', 'BREAK_START', 'BREAK_END', 'CLOCK_OUT'
  event_timestamp TIMESTAMPTZ NOT NULL,
  source TEXT NOT NULL DEFAULT 'APP', -- 'APP', 'TERMINAL_PIN', 'TERMINAL_NFC', 'SUPERVISOR_MANUAL'
  device_id TEXT,
  verification_status TEXT NOT NULL DEFAULT 'VERIFIED', -- 'VERIFIED', 'DISPUTED', 'REJECTED'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS timesheets (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  employment_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  work_date DATE NOT NULL,
  scheduled_hours REAL NOT NULL DEFAULT 0.0,
  regular_hours REAL NOT NULL DEFAULT 0.0,
  approved_overtime_hours REAL NOT NULL DEFAULT 0.0,
  unapproved_overtime_hours REAL NOT NULL DEFAULT 0.0,
  paid_leave_hours REAL NOT NULL DEFAULT 0.0,
  status TEXT NOT NULL DEFAULT 'PENDING_REVIEW', -- 'PENDING_REVIEW', 'DISPUTED', 'CORRECTED', 'APPROVED'
  approved_by TEXT,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS timesheet_corrections (
  id TEXT PRIMARY KEY,
  timesheet_id TEXT NOT NULL REFERENCES timesheets(id) ON DELETE CASCADE,
  original_event_id TEXT REFERENCES attendance_events(id) ON DELETE SET NULL,
  requested_timestamp TIMESTAMPTZ NOT NULL,
  reason TEXT NOT NULL,
  requested_by TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING_REVIEW', -- 'PENDING_REVIEW', 'APPROVED', 'REJECTED'
  approved_by TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Leave Management & Accruals
CREATE TABLE IF NOT EXISTS leave_entitlements (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  employment_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  leave_type TEXT NOT NULL, -- 'ANNUAL', 'SICK', 'CASUAL', 'MATERNITY', 'PATERNITY', 'COMP_OFF'
  balance_hours REAL NOT NULL DEFAULT 0.0,
  accrued_hours REAL NOT NULL DEFAULT 0.0,
  used_hours REAL NOT NULL DEFAULT 0.0,
  carry_forward_cap_hours REAL NOT NULL DEFAULT 80.0,
  year INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS leave_requests (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  employment_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  leave_type TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  total_hours REAL NOT NULL,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'SUBMITTED', -- 'SUBMITTED', 'APPROVED', 'REJECTED', 'CANCELLED'
  approved_by TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Payroll Preparation Batches
CREATE TABLE IF NOT EXISTS payroll_input_batches (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  legal_entity_id TEXT NOT NULL,
  pay_period_start DATE NOT NULL,
  pay_period_end DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT', -- 'DRAFT', 'COLLECTING_INPUTS', 'VALIDATING', 'EXCEPTIONS_FOUND', 'PENDING_HR_APPROVAL', 'PENDING_PAYROLL_APPROVAL', 'APPROVED', 'EXPORTED', 'PROVIDER_ACCEPTED', 'PROVIDER_REJECTED', 'RECONCILED', 'ARCHIVED'
  total_regular_hours REAL NOT NULL DEFAULT 0.0,
  total_overtime_hours REAL NOT NULL DEFAULT 0.0,
  total_gross_cents BIGINT NOT NULL DEFAULT 0,
  approved_by TEXT,
  approved_at TIMESTAMPTZ,
  exported_at TIMESTAMPTZ,
  export_idempotency_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payroll_input_lines (
  id TEXT PRIMARY KEY,
  batch_id TEXT NOT NULL REFERENCES payroll_input_batches(id) ON DELETE CASCADE,
  employment_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  regular_hours REAL NOT NULL DEFAULT 0.0,
  approved_overtime_hours REAL NOT NULL DEFAULT 0.0,
  paid_leave_hours REAL NOT NULL DEFAULT 0.0,
  base_rate_cents INTEGER NOT NULL,
  gross_wage_cents BIGINT NOT NULL,
  allowances_cents BIGINT NOT NULL DEFAULT 0,
  deductions_cents BIGINT NOT NULL DEFAULT 0,
  net_wage_cents BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Skills, Certifications & Task Gating
CREATE TABLE IF NOT EXISTS skill_definitions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  department TEXT NOT NULL,
  is_mandatory_for_specialized_tasks BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS employee_certifications (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  employment_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  skill_code TEXT NOT NULL REFERENCES skill_definitions(code) ON DELETE CASCADE,
  certified_at DATE NOT NULL,
  expires_at DATE,
  verified_by TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE', -- 'ACTIVE', 'EXPIRED', 'REVOKED'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Workplace Safety & Confidential Incidents
CREATE TABLE IF NOT EXISTS workplace_incidents (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  incident_type TEXT NOT NULL, -- 'SAFETY_HAZARD', 'WORKPLACE_INJURY', 'EQUIPMENT_DEFECT', 'WHISTLEBLOWER_GRIEVANCE', 'HARASSMENT_COMPLAINT'
  is_confidential_whistleblower BOOLEAN NOT NULL DEFAULT FALSE,
  reporter_id TEXT,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'REPORTED', -- 'REPORTED', 'INVESTIGATING', 'CORRECTIVE_ACTION_PENDING', 'RESOLVED', 'CLOSED'
  investigator_id TEXT,
  investigation_notes TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Optimization Runs & Scheduling Logs
CREATE TABLE IF NOT EXISTS workforce_optimization_runs (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  department TEXT NOT NULL,
  roster_id TEXT NOT NULL REFERENCES shift_rosters(id) ON DELETE CASCADE,
  solver_result TEXT NOT NULL, -- 'OPTIMAL', 'FEASIBLE', 'INFEASIBLE', 'TIME_LIMIT', 'ERROR'
  computation_time_ms INTEGER NOT NULL DEFAULT 0,
  hard_constraints_violated INTEGER NOT NULL DEFAULT 0,
  total_rostered_hours REAL NOT NULL DEFAULT 0.0,
  estimated_labor_cost_cents BIGINT NOT NULL DEFAULT 0,
  explanation TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for high-performance workforce queries
CREATE INDEX IF NOT EXISTS idx_v13_emp_person_tenant ON employee_persons(tenant_id, email);
CREATE INDEX IF NOT EXISTS idx_v13_employment_tenant ON employment_relationships(tenant_id, legal_entity_id, employment_status);
CREATE INDEX IF NOT EXISTS idx_v13_prop_assign ON employee_property_assignments(tenant_id, property_id, status);
CREATE INDEX IF NOT EXISTS idx_v13_dept_assign ON employee_department_assignments(tenant_id, property_id, department);
CREATE INDEX IF NOT EXISTS idx_v13_roster_dates ON shift_rosters(tenant_id, property_id, department, start_date);
CREATE INDEX IF NOT EXISTS idx_v13_roster_assign ON roster_assignments(roster_id, employment_id, shift_date);
CREATE INDEX IF NOT EXISTS idx_v13_attendance_emp ON attendance_events(tenant_id, employment_id, event_timestamp);
CREATE INDEX IF NOT EXISTS idx_v13_timesheets_emp ON timesheets(tenant_id, employment_id, work_date);
CREATE INDEX IF NOT EXISTS idx_v13_leave_emp ON leave_requests(tenant_id, employment_id, status);
CREATE INDEX IF NOT EXISTS idx_v13_payroll_batch ON payroll_input_batches(tenant_id, legal_entity_id, status);
