# Entscheide, offene Entscheidungen und Risiken

Format nach dem Muster von SolutionForge (`docs/entscheide.md`). Architekturentscheide mit Alternativen stehen als ADR unter [`architecture/adr/`](architecture/adr/).

## 1. Getroffene Standardannahmen (Phase 0)

| Nr. | Thema | Annahme | Quelle |
|---|---|---|---|
| A1 | Projektform | Eigenständiges Repo `YannFlu/SolutionContent`; SolutionForge und ASUPTA werden nur gelesen, Muster kopiert | Briefing §3.1, §8 |
| A2 | Arbeitssprache | Doku und UI Schweizer Hochdeutsch; Code-Bezeichner englisch (Entitäten wie Briefing §24) | Briefing §10.3; abweichend von SolutionForge (deutsche Fachbezeichner), weil SolutionContent international wiederverwendbar sein soll |
| A3 | Zeitzone | Speicherung UTC, Anzeige/Planung `Europe/Zurich` | Briefing §21 |
| A4 | Website einsprachig | Deutsch, Datenmodell mehrsprachfähig | Inventar [V] |
| A5 | Splash bleibt | `/` bleibt Splash, `/start/` bleibt Startseite (kein Redesign) | Briefing §2 |
| A6 | Kein Tracking | Neue Website ohne Tracking-Cookies; Analytics cookiefrei oder serverseitig | Privacy by Design |
| A7 | Testdaten | Fiktive Personen auf `.example`; öffentliche Inhalte des Aarbergerhus nur für Migration/Staging | CLAUDE.md |
| A8 | Inventar | Öffentlicher Crawl am 14.12.2026; Netzwerkfreigabe für `aarbergerhus.ch`/`asupta.ch` in der Cloud-Umgebung eingerichtet | – |


### Phase 1 (Fundament, Content, Events, Medien, KI)

| Nr. | Thema | Annahme | Quelle |
|---|---|---|---|
| A9 | Start ohne Angaben des Aarbergerhus | Der Auftraggeber hat am 14.12.2026 entschieden, mit der Umsetzung zu beginnen, bevor die Informationen des Aarbergerhus vorliegen. Alles, was davon abhängt (Hosting, Anmeldung, KI-Zugang, Kanäle), bleibt per Umgebungsvariable konfigurierbar. | Auftraggeber |
| A10 | Anmeldung | Microsoft Entra ID, sobald `AUTH_MICROSOFT_ENTRA_ID_*` gesetzt sind; lokal die Entwicklungsanmeldung mit Seed-Personen (nie in Production). E-Mail-Link folgt nach Entscheid D3. | D3 offen |
| A11 | KI-Anbieter | Umgesetzt: Anthropic API direkt (`SC_AI_PROVIDER=anthropic`, Modell `claude-opus-5-5`, Effort `low`, serverseitige Ausweichmodelle `fallbacks: "default"`) und ein Mock-Provider (Standard ausserhalb Production). Amazon Bedrock folgt, falls D5 so entschieden wird. | D5 offen |
| A12 | Textformat | Phase 1 speichert einfachen Text mit Absätzen. Rich Text (Tiptap mit Positivliste) kommt mit dem Block-Editor des Website Studio. | Aufwand |
| A13 | Autosave und Versionen | Autosave 2 s nach der letzten Eingabe in den Arbeitsstand (keine Version). Eine unveränderliche Version entsteht bei «Version speichern», beim Einreichen und beim Wiederherstellen. | Briefing §10.3 |
| A14 | KI-Entwurf aus dem Dashboard | «Entwurf mit KI erstellen» legt einen **Entwurf** an (bewusste Aktion der Person), nie eine Freigabe. Platzhalter bleiben markiert und verhindern das Einreichen. | AI_GOVERNANCE |
| A15 | Medien | Speicher Dateisystem (`SC_STORAGE_PATH`); S3 in CH/EU mit Entscheid D4. JPEG/PNG/WebP bis 25 MB, PDF bis 20 MB, Typ per Dateisignatur. SVG ist nicht erlaubt. Zuschnitte/Varianten folgen mit dem Worker. Auslieferung nur an Mitglieder, mit `nosniff` und Sandbox-CSP. | Briefing §16 |
| A16 | KI-Kosten in CHF | Listenpreis USD × Kurs 0.90 (`SC_AI_USD_CHF`). Mock-Aufrufe kosten 0. | Annahme |
| A17 | KI-Budget | Standard CHF 50 pro Monat und Organisation; bei 100 % gesperrt, manuelles Arbeiten bleibt möglich. | Briefing §37 |
| A18 | Personen | Personen sind organisationsübergreifend. Ändern darf man nur den eigenen Datensatz; Deaktivieren und Rollen gelten pro Mitgliedschaft. Die letzte Administratorin bzw. der letzte Administrator kann nicht entfernt werden. | Muster SolutionForge A22 |
| A19 | Worker | Noch nicht gestartet, weil Phase 1 nichts veröffentlicht. `completePastEvents()` ist vorbereitet und läuft ab Phase 2 täglich im Worker. | Phase 2 |
| A20 | Vier-Augen-Prinzip | Pro Organisation einschaltbar (`require_four_eyes`), Standard aus. | Briefing §27 |


