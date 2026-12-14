# Aufwands- und Kostenschätzung

Stand: 14.12.2026 · Phase 0. Alle Werte sind **Schätzungen [A]** und vor Projektstart mit dem Auftraggeber zu bestätigen. Preise von Drittanbietern ändern sich; Stand und Quelle sind beim Entscheid zu prüfen.

## 1. Initialer Entwicklungsaufwand

Grundlage: Backlog ([PRODUCT_BACKLOG.md](PRODUCT_BACKLOG.md)), Entwicklung mit Claude Code durch eine erfahrene Person (Architektur, Review, Tests, Abnahme), Wiederverwendung aus SolutionForge und ASUPTA. Spannweite: optimistisch – realistisch. Enthalten: Tests, Dokumentation, Reviews. Projektleitung und Abstimmung separat.

| Phase | Inhalt | PT optimistisch | PT realistisch |
|---|---|---|---|
| 0 | Discovery & Architecture | 3 | 3 (erledigt) |
| 1 | Foundation & MVP-Teil 1 (Fundament, Content Studio, KI, Media) – nur «Must» | 42 | 55 |
| 2 | Website Studio, Event Studio, Migration, Go-live – nur «Must» | 58 | 77 |
| **MVP (1+2)** | | **100** | **132** |
| 3 | Social Media (Framework, Studio, Facebook, Instagram, LinkedIn, Kalender-Basis) | 19 | 25 |
| 4 | Newsletter, Kampagnen, Redaktionskalender | 19 | 25 |
| **Gesamt Phasen 1–4** | | **138** | **182** |
| Querschnitt | Projektleitung/Abstimmung (~10 %), Schulung (1 PT), Hypercare (2 PT) | 17 | 21 |
| 5 | Erweiterungen | nach Bedarf | |

«Realistisch» entspricht der Summe der Must-Stories im [Backlog](PRODUCT_BACKLOG.md); «optimistisch» setzt rund 25 % Beschleunigung durch Claude Code und reibungslose Zugänge (WordPress, Meta App Review) voraus. Should/Could-Stories sind nicht enthalten (ca. +10 PT).

**Hebel zur Reduktion (Entscheid D2):** MVP schlanker schneiden, z. B. Blockbibliothek zuerst nur für die 11 bestehenden Seiten (–5 PT), KI-Änderungsaufträge W-9 in Phase 3 verschieben (–5 PT), Wissensbasis nur manuell ohne Dokumentimport (–2 PT), Formulare vorerst über einen Formulardienst (–2 PT).

**Einsparung durch Wiederverwendung** (in den Werten bereits abgezogen): SolutionForge ca. 15–20 PT (Gerüst, Sicherheitsmodell, CI, Auth, Ablage, Queue), ASUPTA ca. 3–4 PT (LinkedIn, SEO-/Prerender-Muster, KI-Kostenledger).

**Hinweis Wiederverwendbarkeit:** Etwa 75 % des Aufwands (Plattform, Studios, Adapter) sind organisationsunabhängig. Organisationsspezifisch sind Design Registry und Migration des Aarbergerhus (ca. 35–40 PT). Eine weitere Organisation mit bestehender Blockbibliothek: ca. 5–15 PT (Design, Inhalte, Einrichtung).

**Kosten:** PT × vereinbarter Tagessatz. Beispielrechnung mit **angenommenem** Tagessatz CHF 1 200: MVP (inkl. anteiligem Querschnitt) ca. CHF 135 000–175 000; Phasen 1–4 inkl. Querschnitt ca. CHF 185 000–245 000. Der tatsächliche Satz ist offen (Entscheid D1).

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
