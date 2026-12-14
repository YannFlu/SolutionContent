import { currentSite } from "@/lib/site";

/**
 * Newsletter-Anmeldung: Mailchimp bleibt führend für Abonnenten (Briefing §18.6).
 * Die Anbindung folgt in Phase 4 (Entscheid D16). Bis dahin werden keine
 * Personendaten angenommen; die Seite verweist auf die E-Mail-Adresse.
 */
export async function POST(req: Request) {
  const site = await currentSite();
  return Response.redirect(new URL(`/danke/?status=newsletter&email=${encodeURIComponent(site?.site.contact.email ?? "")}`, req.url), 303);
}
