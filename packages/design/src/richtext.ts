/**
 * Einfacher Textformat für die Redaktion («Markdown-Light», DECISIONS A21):
 * Absätze durch Leerzeile, **fett**, *kursiv*, [Linktext](https://…),
 * Zeilen mit «- » als Liste, «### » als Zwischentitel.
 * Der Renderer maskiert zuerst alles (kein HTML aus Benutzerdaten) und erlaubt
 * nur diese Auszeichnungen – damit ist XSS über Inhalte ausgeschlossen.
 */
const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ESC[c]!);

function safeHref(href: string): string | null {
  const h = href.trim();
  if (/^https:\/\/[^\s"<>]+$/i.test(h) || /^mailto:[^\s"<>]+$/i.test(h) || /^tel:[+\d\s]+$/i.test(h) || /^\/[^\s"<>]*$/.test(h) || /^#[\w-]+$/.test(h)) return h;
  return null;
}

function inline(text: string): string {
  let s = escapeHtml(text);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, href: string) => {
    const unescaped = href.replace(/&amp;/g, "&");
    const ok = safeHref(unescaped);
    if (!ok) return label;
    const external = ok.startsWith("https://");
    return `<a href="${escapeHtml(ok)}"${external ? ' rel="noopener noreferrer"' : ""}>${label}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
  return s.replace(/\n/g, "<br>");
}

export function renderRichText(source: string): string {
  // Zwischentitel stehen immer auf eigener Zeile – auch ohne Leerzeile davor/danach.
  const normalized = source.replace(/\r\n?/g, "\n").replace(/^(#{3,4}\s+.+)$/gm, "\n$1\n");
  const blocks = normalized.trim().split(/\n{2,}/);
  return blocks
    .filter((b) => b.trim())
    .map((raw) => {
      const b = raw.trim();
      const lines = b.split("\n").map((l) => l.trim());
      if (lines.every((l) => /^[-•]\s+/.test(l))) return `<ul>${lines.map((l) => `<li>${inline(l.replace(/^[-•]\s+/, ""))}</li>`).join("")}</ul>`;
      if (lines.length === 1 && /^###\s+/.test(lines[0]!)) return `<h3>${inline(lines[0]!.replace(/^###\s+/, ""))}</h3>`;
      if (lines.length === 1 && /^####\s+/.test(lines[0]!)) return `<h4>${inline(lines[0]!.replace(/^####\s+/, ""))}</h4>`;
      return `<p>${inline(lines.join("\n"))}</p>`;
    })
    .join("");
}

/** Reiner Text (für Suche, KI, Meta Descriptions). */
export function plainText(source: string): string {
  return source
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*#]+/g, "")
    .replace(/^\s*-\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}
