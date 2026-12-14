/**
 * Übersetzt eine Divi-Seite (WordPress) in Blöcke der Design Registry.
 * Unbekannte Module werden gemeldet, nicht geraten (Briefing §29 Phase D).
 */
import { parse, type HTMLElement, type Node } from "node-html-parser";
import { parseBlock, TEMPLATES, type Background, type Block, type BlockType } from "@solutioncontent/design";

export interface ParsedPage {
  title: string;
  blocks: Block[];
  images: string[];
  documents: string[];
  unknownModules: string[];
  skippedBlocks: string[];
  text: string;
}

const COLORS: [Background, [number, number, number]][] = [
  ["tan", [0xac, 0x90, 0x6e]],
  ["olive", [0x77, 0x85, 0x35]],
  ["gold", [0xeb, 0xc3, 0x78]],
  ["bordeaux", [0xb5, 0x3b, 0x4a]],
  ["grey", [0xdd, 0xdd, 0xdd]],
  ["white", [0xff, 0xff, 0xff]],
];

export function nearestBackground(hex: string): Background {
  const m = hex.trim().match(/^#?([0-9a-f]{6})$/i);
  if (!m) return "none";
  const v = parseInt(m[1]!, 16);
  const rgb = [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  let best: Background = "none";
  let dist = Infinity;
  for (const [name, c] of COLORS) {
    const d = c.reduce((s, x, i) => s + (x - rgb[i]!) ** 2, 0);
    if (d < dist) {
      dist = d;
      best = name;
    }
  }
  return dist < 2500 ? best : "none";
}

/** Hintergrundfarben der Sektionen aus dem Divi-CSS (inline und et-cache). */
export function sectionColors(css: string): Map<number, Background> {
  const out = new Map<number, Background>();
  for (const m of css.matchAll(/\.et_pb_section_(\d+)(?:\.et_pb_section)?\{([^}]*)\}/g)) {
    const c = m[2]!.match(/background-color:\s*(#[0-9a-f]{6})/i);
    if (c) out.set(Number(m[1]), nearestBackground(c[1]!));
  }
  return out;
}

/** Hintergrundbilder von Slides und Sektionen (für Slider). */
export function backgroundImages(css: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const m of css.matchAll(/\.(et_pb_(?:slide|section|fullwidth_header)_\d+)[^{]*\{[^}]*background-image:\s*url\(["']?([^)"']+)["']?\)/g)) out.set(m[1]!, m[2]!);
  return out;
}

// --- HTML → Markdown-Light -----------------------------------------------------------

function childrenText(e: HTMLElement): string {
  return e.childNodes.map((c) => htmlToText(c)).join("");
}

export function htmlToText(el: Node | null | undefined): string {
  if (!el) return "";
  const out: string[] = [];
  const walk = (n: Node, ctx: { list?: boolean }) => {
    if (n.nodeType === 3) {
      out.push(n.text.replace(/\s+/g, " "));
      return;
    }
    const e = n as HTMLElement;
    const tag = e.tagName?.toLowerCase();
    if (!tag) return e.childNodes.forEach((c) => walk(c, ctx));
    if (["script", "style", "img", "iframe", "form", "input", "button", "noscript"].includes(tag)) return;
    if (tag === "br") return void out.push("\n");
    if (tag === "strong" || tag === "b") {
      const inner = childrenText(e).trim();
      if (inner) out.push(`**${inner}**`);
      return;
    }
    if (tag === "em" || tag === "i") {
      const inner = childrenText(e).trim();
      if (inner) out.push(`*${inner}*`);
      return;
    }
    if (tag === "a") {
      const href = (e.getAttribute("href") ?? "").replace(/^https?:\/\/(www\.)?aarbergerhus\.ch/i, "");
      const label = childrenText(e).trim();
      if (!label) return;
      const safe = /^(https:\/\/|mailto:|tel:|\/|#)/.test(href) ? href.replace(/^mailto:\/\//, "mailto:") : "";
      out.push(safe ? `[${label}](${safe.replace(/\s/g, "%20")})` : label);
      return;
    }
    if (/^h[1-6]$/.test(tag)) {
      const heading = childrenText(e).replace(/\n+/g, " ").trim();
      if (heading) out.push(`\n\n### ${heading}\n\n`);
      return;
    }
    if (tag === "li") {
      out.push(`\n- ${childrenText(e).replace(/\n+/g, " ").trim()}`);
      return;
    }
    if (tag === "ul" || tag === "ol") {
      out.push("\n\n");
      e.childNodes.forEach((c) => walk(c, { list: true }));
      out.push("\n\n");
      return;
    }
    if (tag === "p" || tag === "div") {
      out.push("\n\n");
      e.childNodes.forEach((c) => walk(c, ctx));
      out.push("\n\n");
      return;
    }
    e.childNodes.forEach((c) => walk(c, ctx));
  };
  walk(el, {});
  return out
    .join("")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/\u00a0/g, " ")
    .trim();
}

/** Löst einen Titel vom Textanfang («### Titel»), falls vorhanden. */
function splitTitle(md: string): { title: string; body: string } {
  const m = md.match(/^###\s+([^\n]+)\n*([\s\S]*)$/);
  // Titel sind reiner Text: Links und Auszeichnungen entfernen.
  return m ? { title: m[1]!.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\*+/g, "").trim(), body: m[2]!.trim() } : { title: "", body: md };
}

const ORIGINAL = (src: string) => src.replace(/-\d+x\d+(\.\w+)$/, "$1");

// --- Seite -----------------------------------------------------------------------------

export function parseDiviPage(html: string, css: string, template: string): ParsedPage {
  const root = parse(html);
  const colors = sectionColors(css + [...root.querySelectorAll("style")].map((s) => s.text).join("\n"));
  const bgImages = backgroundImages(css + [...root.querySelectorAll("style")].map((s) => s.text).join("\n"));
  // Bei fehlerhaftem HTML findet der Parser den Inhaltsbereich teils nicht; dann
  // das ganze Dokument nehmen – Kopf- und Fusszeile sind an «_tb_» erkennbar.
  const content = [root.querySelector(".et-l--post"), root.querySelector(".entry-content"), root].find((c) => c && c.querySelector(".et_pb_section")) ?? null;
  const h1 = root.querySelector("h1.entry-title")?.text.trim();
  const titleTag = root.querySelector("title")?.text.replace(/\s*\|\s*Aarbergerhus Ligerz.*$/i, "").trim() ?? "";
  const result: ParsedPage = { title: h1 || titleTag, blocks: [], images: [], documents: [], unknownModules: [], skippedBlocks: [], text: "" };
  if (!content) return result;
  const allowed = new Set<BlockType>(TEMPLATES[template]?.blocks ?? TEMPLATES["long-page"]!.blocks);

  const push = (type: BlockType, data: Record<string, unknown>, section: { anchor: string; background: Background; first: boolean }) => {
    if (!allowed.has(type)) {
      result.skippedBlocks.push(type);
      return;
    }
    const withCommon = { ...data, background: section.background, anchor: section.first ? section.anchor : "" };
    try {
      result.blocks.push(parseBlock(type, withCommon));
      section.first = false;
    } catch (e) {
      result.skippedBlocks.push(`${type} (ungültig: ${e instanceof Error ? e.message.slice(0, 80) : ""})`);
    }
  };

  const sections = content.querySelectorAll(".et_pb_section").filter((s) => !s.classNames.includes("_tb_"));
  sections.forEach((section, index) => {
    const num = Number(section.classNames.match(/et_pb_section_(\d+)\b/)?.[1] ?? -1);
    const sec = { anchor: (section.getAttribute("id") ?? "").toLowerCase().replace(/[^a-z0-9-]/g, ""), background: colors.get(num) ?? ("none" as Background), first: true };
    // Erste Sektion mit Logo = Kopfband (Logo und Seitentitel zeichnet das Layout selbst).
    const headerBand = index === 0 && Boolean(section.querySelector('img[src*="Logo-Aarbergerhus"]'));

    const modules = section.querySelectorAll(".et_pb_module").filter((m) => {
      // nur äussere Module (Toggles/Slides stecken teils in anderen Modulen)
      let p = m.parentNode as HTMLElement | null;
      while (p && p !== section) {
        if (p.classNames?.includes("et_pb_module")) return false;
        p = p.parentNode as HTMLElement | null;
      }
      return true;
    });

    let pendingImage: { src: string; alt: string } | null = null;
    const toggles: { title: string; body: string }[] = [];
    const quotes: { quote: string; name: string; role: string }[] = [];
    const flush = () => {
      if (toggles.length) push("accordion", { items: toggles.splice(0) }, sec);
      if (quotes.length) push("testimonials", { items: quotes.splice(0) }, sec);
      if (pendingImage) {
        push(template === "event-detail" || sec.background === "none" ? "gallery" : "gallery", { images: [pendingImage] }, sec);
        pendingImage = null;
      }
    };

    for (const m of modules) {
      const cls = m.classNames;
      const kind = cls.match(/\bet_pb_([a-z_]+?)(?:_\d+)?\b/g)?.map((c) => c.replace(/^et_pb_/, "").replace(/_\d+$/, "")).find((k) => !["module", "bg_layout_light", "bg_layout_dark", "text_align_left", "text_align_center", "with_border", "css_mix_blend_mode_passthrough"].includes(k)) ?? "unknown";
      if (kind !== "toggle" && toggles.length) push("accordion", { items: toggles.splice(0) }, sec);
      if (kind !== "testimonial" && quotes.length) push("testimonials", { items: quotes.splice(0) }, sec);

      switch (kind) {
        case "text": {
          const md = htmlToText(m.querySelector(".et_pb_text_inner") ?? m);
          if (!md) break;
          if (headerBand && md.replace(/[#*\s]+/g, " ").trim().toLowerCase() === result.title.toLowerCase()) break;
          result.text += `${md}\n`;
          const { title, body } = splitTitle(md);
          if (pendingImage) {
            push("image-text", { title, body, image: pendingImage, imagePosition: "left" }, sec);
            pendingImage = null;
          } else push("text", { title, body }, sec);
          break;
        }
        case "image":
        case "fullwidth_image": {
          const img = m.querySelector("img");
          const src = img?.getAttribute("src") ?? "";
          if (!src) break;
          if (/\.pdf$/i.test(src)) {
            result.documents.push(src);
            push("downloads", { items: [{ label: "Flyer (PDF)", href: src }] }, sec);
            break;
          }
          if (/Logo-Aarbergerhus/.test(src)) break;
          const ref = { src: ORIGINAL(src), alt: img?.getAttribute("alt") ?? "" };
          result.images.push(ref.src);
          if (kind === "fullwidth_image") {
            flush();
            push(allowed.has("hero-image") ? "hero-image" : "gallery", allowed.has("hero-image") ? { image: ref } : { images: [ref] }, sec);
          } else {
            if (pendingImage) push("gallery", { images: [pendingImage] }, sec);
            pendingImage = ref;
          }
          break;
        }
        case "fullwidth_slider":
        case "slider": {
          const slides = m.querySelectorAll(".et_pb_slide");
          const images = slides
            .map((s) => {
              const key = s.classNames.match(/et_pb_slide_\d+/)?.[0];
              const inline = (s.getAttribute("style") ?? "").match(/url\(["']?([^)"']+)/)?.[1];
              return inline ?? (key ? bgImages.get(key) : undefined);
            })
            .filter((x): x is string => Boolean(x))
            .map((src) => ({ src: ORIGINAL(src), alt: "" }));
          images.forEach((i) => result.images.push(i.src));
          if (images.length) push(allowed.has("hero-slider") ? "hero-slider" : "gallery", { images }, sec);
          break;
        }
        case "gallery":
        case "fullwidth_gallery": {
          const images = m.querySelectorAll("img").map((i) => ({ src: ORIGINAL(i.getAttribute("src") ?? ""), alt: i.getAttribute("alt") ?? "" })).filter((i) => i.src && !/\.pdf$/i.test(i.src));
          images.forEach((i) => result.images.push(i.src));
          if (images.length) push("gallery", { images }, sec);
          break;
        }
        case "toggle": {
          const title = m.querySelector(".et_pb_toggle_title")?.text.trim() ?? "";
          const bodyEl = m.querySelector(".et_pb_toggle_content");
          const imgs = bodyEl?.querySelectorAll("img").map((i) => ORIGINAL(i.getAttribute("src") ?? "")).filter(Boolean) ?? [];
          imgs.forEach((src) => result.images.push(src));
          toggles.push({ title, body: htmlToText(bodyEl) || "" });
          break;
        }
        case "testimonial": {
          quotes.push({
            quote: htmlToText(m.querySelector(".et_pb_testimonial_content") ?? m.querySelector(".et_pb_testimonial_description_inner")).replace(/\*\*/g, ""),
            name: m.querySelector(".et_pb_testimonial_author")?.text.trim() ?? "",
            role: [m.querySelector(".et_pb_testimonial_position")?.text.trim(), m.querySelector(".et_pb_testimonial_company")?.text.trim()].filter(Boolean).join(", "),
          });
          break;
        }
        case "blog": {
          const mode = /rueckblicke|rückblicke/i.test(section.text) || index > 1 ? "past" : "upcoming";
          const heading = section.querySelector("h1, h2, h3")?.text.trim() ?? "";
          push("event-list", { title: "", mode, limit: mode === "past" ? 60 : 20, emptyText: mode === "upcoming" ? "Keine Ergebnisse gefunden" : "" }, sec);
          void heading;
          break;
        }
        case "button_module_wrapper":
        case "button":
        case "promo":
        case "cta": {
          const a = m.querySelector("a");
          const label = (a?.text ?? "").trim();
          const href = (a?.getAttribute("href") ?? "").replace(/^https?:\/\/(www\.)?aarbergerhus\.ch/i, "");
          const text = kind === "button" ? "" : htmlToText(m.querySelector(".et_pb_promo_description") ?? undefined);
          if (/\.pdf$/i.test(href)) result.documents.push(`https://www.aarbergerhus.ch${href}`);
          if (label) push("cta", { label, href: /^(https:\/\/|mailto:|tel:|\/|#)/.test(href) ? href : "", text }, sec);
          break;
        }
        case "video": {
          const src = m.querySelector("iframe")?.getAttribute("src") ?? "";
          const id = src.match(/embed\/([\w-]{6,20})/)?.[1] ?? "";
          if (id) push("video", { youtubeId: id }, sec);
          break;
        }
        case "contact_form": {
          const fields = m.querySelectorAll(".et_pb_contact_field").map((f) => {
            const label = (f.querySelector("label")?.text ?? f.querySelector(".et_pb_contact_field_options_title")?.text ?? f.querySelector("input, textarea")?.getAttribute("placeholder") ?? "").trim();
            const type = f.querySelector("textarea") ? "textarea" : f.querySelector('input[type="email"]') ? "email" : f.querySelector('input[type="checkbox"], input[type="radio"]') ? "select" : "text";
            const options = f.querySelectorAll(".et_pb_contact_field_checkbox label, .et_pb_contact_field_radio label").map((o) => o.text.trim()).filter(Boolean);
            return { label: label || "Feld", type, required: (f.getAttribute("data-required_mark") ?? "") === "required", options };
          });
          const title = m.querySelector(".et_pb_contact_main_title")?.text.trim() ?? "";
          push("form", { title, fields, formKey: "kontakt", submitLabel: m.querySelector("button")?.text.trim() ?? "Senden" }, sec);
          break;
        }
        case "signup":
        case "newsletter": {
          push("newsletter-signup", { title: m.querySelector(".et_pb_module_header")?.text.trim() ?? "Newsletter", intro: htmlToText(m.querySelector(".et_pb_newsletter_description_content") ?? undefined) }, sec);
          break;
        }
        case "divider":
          push("divider", {}, sec);
          break;
        case "menu":
        case "post_title":
        case "post_nav":
        case "post_content":
        case "search":
        case "social_media_follow":
          break;
        case "code": {
          result.unknownModules.push("code");
          break;
        }
        default:
          if (m.text.trim()) result.unknownModules.push(kind);
      }
    }
    flush();
  });
  return result;
}

/** Datum und Uhrzeit aus Beitragstexten wie «Freitag 13.02.26 19:30» oder «7. Juli 2024, 17 Uhr». */
export function parseEventDate(text: string): { date: string; time: string | null } | null {
  const months: Record<string, number> = { januar: 1, februar: 2, märz: 3, maerz: 3, april: 4, mai: 5, juni: 6, juli: 7, august: 8, september: 9, oktober: 10, november: 11, dezember: 12 };
  const t = text.replace(/\*/g, " ");
  let m = t.match(/\b(\d{1,2})\.(\d{1,2})\.(\d{2,4})\b(?:[^\d\n]{0,12}(\d{1,2})[.:](\d{2}))?/);
  if (m) {
    const y = m[3]!.length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    return { date: `${y}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}`, time: m[4] ? `${m[4].padStart(2, "0")}:${m[5]}` : null };
  }
  m = t.match(/\b(\d{1,2})\.\s*(januar|februar|märz|maerz|april|mai|juni|juli|august|september|oktober|november|dezember)\s+(\d{4})(?:[^\d\n]{0,15}(\d{1,2})(?:[.:](\d{2}))?\s*uhr)?/i);
  if (m) {
    const mo = months[m[2]!.toLowerCase()]!;
    return { date: `${m[3]}-${String(mo).padStart(2, "0")}-${m[1]!.padStart(2, "0")}`, time: m[4] ? `${m[4].padStart(2, "0")}:${m[5] ?? "00"}` : null };
  }
  return null;
}
