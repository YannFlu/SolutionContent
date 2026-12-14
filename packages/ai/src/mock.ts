/**
 * Mock-Anbieter für Local, Tests, CI und Staging ohne KI-Schlüssel.
 * Liefert deterministische, als Beispiel erkennbare Vorschläge und hält sich an
 * die Regel «nichts erfinden»: fehlende Angaben werden als Platzhalter markiert.
 */
import type { z } from "zod";
import { placeholder } from "./placeholders";
import type { AiProvider, CompletionRequest, CompletionResult } from "./provider";

function between(text: string, name: string): string {
  const m = text.match(new RegExp(`<${name}>\\n([\\s\\S]*?)\\n</${name}>`));
  return m?.[1]?.trim() ?? "";
}

function firstSentence(text: string): string {
  const s = text.split(/(?<=[.!?])\s/)[0] ?? text;
  return s.length > 160 ? `${s.slice(0, 157)}…` : s;
}

export class MockProvider implements AiProvider {
  readonly name = "mock";
  readonly model = "mock";

  async complete<S extends z.ZodType>(req: CompletionRequest<S>): Promise<CompletionResult<z.infer<S>>> {
    const text = between(req.user, "text");
    const keywords = between(req.user, "stichworte");
    const ev = between(req.user, "veranstaltung");
    const org = req.user.match(/<organisation>(.*?)<\/organisation>/)?.[1] ?? "Organisation";
    let output: unknown;
    switch (req.task) {
      case "content.generate": {
        const facts = keywords.split(/[,;\n]/).map((k) => k.trim()).filter(Boolean);
        output = {
          title: facts[0] ? facts[0].charAt(0).toUpperCase() + facts[0].slice(1) : "Neuer Beitrag",
          body: `[Beispieltext der Test-KI] ${facts.join(", ")}.\n\nWeitere Informationen: ${placeholder("Datum und Ort")}.`,
          summary: `Kurzfassung zu: ${facts.slice(0, 3).join(", ")}.`,
          missing_facts: ["Datum und Ort"],
        };
        break;
      }
      case "content.rewrite": {
        const mode = between(req.user, "modus") || req.user.match(/<modus>(.*?)<\/modus>/)?.[1] || "";
        const body = mode.startsWith("Kürze") ? text.split(/\n\n/)[0] ?? text : text.replace(/ß/g, "ss").replace(/\s+([,.!?])/g, "$1").trim();
        output = { body, change_note: "Test-KI: Text formal bereinigt.", missing_facts: [] };
        break;
      }
      case "content.summarize":
        output = { summary: firstSentence(text) };
        break;
      case "seo.suggest": {
        const t = firstSentence(text).replace(/[.!?]$/, "").slice(0, 40);
        output = { headlines: [t, `${t} – jetzt entdecken`, `Neu: ${t}`], seo_titles: [`${t} | ${org}`.slice(0, 60)], meta_descriptions: [firstSentence(text).slice(0, 155)] };
        break;
      }
      case "social.hashtags":
        output = { hashtags: ["aarbergerhus", "ligerz", "bielersee", "kultur", "musik"] };
        break;
      case "event.package": {
        const title = ev.match(/Titel: (.*)/)?.[1] ?? "Veranstaltung";
        const when = ev.match(/Datum: (.*)/)?.[1] ?? placeholder("Datum");
        const price = ev.match(/Eintritt: (.*)/)?.[1] ?? placeholder("Eintrittspreis");
        const missing = [!ev.includes("Eintritt:") && "Eintrittspreis", !ev.includes("Ticketlink:") && "Ticketlink oder Abendkasse"].filter(Boolean) as string[];
        const ticket = ev.match(/Ticketlink: (.*)/)?.[1] ?? placeholder("Ticketlink oder Abendkasse");
        output = {
          website_text: `${title}\n\n${when}. Eintritt: ${price}. Tickets: ${ticket}.`,
          facebook: `${title} – ${when}. Eintritt: ${price}. Tickets: ${ticket}`,
          instagram: `${title} 🎶 ${when}\n#aarbergerhus #ligerz #bielersee`,
          linkedin: `${org} lädt ein: ${title}, ${when}.`,
          whatsapp: `*${title}*\n${when}\nTickets: ${ticket}`,
          newsletter: `${title}: ${when}. Eintritt: ${price}.`,
          reminder: `Morgen: ${title}. Wir freuen uns auf Sie!`,
          missing_facts: missing,
        };
        break;
      }
      default:
        throw new Error(`Mock kennt die Aufgabe ${req.task} nicht.`);
    }
    const parsed = req.schema.parse(output);
    return { output: parsed, model: this.model, inputTokens: Math.ceil((req.system.length + req.user.length) / 4), outputTokens: Math.ceil(JSON.stringify(output).length / 4) };
  }
}
