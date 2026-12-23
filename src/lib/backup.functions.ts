import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  createEncryptedDatabaseBackup,
  exportEncryptedBackupDownload,
  listSystemBackups,
  verifySystemBackup,
} from "./serverless/weekly-backup.server";

async function assertBackupAdmin(context?: {
  supabase: any;
  userId: string;
  claims: Record<string, any>;
}) {
  if (!context) {
    throw new Error("Unauthorized: Authentication context missing.");
  }
  const email = String(context.claims?.email || "").toLowerCase();
  const claimRole = String(context.claims?.user_metadata?.role || context.claims?.app_metadata?.role || "");
  if (email === "admin@dscyber.in" || claimRole === "super_admin" || claimRole === "hotel_owner") {
    return;
  }
  const { data: roles } = await context.supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", context.userId);
  const roleSet = new Set(((roles ?? []) as Array<{ role: string }>).map((r) => r.role));
  if (!roleSet.has("super_admin") && !roleSet.has("hotel_owner")) {
    throw new Error("Only Super Admin or Hotel Owner accounts can manage database backups.");
  }
}

export const listBackupsAction = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertBackupAdmin(context);
    return listSystemBackups(20);
  });

export const triggerBackupAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertBackupAdmin(context);
    return createEncryptedDatabaseBackup({
      trigger: "manual",
      initiatedBy: String(context?.claims?.email || context?.userId || "admin"),
    });
  });

export const verifyBackupAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    await assertBackupAdmin(context);
    return verifySystemBackup(data.id);
  });

export const downloadBackupAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    await assertBackupAdmin(context);
    return exportEncryptedBackupDownload(data.id);
  });
