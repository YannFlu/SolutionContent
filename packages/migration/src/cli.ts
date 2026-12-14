/**
 * Aufruf: DATABASE_URL_ADMIN=… SC_STORAGE_PATH=… SC_ORGANIZATION_ID=… pnpm --filter @solutioncontent/migration migrate:aarbergerhus [--limit=5] [--report=pfad]
 * Liest www.aarbergerhus.ch nur (GET). Läuft wiederholbar: vorhandene Seiten werden übersprungen.
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { migrateAarbergerhus, reportMarkdown } from "./run";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
const adminUrl = process.env.DATABASE_URL_ADMIN;
const orgId = process.env.SC_ORGANIZATION_ID;
if (!adminUrl || !orgId) {
  console.error("DATABASE_URL_ADMIN und SC_ORGANIZATION_ID sind nötig.");
  process.exit(1);
}
const report = await migrateAarbergerhus({
  adminUrl,
  organizationId: orgId,
  storagePath: path.resolve(process.env.SC_STORAGE_PATH ?? ".ablage"),
  cacheDir: process.env.SC_MIGRATION_CACHE,
  limit: arg("limit") ? Number(arg("limit")) : undefined,
  log: (m) => console.log(m),
});
const out = arg("report");
if (out) await writeFile(out, reportMarkdown(report));
console.log(`Fertig: ${report.pages.length} Seiten, ${report.events.length} Veranstaltungen, ${report.media} Medien, ${report.errors.length} Fehler.`);
