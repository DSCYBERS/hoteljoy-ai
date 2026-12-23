import { mkdir, readdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { Pool } from "@neondatabase/serverless";
import { createClient } from "@supabase/supabase-js";
import { normalizeSupabaseUrl } from "@/integrations/supabase/url";
import { runServerlessAutoBootstrap } from "./auto-bootstrap.server";
import { decryptBufferEnvelope, encryptBufferEnvelope, sha256Hex } from "./crypto-env.server";

export type BackupTriggerType = "weekly_cron" | "manual" | "build" | "pre_migration";

export interface BackupSummaryRecord {
  id: string;
  backup_name: string;
  trigger_type: BackupTriggerType;
  status: "completed" | "failed" | "verified";
  format: string;
  encrypted: boolean;
  checksum_sha256: string;
  uncompressed_bytes: number;
  compressed_bytes: number;
  table_counts: Record<string, number>;
  initiated_by: string | null;
  file_path: string | null;
  created_at: string;
  verified_at: string | null;
}

const MAX_RETAINED_AUTO_BACKUPS = 12; // ~12 weeks retention

const SUPABASE_BACKUP_TABLES = [
  "profiles",
  "user_roles",
  "departments",
  "permissions",
  "role_permissions",
  "hotel_settings",
  "hotel_setup_drafts",
  "hotel_domain_verifications",
  "room_types",
  "rooms",
  "guests",
  "reservations",
  "service_catalog",
  "folio_charges",
  "payments",
  "invoices",
  "invoice_lines",
  "housekeeping_tasks",
  "maintenance_tickets",
  "ota_providers",
  "ota_connections",
  "market_settings",
  "market_events",
  "loyalty_program",
  "payment_gateway_credentials",
] as const;

const REDACTED_COLUMNS = new Set([
  "token",
  "token_hash",
  "password",
  "accessToken",
  "refreshToken",
  "idToken",
  "secret",
  "backupCodes",
]);

function sanitizeRows(rows: Record<string, unknown>[]): Record<string, unknown>[] {
  return rows.map((row) => {
    const clean: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(row)) {
      if (REDACTED_COLUMNS.has(key)) {
        clean[key] = val ? "[REDACTED_CREDENTIAL]" : null;
      } else {
        clean[key] = val;
      }
    }
    return clean;
  });
}

