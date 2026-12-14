/**
 * Liest den veröffentlichten Stand (Snapshot) aus dem Speicher. Die Website
 * braucht weder das Studio noch die Datenbank (ADR-0003): Fällt beides aus,
 * bleibt der zuletzt veröffentlichte Stand online.
 */
import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { snapshotKeys, type CurrentPointer, type SiteSnapshot } from "@solutioncontent/design";

const root = () => path.resolve(/*turbopackIgnore: true*/ process.env.SC_STORAGE_PATH ?? ".ablage");
const org = () => {
  const id = process.env.SC_ORGANIZATION_ID ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error("SC_ORGANIZATION_ID fehlt oder ist ungültig.");
  return id;
};

let cache: { key: string; snapshot: SiteSnapshot } | null = null;

export async function readStorage(key: string): Promise<Buffer | null> {
  if (key.includes("..")) return null;
  try {
    return await readFile(path.join(root(), key));
  } catch {
    return null;
  }
}

export async function currentSite(): Promise<SiteSnapshot | null> {
  const pointerRaw = await readStorage(snapshotKeys(org()).current);
  if (!pointerRaw) return cache?.snapshot ?? null;
  const pointer = JSON.parse(pointerRaw.toString("utf8")) as CurrentPointer;
  const cacheKey = `${pointer.key}@${pointer.publishedAt}`;
  if (cache?.key === cacheKey) return cache.snapshot;
  const raw = await readStorage(pointer.key);
  if (!raw) return cache?.snapshot ?? null;
  const snapshot = JSON.parse(raw.toString("utf8")) as SiteSnapshot;
  cache = { key: cacheKey, snapshot };
  return snapshot;
}

export function mediaKey(id: string, file: string): string {
  return snapshotKeys(org()).media(id, file);
}

export function normalizePath(slug: string[] | undefined): string {
  if (!slug || slug.length === 0) return "/";
  return `/${slug.map((s) => decodeURIComponent(s)).join("/")}/`.toLowerCase();
}