### Phase 2 (Website Studio, öffentliche Website, Migration)

| Nr. | Thema | Annahme | Quelle |
|---|---|---|---|
| A21 | Textformat der Website | «Markdown-Light»: Absätze, **fett**, *kursiv*, Links, Listen, Zwischentitel. Der Renderer maskiert jedes HTML; damit ist XSS über Inhalte ausgeschlossen. Ein WYSIWYG-Editor (Tiptap) kann später darauf aufsetzen. | Security vor Komfort |
| A22 | Blöcke und Design Lock | Blocktypen und Felder sind in `packages/design` als Schemas festgelegt; nicht vorgesehene Felder (Farbe, Schrift, CSS) werden beim Speichern verworfen. Hintergründe nur aus der Palette der Design Registry. | Briefing §12.3 |
| A23 | Website-Ausgabe | Die öffentliche Website liest bei jedem Aufruf den Zeiger `current.json` und hält den Stand im Speicher; kein ISR/Revalidierungsaufruf nötig. Studio und Datenbank werden nicht gebraucht. | ADR-0003 |
| A24 | Veröffentlichen | Freigegebene Seiten werden gesammelt mit «Website veröffentlichen» live (sofort oder geplant), als Publikationsauftrag in der Outbox. Der Worker läuft als eigener Prozess; für kleine Installationen und Tests optional im Studio (`SC_WORKER_IN_STUDIO=true`). | Briefing §21, CLAUDE.md |
| A25 | Agenda | Kommende und vergangene Veranstaltungen werden zur Anzeigezeit bestimmt, nicht beim Veröffentlichen. | Briefing §15.2 |
| A26 | Formulare | Die Website versendet Formulareingänge per E-Mail, sobald SMTP und Empfänger konfiguriert sind. Ohne Konfiguration nimmt sie keine Daten an und verweist auf die E-Mail-Adresse (keine verlorenen Anfragen). Speicherung in der Datenbank folgt mit Entscheid zu Empfängern/Fristen. | D8 offen |
| A27 | Newsletter-Anmeldung | Bis zur Mailchimp-Anbindung (Phase 4, D16) nimmt die Website keine Anmeldungen an und verweist auf die E-Mail-Adresse. | Briefing §18.6 |
| A28 | Migration | Quelle ist die öffentliche Website (nur GET). Seiten werden als **freigegebene** Versionen angelegt und erst mit «Website veröffentlichen» live. Beiträge «Rückblicke» werden Veranstaltungen (Datum aus dem Text, sonst Sitemap-Datum mit Hinweis im Bericht). Archivseiten leiten auf `/veranstaltungen/` bzw. `/blog/` weiter (Vorschlag D9). PDF-Adressen unter `/wp-content/uploads/` leiten auf die neuen Medien weiter. | MIGRATION_STRATEGY |
| A29 | Logo | Bis die Logo-Datei aus WordPress übernommen ist, zeichnet die Design Registry das Logo als Schriftzug in Cormorant Garamond nach. | offen |
| A30 | YouTube | Zwei-Klick-Lösung: Die Website zeigt einen Link statt einer Einbettung; Daten gehen erst nach Klick an YouTube. | Datenschutz |

