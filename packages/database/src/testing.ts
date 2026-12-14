/** Hilfen für Integrationstests gegen eine echte PostgreSQL-Datenbank (solutioncontent_test). */
import { sql } from "drizzle-orm";
import { connect } from "./client";
import { applyMigrations } from "./migrate";
import { loadSeed } from "./seed";

export const TEST_DB = {
  adminUrl: process.env.TEST_DATABASE_URL_ADMIN ?? "postgres://solutioncontent:solutioncontent-lokal@localhost:5432/solutioncontent_test",
  appUrl: process.env.TEST_DATABASE_URL ?? "postgres://solutioncontent_app:app-lokal@localhost:5432/solutioncontent_test",
};

/** Setzt die Testdatenbank zurück, wendet alle Migrationen an und lädt die Seeds. */
export async function prepareTestDatabase(): Promise<void> {
  const { db, close } = connect(TEST_DB.adminUrl, { max: 1 });
  try {
    await db.execute(sql`drop schema if exists drizzle cascade`);
    await db.execute(sql`drop schema if exists public cascade`);
    await db.execute(sql`create schema public`);
  } finally {
    await close();
  }
  await applyMigrations(TEST_DB.adminUrl);
  await loadSeed(TEST_DB.adminUrl);
}
