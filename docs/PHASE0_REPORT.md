# Phase 0 – Bericht und Entscheidungsvorlage

**Projekt:** SolutionContent · **Pilot:** Stiftung Aarbergerhus · **Stand:** 14.12.2026 · **Status:** zur Prüfung durch den Auftraggeber

Legende: **[V]** verifiziert · **[A]** Annahme · **[P]** Architekturvorschlag · **[O]** offen

---

## 1. Executive Summary

- **Ausgangslage [V]:** aarbergerhus.ch läuft auf WordPress 7.2 mit dem Page Builder **Divi**. 11 Inhaltsseiten, 49 Beiträge (48 davon Veranstaltungs-Rückblicke), 30 automatisch erzeugte Archivseiten, ca. 150 Medien. Veranstaltungen sind nicht strukturiert erfasst – die Agenda auf der Website ist derzeit leer. Keine Meta Descriptions, keine Open-Graph-Daten, rund 60 % der Bilder ohne Alt-Text.
- **Vorschlag [P]:** Eine eigenständige, organisationsunabhängige Plattform nach dem Muster von **SolutionForge** (gleicher Stack: Next.js, PostgreSQL mit Row Level Security, Drizzle, Auth.js, Outbox-Queue, Docker). Die öffentliche Website wird als **eigene App** aus **publizierten Snapshots** ausgeliefert und bleibt online, auch wenn die Redaktionsplattform ausfällt. Das Design der heutigen Website wird in einer **Design Registry** nachgebaut (kein Redesign) und für die Redaktion gesperrt (Design Lock).
- **Wiederverwendung [V/P]:** Aus SolutionForge werden Gerüst, CI, Sicherheitsmodell (RLS, `ausfuehren()`, Protokoll), Anmeldung, Dateiablage, Queue und Designsystem übernommen. Aus ASUPTA werden der produktive **LinkedIn-Adapter**, SEO-/Prerender-Muster und das KI-Kostenledger übernommen.
- **MVP [P]:** Phase 1 + 2 – Content Studio mit KI, Media Studio, Event Studio, **Website Studio mit Migration der bestehenden Website**. Social-Media-Publikation, Mailchimp, Kampagnen folgen in Phase 3/4; bis dahin erzeugt das MVP alle Kanaltexte zum Kopieren.
- **Aufwand [A]:** Mit Claude Code nach dem Referenzwert von SolutionForge (Etappen 0–4 an einem Tag) braucht das MVP **9–15 Personentage** für Steuerung, Review, Tests und Abnahme, Phasen 1–4 insgesamt **16–28 PT**. Die Dauer bestimmen vor allem Zugänge und Freigaben Dritter. Klassisch gerechnet wären es ca. 132 bzw. 200 PT. **Betrieb:** ca. CHF 45–260 pro Monat für Infrastruktur und KI (ohne Mailchimp und Wartung).
- **KI-Governance [P]:** KI schlägt nur vor, erfindet keine Fakten (Platzhalterpflicht), hat keine Schreibwerkzeuge, publiziert nie selbst. Jeder Aufruf mit Kosten protokolliert, Budget pro Organisation.
- **Empfehlung:** Architektur und MVP-Umfang freigeben, Entscheide D1–D8 treffen, Zugänge für die technische Analyse (WordPress, Hosting, DNS, Mailchimp, Facebook) erteilen und Phase 1 starten.

## 2. Analyse der Ausgangslage

Details: [WEBSITE_INVENTORY.md](WEBSITE_INVENTORY.md) mit [URL-Inventar](migration/url-inventory.csv), [Medieninventar](migration/media-inventory.csv) und [Screenshots](migration/screenshots/).

