/**
 * Optional: Worker im Studio-Prozess (für kleine Installationen und Tests).
 * Im Betrieb läuft der Worker als eigener Prozess (apps/worker).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.SC_WORKER_IN_STUDIO !== "true") return;
  const { startWorker } = await import("./worker-in-process");
  startWorker();
}
