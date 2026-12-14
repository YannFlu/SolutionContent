/** Wendet alle Migrationen an. Verwendet DATABASE_URL_ADMIN (Eigentümer der Tabellen). */
import { applyMigrations } from "../src/migrate";

const url = process.env.DATABASE_URL_ADMIN;
if (!url) {
  console.error("DATABASE_URL_ADMIN fehlt.");
  process.exit(1);
}
await applyMigrations(url);
console.log("Migrationen angewendet.");
