# AI Hotel OS — Revenue Command Center Data Model
**Phase 3 — Database Schema & Entity Relationships**

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    PROPERTIES ||--o{ PRICING_PROPOSALS : owns
    PRICING_PROPOSALS ||--|{ PRICING_PROPOSAL_LINES : contains
    PRICING_PROPOSALS ||--o| PRICING_EXECUTIONS : triggers
    PRICING_EXECUTIONS ||--o{ OTA_SYNC_JOBS : dispatches
    PROPERTIES ||--o{ REVENUE_FORECASTS : calculates
    PROPERTIES ||--o{ REVENUE_SETTINGS : configures
    ROOM_TYPES ||--o{ PRICING_PROPOSAL_LINES : references

    PRICING_PROPOSALS {
        uuid id PK
        uuid property_id FK
        text title
        text rationale
        text status "DRAFT, SUBMITTED, APPROVED, REJECTED, APPLIED, STALE, WITHDRAWN"
        int total_lines
        numeric estimated_financial_impact
        uuid created_by FK
        timestamptz submitted_at
        uuid approver_id FK
        timestamptz approved_at
        text rejection_reason
        timestamptz expires_at
        int version
        timestamptz created_at
        timestamptz updated_at
    }

    PRICING_PROPOSAL_LINES {
        uuid id PK
        uuid proposal_id FK
        uuid room_type_id FK
        text room_type_name
        text start_date
        text end_date
        numeric current_rate
        numeric proposed_rate
        numeric delta_pct
        int target_rate_version
        text target_distribution_scope
        text status "PENDING, APPLIED, CONFLICT"
    }

    PRICING_EXECUTIONS {
        uuid id PK
        uuid proposal_id FK
        uuid executed_by FK
        timestamptz executed_at
        text status "QUEUED, APPLIED_TO_PMS, DISTRIBUTING, ACKNOWLEDGED, FAILED"
        int lines_applied
        jsonb target_channels
        jsonb acknowledged_channels
        jsonb failed_channels
        text error_message
    }

    REVENUE_FORECASTS {
        uuid id PK
        uuid property_id FK
        date forecast_date
        int horizon_days
        text model_version
        numeric predicted_occupancy
        numeric uncertainty_lower
        numeric uncertainty_upper
        text demand_level "LOW, MODERATE, HIGH, PEAK"
        numeric booking_pace_index
        timestamptz generated_at
    }
```

---

## 2. PostgreSQL DDL Migrations
```sql
-- Phase 3: Revenue Command Center schema additions

CREATE TYPE proposal_status AS ENUM (
  'draft', 'submitted', 'approved', 'rejected', 'applied', 'stale', 'withdrawn'
);

CREATE TYPE execution_status AS ENUM (
  'queued', 'applied_to_pms', 'distributing', 'acknowledged', 'failed'
);

CREATE TABLE IF NOT EXISTS public.pricing_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL,
  title text NOT NULL,
  rationale text,
  status proposal_status NOT NULL DEFAULT 'draft',
  total_lines int NOT NULL DEFAULT 0,
  estimated_financial_impact numeric NOT NULL DEFAULT 0,
  created_by uuid NOT NULL,
  submitted_at timestamptz,
  approver_id uuid,
  approved_at timestamptz,
  rejection_reason text,
  expires_at timestamptz NOT NULL DEFAULT (NOW() + interval '24 hours'),
  version int NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.pricing_proposal_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id uuid NOT NULL REFERENCES public.pricing_proposals(id) ON DELETE CASCADE,
  room_type_id uuid NOT NULL REFERENCES public.room_types(id) ON DELETE RESTRICT,
  room_type_name text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  current_rate numeric NOT NULL,
  proposed_rate numeric NOT NULL,
  delta_pct numeric NOT NULL,
  target_rate_version int NOT NULL DEFAULT 1,
  target_distribution_scope text NOT NULL DEFAULT 'ALL_CHANNELS',
  created_at timestamptz NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.pricing_executions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id uuid NOT NULL REFERENCES public.pricing_proposals(id) ON DELETE RESTRICT,
  executed_by uuid NOT NULL,
  executed_at timestamptz NOT NULL DEFAULT NOW(),
  status execution_status NOT NULL DEFAULT 'queued',
  lines_applied int NOT NULL DEFAULT 0,
  target_channels jsonb NOT NULL DEFAULT '[]'::jsonb,
  acknowledged_channels jsonb NOT NULL DEFAULT '[]'::jsonb,
  failed_channels jsonb NOT NULL DEFAULT '[]'::jsonb,
  error_message text
);

CREATE TABLE IF NOT EXISTS public.revenue_forecasts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL,
  forecast_date date NOT NULL,
  horizon_days int NOT NULL DEFAULT 30,
  model_version text NOT NULL DEFAULT 'ts-prophet-arima-v3.1',
  predicted_occupancy numeric NOT NULL,
  uncertainty_lower numeric NOT NULL,
  uncertainty_upper numeric NOT NULL,
  demand_level text NOT NULL DEFAULT 'MODERATE',
  booking_pace_index numeric NOT NULL DEFAULT 1.0,
  generated_at timestamptz NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_proposals_prop_status ON public.pricing_proposals(property_id, status);
CREATE INDEX IF NOT EXISTS idx_proposal_lines_prop ON public.pricing_proposal_lines(proposal_id);
CREATE INDEX IF NOT EXISTS idx_forecasts_prop_date ON public.revenue_forecasts(property_id, forecast_date);
```
