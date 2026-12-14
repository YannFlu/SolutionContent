/**
 * Migration der öffentlichen Aarbergerhus-Website in SolutionContent
 * (Briefing §29, Phase D). Liest die Website nur (GET), verändert WordPress nie.
 * Ergebnis: Seiten als freigegebene Versionen (Veröffentlichung im Studio),
 * Beiträge als Veranstaltungen, Medien in der Bibliothek, Navigation, Weiterleitungen.
 */
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { and, eq, sql } from "drizzle-orm";
import { FileSystemStorage, imageSize, localToUtc, slugify, sniffMime } from "@solutioncontent/core";
import { connect, schema } from "@solutioncontent/database";
import type { Block } from "@solutioncontent/design";
import { parseDiviPage, parseEventDate } from "./divi";

export interface MigrationOptions {
  adminUrl: string;
  storagePath: string;
  organizationId: string;
  base?: string;
  cacheDir?: string;
  /** Nur die ersten n URLs (Test). */
  limit?: number;
  log?: (msg: string) => void;
}

export interface MigrationReport {
  pages: { path: string; template: string; blocks: number; unknown: string[]; skipped: string[] }[];
  events: { path: string; title: string; date: string | null; uncertain: string | null }[];
  media: number;
  mediaWithoutAlt: number;
  redirects: number;
  errors: string[];
}

const UA = "SolutionContent-Migration/1.0 (read-only)";

function templateFor(p: string, isPost: boolean): string {
  if (p === "/") return "splash";
  if (p === "/start/") return "home";
  if (isPost) return "event-detail";
  if (["/veranstaltungen/", "/blog/"].includes(p)) return "listing";
  if (["/newsletter/", "/anmeldung-30-jahre/"].includes(p)) return "form-page";
  if (p === "/agb/") return "legal";
  return "long-page";
}

