import { betterAuth } from "better-auth";
import { Pool } from "@neondatabase/serverless";
import { admin, organization, twoFactor } from "better-auth/plugins";
import { adminAc, defaultAc, userAc } from "better-auth/plugins/admin/access";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { betterAuthAccessControl, betterAuthRoles } from "./better-auth-permissions";

const databaseUrl = process.env.DATABASE_URL;
const authSecret = process.env.BETTER_AUTH_SECRET;

if (!databaseUrl && process.env.NODE_ENV === "production") {
  throw new Error("DATABASE_URL is required for Better Auth in production.");
}

if (!authSecret && process.env.NODE_ENV === "production") {
  throw new Error("BETTER_AUTH_SECRET is required for Better Auth in production.");
}

// Better Auth owns identity and sessions. Supabase remains the application
// database during the migration; legacy profiles and role records are linked
// by email in the migration below.
const pool = new Pool({
  connectionString: databaseUrl || "postgres://localhost/hoteljoy_dev",
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
});

export const auth = betterAuth({
  database: pool,
  baseURL: process.env.BETTER_AUTH_URL || process.env.VITE_APP_URL || "http://localhost:3000",
  basePath: "/api/auth",
  secret: authSecret || "development-only-better-auth-secret-change-me",
  trustedOrigins: [
    process.env.BETTER_AUTH_URL,
    process.env.VITE_APP_URL,
    "http://localhost:3000",
  ].filter((origin): origin is string => Boolean(origin)),
  advanced: {
    database: { joins: true },
    useSecureCookies: process.env.NODE_ENV === "production",
  },
  session: {
    expiresIn: 60 * 60 * 24 * 14,
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: true, maxAge: 60 * 5 },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
    requireEmailVerification: process.env.NODE_ENV === "production",
  },
  plugins: [
    organization({
      allowUserToCreateOrganization: false,
      creatorRole: "hotel_owner",
      ac: betterAuthAccessControl,
      roles: betterAuthRoles,
    }),
    admin({
      defaultRole: "user",
      adminRoles: ["super_admin"],
      roles: { super_admin: adminAc, user: userAc },
    }),
    twoFactor({ issuer: "AI Hotel OS" }),
    tanstackStartCookies(),
  ],
});

export type BetterAuthSession = typeof auth.$Infer.Session;
