import { neonSql } from "@/lib/neon-db.server";
import { isValidUuid } from "./catalog";

export const OTA_LIFECYCLE_STATES = [
  "draft",
  "awaiting_partner_approval",
  "pending_approval",
  "awaiting_credentials",
  "authentication_configured",
  "authentication_verified",
  "property_mapping_pending",
  "room_mapping_pending",
  "rate_mapping_pending",
  "tax_configuration_pending",
  "test_sync_pending",
  "ready_for_activation",
  "active",
  "connected",
  "degraded",
  "suspended",
  "paused",
  "disconnected",
  "failed",
  "error",
] as const;

export type OtaLifecycleState = (typeof OTA_LIFECYCLE_STATES)[number];

const AUTHORIZED_OTA_ROLES = new Set([
  "super_admin",
  "hotel_owner",
  "general_manager",
  "receptionist",
]);

export function assertOtaAuthorized(role?: string | null) {
  if (!role || role === "demo_viewer") {
    throw new Error("Unauthorized: Demo or unauthenticated users cannot modify OTA connections.");
  }
  if (!AUTHORIZED_OTA_ROLES.has(role)) {
    throw new Error("Forbidden: Your role does not have permission to manage OTA distribution.");
  }
}

export function validateCreateConnectionInput(raw: {
  provider_id?: unknown;
  label?: unknown;
  idempotency_key?: unknown;
}) {
  const providerId = typeof raw.provider_id === "string" ? raw.provider_id.trim() : "";
  if (!providerId) {
    throw new Error("Please select an OTA provider before continuing.");
  }
  if (!isValidUuid(providerId)) {
    throw new Error(
      "Selected provider identifier is invalid. Please choose a partner from the provider list.",
    );
  }
  const label = typeof raw.label === "string" ? raw.label.trim().replace(/\s+/g, " ") : "";
  if (!label || label.length > 120) {
    throw new Error("Please enter a connection label between 1 and 120 characters.");
  }
  const idempotencyKey =
    typeof raw.idempotency_key === "string" && raw.idempotency_key.trim()
      ? raw.idempotency_key.trim().slice(0, 128)
      : null;

  return { provider_id: providerId, label, idempotency_key: idempotencyKey };
}

export function assertActivationReady(params: {
  connection: any;
  provider: any;
  roomMappingsCount: number;
  ratePlanMappingsCount: number;
}) {
  const { connection, provider, roomMappingsCount, ratePlanMappingsCount } = params;
  const authMethod = provider?.auth_method ?? "api_key";

  if (authMethod !== "none" && authMethod !== "manual" && !connection?.credential_hint) {
    throw new Error(
      "Cannot activate channel: partner credentials must be configured and validated first.",
    );
  }
  if (
    (provider?.requires_partner_approval || provider?.requires_certification) &&
    authMethod !== "none" &&
    !connection?.credential_hint
  ) {
    throw new Error(
      "Cannot activate channel: awaiting partner approval and certified API credentials.",
    );
  }
  if (!connection?.external_property_id?.trim()) {
    throw new Error("Cannot activate channel: map the external property ID first.");
  }
  const caps = (provider?.capabilities ?? {}) as Record<string, boolean>;
  if (caps.push_inventory && roomMappingsCount < 1) {
    throw new Error("Cannot activate channel: map at least one room type before activating.");
  }
  if (caps.push_rates && ratePlanMappingsCount < 1) {
    throw new Error("Cannot activate channel: map at least one rate plan before activating.");
  }
}

export async function listProvidersFromNeon(sqlClient = neonSql) {
  const rows = await sqlClient`
    SELECT * FROM public.ota_providers
    WHERE is_live = true
    ORDER BY sort_order ASC, name ASC
  `;
  return rows;
}

export async function listConnectionsFromNeon(params: {
  sqlClient?: typeof neonSql;
  userId: string;
  isAdmin: boolean;
}) {
  const sql = params.sqlClient ?? neonSql;
  const rows = params.isAdmin
    ? await sql`
        SELECT c.*, row_to_json(p.*) AS ota_providers
        FROM public.ota_connections c
        JOIN public.ota_providers p ON p.id = c.provider_id
        ORDER BY c.created_at DESC
      `
    : await sql`
        SELECT c.*, row_to_json(p.*) AS ota_providers
        FROM public.ota_connections c
        JOIN public.ota_providers p ON p.id = c.provider_id
        WHERE c.created_by = ${params.userId}::uuid
        ORDER BY c.created_at DESC
      `;
  return rows.map((r: any) => {
    const { credentials_ciphertext: _secret, ...safe } = r;
    return safe;
  });
}

