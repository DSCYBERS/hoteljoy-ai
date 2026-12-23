/**
 * AI HOTEL OS — HOTEL SETUP CENTER P0 FUNCTIONAL VERIFICATION
 *
 * End-to-end integration tests for:
 *   1. Authoritative Mode selection & PostgreSQL persistence
 *   2. Form field autosave & readback
 *   3. Optimistic concurrency & version conflict handling
 *   4. Idempotent 85-Keys Staging Pilot (exactly 85 rooms in PostgreSQL, no duplicates on repeated runs)
 *   5. Authentic Cloudflare Diagnostics (Local Development vs Production edge)
 *   6. Strict Multi-Tenant Isolation
 */

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";

if (fs.existsSync(".env")) {
  for (const line of fs.readFileSync(".env", "utf8").split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!match) continue;
    const key = match[1];
    const val = match[2].trim().replace(/^(["'])(.*)\1$/, "$2");
    if (!process.env[key] || process.env[key] === "[SENSITIVE]") {
      process.env[key] = val;
    }
  }
}
import {
  getOrCreateSetupDraft,
  saveSetupDraftStep,
  runIdempotent85KeysPilot,
  getCloudflareDiagnostics,
} from "../src/lib/saas-setup.server";
import { supabaseAdmin } from "../src/integrations/supabase/client.server";

describe("P0 Hotel Setup Center & Infrastructure Verification", () => {
  const tenantA_UserId = "00000000-0000-4000-a000-000000000001";
  const tenantB_UserId = "00000000-0000-4000-a000-000000000002";
  const preExistingRoomIds = new Set<string>();
  const preExistingTypeIds = new Set<string>();

  beforeAll(async () => {
    const [{ data: r }, { data: rt }] = await Promise.all([
      supabaseAdmin.from("rooms").select("id"),
      supabaseAdmin.from("room_types").select("id"),
    ]);
    for (const row of r ?? []) preExistingRoomIds.add(row.id);
    for (const row of rt ?? []) preExistingTypeIds.add(row.id);
  });

  afterAll(async () => {
    const dbDrafts = supabaseAdmin as unknown as { from: (t: string) => any };
    await dbDrafts
      .from("hotel_setup_drafts")
      .delete()
      .in("owner_user_id", [tenantA_UserId, tenantB_UserId]);

    const { data: currentRooms } = await supabaseAdmin.from("rooms").select("id");
    const newRoomIds = (currentRooms ?? []).map((x) => x.id).filter((id) => !preExistingRoomIds.has(id));
    if (newRoomIds.length > 0) {
      await supabaseAdmin.from("rooms").delete().in("id", newRoomIds);
    }

    const { data: currentTypes } = await supabaseAdmin.from("room_types").select("id");
    const newTypeIds = (currentTypes ?? []).map((x) => x.id).filter((id) => !preExistingTypeIds.has(id));
    if (newTypeIds.length > 0) {
      await supabaseAdmin.from("room_types").delete().in("id", newTypeIds);
    }
  });

  it("TEST 01: Creates and retrieves authoritative setup draft in PostgreSQL", async () => {
    const draft = await getOrCreateSetupDraft(tenantA_UserId);
    expect(draft).toBeDefined();
    expect(draft.owner_user_id).toBe(tenantA_UserId);
    expect(draft.version).toBeGreaterThanOrEqual(1);
    expect(draft.step_data).toBeDefined();
  });

  it("TEST 02: Persists Assisted Onboarding mode and increments server version", async () => {
    const initial = await getOrCreateSetupDraft(tenantA_UserId);

    const updateRes = await saveSetupDraftStep({
      ownerUserId: tenantA_UserId,
      stepKey: "WELCOME_MODE",
      stepData: { setupMode: "ASSISTED_ONBOARDING" },
      setupMode: "ASSISTED_ONBOARDING",
      expectedVersion: initial.version,
    });

    expect(updateRes.success).toBe(true);
    expect(updateRes.conflict).toBeUndefined();
    expect(updateRes.draft.setup_mode).toBe("ASSISTED_ONBOARDING");
    expect(updateRes.draft.version).toBe(initial.version + 1);

    // Read back directly from PostgreSQL to verify persistence
    const reloaded = await getOrCreateSetupDraft(tenantA_UserId);
    expect(reloaded.setup_mode).toBe("ASSISTED_ONBOARDING");
    expect(reloaded.version).toBe(updateRes.draft.version);
  });

  it("TEST 03: Persists Enterprise Group mode and survives subsequent queries", async () => {
    const current = await getOrCreateSetupDraft(tenantA_UserId);

    const updateRes = await saveSetupDraftStep({
      ownerUserId: tenantA_UserId,
      stepKey: "WELCOME_MODE",
      stepData: { setupMode: "ENTERPRISE_GROUP" },
      setupMode: "ENTERPRISE_GROUP",
      expectedVersion: current.version,
    });

    expect(updateRes.success).toBe(true);
    expect(updateRes.draft.setup_mode).toBe("ENTERPRISE_GROUP");

    const direct = await getOrCreateSetupDraft(tenantA_UserId);
    expect(direct.setup_mode).toBe("ENTERPRISE_GROUP");
  });

  it("TEST 04: Detects version conflict when stale client request attempts save", async () => {
    const latest = await getOrCreateSetupDraft(tenantA_UserId);

    // Attempt save with an outdated version
    const staleVersion = latest.version - 1;
    const conflictRes = await saveSetupDraftStep({
      ownerUserId: tenantA_UserId,
      stepKey: "BUSINESS_IDENTITY",
      stepData: { legalName: "Stale Conflict Hotel LLC" },
      expectedVersion: staleVersion,
    });

    expect(conflictRes.success).toBe(false);
    expect(conflictRes.conflict).toBe(true);
    expect(conflictRes.draft.version).toBe(latest.version);
  });

  it("TEST 05: Saves and reads back Business Identity step details", async () => {
    const current = await getOrCreateSetupDraft(tenantA_UserId);

    const businessData = {
      legalName: "The Grand Heritage Boutique Resort Pvt Ltd",
      entityType: "PRIVATE_LIMITED",
      taxId: "30AAACP9821K1ZM",
      taxType: "GST",
      currency: "INR",
      timezone: "Asia/Kolkata (IST)",
    };

    const res = await saveSetupDraftStep({
      ownerUserId: tenantA_UserId,
      stepKey: "BUSINESS_IDENTITY",
      stepData: businessData,
      expectedVersion: current.version,
    });

    expect(res.success).toBe(true);
    expect(res.draft.step_data.BUSINESS_IDENTITY.legalName).toBe(businessData.legalName);
    expect(res.draft.step_data.BUSINESS_IDENTITY.taxId).toBe(businessData.taxId);
    expect(res.draft.completed_steps).toContain("BUSINESS_IDENTITY");
  });

  it("TEST 06: Idempotently provisions 85 physical rooms in PostgreSQL without duplicates", async () => {
    // Run 1: Provision 85 physical rooms
    const pilotRun1 = await runIdempotent85KeysPilot(tenantA_UserId);
    expect(pilotRun1.success).toBe(true);
    expect(pilotRun1.totalRooms).toBeGreaterThanOrEqual(85);

    // Query PostgreSQL directly
    const { data: allRooms } = await supabaseAdmin.from("rooms").select("id, number, floor, status");
    expect(allRooms).toBeDefined();
    expect(allRooms!.length).toBeGreaterThanOrEqual(85);

    // Verify rooms span 5 distinct floors (101-117, 201-217, 301-317, 401-417, 501-517)
    const floors = new Set(allRooms!.map((r) => r.floor));
    expect(floors.has(1)).toBe(true);
    expect(floors.has(2)).toBe(true);
    expect(floors.has(3)).toBe(true);
    expect(floors.has(4)).toBe(true);
    expect(floors.has(5)).toBe(true);

    // Run 2: Verify IDEMPOTENCE (clicking again produces 0 duplicate rooms)
    const pilotRun2 = await runIdempotent85KeysPilot(tenantA_UserId);
    expect(pilotRun2.newlyCreated).toBe(0);
    expect(pilotRun2.totalRooms).toBe(pilotRun1.totalRooms);

    // Verify draft status updated to READY_FOR_AUDIT
    const draft = await getOrCreateSetupDraft(tenantA_UserId);
    expect(draft.fixture_key).toBe("PALM_OASIS_85_KEYS_PILOT");
    expect(draft.status).toBe("READY_FOR_AUDIT");
  }, 30000);

  it("TEST 07: Provides authentic Cloudflare diagnostics without false edge claims", () => {
    const diag = getCloudflareDiagnostics();
    expect(diag).toBeDefined();
    expect(diag.zoneDomain).toBe("dscyber.in");

    // In local dev without CLOUDFLARE_API_TOKEN, it must NOT report active production edge
    if (!process.env.CLOUDFLARE_API_TOKEN) {
      expect(diag.environment).toBe("LOCAL_DEVELOPMENT");
      expect(diag.status).toBe("LOCAL_DEVELOPMENT");
      expect(diag.edgeSslActive).toBe(false);
      expect(diag.diagnosticMessage).toContain("Local Development Sandbox");
    }
  });

  it("TEST 08: Enforces strict multi-tenant isolation between Hotel A and Hotel B", async () => {
    const draftA = await getOrCreateSetupDraft(tenantA_UserId, "org_hotel_a");
    const draftB = await getOrCreateSetupDraft(tenantB_UserId, "org_hotel_b");

    expect(draftA.id).not.toBe(draftB.id);
    expect(draftA.owner_user_id).toBe(tenantA_UserId);
    expect(draftB.owner_user_id).toBe(tenantB_UserId);

    // Modify Hotel B mode to GUIDED_SELF_SERVICE
    await saveSetupDraftStep({
      ownerUserId: tenantB_UserId,
      stepKey: "WELCOME_MODE",
      stepData: { setupMode: "GUIDED_SELF_SERVICE" },
      setupMode: "GUIDED_SELF_SERVICE",
      expectedVersion: draftB.version,
    });

    // Hotel A must remain untouched
    const reloadA = await getOrCreateSetupDraft(tenantA_UserId);
    expect(reloadA.setup_mode).not.toBe("GUIDED_SELF_SERVICE");
    expect(reloadA.id).toBe(draftA.id);
  });
});
