/**
 * Media Studio (Briefing §16): Upload mit Prüfung von Typ (Dateisignatur) und
 * Grösse, Metadaten, Rechte, Verwendungszweck. Originale bleiben unverändert.
 * Bildvarianten (Zuschnitte, WebP) folgen mit dem Worker (Backlog M-2).
 */
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { and, desc, eq, isNull, lte, sql } from "drizzle-orm";
import { z } from "zod";
import { schema, type Database, type OrgContext } from "@solutioncontent/database";
import { execute, read } from "./execute";
import { DomainError } from "./permissions";

const { mediaAsset } = schema;

// --- Speicher ---------------------------------------------------------------------

export interface Storage {
  put(key: string, data: Uint8Array, mime: string): Promise<void>;
  get(key: string): Promise<Uint8Array | null>;
  remove(key: string): Promise<void>;
}

export class MemoryStorage implements Storage {
  readonly files = new Map<string, Uint8Array>();
  async put(key: string, data: Uint8Array) {
    this.files.set(key, data);
  }
  async get(key: string) {
    return this.files.get(key) ?? null;
  }
  async remove(key: string) {
    this.files.delete(key);
  }
}

/** Dateisystem für Local und docker compose. Im Betrieb: S3-kompatibler Speicher in CH/EU (Entscheid D4). */
export class FileSystemStorage implements Storage {
  constructor(private readonly root: string) {}
  private file(key: string) {
    if (!/^[a-z0-9/_.-]+$/i.test(key) || key.includes("..")) throw new Error("Ungültiger Speicherschlüssel.");
    return path.join(this.root, key);
  }
  async put(key: string, data: Uint8Array) {
    const f = this.file(key);
    await mkdir(path.dirname(f), { recursive: true });
    await writeFile(f, data);
  }
  async get(key: string) {
    try {
      return new Uint8Array(await readFile(this.file(key)));
    } catch {
      return null;
    }
  }
  async remove(key: string) {
    await rm(this.file(key), { force: true });
  }
}

// --- Prüfung ------------------------------------------------------------------------

export const ALLOWED_MEDIA: Record<string, { kind: "image" | "document"; maxBytes: number; label: string }> = {
  "image/jpeg": { kind: "image", maxBytes: 25 * 1024 * 1024, label: "JPEG" },
  "image/png": { kind: "image", maxBytes: 25 * 1024 * 1024, label: "PNG" },
  "image/webp": { kind: "image", maxBytes: 25 * 1024 * 1024, label: "WebP" },
  "application/pdf": { kind: "document", maxBytes: 20 * 1024 * 1024, label: "PDF" },
};

/** Erkennt den Typ an den ersten Bytes (nicht an Dateiname oder Browserangabe). */
export function sniffMime(b: Uint8Array): string | null {
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "image/webp";
  if (String.fromCharCode(...b.slice(0, 5)) === "%PDF-") return "application/pdf";
  return null;
}

/** Breite und Höhe aus dem Dateikopf (PNG, JPEG, WebP VP8/VP8L/VP8X). */
export function imageSize(b: Uint8Array, mime: string): { width: number; height: number } | null {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  try {
    if (mime === "image/png") return { width: dv.getUint32(16), height: dv.getUint32(20) };
    if (mime === "image/jpeg") {
      let i = 2;
      while (i < b.length) {
        if (b[i] !== 0xff) return null;
        const marker = b[i + 1]!;
        const len = dv.getUint16(i + 2);
        if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xcf && marker !== 0xc8 && marker !== 0xcc)) {
          return { height: dv.getUint16(i + 5), width: dv.getUint16(i + 7) };
        }
        i += 2 + len;
      }
      return null;
    }
    if (mime === "image/webp") {
      const chunk = String.fromCharCode(...b.slice(12, 16));
      if (chunk === "VP8X") return { width: 1 + (b[24]! | (b[25]! << 8) | (b[26]! << 16)), height: 1 + (b[27]! | (b[28]! << 8) | (b[29]! << 16)) };
      if (chunk === "VP8 ") return { width: dv.getUint16(26, true) & 0x3fff, height: dv.getUint16(28, true) & 0x3fff };
      if (chunk === "VP8L") {
        const bits = dv.getUint32(21, true);
        return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
      }
    }
  } catch {
    return null;
  }
  return null;
}

function safeName(name: string): string {
  const base = name.normalize("NFKD").replace(/[^\w.-]+/g, "-").replace(/-+/g, "-").replace(/^[-.]+/, "").slice(-120);
  return base || "datei";
}

// --- Dienste ------------------------------------------------------------------------

export interface UploadInput {
  filename: string;
  data: Uint8Array;
  altText?: string;
  title?: string;
}

