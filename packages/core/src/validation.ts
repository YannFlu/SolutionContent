/** Eingabeprüfung an der Grenze (Zod). Meldungen in Schweizer Hochdeutsch. */
import { z } from "zod";
import { schema } from "@solutioncontent/database";

const text = (max: number, label: string) => z.string().trim().max(max, `${label}: höchstens ${max} Zeichen.`);
const httpsUrl = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => v === "" || /^https:\/\/[^\s]+$/.test(v), "Bitte eine Adresse beginnend mit https:// angeben.");

export const contentCreateInput = z.object({
  type: z.enum(schema.contentType.enumValues),
  title: text(200, "Titel").min(1, "Bitte einen Titel angeben."),
  body: text(50_000, "Text").default(""),
  eventId: z.string().uuid().optional(),
});

export const contentSaveInput = z.object({
  title: text(200, "Titel").min(1, "Bitte einen Titel angeben."),
  body: text(50_000, "Text"),
  summary: text(500, "Zusammenfassung").default(""),
});

export const eventInput = z
  .object({
    title: text(200, "Titel").min(1, "Bitte einen Titel angeben."),
    subtitle: text(200, "Untertitel").default(""),
    eventType: text(80, "Art").min(1, "Bitte die Art angeben."),
    shortDescription: text(500, "Kurzbeschreibung").default(""),
    description: text(20_000, "Beschreibung").default(""),
    organizer: text(200, "Veranstalter").default(""),
    artists: text(1000, "Künstler").default(""),
    /** Lokale Zeit Europe/Zurich, Format YYYY-MM-DDTHH:MM */
    startsLocal: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Bitte Datum und Beginn angeben."),
    endsLocal: z.string().regex(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})?$/).default(""),
    venue: text(200, "Ort").default(""),
    priceText: text(200, "Eintritt").default(""),
    priceAmount: z
      .string()
      .trim()
      .regex(/^(\d{1,6}([.,]\d{1,2})?)?$/, "Bitte einen Betrag wie 25 oder 25.50 angeben.")
      .default(""),
    ticketUrl: httpsUrl.default(""),
    registrationUrl: httpsUrl.default(""),
    capacity: z.string().trim().regex(/^\d{0,6}$/, "Bitte eine ganze Zahl angeben.").default(""),
    contactPerson: text(200, "Kontaktperson").default(""),
  });

export const knowledgeInput = z.object({
  area: text(60, "Bereich").min(1, "Bitte einen Bereich wählen."),
  title: text(200, "Titel").min(1, "Bitte einen Titel angeben."),
  body: text(20_000, "Inhalt").min(1, "Bitte einen Inhalt angeben."),
  sourceNote: text(500, "Quelle").default(""),
  validUntil: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/).default(""),
});

export const brandInput = z.object({
  toneOfVoice: text(2000, "Tonalität"),
  doList: text(2000, "Gewünscht"),
  dontList: text(2000, "Vermeiden"),
  defaultHashtags: text(500, "Hashtags"),
  address: text(200, "Adresse"),
  postalCode: text(10, "PLZ"),
  city: text(100, "Ort"),
  phone: text(50, "Telefon"),
  email: z.string().trim().max(200).refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Bitte eine gültige E-Mail-Adresse angeben."),
  website: httpsUrl,
});

export const inviteInput = z.object({
  name: text(200, "Name").min(1, "Bitte einen Namen angeben."),
  email: z.string().trim().toLowerCase().max(200).regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Bitte eine gültige E-Mail-Adresse angeben."),
  roles: z.array(z.enum(schema.roleKey.enumValues)).min(1, "Bitte mindestens eine Rolle wählen."),
});

/** Feldfehler für Formulare: { feld: meldung }. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_");
    out[key] ??= issue.message;
  }
  return out;
}
