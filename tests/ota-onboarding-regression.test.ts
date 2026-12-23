import { afterAll, describe, expect, it } from "vitest";
import fs from "node:fs";
import { neon } from "@neondatabase/serverless";
import { DEFAULT_OTA_PROVIDERS, isValidUuid } from "../src/lib/ota/catalog";
import {
  OTA_LIFECYCLE_STATES,
  assertActivationReady,
  assertOtaAuthorized,
  createConnectionInNeon,
  getConnectionFromNeon,
  listProvidersFromNeon,
  validateCreateConnectionInput,
} from "../src/lib/ota/onboarding.server";

if (fs.existsSync(".env")) {
  for (const line of fs.readFileSync(".env", "utf8").split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].trim().replace(/^(["'])(.*)\1$/, "$2");
  }
}

const sql = neon(process.env.DATABASE_URL!);
const TENANT_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1";
const TENANT_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2";
const BOOKING_UUID = "11111111-1111-4111-8111-111111111101";
const DISABLED_SLUG = `test-disabled-${Date.now()}`;
const DISABLED_UUID = "99999999-9999-4999-8999-999999999999";

afterAll(async () => {
  await sql`DELETE FROM public.ota_connections WHERE created_by IN (${TENANT_A}::uuid, ${TENANT_B}::uuid)`;
  await sql`DELETE FROM public.ota_providers WHERE id = ${DISABLED_UUID}::uuid`;
});

describe("OTA Channel Onboarding & Provider Registry Regression", () => {
  it("1. All fallback providers use valid RFC 4122 UUIDs", () => {
    for (const p of DEFAULT_OTA_PROVIDERS) {
      expect(isValidUuid(p.id)).toBe(true);
    }
  });

  it("2. Database provider registry contains Booking.com with valid UUID", async () => {
    const providers = await listProvidersFromNeon(sql);
    const booking = providers.find((p: any) => p.slug === "booking-com");
    expect(booking).toBeTruthy();
    expect(booking!.id).toBe(BOOKING_UUID);
    expect(isValidUuid(booking!.id)).toBe(true);
  });

  it("3. Rejects invalid UUID, legacy non-RFC UUID, slug, and missing provider", () => {
    expect(() => validateCreateConnectionInput({ provider_id: "", label: "Test" })).toThrow(/select an OTA provider/i);
    expect(() => validateCreateConnectionInput({ provider_id: "booking-com", label: "Test" })).toThrow(/invalid/i);
    expect(() =>
      validateCreateConnectionInput({ provider_id: "00000000-0000-0000-0000-000000000001", label: "Test" }),
    ).toThrow(/invalid/i);
    expect(() => validateCreateConnectionInput({ provider_id: "not-a-uuid", label: "Test" })).toThrow(/invalid/i);
  });

  it("4. Rejects unknown provider UUID", async () => {
    await expect(
      createConnectionInNeon({
        sqlClient: sql,
        userId: TENANT_A,
        userRole: "hotel_owner",
        provider_id: "22222222-2222-4222-8222-222222222999",
        label: "Unknown OTA",
      }),
    ).rejects.toThrow(/not found/i);
  });

  it("5. Rejects disabled provider", async () => {
    await sql`
      INSERT INTO public.ota_providers (id, slug, name, is_live)
      VALUES (${DISABLED_UUID}::uuid, ${DISABLED_SLUG}, 'Disabled OTA', false)
      ON CONFLICT (id) DO UPDATE SET is_live = false
    `;
    await expect(
      createConnectionInNeon({
        sqlClient: sql,
        userId: TENANT_A,
        userRole: "hotel_owner",
        provider_id: DISABLED_UUID,
        label: "Disabled Test",
      }),
    ).rejects.toThrow(/disabled/i);
  });

  it("6. Rejects unauthorized demo or low-privilege roles", () => {
    expect(() => assertOtaAuthorized("demo_viewer")).toThrow(/Unauthorized/i);
    expect(() => assertOtaAuthorized("housekeeping")).toThrow(/Forbidden/i);
    expect(() => assertOtaAuthorized("super_admin")).not.toThrow();
    expect(() => assertOtaAuthorized("hotel_owner")).not.toThrow();
  });

  it("7. Creates Booking.com connection in awaiting_partner_approval, supports idempotency, multiple connections, and resume", async () => {
    const idem = `idem-${Date.now()}`;
    const c1 = await createConnectionInNeon({
      sqlClient: sql,
      userId: TENANT_A,
      userRole: "hotel_owner",
      provider_id: BOOKING_UUID,
      label: "Booking.com — Main Wing",
      idempotency_key: idem,
    });
    expect(c1.provider_id).toBe(BOOKING_UUID);
    expect(c1.status).toBe("awaiting_partner_approval");
    expect(c1.wizard_step).toBe("auth");

    // Duplicate submission with same idempotency_key returns same ID
    const c1Dup = await createConnectionInNeon({
      sqlClient: sql,
      userId: TENANT_A,
      userRole: "hotel_owner",
      provider_id: BOOKING_UUID,
      label: "Booking.com — Main Wing",
      idempotency_key: idem,
    });
    expect(c1Dup.id).toBe(c1.id);

    // Multiple legitimate connections per provider
    const c2 = await createConnectionInNeon({
      sqlClient: sql,
      userId: TENANT_A,
      userRole: "hotel_owner",
      provider_id: BOOKING_UUID,
      label: "Booking.com — Villa Annex",
      idempotency_key: `${idem}-2`,
    });
    expect(c2.id).not.toBe(c1.id);

    // Resume interrupted onboarding
    const resumed = await getConnectionFromNeon({
      sqlClient: sql,
      connectionId: c1.id,
      userId: TENANT_A,
      isAdmin: false,
    });
    expect(resumed.connection.label).toBe("Booking.com — Main Wing");
    expect(resumed.connection.ota_providers.slug).toBe("booking-com");

    // Cross-tenant isolation check
    await expect(
      getConnectionFromNeon({
        sqlClient: sql,
        connectionId: c1.id,
        userId: TENANT_B,
        isAdmin: false,
      }),
    ).rejects.toThrow(/not found or you do not have access/i);
  });

  it("8. Blocks unauthorized activation without credentials, property, or mappings, and supports all lifecycle states", () => {
    expect(OTA_LIFECYCLE_STATES).toContain("awaiting_partner_approval");
    expect(OTA_LIFECYCLE_STATES).toContain("ready_for_activation");
    expect(OTA_LIFECYCLE_STATES).toContain("active");

    expect(() =>
      assertActivationReady({
        connection: { credential_hint: null, external_property_id: null },
        provider: { auth_method: "basic", requires_partner_approval: true, capabilities: { push_inventory: true } },
        roomMappingsCount: 0,
        ratePlanMappingsCount: 0,
      }),
    ).toThrow(/credentials/i);

    expect(() =>
      assertActivationReady({
        connection: { credential_hint: "user***", external_property_id: "" },
        provider: { auth_method: "basic", requires_partner_approval: true, capabilities: { push_inventory: true } },
        roomMappingsCount: 0,
        ratePlanMappingsCount: 0,
      }),
    ).toThrow(/external property ID/i);

    expect(() =>
      assertActivationReady({
        connection: { credential_hint: "user***", external_property_id: "12345" },
        provider: { auth_method: "basic", requires_partner_approval: true, capabilities: { push_inventory: true, push_rates: true } },
        roomMappingsCount: 1,
        ratePlanMappingsCount: 0,
      }),
    ).toThrow(/rate plan/i);

    expect(() =>
      assertActivationReady({
        connection: { credential_hint: "user***", external_property_id: "12345" },
        provider: { auth_method: "basic", requires_partner_approval: true, capabilities: { push_inventory: true, push_rates: true } },
        roomMappingsCount: 1,
        ratePlanMappingsCount: 1,
      }),
    ).not.toThrow();
  });
});
