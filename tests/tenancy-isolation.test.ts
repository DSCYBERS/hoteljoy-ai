import { describe, it, expect } from 'vitest';

interface RequestContext {
  userId: string;
  activePropertyId: string;
  role: string;
}

function authorizePropertyAccess(ctx: RequestContext, targetPropertyId: string): boolean {
  if (ctx.role === 'SUPER_ADMIN') {
    return true;
  }
  return ctx.activePropertyId === targetPropertyId;
}

describe('Multi-Tenant Property Authorization Guard', () => {
  it('allows access when user activePropertyId matches targetPropertyId', () => {
    const ctx: RequestContext = {
      userId: 'user-1',
      activePropertyId: 'prop-hotel-a',
      role: 'GENERAL_MANAGER',
    };
    expect(authorizePropertyAccess(ctx, 'prop-hotel-a')).toBe(true);
  });

  it('rejects access when user tries to read data for another property (Hotel B)', () => {
    const ctx: RequestContext = {
      userId: 'user-1',
      activePropertyId: 'prop-hotel-a',
      role: 'FRONT_DESK',
    };
    expect(authorizePropertyAccess(ctx, 'prop-hotel-b')).toBe(false);
  });

  it('permits Super Admin to access any property context', () => {
    const ctx: RequestContext = {
      userId: 'super-admin-1',
      activePropertyId: 'platform-root',
      role: 'SUPER_ADMIN',
    };
    expect(authorizePropertyAccess(ctx, 'prop-hotel-b')).toBe(true);
  });
});
