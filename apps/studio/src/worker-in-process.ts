import { runDueJobs } from "@solutioncontent/core";
import { appDb } from "@solutioncontent/database";
import { mediaStorage } from "./lib/storage";

let started = false;

export function startWorker() {
  if (started) return;
  started = true;
  const interval = Number(process.env.SC_WORKER_INTERVAL_MS ?? 5000);
  const tick = async () => {
    try {
      await runDueJobs(appDb(), { storage: mediaStorage() });
    } catch (e) {
      console.error(JSON.stringify({ level: "error", msg: "Worker im Studio", error: e instanceof Error ? e.message : String(e) }));
    }
    setTimeout(tick, interval);
  };
  setTimeout(tick, interval);
}
