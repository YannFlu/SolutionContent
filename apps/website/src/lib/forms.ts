import "server-only";
import nodemailer from "nodemailer";

/**
 * Formulareingänge per E-Mail an die Organisation (Briefing §30). Ohne SMTP-
 * Konfiguration wird nichts angenommen, damit keine Anfrage verloren geht:
 * Die Besucherin erhält den Hinweis, direkt per E-Mail zu schreiben.
 */
export function mailConfigured(): boolean {
  return Boolean(process.env.SC_SMTP_URL && process.env.SC_FORM_RECIPIENT && process.env.SC_MAIL_FROM);
}

export async function sendFormMail(subject: string, lines: [string, string][]): Promise<void> {
  const transport = nodemailer.createTransport(process.env.SC_SMTP_URL);
  const text = lines.map(([k, v]) => `${k}: ${v}`).join("\n");
  await transport.sendMail({ from: process.env.SC_MAIL_FROM, to: process.env.SC_FORM_RECIPIENT, subject, text });
}

/** Einfacher Spam-Schutz: verstecktes Feld leer und mindestens 3 s Ausfüllzeit. */
export function looksLikeSpam(form: FormData, now = Date.now()): boolean {
  if (String(form.get("website_url") ?? "") !== "") return true;
  const t = Number(form.get("_t") ?? 0);
  return !t || now - t < 3000;
}
