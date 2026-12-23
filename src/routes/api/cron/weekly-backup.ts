import { createFileRoute } from "@tanstack/react-router";
import { createHash, timingSafeEqual } from "node:crypto";
import { createEncryptedDatabaseBackup, verifySystemBackup } from "@/lib/serverless/weekly-backup.server";

function isAuthorizedCronRequest(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization") || "";

  if (cronSecret) {
    const expected = createHash("sha256").update(`Bearer ${cronSecret}`).digest();
    const supplied = createHash("sha256").update(authHeader).digest();
    return timingSafeEqual(expected, supplied);
  }

  // Never trust client-spoofable headers or allow unauthenticated cron triggers in production.
  if (process.env.NODE_ENV === "production") {
    return false;
  }

  return true;
}

export const Route = createFileRoute("/api/cron/weekly-backup")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!isAuthorizedCronRequest(request)) {
          return new Response(JSON.stringify({ error: "Unauthorized cron invocation" }), {
            status: 401,
            headers: { "content-type": "application/json" },
          });
        }

        try {
          const backup = await createEncryptedDatabaseBackup({
            trigger: "weekly_cron",
            initiatedBy: "vercel-weekly-cron",
          });
          const integrity = await verifySystemBackup(backup.id);

          return new Response(
            JSON.stringify({
              ok: true,
              backupId: backup.id,
              backupName: backup.backup_name,
              checksumSha256: integrity.checksumSha256,
              tableCount: integrity.tableCount,
              compressedBytes: backup.compressed_bytes,
              verifiedAt: integrity.verifiedAt,
            }),
            {
              status: 200,
              headers: {
                "content-type": "application/json",
                "x-robots-tag": "noindex, nofollow",
              },
            },
          );
        } catch (err) {
          return new Response(
            JSON.stringify({
              ok: false,
              error: err instanceof Error ? err.message : "Weekly backup failed",
            }),
            {
              status: 500,
              headers: { "content-type": "application/json" },
            },
          );
        }
      },
    },
  },
});
