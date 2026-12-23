import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  decryptBufferEnvelope,
  encryptBufferEnvelope,
  sha256Hex,
} from "../src/lib/serverless/crypto-env.server";
import {
  FEATURE_PAGES,
  PROPERTY_SOLUTIONS,
  SEVEN_PILLARS,
  getFeatureBySlug,
} from "../src/lib/marketing/feature-registry";

describe("Serverless security, backup integrity, Clerk removal & showcase registry", () => {
  it("encrypts and decrypts backup envelopes with AES-256-GCM and rejects tampering", () => {
    const samplePayload = Buffer.from(
      JSON.stringify({ rooms: [{ number: "304" }], tableCount: 1 }),
      "utf8",
    );
    const checksum = sha256Hex(samplePayload);
    const envelope = encryptBufferEnvelope(samplePayload, "weekly-backup");

    const decrypted = decryptBufferEnvelope(envelope, "weekly-backup");
    expect(sha256Hex(decrypted)).toBe(checksum);
    expect(decrypted.toString("utf8")).toContain("304");

    // Tampering with GCM ciphertext must throw
    const parsed = JSON.parse(envelope);
    parsed.data = Buffer.from("tampered-payload").toString("base64");
    expect(() => decryptBufferEnvelope(JSON.stringify(parsed), "weekly-backup")).toThrow();
  });

  it("removes Clerk imports from root layout, auth route, and unified auth", () => {
    const rootDir = process.cwd();
    const filesToCheck = [
      "package.json",
      "vercel.json",
      "public/_headers",
      "src/routes/__root.tsx",
      "src/routes/auth.tsx",
      "src/lib/unified-auth.tsx",
      "src/integrations/supabase/auth-middleware.ts",
    ];
    for (const rel of filesToCheck) {
      const content = fs.readFileSync(path.join(rootDir, rel), "utf8");
      expect(content).not.toMatch(/@clerk\/clerk-react/i);
      expect(content).not.toMatch(/ClerkProvider/i);
      expect(content).not.toMatch(/clerk\.accounts\.dev/i);
      expect(content).not.toMatch(/isClerkToken/i);
    }
  });

  it("contains 8 complete feature specs, 7 architectural pillars, and 6 solutions", () => {
    expect(FEATURE_PAGES).toHaveLength(8);
    expect(SEVEN_PILLARS).toHaveLength(7);
    expect(PROPERTY_SOLUTIONS).toHaveLength(6);

    for (const feat of FEATURE_PAGES) {
      expect(getFeatureBySlug(feat.slug)?.name).toBe(feat.name);
      expect(feat.workflowSteps.length).toBeGreaterThanOrEqual(3);
      expect(feat.securitySafeguards.length).toBeGreaterThanOrEqual(2);
      for (const rel of feat.relatedSlugs) {
        expect(getFeatureBySlug(rel)).toBeDefined();
      }
    }
  });

  it("exposes SEO sitemap.xml and robots.txt disallowing private room sessions and admin routes", () => {
    const rootDir = process.cwd();
    const sitemap = fs.readFileSync(path.join(rootDir, "public/sitemap.xml"), "utf8");
    const robots = fs.readFileSync(path.join(rootDir, "public/robots.txt"), "utf8");

    expect(sitemap).toContain("https://aihotelos.dscyber.in/sandbox");
    expect(sitemap).toContain("https://aihotelos.dscyber.in/features/smart-room-qr");
    expect(sitemap).not.toContain("/r/");
    expect(robots).toContain("Disallow: /r/");
    expect(robots).toContain("Disallow: /dashboard/");
    expect(robots).toContain("Disallow: /auth");
  });
});
