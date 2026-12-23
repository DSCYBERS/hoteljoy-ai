import { describe, expect, it } from "vitest";
import {
  assertStaffRole,
  resolveStaffDisplayName,
  resolveVerifiedRoles,
} from "../src/lib/staff-role-auth.server";

describe("Staff Role Resolution & RBAC Regression (Rooms QR / F&B KDS / Concierge Inbox)", () => {
  it("resolves database user_roles when authSession.user.role and context.roles are omitted", async () => {
    const mockSupabase = {
      from: (table: string) => ({
        select: () => ({
          eq: async () => {
            expect(table).toBe("user_roles");
            return { data: [{ role: "restaurant_staff" }], error: null };
          },
        }),
      }),
    };

    const roles = await resolveVerifiedRoles({
      supabase: mockSupabase,
      userId: "user-123",
      authSession: { user: { id: "user-123", email: "restaurant@dscyber.in" } },
      claims: { sub: "user-123", email: "restaurant@dscyber.in" },
    });

    expect(roles).toContain("restaurant_staff");
    await expect(
      assertStaffRole(
        { supabase: mockSupabase, userId: "user-123", claims: { email: "restaurant@dscyber.in" } },
        ["hotel_owner", "restaurant_staff"],
      ),
    ).resolves.toContain("restaurant_staff");
  });

  it("rejects unauthorized role with clear error", async () => {
    const mockSupabase = {
      from: () => ({
        select: () => ({
          eq: async () => ({ data: [{ role: "housekeeping" }], error: null }),
        }),
      }),
    };

    await expect(
      assertStaffRole(
        {
          supabase: mockSupabase,
          userId: "hk-1",
          claims: { user_metadata: { role: "housekeeping" } },
        },
        ["super_admin", "hotel_owner", "general_manager"],
        "Insufficient permissions for room QR operations.",
      ),
    ).rejects.toThrow("Insufficient permissions for room QR operations.");
  });

  it("allows super_admin via user_roles or admin@dscyber.in claim", async () => {
    const mockSupabase = {
      from: () => ({
        select: () => ({
          eq: async () => ({ data: [{ role: "super_admin" }], error: null }),
        }),
      }),
    };

    const roles = await assertStaffRole(
      {
        supabase: mockSupabase,
        userId: "sa-1",
        claims: { email: "admin@dscyber.in" },
      },
      ["restaurant_staff"],
    );
    expect(roles).toContain("super_admin");
  });

  it("resolves staff display name from claims metadata or email fallback", () => {
    expect(
      resolveStaffDisplayName({
        claims: { user_metadata: { name: "Front Desk Lead" }, email: "frontdesk@dscyber.in" },
      }),
    ).toBe("Front Desk Lead");

    expect(
      resolveStaffDisplayName({
        authSession: { user: { email: "owner@dscyber.in" } },
      }),
    ).toBe("owner@dscyber.in");
  });
});
