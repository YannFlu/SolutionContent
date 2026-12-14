import "server-only";
import path from "node:path";
import { FileSystemStorage, type Storage } from "@solutioncontent/core";

let storage: Storage | undefined;

/**
 * Speicher für Medien. Phase 1: Dateisystem (SC_STORAGE_PATH). Der S3-Speicher
 * in CH/EU folgt mit dem Hosting-Entscheid (D4).
 */
export function mediaStorage(): Storage {
  if (process.env.SC_STORAGE && process.env.SC_STORAGE !== "dateisystem") throw new Error("SC_STORAGE=s3 ist noch nicht umgesetzt (Entscheid D4).");
  storage ??= new FileSystemStorage(path.resolve(/*turbopackIgnore: true*/ process.env.SC_STORAGE_PATH ?? ".ablage"));
  return storage;
}
