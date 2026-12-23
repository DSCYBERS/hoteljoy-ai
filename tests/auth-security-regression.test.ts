import { describe, expect, it } from "vitest";
import { resolveVerifiedChatCaller } from "../src/lib/chat-auth.server";

function makeForgedJwt(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${header}.${body}.forged_signature`;
}

describe("Chat Auth Security Regression (P0 JWT forgery & demo isolation)", () => {
  it("rejects unsigned/forged JWT bearer token when cryptographic verification returns null", async () => {
    const forgedToken = makeForgedJwt({
      sub: "attacker-user-id",
      email: "attacker@example.com",
      role: "super_admin",
    });

    const req = new Request("https://example.com/api/chat", {
      method: "POST",
      headers: {
        authorization: `Bearer ${forgedToken}`,
      },
    });

    const result = await resolveVerifiedChatCaller(req, {
      getBetterAuthSession: async () => null,
      verifySupabaseJwt: async () => null,
    });

    expect(result).toEqual({
      ok: false,
      status: 401,
      message: "Unauthorized",
    });
  });

  it("rejects forged sb_access_token cookie without valid cryptographic verification", async () => {
    const forgedToken = makeForgedJwt({ sub: "victim-admin", role: "super_admin" });
    const req = new Request("https://example.com/api/chat", {
      method: "POST",
      headers: {
        cookie: `sb_access_token=${encodeURIComponent(forgedToken)}`,
      },
    });

    const result = await resolveVerifiedChatCaller(req, {
      getBetterAuthSession: async () => null,
      verifySupabaseJwt: async () => null,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(401);
    }
  });

  it("blocks unauthenticated demo cookie access with 403", async () => {
    const req = new Request("https://example.com/api/chat", {
      method: "POST",
      headers: {
        cookie: "hotel_demo_mode=1",
      },
    });

    const result = await resolveVerifiedChatCaller(req, {
      getBetterAuthSession: async () => null,
      verifySupabaseJwt: async () => null,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(403);
    }
  });

  it("accepts cryptographically verified JWT claims", async () => {
    const req = new Request("https://example.com/api/chat", {
      method: "POST",
      headers: {
        authorization: "Bearer header.payload.sig",
      },
    });

    const result = await resolveVerifiedChatCaller(req, {
      getBetterAuthSession: async () => null,
      verifySupabaseJwt: async () => ({
        sub: "user_uuid_123",
        email: "gm@hotel.in",
        user_metadata: { role: "general_manager", name: "Priya" },
      }),
    });

    expect(result).toEqual({
      ok: true,
      caller: {
        userId: "user_uuid_123",
        email: "gm@hotel.in",
        name: "Priya",
        role: "general_manager",
      },
    });
  });
});
