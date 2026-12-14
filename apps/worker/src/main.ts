/**
 * Worker: arbeitet Publikationsaufträge ab (Outbox, Briefing §21). Läuft als
 * eigener Prozess, damit Deployments des Studios keine geplanten
 * Veröffentlichungen verzögern. Mehrere Instanzen sind möglich (SKIP LOCKED).
 */
import path from "node:path";
import { FileSystemStorage, runDueJobs } from "@solutioncontent/core";
import { appDb } from "@solutioncontent/database";

const intervalMs = Number(process.env.SC_WORKER_INTERVAL_MS ?? 15_000);
const storage = new FileSystemStorage(path.resolve(process.env.SC_STORAGE_PATH ?? ".ablage"));
let stopping = false;

function log(level: "info" | "error", msg: string, data: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ time: new Date().toISOString(), level, msg, ...data }));
}

async function tick() {
  try {
    const r = await runDueJobs(appDb(), { storage });
    if (r.done || r.failed) log("info", "Aufträge abgearbeitet", r);
  } catch (error) {
    log("error", "Worker-Durchlauf fehlgeschlagen", { error: error instanceof Error ? error.message : String(error) });
  }
  if (!stopping) setTimeout(tick, intervalMs);
}

process.on("SIGTERM", () => {
  stopping = true;
  log("info", "Worker wird beendet");
  setTimeout(() => process.exit(0), 2000);
});

log("info", "Worker gestartet", { intervalMs });
void tick();