| Thema | Befund | Folge für SolutionContent |
|---|---|---|
| Technik [V] | WordPress 7.2, Divi, Cookie-Notice-Plugin, Google Fonts extern | Divi-Layout muss nachgebaut werden; Schriften selbst ausliefern |
| Struktur [V] | Splash `/`, Startseite `/start/`, lange Seiten mit Sprungmarken-Menü | Struktur 1:1 übernehmen, Sprungmarken unterstützen |
| Veranstaltungen [V] | als Beiträge (Kategorie «Rückblicke»), Datum im Fliesstext, Agenda leer | strukturiertes Event-Modell mit automatischer Agenda – grösster Mehrwert |
| Formulare [V] | 3 Divi-Formulare (Gönner, Anmeldung 30 Jahre, Newsletter); Kontakt per `mailto:` | Formular-Block mit Spam-Schutz, Newsletter direkt zu Mailchimp |
| SEO [V] | Titel ja; Descriptions, OG, strukturierte Daten nein | Migration verbessert SEO ohne Designänderung |
| Integrationen [V] | Facebook verlinkt, YouTube eingebettet, Eventfrog-Links; Mailchimp im Quelltext referenziert | Instagram/LinkedIn-Konten klären [O] |
| Nicht öffentlich [W] | Plugins, Formular-Empfänger, Mailchimp-Konto, Hosting, DNS/E-Mail-Einträge, Medien-Originale | Zugänge für Phase B nötig |

## 3. Wiederverwendungsanalyse SolutionForge und Analyse ASUPTA.ch

Siehe [REFERENCE_ANALYSIS.md](REFERENCE_ANALYSIS.md) (Befund, Übernahme-Tabelle, Gap-Analyse).

## 4. Architektur

Siehe [SOLUTION_ARCHITECTURE.md](SOLUTION_ARCHITECTURE.md) (Diagramm über alle 6 Layer, Bausteine, Ausfallverhalten, Umgebungen) und ADR [0001](architecture/adr/0001-stack-und-monorepo.md)–[0006](architecture/adr/0006-eigenes-cms-statt-headless-produkt.md).

```mermaid
flowchart LR
  R[Redaktion] --> S[Studio<br/>Next.js]
  S --> DB[(PostgreSQL<br/>RLS)]
  S --> AI[KI-Service<br/>Claude]
  S -->|Freigabe → Job| W[Worker]
  W -->|Snapshot| O[(Objektspeicher)]
  O --> WEB[Website<br/>aarbergerhus.ch]
  W --> SOC[Facebook · Instagram · LinkedIn]
  W --> MC[Mailchimp]
  S -.->|Text kopieren| WA[WhatsApp]
```

## 5. Datenmodell

Siehe [DATA_MODEL.md](DATA_MODEL.md): alle 35 Pflichtentitäten aus Briefing §24 plus Ergänzungen (Renditions, Releases, Redirects, Formulare, Änderungsvorschläge), ER-Diagramm, Statusmodelle, Validierung, Indizes, Lösch- und Archivierungskonzept.

## 6. UI/UX-Konzept und Prototyp

Siehe [UI_UX_CONCEPT.md](UI_UX_CONCEPT.md). Prototyp: [`prototype/index.html`](../prototype/index.html) – im Browser öffnen. Enthält Dashboard, Veranstaltung in 3 Schritten mit KI-Kommunikationspaket, Website Studio mit Block-Editor im Aarbergerhus-Design und Design Lock, Versionsvergleich, KI-Änderungsauftrag mit Diff, Freigaben, Content/Media/Social/Newsletter (mit Versandbestätigung), Kalender, Wissensbasis, Einstellungen. Screenshots: [`prototype/screenshots/`](../prototype/screenshots/).

## 7. Integrationsmatrix

Siehe [INTEGRATION_ARCHITECTURE.md](INTEGRATION_ARCHITECTURE.md) §2. Kernaussagen: Website und LinkedIn technisch geklärt; Facebook/Instagram brauchen Meta App Review; WhatsApp nur manuell (Stufe 1) im Plan bis Phase 5; Mailchimp ohne Kopie der Empfängerdaten.

## 8. Migrationsstrategie

Siehe [MIGRATION_STRATEGY.md](MIGRATION_STRATEGY.md): Phasen A–G, Divi-Modul-Mapping, alle 90 URLs erhalten oder weitergeleitet, Screenshot-Diff als Abnahmegrundlage, Cutover-Plan mit Schutz der E-Mail-DNS-Einträge und Rollback in Minuten.

## 9. Security- und Datenschutzkonzept

Siehe [SECURITY_CONCEPT.md](SECURITY_CONCEPT.md) und [PRIVACY_CONCEPT.md](PRIVACY_CONCEPT.md), KI: [AI_GOVERNANCE.md](AI_GOVERNANCE.md).

