/** Lädt die Beispieldaten (nur lokal, Development, Staging). */
import { loadSeed } from "../src/seed";

const url = process.env.DATABASE_URL_ADMIN;
if (!url) {
  console.error("DATABASE_URL_ADMIN fehlt.");
  process.exit(1);
}
await loadSeed(url);
console.log("Beispieldaten geladen.");