## 2. Offene Entscheidungen (für den Auftraggeber)

| Nr. | Frage | Optionen | Empfehlung |
|---|---|---|---|
| D1 | Vertrags- und Kostenrahmen, Tagessatz | – | festlegen vor Phase 1 |
| D2 | MVP-Umfang | (a) Phase 1+2 wie vorgeschlagen · (b) schlanker (siehe Hebel in COST_ESTIMATE) · (c) nur Phase 1 | **(a)**, Hebel bei Budgetdruck |
| D3 | Anmeldung | (a) Microsoft Entra ID (falls Aarbergerhus M365 nutzt) · (b) E-Mail-Link · (c) beides | **(c)**: Entra für Organisationen mit M365, E-Mail-Link als Standard – Aarbergerhus-Umfeld klären |
| D4 | Hosting | siehe [ADR-0005](architecture/adr/0005-hosting.md) | Studio/DB/Worker auf CH-PaaS, Website statisch über CDN |
| D5 | KI-Anbieter/Datenstandort | (a) Claude über Amazon Bedrock EU/CH (wie SolutionForge) · (b) Anthropic API direkt | siehe [ADR-0004](architecture/adr/0004-ki-anbieter.md) – **(a)** aus Datenschutzsicht, **(b)** einfacher/aktueller |
| D6 | KI-Modell | Claude Opus 5.5 (Qualität) oder günstigeres Modell | Opus 5.5 als Standard; Kosten ≤ CHF 60/Monat erwartet |
| D7 | Rollenmodell Aarbergerhus | wer ist Editor/Publisher/Admin, Vier-Augen-Prinzip ja/nein | Workshop |
| D8 | Zugänge für Phase B | WordPress-Admin, Hosting, DNS, Mailchimp, Facebook-Seite | befristete Zugänge erteilen |
| D9 | Archiv-URLs `/tag/*`, `/author/*` | (a) 301 auf Listen · (b) nachbauen | **(a)** (kein Inhalt, SEO-neutral) |
| D10 | Kontakt | (a) `mailto:` wie heute · (b) zusätzlich Kontaktformular | **(a)**, (b) optional |
| D11 | Cookie-Banner | entfällt ohne Tracking/Cookies vs. beibehalten | entfällt – rechtlich durch Auftraggeber bestätigen |
| D12 | Kleine sichtbare Korrekturen bei der Migration (Tippfehler «Anmledung», doppelte Beitragstitel, fehlende Alt-Texte) | korrigieren vs. 1:1 | korrigieren nach Freigabe-Liste |
| D13 | Navigation Studio | 12 Bereiche flach (Briefing) vs. gruppiert (Vorschlag); englische Modulnamen vs. deutsche («Inhalte», «Veranstaltungen», «Medien») | gruppiert, deutsche Namen für Mitarbeitende |
| D14 | Gemeinsame Basis mit SolutionForge | (a) kopieren (unabhängig) · (b) gemeinsames Paket extrahieren | **(a)** jetzt, (b) prüfen nach MVP |
| D15 | Social-Konten | Existieren Instagram- und LinkedIn-Konten des Aarbergerhus? | Klärung vor Phase 3 |
| D16 | Mailchimp | Wird Mailchimp heute genutzt? Tarif, Audience, Kontaktzahl | Klärung vor Phase 4 |
| D17 | Staging-Domain | `neu.aarbergerhus.ch` (DNS-Eintrag nötig) vs. Plattform-URL | Plattform-URL, keine DNS-Änderung |