async function collectNeonSnapshot(pool: Pool): Promise<{
  tables: Record<string, Record<string, unknown>[]>;
  counts: Record<string, number>;
}> {
  const tableListRes = await pool.query<{ table_name: string }>(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'public'
       AND table_type = 'BASE TABLE'
       AND table_name NOT IN ('system_backups', 'login_rate_limits')
     ORDER BY table_name ASC`,
  );

  const tables: Record<string, Record<string, unknown>[]> = {};
  const counts: Record<string, number> = {};

  for (const row of tableListRes.rows) {
    const safeName = row.table_name.replace(/[^a-zA-Z0-9_]/g, "");
    if (!safeName) continue;
    const dataRes = await pool.query(`SELECT * FROM public."${safeName}" LIMIT 25000`);
    tables[`neon.${safeName}`] = sanitizeRows(dataRes.rows);
    counts[`neon.${safeName}`] = dataRes.rows.length;
  }
  return { tables, counts };
}

async function collectSupabaseSnapshot(): Promise<{
  tables: Record<string, Record<string, unknown>[]>;
  counts: Record<string, number>;
}> {
  const url = normalizeSupabaseUrl(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);
  const key =
    process.env.SUPABASE_SECRET_KEY?.trim() || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !key) {
    return { tables: {}, counts: {} };
  }

  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const tables: Record<string, Record<string, unknown>[]> = {};
  const counts: Record<string, number> = {};

  for (const tableName of SUPABASE_BACKUP_TABLES) {
    const { data, error } = await client.from(tableName).select("*").limit(10000);
    if (error || !Array.isArray(data)) continue;
    tables[`supabase.${tableName}`] = sanitizeRows(data as Record<string, unknown>[]);
    counts[`supabase.${tableName}`] = data.length;
  }
  return { tables, counts };
}

async function writeLocalBackupFileIfWritable(
  backupName: string,
  payloadEnvelope: string,
  checksumSha256: string,
): Promise<string | null> {
  if (process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.VERCEL_REGION) {
    return null;
  }
  try {
    const dir = path.join(process.cwd(), "backups");
    await mkdir(dir, { recursive: true });
    const filePath = path.join(dir, `${backupName}.json.enc`);
    const checksumPath = path.join(dir, `${backupName}.sha256`);
    await writeFile(filePath, payloadEnvelope, "utf8");
    await writeFile(checksumPath, `${checksumSha256}  ${backupName}.json.enc\n`, "utf8");

    // Prune older automatic local files beyond MAX_RETAINED_AUTO_BACKUPS
    const files = (await readdir(dir)).filter((f) => f.endsWith(".json.enc")).sort();
    if (files.length > MAX_RETAINED_AUTO_BACKUPS) {
      const toRemove = files.slice(0, files.length - MAX_RETAINED_AUTO_BACKUPS);
      for (const oldFile of toRemove) {
        await unlink(path.join(dir, oldFile)).catch(() => {});
        await unlink(path.join(dir, oldFile.replace(/\.json\.enc$/, ".sha256"))).catch(() => {});
      }
    }
    return `backups/${backupName}.json.enc`;
  } catch {
    return null;
  }
}

export async function createEncryptedDatabaseBackup(params: {
  trigger: BackupTriggerType;
  initiatedBy?: string;
}): Promise<BackupSummaryRecord> {
  await runServerlessAutoBootstrap();

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required to create a serverless database backup.");
  }

  const pool = new Pool({ connectionString: databaseUrl, max: 3 });
  try {
    const [neonData, supabaseData] = await Promise.all([
      collectNeonSnapshot(pool),
      collectSupabaseSnapshot(),
    ]);

    const createdAt = new Date().toISOString();
    const stamp = createdAt.replace(/[:.]/g, "-");
    const backupName = `ai-hotel-os-backup-${stamp}`;

    const snapshot = {
      schemaVersion: "2026.12.13-backup-v1",
      product: "AI Hotel OS",
      trigger: params.trigger,
      createdAt,
      tableCounts: { ...neonData.counts, ...supabaseData.counts },
      tables: { ...neonData.tables, ...supabaseData.tables },
    };

    const jsonBuffer = Buffer.from(JSON.stringify(snapshot), "utf8");
    const gzipped = gzipSync(jsonBuffer, { level: 6 });
    const checksumSha256 = sha256Hex(gzipped);
    const encryptedEnvelope = encryptBufferEnvelope(gzipped, "weekly-backup");

    const filePath = await writeLocalBackupFileIfWritable(backupName, encryptedEnvelope, checksumSha256);

    const insertRes = await pool.query<BackupSummaryRecord>(
      `INSERT INTO public.system_backups (
         backup_name, trigger_type, status, format, encrypted,
         checksum_sha256, uncompressed_bytes, compressed_bytes,
         table_counts, payload_envelope, initiated_by, file_path
       )
       VALUES ($1, $2, 'completed', 'gzip-json-aes256gcm', true, $3, $4, $5, $6::jsonb, $7, $8, $9)
       RETURNING id, backup_name, trigger_type, status, format, encrypted,
                 checksum_sha256, uncompressed_bytes, compressed_bytes,
                 table_counts, initiated_by, file_path, created_at, verified_at`,
      [
        backupName,
        params.trigger,
        checksumSha256,
        jsonBuffer.length,
        gzipped.length,
        JSON.stringify(snapshot.tableCounts),
        encryptedEnvelope,
        params.initiatedBy || params.trigger,
        filePath,
      ],
    );

    // Retention cleanup: retain latest MAX_RETAINED_AUTO_BACKUPS weekly_cron rows
    await pool.query(
      `DELETE FROM public.system_backups
       WHERE trigger_type = 'weekly_cron'
         AND id NOT IN (
           SELECT id FROM public.system_backups
           WHERE trigger_type = 'weekly_cron'
           ORDER BY created_at DESC
           LIMIT $1
         )`,
      [MAX_RETAINED_AUTO_BACKUPS],
    );

    return insertRes.rows[0];
  } finally {
    await pool.end().catch(() => {});
  }
}

export async function listSystemBackups(limit = 20): Promise<BackupSummaryRecord[]> {
  await runServerlessAutoBootstrap();
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) return [];
  const pool = new Pool({ connectionString: databaseUrl, max: 2 });
  try {
    const res = await pool.query<BackupSummaryRecord>(
      `SELECT id, backup_name, trigger_type, status, format, encrypted,
              checksum_sha256, uncompressed_bytes, compressed_bytes,
              table_counts, initiated_by, file_path, created_at, verified_at
       FROM public.system_backups
       ORDER BY created_at DESC
       LIMIT $1`,
      [Math.min(50, Math.max(1, limit))],
    );
    return res.rows;
  } finally {
    await pool.end().catch(() => {});
  }
}

export async function verifySystemBackup(backupId: string): Promise<{
  verified: boolean;
  backupName: string;
  checksumSha256: string;
  tableCount: number;
  verifiedAt: string;
}> {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) throw new Error("DATABASE_URL is required.");
  const pool = new Pool({ connectionString: databaseUrl, max: 2 });
  try {
    const res = await pool.query<{
      id: string;
      backup_name: string;
      checksum_sha256: string;
      payload_envelope: string;
    }>(
      `SELECT id, backup_name, checksum_sha256, payload_envelope
       FROM public.system_backups
       WHERE id = $1::uuid LIMIT 1`,
      [backupId],
    );
    const row = res.rows[0];
    if (!row) throw new Error("Backup record not found.");

    const decryptedGzip = decryptBufferEnvelope(row.payload_envelope, "weekly-backup");
    const actualChecksum = sha256Hex(decryptedGzip);
    if (actualChecksum !== row.checksum_sha256) {
      throw new Error("Backup checksum mismatch — integrity check failed.");
    }
    const parsedJson = JSON.parse(gunzipSync(decryptedGzip).toString("utf8")) as {
      tables?: Record<string, unknown[]>;
    };
    const verifiedAt = new Date().toISOString();

    await pool.query(
      `UPDATE public.system_backups SET status = 'verified', verified_at = $2 WHERE id = $1::uuid`,
      [backupId, verifiedAt],
    );

    return {
      verified: true,
      backupName: row.backup_name,
      checksumSha256: actualChecksum,
      tableCount: Object.keys(parsedJson.tables || {}).length,
      verifiedAt,
    };
  } finally {
    await pool.end().catch(() => {});
  }
}

export async function exportEncryptedBackupDownload(backupId: string): Promise<{
  filename: string;
  contentType: string;
  body: string;
  checksumSha256: string;
}> {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) throw new Error("DATABASE_URL is required.");
  const pool = new Pool({ connectionString: databaseUrl, max: 2 });
  try {
    const res = await pool.query<{
      backup_name: string;
      checksum_sha256: string;
      payload_envelope: string;
    }>(
      `SELECT backup_name, checksum_sha256, payload_envelope
       FROM public.system_backups
       WHERE id = $1::uuid LIMIT 1`,
      [backupId],
    );
    const row = res.rows[0];
    if (!row) throw new Error("Backup record not found.");
    return {
      filename: `${row.backup_name}.json.enc`,
      contentType: "application/json; charset=utf-8",
      body: row.payload_envelope,
      checksumSha256: row.checksum_sha256,
    };
  } finally {
    await pool.end().catch(() => {});
  }
}