export async function migrateAarbergerhus(opts: MigrationOptions): Promise<MigrationReport> {
  const base = opts.base ?? "https://www.aarbergerhus.ch";
  const log = opts.log ?? (() => {});
  const cacheDir = opts.cacheDir ?? path.resolve(".migration-cache");
  await mkdir(cacheDir, { recursive: true });
  const storage = new FileSystemStorage(opts.storagePath);
  const { db, close } = connect(opts.adminUrl, { max: 2 });
  const report: MigrationReport = { pages: [], events: [], media: 0, mediaWithoutAlt: 0, redirects: 0, errors: [] };

  async function fetchCached(url: string, binary = false): Promise<Buffer | null> {
    const file = path.join(cacheDir, createHash("sha1").update(url).digest("hex"));
    try {
      return await readFile(file);
    } catch {
      /* nicht im Cache */
    }
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (!binary && buf.length > 10_000_000) return null;
    await writeFile(file, buf);
    return buf;
  }

  try {
    const orgId = opts.organizationId;
    const [w] = await db.select().from(schema.website).where(eq(schema.website.organizationId, orgId));
    if (!w) throw new Error("Für diese Organisation ist keine Website angelegt.");

    // 1. URLs aus der WordPress-Sitemap
    const index = (await fetchCached(`${base}/wp-sitemap.xml`))?.toString("utf8") ?? "";
    const sitemaps = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);
    const entries: { url: string; kind: "page" | "post" | "archive"; lastmod: string | null }[] = [];
    for (const sm of sitemaps) {
      const xml = (await fetchCached(sm))?.toString("utf8") ?? "";
      const kind = sm.includes("posts-post") ? "post" : sm.includes("posts-page") ? "page" : "archive";
      for (const m of xml.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g)) entries.push({ url: m[1]!, kind, lastmod: m[2] ?? null });
    }
    const work = entries.filter((e) => e.kind !== "archive").slice(0, opts.limit ?? Infinity);
    log(`${entries.length} URLs, davon ${work.length} Seiten/Beiträge`);

    // 2. Medien: herunterladen, in die Bibliothek übernehmen (Dubletten per SHA-256)
    const mediaBySrc = new Map<string, string>();
    async function importMedia(src: string, alt: string): Promise<string | null> {
      const url = src.startsWith("http") ? src : `${base}${src}`;
      if (mediaBySrc.has(url)) return mediaBySrc.get(url)!;
      let data = await fetchCached(url, true);
      if (!data && /-\d+x\d+\./.test(url) === false) data = null;
      if (!data) {
        report.errors.push(`Medium nicht ladbar: ${url}`);
        return null;
      }
      const bytes = new Uint8Array(data);
      const mime = sniffMime(bytes);
      if (!mime) {
        report.errors.push(`Unbekannter Dateityp: ${url}`);
        return null;
      }
      const sha = createHash("sha256").update(bytes).digest("hex");
      const [dup] = await db.select({ id: schema.mediaAsset.id }).from(schema.mediaAsset).where(and(eq(schema.mediaAsset.organizationId, orgId), eq(schema.mediaAsset.sha256, sha)));
      if (dup) {
        mediaBySrc.set(url, dup.id);
        return dup.id;
      }
      const id = randomUUID();
      const filename = decodeURIComponent(url.split("/").pop() ?? "datei").replace(/[^\w.-]+/g, "-");
      const key = `org/${orgId}/${id}/${filename}`;
      await storage.put(key, bytes);
      const size = mime.startsWith("image/") ? imageSize(bytes, mime) : null;
      await db.insert(schema.mediaAsset).values({
        id,
        organizationId: orgId,
        kind: mime === "application/pdf" ? "document" : "image",
        storageKey: key,
        filename,
        mime,
        sizeBytes: bytes.byteLength,
        sha256: sha,
        width: size?.width ?? null,
        height: size?.height ?? null,
        altText: alt.slice(0, 300),
        title: filename.replace(/\.\w+$/, "").replace(/[-_]+/g, " "),
        tags: ["migration"],
        copyright: null,
      });
      report.media++;
      if (mime.startsWith("image/") && !alt) report.mediaWithoutAlt++;
      mediaBySrc.set(url, id);
      if (url.startsWith(base) && mime === "application/pdf") {
        await db
          .insert(schema.redirect)
          .values({ organizationId: orgId, websiteId: w!.id, fromPath: new URL(url).pathname, toPath: `/medien/${id}/${filename}`, source: "migration" })
          .onConflictDoNothing();
        report.redirects++;
      }
      return id;
    }

    async function resolveMedia(blocks: Block[]): Promise<Block[]> {
      const out: Block[] = [];
      for (const b of blocks) {
        const c = structuredClone(b.content) as Record<string, unknown>;
        const fix = async (ref: { src?: string; alt?: string; mediaId?: string } | undefined) => {
          if (!ref?.src || ref.mediaId) return ref;
          const id = await importMedia(ref.src, ref.alt ?? "");
          return id ? { mediaId: id, alt: ref.alt ?? "" } : ref;
        };
        if (c.image) c.image = await fix(c.image as never);
        if (Array.isArray(c.images)) c.images = await Promise.all((c.images as never[]).map(fix));
        if (Array.isArray(c.items) && b.type === "downloads") {
          c.items = await Promise.all(
            (c.items as { label: string; href: string; mediaId?: string }[]).map(async (it) => {
              if (!/\.pdf$/i.test(it.href)) return it;
              const id = await importMedia(it.href, "");
              const name = decodeURIComponent(it.href.split("/").pop() ?? "").replace(/\.pdf$/i, "").replace(/[-_]+/g, " ");
              return id ? { label: it.label === "Flyer (PDF)" ? `Flyer: ${name}` : it.label, mediaId: id, href: "" } : it;
            }),
          );
        }
        if (b.type === "cta" && typeof c.href === "string" && /\.pdf$/i.test(c.href)) {
          const id = await importMedia(c.href, "");
          if (id) {
            const [m] = await db.select().from(schema.mediaAsset).where(eq(schema.mediaAsset.id, id));
            c.href = `/medien/${id}/${m?.storageKey.split("/").pop() ?? ""}`;
          }
        }
        out.push({ type: b.type, content: c } as Block);
      }
      return out;
    }

    // 3. Seiten und Beiträge
    for (const e of work) {
      const p = new URL(e.url).pathname;
      try {
        const [exists] = await db.select({ id: schema.websitePage.id }).from(schema.websitePage).where(and(eq(schema.websitePage.websiteId, w.id), eq(schema.websitePage.path, p)));
        if (exists) {
          log(`übersprungen (existiert): ${p}`);
          continue;
        }
        const html = (await fetchCached(e.url))?.toString("utf8");
        if (!html) {
          report.errors.push(`Nicht ladbar: ${e.url}`);
          continue;
        }
        const cssUrls = [...new Set([...html.matchAll(/https:\/\/www\.aarbergerhus\.ch\/wp-content\/et-cache\/[^"' ]+\.css[^"' ]*/g)].map((m) => m[0].replace(/&#038;/g, "&")))];
        const css = (await Promise.all(cssUrls.map(async (u) => (await fetchCached(u))?.toString("utf8") ?? ""))).join("\n");
        const template = templateFor(p, e.kind === "post");
        const parsed = parseDiviPage(html, css, template);
        let blocks = parsed.blocks;
        if (template === "splash") blocks = [{ type: "splash", content: { anchor: "", background: "none", claim: (parsed.text.split("\n").find((l) => l.trim()) ?? "Das klingende Haus am Bielersee").replace(/[*#]/g, "").trim() } } as Block];
        blocks = await resolveMedia(blocks);

        await db.transaction(async (tx) => {
          const pageId = randomUUID();
          const versionId = randomUUID();
          await tx.insert(schema.websitePage).values({ id: pageId, organizationId: orgId, websiteId: w.id, path: p, template });
          await tx.insert(schema.pageVersion).values({ id: versionId, organizationId: orgId, pageId, number: 1, title: parsed.title || p, source: "migration", changeNote: `Migration aus ${e.url}` });
          if (blocks.length) await tx.insert(schema.pageBlock).values(blocks.map((b, i) => ({ organizationId: orgId, pageVersionId: versionId, sort: i, type: b.type, content: b.content as Record<string, unknown> })));
          await tx.update(schema.pageVersion).set({ status: "approved" }).where(eq(schema.pageVersion.id, versionId));
          await tx.update(schema.websitePage).set({ draftVersionId: versionId }).where(eq(schema.websitePage.id, pageId));
        });
        report.pages.push({ path: p, template, blocks: blocks.length, unknown: [...new Set(parsed.unknownModules)], skipped: [...new Set(parsed.skippedBlocks)] });

        if (e.kind === "post") {
          const found = parseEventDate(parsed.text);
          const isNews = /schönsten tagungslocations/i.test(parsed.title);
          if (isNews) {
            await db.insert(schema.contentItem).values({ organizationId: orgId, type: "news", title: parsed.title, workingBody: parsed.text.trim(), status: "published", tags: ["migration"] });
            continue;
          }
          const dateStr = found?.date ?? e.lastmod?.slice(0, 10) ?? null;
          const uncertain = !found ? "Datum aus Änderungsdatum der Sitemap – bitte prüfen" : !found.time ? "Uhrzeit fehlt – 00:00 gesetzt, bitte prüfen" : null;
          if (!dateStr) {
            report.errors.push(`Kein Datum für ${p}`);
            continue;
          }
          let startsAt: Date;
          try {
            startsAt = localToUtc(`${dateStr}T${found?.time ?? "00:00"}`);
          } catch {
            startsAt = new Date(`${dateStr}T12:00:00Z`);
          }
          const slug = p.replace(/^\/|\/$/g, "") || slugify(parsed.title);
          const firstImage = blocks.flatMap((b) => ((b.content as { images?: { mediaId?: string }[] }).images ?? [])).find((i) => i.mediaId)?.mediaId ?? null;
          await db
            .insert(schema.event)
            .values({
              organizationId: orgId,
              slug,
              title: parsed.title,
              eventType: /probe/i.test(parsed.title) ? "Öffentliche Probe" : /jazz/i.test(parsed.title) ? "Jazz Club" : "Konzert",
              shortDescription: "",
              description: parsed.text.trim().slice(0, 5000),
              startsAt,
              venue: "Aarbergerhus Ligerz",
              status: startsAt < new Date() ? "completed" : "approved",
              mainImageId: firstImage,
            })
            .onConflictDoNothing();
          report.events.push({ path: p, title: parsed.title, date: found ? `${found.date} ${found.time ?? ""}`.trim() : dateStr, uncertain });
        }
        log(`übernommen: ${p} (${template}, ${blocks.length} Blöcke)`);
      } catch (err) {
        report.errors.push(`${p}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    // 4. Archivseiten → Weiterleitungen (Entscheid D9, Vorschlag)
    for (const e of entries.filter((x) => x.kind === "archive")) {
      const from = new URL(e.url).pathname;
      const to = from.startsWith("/category/blog/") ? "/blog/" : "/veranstaltungen/";
      await db.insert(schema.redirect).values({ organizationId: orgId, websiteId: w.id, fromPath: from, toPath: to, source: "migration" }).onConflictDoNothing();
      report.redirects++;
    }

    // 5. Navigation wie heute (Hauptmenü mit Sprungmarken, Footer)
    const [hasNav] = await db.select({ id: schema.navigationItem.id }).from(schema.navigationItem).where(eq(schema.navigationItem.websiteId, w.id)).limit(1);
    if (!hasNav) {
      const menu: [string, string, [string, string][]][] = [
        ["Home", "/start/", []],
        ["Angebot", "/angebot/", [["Kultur", "/angebot/#kultur"], ["Tagungen und Seminare", "/angebot/#tagungen"], ["Kulinarik", "/angebot/#kulinarik"], ["Übernachten", "/angebot/#ubernachten"], ["Das sagen unsere Kunden", "/angebot/#kunden"], ["Preise", "/angebot/#preise"]]],
        ["Veranstaltungen", "/veranstaltungen/", [["Agenda", "/veranstaltungen/#agenda"], ["Rückblicke", "/veranstaltungen/#ruckblicke"], ["Galerie", "/veranstaltungen/#galerie"], ["Ligerz", "/veranstaltungen/#ligerz"]]],
        ["über uns", "/ueber-uns/", [["Stiftung Aarbergerhus", "/ueber-uns/#stiftung"], ["das Aarbergerhus-Team", "/ueber-uns/#team"], ["Freunde, Gönner und Spenden", "/ueber-uns/#freunde"], ["offene Stellen", "/ueber-uns/#stellen"]]],
        ["30-Jahre Bilder", "/30-jahre-bilder/", []],
      ];
      let sort = 0;
      for (const [label, href, children] of menu) {
        const id = randomUUID();
        await db.insert(schema.navigationItem).values({ id, organizationId: orgId, websiteId: w.id, menu: "main", label, href, sort: sort++ });
        for (const [cl, ch] of children) await db.insert(schema.navigationItem).values({ organizationId: orgId, websiteId: w.id, menu: "main", parentId: id, label: cl, href: ch, sort: sort++ });
      }
      for (const [label, href] of [["AGB", "/agb/"], ["Datenschutz", "/agb/#daten"], ["Impressum", "/agb/#impressum"]] as const)
        await db.insert(schema.navigationItem).values({ organizationId: orgId, websiteId: w.id, menu: "footer", label, href, sort: sort++ });
    }

    await db.insert(schema.auditLog).values({ organizationId: orgId, userId: null, actorType: "system", action: "migration.wordpress", after: { pages: report.pages.length, events: report.events.length, media: report.media, errors: report.errors.length } });
    await db.execute(sql`select 1`);
  } finally {
    await close();
  }
  return report;
}

export function reportMarkdown(r: MigrationReport, date = new Date()): string {
  const lines = [
    "# Migrationsbericht aarbergerhus.ch",
    "",
    `Stand: ${date.toISOString().slice(0, 16).replace("T", " ")} UTC · Quelle: öffentliche Website (nur gelesen)`,
    "",
    `- Seiten und Beiträge übernommen: **${r.pages.length}** (als freigegebene Versionen; veröffentlicht wird im Website Studio)`,
    `- Veranstaltungen aus Beiträgen: **${r.events.length}**`,
    `- Medien übernommen: **${r.media}**, davon Bilder ohne Alt-Text: **${r.mediaWithoutAlt}**`,
    `- Weiterleitungen: **${r.redirects}**`,
    `- Fehler: **${r.errors.length}**`,
    "",
    "## Seiten",
    "",
    "| Pfad | Vorlage | Blöcke | Nicht erkannt | Nicht übernommen |",
    "|---|---|---|---|---|",
    ...r.pages.map((p) => `| ${p.path} | ${p.template} | ${p.blocks} | ${p.unknown.join(", ") || "–"} | ${p.skipped.join(", ") || "–"} |`),
    "",
    "## Veranstaltungen – bitte prüfen",
    "",
    "| Pfad | Titel | Datum | Hinweis |",
    "|---|---|---|---|",
    ...r.events.map((e) => `| ${e.path} | ${e.title} | ${e.date ?? "–"} | ${e.uncertain ?? "ok"} |`),
    "",
    "## Fehler",
    "",
    ...(r.errors.length ? r.errors.map((e) => `- ${e}`) : ["Keine."]),
    "",
  ];
  return lines.join("\n");
}
