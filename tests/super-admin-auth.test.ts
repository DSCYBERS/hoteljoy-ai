import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { ROLE_RANK, maxRoleRank } from "../src/lib/roles";

describe("production authentication security", () => {
  it("does not ship a browser-side administrator credential bypass", () => {
    const client = fs.readFileSync("src/integrations/supabase/client.ts", "utf8");
    expect(client).not.toContain("isSuperAdminCredentials");
    expect(client).not.toContain("SUPER_ADMIN_PASSWORD");
    expect(client).not.toContain("SUPER_ADMIN_SESSION");
  });

  it("does not accept a synthetic administrator JWT in middleware", () => {
    const middleware = fs.readFileSync("src/integrations/supabase/auth-middleware.ts", "utf8");
    expect(middleware).not.toContain("isSuperAdminToken");
    expect(middleware).not.toContain("SUPER_ADMIN_USER_ID");
    expect(middleware).toContain("supabase.auth.getClaims(token)");
  });

  it("requires bootstrap credentials from the server environment", () => {
    const provisioner = fs.readFileSync("scripts/provision-super-admin.ts", "utf8");
    expect(provisioner).toContain("SUPER_ADMIN_BOOTSTRAP_PASSWORD");
    expect(provisioner).not.toMatch(/const password\s*=\s*["'][^"']+["']/);
  });

  it("retains database-backed super-admin role precedence", () => {
    expect(ROLE_RANK.super_admin).toBe(100);
    expect(maxRoleRank(["hotel_owner", "super_admin"])).toBe(100);
  });

  it("enforces a server-verified challenge before password authentication", () => {
    const authRoute = fs.readFileSync("src/routes/auth.tsx", "utf8");
    const verifier = fs.readFileSync("src/lib/auth-security.functions.ts", "utf8");
    expect(authRoute).toContain("await verifyChallenge");
    expect(verifier).toContain("verifyTurnstileToken");
    expect(verifier).toContain('process.env.NODE_ENV !== "production"');
  });
});
