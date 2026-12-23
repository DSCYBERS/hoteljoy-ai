# Phase 5: Deployment, Infrastructure & Self-Hosting Guide

## 1. Target Infrastructure Stack
- **Web & API Framework**: Next.js / TanStack Start with React 19, TypeScript
- **Database**: PostgreSQL 16 with Row-Level Security (RLS)
- **Background Workers**: Node.js / TypeScript durable outbox worker
- **Reverse Proxy**: Caddy / Nginx with automated ACME TLS certificates
- **Storage**: MinIO / S3-compatible object storage for property images and guest documents
- **Containerization**: Docker Compose / Kubernetes Helm charts

## 2. Zero Vendor Lock-in Principle
- Self-hostable on bare-metal, VPS (Hetzner, OVH, DigitalOcean), or cloud (AWS, GCP, Azure).
- Zero mandatory paid subscriptions to third-party channel managers or SaaS PMS vendors.
