# AI Hotel OS — Self-Hosted Production Deployment Guide

## 1. Overview & Self-Hosting Architecture

**AI Hotel OS** is designed for true self-hosting on single-node VPS, dedicated servers, or containerized Kubernetes clusters without mandatory commercial SaaS subscriptions.

### Docker Compose Architecture:

```
                  [ Public Internet ]
                           │ (Ports 80 / 443)
                           ▼
                 ┌───────────────────┐
                 │ Caddy / Nginx SSL │
                 └─────────┬─────────┘
                           │
             ┌─────────────┴─────────────┐
             ▼                           ▼
   ┌──────────────────┐        ┌──────────────────┐
   │    apps/web      │        │    apps/api      │
   │ Next.js Frontend │        │ NestJS / Node.js │
   │   (Port 3000)    │        │   (Port 4000)    │
   └──────────────────┘        └─────────┬────────┘
                                         │
                    ┌────────────────────┼────────────────────┐
                    ▼                                         ▼
         ┌─────────────────────┐                   ┌─────────────────────┐
         │     apps/worker     │                   │     PostgreSQL      │
         │ Background Job Svc  │                   │    16 + pgvector    │
         └──────────┬──────────┘                   │     (Port 5432)     │
                    │                                      ▲
                    └──────────────────────────────────────┘
```

---

## 2. Quick-Start Deployment (Docker Compose)

### 2.1 Prerequisites
- Docker Engine 24.0+ and Docker Compose v2.20+
- Minimum 2 vCPUs, 4GB RAM, and 40GB SSD storage.

### 2.2 Setup Steps

1. **Clone repository and enter project directory**:
   ```bash
   git clone https://github.com/your-org/hoteljoy-ai.git
   cd hoteljoy-ai
   ```

2. **Configure environment file**:
   ```bash
   cp .env.example .env
   # Edit .env with your domain name, strong passwords, and encryption keys
   nano .env
   ```

3. **Start the complete stack**:
   ```bash
   docker compose -f infra/docker/docker-compose.yml up -d --build
   ```

4. **Verify container health**:
   ```bash
   docker compose -f infra/docker/docker-compose.yml ps
   ```

5. **Run database migrations and seed default admin**:
   ```bash
   docker compose -f infra/docker/docker-compose.yml exec api npm run db:migrate
   docker compose -f infra/docker/docker-compose.yml exec api npm run db:seed
   ```

---

## 3. Environment Variables Reference

| Variable | Description | Example / Default |
|---|---|---|
| `PORT` | API server listen port | `4000` |
| `NODE_ENV` | Application environment mode | `production` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://hotel_user:secret@postgres:5432/hoteljoy_db` |
| `JWT_SECRET` | Cryptographic key for session tokens | Strong 64-char random hex string |
| `OTA_CREDENTIAL_KEY` | AES-256 key for encrypting channel keys | Strong 32-byte (64-char hex) string |
| `PUBLIC_URL` | Canonical domain for booking engine | `https://booking.yourhotel.com` |
| `ADMIN_URL` | Canonical domain for admin PMS | `https://pms.yourhotel.com` |

---

## 4. Automated Database Backup & Disaster Recovery

### 4.1 Daily Backup Script (`backup.sh`)
```bash
#!/bin/bash
set -euo pipefail
BACKUP_DIR="/var/backups/hoteljoy"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
FILENAME="$BACKUP_DIR/hoteljoy_backup_$TIMESTAMP.sql.gz"

mkdir -p "$BACKUP_DIR"
docker compose -f infra/docker/docker-compose.yml exec -T postgres pg_dump -U hotel_user hoteljoy_db | gzip > "$FILENAME"

# Retain last 30 days of backups
find "$BACKUP_DIR" -type f -name "*.sql.gz" -mtime +30 -delete
echo "Backup completed successfully: $FILENAME"
```

### 4.2 Disaster Recovery / Restore Procedure
```bash
# 1. Unpack and restore to active database
gunzip -c /var/backups/hoteljoy/hoteljoy_backup_20261118_020000.sql.gz | \
  docker compose -f infra/docker/docker-compose.yml exec -T postgres psql -U hotel_user -d hoteljoy_db
```

---

## 5. Health Check & Observability Endpoints

- **Liveness Probe**: `GET /api/health`
  - Returns `200 OK` with JSON `{ "status": "healthy", "uptime": 3600 }`.
- **Readiness Probe**: `GET /api/ready`
  - Verifies PostgreSQL connectivity and channel queue processor readiness.
  - Returns `200 OK` if all dependencies are responsive, or `503 Service Unavailable` if the database is unreachable.