export async function createConnectionInNeon(params: {
  sqlClient?: typeof neonSql;
  userId: string;
  userRole?: string | null;
  provider_id: string;
  label: string;
  idempotency_key?: string | null;
}) {
  assertOtaAuthorized(params.userRole);
  const valid = validateCreateConnectionInput({
    provider_id: params.provider_id,
    label: params.label,
    idempotency_key: params.idempotency_key,
  });

  const sql = params.sqlClient ?? neonSql;

  // Verify provider exists and is enabled
  const providers = await sql`
    SELECT * FROM public.ota_providers
    WHERE id = ${valid.provider_id}::uuid
    LIMIT 1
  `;
  const provider = providers[0];
  if (!provider) {
    throw new Error("Selected OTA provider was not found in the provider registry.");
  }
  if (!provider.is_live) {
    throw new Error(`Provider "${provider.name}" is currently disabled.`);
  }

  // Idempotency check
  if (valid.idempotency_key) {
    const existing = await sql`
      SELECT * FROM public.ota_connections
      WHERE created_by = ${params.userId}::uuid
        AND idempotency_key = ${valid.idempotency_key}
      LIMIT 1
    `;
    if (existing[0]) {
      const { credentials_ciphertext: _s, ...safe } = existing[0] as any;
      return safe;
    }
  }

  const initialStatus =
    provider.requires_partner_approval || provider.requires_certification
      ? "awaiting_partner_approval"
      : provider.auth_method === "none"
        ? "property_mapping_pending"
        : "awaiting_credentials";

  const initialStep = provider.auth_method === "none" ? "property" : "auth";

  const inserted = await sql`
    INSERT INTO public.ota_connections (
      provider_id,
      label,
      status,
      commission_pct,
      wizard_step,
      idempotency_key,
      created_by
    ) VALUES (
      ${valid.provider_id}::uuid,
      ${valid.label},
      ${initialStatus},
      ${Number(provider.default_commission_pct ?? 15)},
      ${initialStep},
      ${valid.idempotency_key},
      ${params.userId}::uuid
    )
    RETURNING *
  `;
  const row = inserted[0] as any;

  await sql`
    INSERT INTO public.ota_sync_events (connection_id, kind, message, meta, actor_id)
    VALUES (
      ${row.id}::uuid,
      'connection.create',
      ${`Connection created for ${provider.name}`},
      ${JSON.stringify({ provider: provider.slug, label: valid.label, status: initialStatus })}::jsonb,
      ${params.userId}::uuid
    )
  `;

  const { credentials_ciphertext: _secret, ...safeRow } = row;
  return safeRow;
}

export async function getConnectionFromNeon(params: {
  sqlClient?: typeof neonSql;
  connectionId: string;
  userId: string;
  isAdmin: boolean;
}) {
  if (!isValidUuid(params.connectionId)) {
    throw new Error("Invalid connection identifier.");
  }
  const sql = params.sqlClient ?? neonSql;

  const conns = params.isAdmin
    ? await sql`
        SELECT c.*, row_to_json(p.*) AS ota_providers
        FROM public.ota_connections c
        JOIN public.ota_providers p ON p.id = c.provider_id
        WHERE c.id = ${params.connectionId}::uuid
        LIMIT 1
      `
    : await sql`
        SELECT c.*, row_to_json(p.*) AS ota_providers
        FROM public.ota_connections c
        JOIN public.ota_providers p ON p.id = c.provider_id
        WHERE c.id = ${params.connectionId}::uuid
          AND c.created_by = ${params.userId}::uuid
        LIMIT 1
      `;
  const conn = conns[0] as any;
  if (!conn) {
    throw new Error("Connection not found or you do not have access to it.");
  }

  const [roomMappings, ratePlanMappings, jobs, events, ledger] = await Promise.all([
    sql`SELECT * FROM public.ota_room_mappings WHERE connection_id = ${params.connectionId}::uuid ORDER BY external_room_code ASC`,
    sql`SELECT * FROM public.ota_rate_plan_mappings WHERE connection_id = ${params.connectionId}::uuid ORDER BY external_rate_plan_code ASC`,
    sql`SELECT * FROM public.ota_sync_jobs WHERE connection_id = ${params.connectionId}::uuid ORDER BY created_at DESC LIMIT 25`,
    sql`SELECT * FROM public.ota_sync_events WHERE connection_id = ${params.connectionId}::uuid ORDER BY created_at DESC LIMIT 40`,
    sql`SELECT * FROM public.ota_reservations WHERE connection_id = ${params.connectionId}::uuid ORDER BY created_at DESC LIMIT 25`,
  ]);

  const { credentials_ciphertext: _secret, ...safeConn } = conn;
  return {
    connection: safeConn,
    roomMappings,
    ratePlanMappings,
    jobs,
    events,
    ledger,
  };
}