export async function uploadMedia(db: Database, ctx: OrgContext, storage: Storage, input: UploadInput): Promise<{ id: string; duplicateOf: string | null }> {
  const mime = sniffMime(input.data);
  const rule = mime ? ALLOWED_MEDIA[mime] : undefined;
  if (!mime || !rule) throw new DomainError(`«${input.filename}»: Dieser Dateityp ist nicht erlaubt. Erlaubt sind JPEG, PNG, WebP und PDF.`);
  if (input.data.byteLength > rule.maxBytes) throw new DomainError(`«${input.filename}» ist zu gross (höchstens ${rule.maxBytes / 1024 / 1024} MB).`);
  const sha256 = createHash("sha256").update(input.data).digest("hex");
  const size = rule.kind === "image" ? imageSize(input.data, mime) : null;
  const id = randomUUID();
  const key = `org/${ctx.organizationId}/${id}/${safeName(input.filename)}`;
  return execute(db, ctx, { action: "media.upload", objectType: "media_asset" }, async (tx) => {
    const [dup] = await tx.select({ id: mediaAsset.id }).from(mediaAsset).where(and(eq(mediaAsset.sha256, sha256), isNull(mediaAsset.archivedAt)));
    // Erst speichern, dann eintragen: scheitert die Transaktion, bleibt höchstens eine verwaiste Datei (Aufräumjob).
    await storage.put(key, input.data, mime);
    await tx.insert(mediaAsset).values({
      id,
      organizationId: ctx.organizationId,
      kind: rule.kind,
      storageKey: key,
      filename: input.filename.slice(0, 200),
      mime,
      sizeBytes: input.data.byteLength,
      sha256,
      width: size?.width ?? null,
      height: size?.height ?? null,
      altText: (input.altText ?? "").slice(0, 300),
      title: (input.title ?? "").slice(0, 200),
      createdBy: ctx.userId,
    });
    return { result: { id, duplicateOf: dup?.id ?? null }, objectId: id, after: { filename: input.filename, mime, sizeBytes: input.data.byteLength } };
  });
}

export const mediaMetaInput = z.object({
  title: z.string().trim().max(200),
  altText: z.string().trim().max(300, "Alt-Text: höchstens 300 Zeichen."),
  tags: z.string().trim().max(500),
  photographer: z.string().trim().max(200),
  copyright: z.string().trim().max(200),
  license: z.string().trim().max(200),
  rightsExpireAt: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, "Bitte ein Datum angeben."),
});

export async function updateMediaMeta(db: Database, ctx: OrgContext, id: string, raw: unknown): Promise<void> {
  const i = mediaMetaInput.parse(raw);
  await execute(db, ctx, { action: "media.edit", objectType: "media_asset", objectId: id }, async (tx) => {
    const [before] = await tx.select().from(mediaAsset).where(eq(mediaAsset.id, id));
    if (!before) throw new DomainError("Medium nicht gefunden.");
    const values = {
      title: i.title,
      altText: i.altText,
      tags: i.tags
        .split(/[,;]/)
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
      photographer: i.photographer || null,
      copyright: i.copyright || null,
      license: i.license || null,
      rightsExpireAt: i.rightsExpireAt ? new Date(`${i.rightsExpireAt}T23:59:59Z`) : null,
    };
    await tx.update(mediaAsset).set(values).where(eq(mediaAsset.id, id));
    return { result: undefined, before: { altText: before.altText, copyright: before.copyright }, after: values };
  });
}

export async function archiveMedia(db: Database, ctx: OrgContext, id: string): Promise<void> {
  await execute(db, ctx, { action: "media.edit", objectType: "media_asset", objectId: id }, async (tx) => {
    await tx.update(mediaAsset).set({ archivedAt: new Date() }).where(eq(mediaAsset.id, id));
    return { result: undefined, after: { archived: true } };
  });
}

export type MediaFilter = "all" | "missing-alt" | "rights-expiring" | "documents" | "images";

export async function listMedia(db: Database, ctx: OrgContext, filter: MediaFilter = "all", q = "", now = new Date()) {
  return read(db, ctx, (tx) => {
    const soon = new Date(now.getTime() + 30 * 24 * 3600_000);
    const where = [
      isNull(mediaAsset.archivedAt),
      filter === "missing-alt" ? and(eq(mediaAsset.kind, "image"), eq(mediaAsset.altText, "")) : undefined,
      filter === "rights-expiring" ? lte(mediaAsset.rightsExpireAt, soon) : undefined,
      filter === "documents" ? eq(mediaAsset.kind, "document") : undefined,
      filter === "images" ? eq(mediaAsset.kind, "image") : undefined,
      q ? sql`(${mediaAsset.filename} ilike ${`%${q}%`} or ${mediaAsset.title} ilike ${`%${q}%`} or ${mediaAsset.altText} ilike ${`%${q}%`} or ${q.toLowerCase()} = any(${mediaAsset.tags}))` : undefined,
    ].filter(Boolean);
    return tx.select().from(mediaAsset).where(and(...where)).orderBy(desc(mediaAsset.createdAt)).limit(200);
  });
}

export async function getMedia(db: Database, ctx: OrgContext, id: string) {
  return read(db, ctx, async (tx) => {
    const [m] = await tx.select().from(mediaAsset).where(eq(mediaAsset.id, id));
    return m ?? null;
  });
}