## 10. Backlog, MVP, Aufwand, Betriebskosten

- Backlog und MVP-Abgrenzung: [PRODUCT_BACKLOG.md](PRODUCT_BACKLOG.md)
- Roadmap: [ROADMAP.md](ROADMAP.md)
- Aufwand und Betriebskosten: [COST_ESTIMATE.md](COST_ESTIMATE.md)

| Personentage (mit Claude Code) [A] | von | bis |
|---|---|---|
| MVP (Phase 1+2) | 9 PT | 15 PT |
| Phase 3 Social | 2 PT | 4 PT |
| Phase 4 Newsletter/Kampagnen | 2 PT | 4 PT |
| Workshops, Schulung, Hypercare | 3 PT | 5 PT |
| **Total Phase 1–4** | **16 PT** | **28 PT** |
| Betrieb pro Monat (Infrastruktur + KI) | CHF 45 | CHF 260 |

## 11. Technische Risiken und offene Entscheidungen

Siehe [DECISIONS.md](DECISIONS.md) §2 (17 offene Entscheide) und §3 (12 Risiken). Die drei grössten Risiken: Aufwand der pixelgenauen Divi-Nachbildung (R1), Zugang zu WordPress/Hosting (R2), Akzeptanz bei den Mitarbeitenden (R4).

## 12. Verifiziert – Annahme – Vorschlag – offen

| Kategorie | Beispiele |
|---|---|
| **Verifiziert** | Website-Technik, Seiten, Beiträge, Medien, Formulare, SEO-Zustand, Farben/Schriften; Code und Stack von SolutionForge und ASUPTA |
| **Annahmen** | Aufwände, Betriebskosten, Tagessatz, Divi-Breakpoints, Löschfristen, Tempo wie SolutionForge |
| **Architekturvorschläge** | Monorepo, Snapshot-Website, RLS, eigenes Content-Modell, gruppierte Navigation, MVP-Schnitt |
| **Offen** | Hosting, KI-Zugang, Anmeldung, Rollen, Social-Konten, Mailchimp-Nutzung, alle Punkte mit WordPress-Zugang |

---

## 13. Entscheidungsvorlage für den Auftraggeber

Bitte je Punkt ankreuzen bzw. ergänzen.

| # | Entscheid | Empfehlung | ☐ Zustimmung / Alternative |
|---|---|---|---|
| 1 | Architektur gemäss SOLUTION_ARCHITECTURE und ADR 0001–0006 freigeben | freigeben | |
| 2 | MVP = Phase 1 + 2 (D2) | freigeben | |
| 3 | Kosten-/Vertragsrahmen und Tagessatz (D1) | festlegen | |
| 4 | Hosting (D4): CH/EU-PaaS für Studio/DB, Website über CDN | freigeben, Anbieter wählen | |
| 5 | KI-Anbieter (D5): Claude über Bedrock EU/CH **oder** Anthropic API; Modell Opus 5.5 (D6) | wählen | |
| 6 | Anmeldung (D3): Entra ID und/oder E-Mail-Link | wählen | |
| 7 | Zugänge für Phase B (D8): WordPress-Admin (befristet), Hosting/Backup, DNS-Übersicht, Mailchimp, Facebook-Seite | erteilen | |
| 8 | Ansprechperson(en) im Aarbergerhus und Rollenmodell (D7); 2–3 Personen für Prototyp-Test | benennen | |
| 9 | Navigation und deutsche Modulnamen im Studio (D13) | gruppiert, deutsch | |
| 10 | Kleine Korrekturen bei der Migration erlaubt (D12), Cookie-Banner entfällt (D11) | ja, nach Liste | |

**Nächste Schritte nach Freigabe:**
1. Workshop (1–2 h) mit dem Aarbergerhus: Prototyp testen, Rollen, Abläufe, Kanäle.
2. Zugänge einrichten, Phase B (technische Analyse) parallel zum Start von Phase 1.
3. Meta-Business-Konto/App-Review früh vorbereiten (Vorlaufzeit für Phase 3).
4. Phase 1 als Folge kleiner Pull Requests (F-1 … M-4), Review nach jedem Arbeitspaket.

Die Implementierung beginnt erst nach dieser Freigabe (Briefing §39).
