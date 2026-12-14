# Datenschutzkonzept

Stand: Phase 0 (Vorschlag). Briefing §28. Rechtsgrundlage: Schweizer Datenschutzgesetz (revDSG) und DSV; DSGVO nur, soweit Personen in der EU gezielt angesprochen werden (z. B. Newsletter-Empfänger in der EU) **[A]**. Keine Rechtsberatung – die definitive Beurteilung und die Anpassung der Datenschutzerklärung des Aarbergerhus erfolgen durch den Auftraggeber.

## 1. Welche Personendaten

| Kategorie | Wo | Zweck | Wer | Frist [A] |
|---|---|---|---|---|
| Benutzer (Name, E-Mail, Anmeldedaten) | SolutionContent DB | Zugang, Audit | Admin | Dauer der Mitgliedschaft, danach anonymisieren |
| Audit Log (Benutzer-ID, IP) | DB | Nachvollziehbarkeit | Admin | 10 Jahre (IP nach 90 Tagen entfernen) |
| Formulareingänge (Name, E-Mail, Nachricht, Gönnerbetrag) | DB (verschlüsselt) + E-Mail an Empfänger | Bearbeitung der Anfrage | Admin, definierte Empfänger | 12 Monate |
| Newsletter-Abonnenten | **nur Mailchimp** | Newsletter | Mailchimp | durch Mailchimp/Abmeldung |
| Namen in Inhalten (Künstler, Team, Testimonials) | DB, Website | Veröffentlichung | Redaktion | solange publiziert; Einwilligung der Personen liegt beim Aarbergerhus |
| Fotos von Personen | Medienbibliothek | Veröffentlichung | Redaktion | Nutzungsrechte-Ablauf |
| WhatsApp-Opt-ins (Stufe 2) | DB (verschlüsselt) | Versand | Admin | bis Abmeldung |
| Website-Besucher | keine Cookies, keine personenbezogene Analyse **[P]** | – | – | Server-Logs 14 Tage |

## 2. Datenstandorte und Auftragsbearbeiter

| Dienst | Zweck | Standort (Vorschlag) | Status |
|---|---|---|---|
| Hosting Studio + DB + Worker | Betrieb | Schweiz oder EU (siehe ADR-0005) | Entscheid D4 |
| Objektspeicher (Medien, Snapshots) | Medien | Schweiz oder EU | Entscheid D4 |
| CDN für die Website | Auslieferung | global (nur öffentliche Inhalte) | Entscheid D4 |
| KI-Anbieter (Claude) | Textverarbeitung | EU/CH (Bedrock-Region) oder USA (Anthropic API, mit Datenschutzvereinbarung) | Entscheid D5 |
| Meta, LinkedIn | Publikation | USA/Irland | nur öffentliche Inhalte, Konten des Aarbergerhus |
| Mailchimp (Intuit) | Newsletter | USA | heute schon im Einsatz? **[W]** – Auftragsbearbeitung durch Aarbergerhus |
| E-Mail-Versand (Formulare, Benachrichtigungen) | SMTP | Mailserver der Organisation oder CH-Anbieter | offen |
| Error Tracking | Fehler | EU/selbst gehostet, ohne Personendaten | offen |

Für jeden Auftragsbearbeiter: Vertrag/DPA, bei Übermittlung in die USA Swiss-U.S. Data Privacy Framework bzw. Standardvertragsklauseln **[A, durch Auftraggeber zu prüfen]**.

## 3. Grundsätze in der Umsetzung

- **Privacy by Design:** Empfängerlisten nie in SolutionContent; Formulareingänge verschlüsselt und befristet; keine Tracking-Cookies auf der Website (Cookie-Banner kann entfallen – Entscheid D11); Schriften selbst gehostet; YouTube mit Zwei-Klick-Lösung.
- **KI:** keine Personendaten aus Formularen oder Listen an die KI; Inhalte mit Namen (z. B. Künstler) sind ohnehin zur Veröffentlichung bestimmt. Beim Anbieter keine Nutzung zu Trainingszwecken (vertraglich, API-Standard) **[prüfen]**.
- **Betroffenenrechte:** Export und Löschung pro Person (Benutzer) und pro Formulareingang durch Admin.
- **Verzeichnis der Bearbeitungstätigkeiten:** Vorlage wird in Phase 1 erstellt.
- **Datenschutzerklärung der Website:** muss nach Migration angepasst werden (neue Auftragsbearbeiter, kein Tracking, Newsletter via Mailchimp) – Text liefert der Auftraggeber.
