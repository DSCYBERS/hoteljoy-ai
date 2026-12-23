import { describe, it, expect } from 'vitest';
import { cloudflareEdgeSecurity } from '../src/lib/cloudflare-edge-security.server';

describe('Cloudflare Edge Security Service', () => {
  it('001: Does not manufacture a verified edge security posture', () => {
    const posture = cloudflareEdgeSecurity.getSecurityPosture();
    expect(posture.zoneDomain).toBe(process.env.CLOUDFLARE_ZONE_DOMAIN || null);
    expect(posture.accountId).toBe(process.env.CLOUDFLARE_ACCOUNT_ID || null);
    expect(posture.turnstileConfigured).toBe(Boolean(process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY && process.env.CLOUDFLARE_TURNSTILE_SITEKEY));
    expect(posture.edgeControls.alwaysUseHttps).toBeNull();
    expect(posture.edgeControls.minimumTlsVersion).toBeNull();
    expect(posture.edgeControls.securityLevel).toBeNull();
    expect(posture.edgeControls.botFightMode).toBeNull();
  });

  it('002: Rejects empty or missing Turnstile tokens', async () => {
    const res = await cloudflareEdgeSecurity.verifyTurnstileToken('');
    expect(res.success).toBe(false);
    expect(res.errorCodes).toContain('missing-input-response');
  });

  it('003: Validates synthetic bypass tokens in local test environment', async () => {
    const res = await cloudflareEdgeSecurity.verifyTurnstileToken('TEST_BYPASS_TOKEN_VAL_OK');
    expect(res.success).toBe(true);
    expect(res.hostname).toBe('localhost');
  });

  it('004: Enforces distributed edge rate-limiting and throttling', () => {
    const key = 'test-ip-rate-limit-1';
    // Consume 3 allowed tokens
    const r1 = cloudflareEdgeSecurity.checkRateLimit(key, 3, 10);
    expect(r1.isAllowed).toBe(true);
    expect(r1.remaining).toBe(2);

    const r2 = cloudflareEdgeSecurity.checkRateLimit(key, 3, 10);
    expect(r2.isAllowed).toBe(true);
    expect(r2.remaining).toBe(1);

    const r3 = cloudflareEdgeSecurity.checkRateLimit(key, 3, 10);
    expect(r3.isAllowed).toBe(true);
    expect(r3.remaining).toBe(0);

    // 4th request exceeds limit
    const r4 = cloudflareEdgeSecurity.checkRateLimit(key, 3, 10);
    expect(r4.isAllowed).toBe(false);
    expect(r4.remaining).toBe(0);
    expect(r4.resetInSeconds).toBeGreaterThan(0);
  });
});
