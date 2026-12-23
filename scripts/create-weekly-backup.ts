import fs from "node:fs";
import { createEncryptedDatabaseBackup, verifySystemBackup } from "../src/lib/serverless/weekly-backup.server";

for (const envFile of [".env", ".env.neon", ".env.local"]) {
  if (!fs.existsSync(envFile)) continue;
  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].trim().replace(/^(["'])(.*)\1$/, "$2");
  }
}

const trigger = process.argv.includes("--build") ? "build" : "manual";
const created = await createEncryptedDatabaseBackup({
  trigger,
  initiatedBy: "cli-operator",
});
const verified = await verifySystemBackup(created.id);

console.log(
  JSON.stringify(
    {
      id: created.id,
      backupName: created.backup_name,
      trigger: created.trigger_type,
      filePath: created.file_path,
      checksumSha256: verified.checksumSha256,
      compressedBytes: created.compressed_bytes,
      uncompressedBytes: created.uncompressed_bytes,
      tablesBackedUp: Object.keys(created.table_counts).length,
      verified: verified.verified,
    },
    null,
    2,
  ),
);
