# Aufwands- und Kostenschätzung

Stand: 14.12.2026 · Phase 0. Alle Werte sind **Schätzungen [A]** und vor Projektstart mit dem Auftraggeber zu bestätigen. Preise von Drittanbietern ändern sich; Stand und Quelle sind beim Entscheid zu prüfen.

## 1. Initialer Entwicklungsaufwand

### 1.1 Mit Claude Code (Referenzwert SolutionForge) – massgebliche Schätzung

**Beleg [V]:** SolutionForge wurde mit Claude Code in Etappen umgesetzt. Die Etappen 0–4 (Monorepo, RLS, Administration, Freigabe-Workflow, GitHub-Anbindung, App-API; rund 10 000 Zeilen TypeScript/SQL inklusive Tests) entstanden laut Git-Historie an **einem Tag** (10.12.2026). Codeerstellung ist damit nicht mehr der Engpass. Der Aufwand liegt bei Steuerung und Review, bei Tests mit Menschen, beim Design-Feinschliff und bei externen Abhängigkeiten.

| Phase | Inhalt | Personentage Mensch [A] | Treiber des Aufwands |
|---|---|---|---|
| 0 | Discovery & Architecture | 1 (erledigt) | – |
| 1 | Fundament, Content Studio, KI, Media | 3–5 | Reviews, Prompt-Evals, Test mit Mitarbeitenden |
| 2 | Website Studio, Event Studio, Migration, Go-live | 6–10 | pixelgenauer Divi-Abgleich, Prüfung migrierter Inhalte, Abnahme, Go-live |
| **MVP (1+2)** | | **9–15** | |
| 3 | Social Media | 2–4 | Meta App Review und LinkedIn-Freigabe (Wartezeit, nicht Arbeit) |
| 4 | Newsletter, Kampagnen, Kalender | 2–4 | Template-Tests in E-Mail-Clients |
| Querschnitt | Workshops, Schulung, Hypercare | 3–5 | Termine mit dem Aarbergerhus |
| **Total Phasen 1–4** | | **16–28** | |

Die **Kalenderdauer** hängt vor allem von Zugängen (WordPress, Hosting, DNS), Entscheiden und Freigaben Dritter (Meta, LinkedIn) ab, nicht von der Programmierung. Bei schneller Zulieferung ist das MVP in **3–5 Wochen** realistisch.

**Kosten:** Personentage × vereinbarter Tagessatz, zuzüglich KI-Entwicklungskosten (Claude-Code-Abonnement bzw. API-Nutzung). Der Satz ist offen (Entscheid D1).

### 1.2 Klassische Schätzung (nur als Vergleich)

Ohne KI-gestützte Entwicklung würde das Backlog ([PRODUCT_BACKLOG.md](PRODUCT_BACKLOG.md), Must-Stories) rund **132 PT für das MVP** und **ca. 200 PT für Phase 1–4** inklusive Projektleitung erfordern. Die Personentage im Backlog bleiben als **relative Grösse** der Stories (Priorisierung, Reihenfolge) stehen, nicht als Zeitbudget.

**Einsparung durch Wiederverwendung:** SolutionForge (Gerüst, Sicherheitsmodell, CI, Auth, Ablage, Queue) und ASUPTA (LinkedIn, SEO-Muster, KI-Kostenledger) senken vor allem das Risiko, weil sie erprobte Muster liefern.

**Wiederverwendbarkeit:** Etwa 75 % der Plattform (Studios, Adapter, KI, Sicherheit) sind organisationsunabhängig. Für eine weitere Organisation mit bestehender Blockbibliothek fallen geschätzt 1–3 PT an (Design Registry, Inhaltsübernahme, Einrichtung).

## 2. Betriebskosten (monatlich, Aarbergerhus allein)

| Position | Annahme | CHF/Monat [A] |
|---|---|---|
| Hosting Studio + Worker (Container, 1 vCPU/1–2 GB) | CH/EU-PaaS | 15–50 |
| PostgreSQL verwaltet (klein, mit täglichem Backup) | CH/EU | 15–60 |
| Objektspeicher (Medien < 20 GB, Snapshots) | S3-kompatibel CH/EU | 2–10 |
| Öffentliche Website (statisch + CDN) | z. B. Cloudflare Pages/Workers oder gleiche Plattform | 0–25 |
| E-Mail-Versand (Formulare, Benachrichtigungen) | SMTP CH-Anbieter oder bestehendes Postfach | 0–15 |
| Monitoring / Error Tracking / Uptime | Free- oder kleine Tarife | 0–30 |
| Zusätzliche Backups (Offsite) | | 2–10 |
| **KI-Nutzung** (siehe 3.) | 300–1 000 Aufrufe | 10–60 |
| Domain/TLS | bestehend; TLS automatisch | 0 |
| **Summe Infrastruktur + KI** | | **ca. 45–260** |
| Mailchimp | bestehender oder neuer Tarif, abhängig von Kontaktzahl [prüfen] | 0–100+ |
| WhatsApp Business (nur Phase 5) | Gebühren pro Marketing-Konversation [prüfen] | variabel |
| Meta/LinkedIn-APIs | keine Gebühren für Publikation über die offiziellen APIs [prüfen] | 0 |
| Wartung & Support | Updates, Sicherheits-Patches, API-Änderungen der Kanäle, kleine Anpassungen | 1–2 PT/Monat |

Bei mehreren Organisationen teilen sich Studio, Datenbank und Worker die Infrastruktur; die Grenzkosten pro weiterer Organisation liegen überwiegend bei Speicher, KI und Website-Hosting.

## 3. KI-Kosten (Rechengrundlage)

Listenpreise Anthropic API (Stand Skill-Cache 03.11.2026, USD pro 1 Mio. Tokens): Claude Opus 5.5 Input 4 / Output 20; Claude Sonnet 5.5 Input 2 / Output 10; Claude Haiku 5.5 Input 0.10 / Output 0.50. Preise über Amazon Bedrock können abweichen [prüfen].

| Szenario | Aufrufe/Monat | Ø Tokens Input/Output | Opus 5.5 (USD) | Sonnet 5.5 (USD) |
|---|---|---|---|---|
| ruhig | 300 | 3 000 / 1 000 | ≈ 10 | ≈ 5 |
| normal | 600 | 5 000 / 1 200 | ≈ 26 | ≈ 13 |
| intensiv (Kampagnen, Migration-Nacharbeit) | 1 000 | 8 000 / 1 500 | ≈ 62 | ≈ 31 |

Einmalig in der Migration: Meta Descriptions und Alt-Texte für ca. 60 Seiten und 90 Bilder – unter USD 10.

**Kostensteuerung im System (Briefing §37):** Erfassung je Aufruf (`ai_execution`), Monatsübersicht pro Organisation, Budget mit Warnung (80 %) und Sperre (100 %), Prompt-Caching für den statischen Teil (Brand Profile, Systemprompt), kleine Kontexte.
