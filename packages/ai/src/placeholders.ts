/**
 * Platzhalter für fehlende Fakten (AI_GOVERNANCE §1.2). Die KI schreibt
 * `[[FEHLT: Eintrittspreis]]` statt etwas zu erfinden. Solange ein Platzhalter
 * im Text steht, kann der Inhalt nicht zur Freigabe.
 */
const PLACEHOLDER = /\[\[FEHLT:\s*([^\]]+?)\s*\]\]/g;

export function findPlaceholders(text: string): string[] {
  const found = new Set<string>();
  for (const m of text.matchAll(PLACEHOLDER)) if (m[1]) found.add(m[1]);
  return [...found];
}

export function hasPlaceholders(text: string): boolean {
  PLACEHOLDER.lastIndex = 0;
  return PLACEHOLDER.test(text);
}

export function placeholder(label: string): string {
  return `[[FEHLT: ${label}]]`;
}

/**
 * Sucht Preise (CHF), Daten (TT.MM.) und Uhrzeiten (HH:MM) in der KI-Ausgabe,
 * die in den Quellen nicht vorkommen. Ergebnis sind Warnungen für die Person –
 * die KI soll solche Angaben nie erfinden.
 */
export function unverifiedFacts(output: string, sources: string): string[] {
  const norm = (s: string) => s.replace(/\s+/g, " ").replace(/[’']/g, "").toLowerCase();
  const src = norm(sources);
  const patterns = [/chf\s?\d+(?:[.,]\d{1,2})?(?:\.–|\.-)?/gi, /\b\d{1,2}\.\s?\d{1,2}\.(?:\s?\d{2,4})?/g, /\b\d{1,2}[:.]\d{2}\s?uhr\b|\b\d{1,2}:\d{2}\b/gi];
  const warnings = new Set<string>();
  for (const p of patterns) {
    for (const m of norm(output).matchAll(p)) {
      const token = m[0].trim();
      const digits = token.replace(/[^\d]/g, "");
      if (!src.includes(token) && !src.replace(/[^\d]/g, " ").split(" ").includes(digits)) warnings.add(token);
    }
  }
  return [...warnings];
}

// Zero-width-, Richtungs- und Formatzeichen sowie Steuerzeichen (ohne Tab und Zeilenumbruch).
const HIDDEN_CHARS = new RegExp("[\\u200B-\\u200F\\u202A-\\u202E\\u2060-\\u206F\\uFEFF]", "g");
// eslint-disable-next-line no-control-regex -- Steuerzeichen sollen gezielt entfernt werden
const CONTROL_CHARS = new RegExp("[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F\\u007F]", "g");

/** Entfernt unsichtbare und Steuerzeichen und begrenzt die Länge (Vorfilter gegen Injection, Muster ASUPTA). */
export function cleanInput(raw: string, maxLength = 20_000): string {
  return raw
    .replace(HIDDEN_CHARS, "")
    .replace(CONTROL_CHARS, "")
    .replace(/\r\n?/g, "\n")
    .slice(0, maxLength);
}
