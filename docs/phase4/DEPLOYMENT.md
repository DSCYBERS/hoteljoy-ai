# Phase 4: Hotel Operations — Self-Hostable Deployment Guide

## 1. Zero Paid SaaS Dependency Architecture
The Phase 4 Hotel Operations System runs entirely self-hosted using:
- **Web App & Server Functions**: TanStack Start / Nitro / React 19 on Node.js 20+
- **Authoritative Database**: PostgreSQL 16+ with Row-Level Security
- **Asynchronous Queue & Outbox**: PostgreSQL-backed job queue
- **Live Event Transport**: HTTP Server-Sent Events (SSE)

---

## 2. Docker Compose Configuration
```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://postgres:${DB_PASSWORD}@postgres:5432/hoteljoy
      - SUPABASE_URL=http://supabase:8000
      - SUPABASE_ANON_KEY=${ANON_KEY}
      - SUPABASE_SERVICE_ROLE_KEY=${SERVICE_ROLE_KEY}
    depends_on:
      - postgres

  postgres:
    image: postgres:16-alpine
    environment:
      - POSTGRES_DB=hoteljoy
      - POSTGRES_PASSWORD=${DB_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data

volumes:
  pgdata:
```

---

## 3. Database Migration Execution
```bash
# Apply schema extensions
psql -U postgres -d hoteljoy -f supabase/migrations/20261118120000_phase4_hotel_operations.sql
```