## 3. Technische Risiken

| Nr. | Risiko | Wahrscheinlichkeit | Wirkung | Massnahme |
|---|---|---|---|---|
| R1 | Pixelgenaue Nachbildung des Divi-Layouts aufwendiger als geschätzt (Divi erzeugt viele Sonderfälle) | mittel | Termin/Kosten | Theme-Export in Phase B, Screenshot-Diff früh, Abweichungsliste mit Auftraggeber abstimmen |
| R2 | Kein oder später WordPress-Zugang | mittel | Migration unvollständig (Originale, Formular-Empfänger) | Fallback HTML-Crawl (bereits vorhanden), Zugänge früh anfordern |
| R3 | Veranstaltungsdaten unstrukturiert im Text | hoch | manuelle Nacharbeit | Parser + Prüfliste, ca. 49 Einträge – überschaubar |
| R4 | Mitarbeitende nutzen das System nicht (zu komplex) | mittel | Projektnutzen | aufgabenorientierte UI, frühe Tests mit 2–3 Personen am Prototyp, Zielwerte §35 messen |
| R5 | Meta App Review / LinkedIn Community Management API Freigabe verzögert oder abgelehnt | mittel | Phase 3 | früh beantragen, manueller Ersatz (Kopieren) bleibt nutzbar |
| R6 | API-Änderungen der Plattformen | hoch (laufend) | Wartung | Adapter isoliert, Versionen gepinnt, Monitoring, Wartungsbudget |
| R7 | KI erfindet Fakten | mittel | Reputation | Platzhalterpflicht, Wissensbasis mit Gültigkeit, Evals, menschliche Freigabe |
| R8 | DNS-Umstellung stört E-Mail | gering | hoch | nur `@`/`www`-Einträge ändern, Ist-Zustand sichern, Mail-Test im Cutover |
| R9 | Single Point of Knowledge (eine Person + Claude Code) | mittel | Betrieb | Doku, ADRs, CLAUDE.md, Tests; Betriebshandbuch |
| R10 | Auth.js 5 noch Beta (wie in SolutionForge) | gering | Sicherheit/Wartung | Version pinnen, Updates beobachten; Alternative Better Auth prüfen |
| R11 | Bildrechte unklar (migrierte Fotos) | mittel | rechtlich | Rechtefelder, Liste «Rechte unbekannt» an Aarbergerhus |
| R12 | Kosten Drittanbieter steigen (Mailchimp, WhatsApp) | mittel | Betrieb | Adapter austauschbar, Kosten im Dashboard |

## 4. Technische Entscheide (vorgeschlagen, siehe ADR)

| Nr. | Entscheid | ADR |
|---|---|---|
| T1 | Monorepo (pnpm), Next.js 16 für Studio und Website, separater Worker | [0001](architecture/adr/0001-stack-und-monorepo.md) |
| T2 | PostgreSQL + Drizzle + RLS auf `organization_id` | [0002](architecture/adr/0002-datenbank-und-organisationstrennung.md) |
| T3 | Website aus publizierten Snapshots (entkoppelt vom Studio) | [0003](architecture/adr/0003-website-entkopplung-snapshots.md) |
| T4 | KI-Anbieter Claude hinter Provider-Abstraktion | [0004](architecture/adr/0004-ki-anbieter.md) |
| T5 | Hosting plattformneutral (Docker), Website statisch/CDN | [0005](architecture/adr/0005-hosting.md) |
| T6 | Eigener Block-Editor auf Basis Formular + Vorschau statt Headless-CMS-Produkt | [0006](architecture/adr/0006-eigenes-cms-statt-headless-produkt.md) |
