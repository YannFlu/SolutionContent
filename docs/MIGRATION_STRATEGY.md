# Migrationsstrategie www.aarbergerhus.ch

Stand: Phase 0 (Vorschlag). Briefing §2, §29, §34.1. Ausgangslage: [WEBSITE_INVENTORY.md](WEBSITE_INVENTORY.md).

**Grundsatz:** Die WordPress-Website bleibt bis zum ausdrücklich freigegebenen Go-live **unverändert produktiv**. Es gibt keine automatischen Änderungen an WordPress, am Hosting oder an DNS. Kein Redesign: Die neue Website muss visuell und funktional der heutigen entsprechen.

## Phase A – Inventarisierung ✔ (öffentlicher Teil erledigt)

Erledigt am 14.12.2026: Crawl aller 90 Sitemap-URLs, URL-, Inhalts-, Medien-, Formular-, SEO- und Integrationsinventar, Screenshots in drei Ansichten. Offen: Positionen, die WordPress-Zugang brauchen (Inventar §9).

## Phase B – Technische Analyse (braucht Zugang)

Benötigt vom Aarbergerhus (Entscheid D8): WordPress-Admin-Konto (nur lesend genügt nicht für Export → Administrator, zeitlich befristet), Hosting-Zugang (lesend) oder Backup-Datei, DNS-Übersicht.

Arbeiten: WordPress-Export (WXR) und Datenbank-Dump **als Kopie**, Divi-Theme-Builder-Export (Header/Footer/Layouts als JSON), Theme-Optionen (Farben, Breakpoints, Custom CSS), Plugin-Liste, Formular-Konfiguration (Empfänger), Newsletter-Verknüpfung, Medienbibliothek (Originale), Weiterleitungen, Benutzerkonten (nur zur Rollenplanung), DNS-Einträge inkl. **MX, SPF, DKIM, DMARC** dokumentieren.

## Phase C – Design Reconstruction (Phase 2 des Projekts)

1. Design Registry `aarbergerhus` aus Theme-Optionen und Messwerten aufbauen (Farben, Schriften lokal, Abstände, Breakpoints).
2. Globale Komponenten: Splash, TopNav (Desktop-Dropdown, Mobile-Menü), Kopfband, Footer.
3. Blöcke gemäss [DESIGN_REGISTRY.md](DESIGN_REGISTRY.md) §2.5.
4. **Visueller Regressionstest:** Playwright erstellt für jede Seite Screenshots alt (WordPress) und neu (Staging) in 1440/820/390 px; Pixel-Diff mit Schwelle (z. B. ≤ 2 % abweichende Pixel je Viewport, Abweichungen begründet); Bericht als Abnahmegrundlage.
5. Medien und Schriften nur verwenden, wenn Nutzungsrechte geklärt (Bilder: Aarbergerhus; Schriften: OFL).

## Phase D – Content Migration

Ein einmaliges, wiederholbares Skript `scripts/migrate-wordpress` (Quelle: WXR/REST-Export bzw. HTML-Crawl als Fallback):

| Quelle | Ziel | Regel |
|---|---|---|
| Seiten (Divi-Shortcodes) | `website_page` + `page_version` + `page_block` | Divi-Module → Blocktypen (Mapping-Tabelle: `et_pb_text` → `text`, `et_pb_image` + Text → `image-text`, `et_pb_toggle` → `room-accordion`, `et_pb_testimonial` → `testimonials`, `et_pb_gallery` → `gallery`, `et_pb_fullwidth_slider` → `hero-slider`, `et_pb_blog` → `event-list`/`post-grid`, `et_pb_contact_form` → `form`, `et_pb_signup` → `newsletter-signup`, `et_pb_video` → `video`, `et_pb_button`/`et_pb_promo` → `cta`); unbekannte Module werden gemeldet, nicht geraten |
| Beiträge «Rückblicke» (48) | `event` (Status Durchgeführt) + `content_item` | Datum/Zeit per Parser aus Text («Freitag 13.02.26 19:30») + **manuelle Prüfliste** für nicht erkennbare Daten; Flyer → `document_ids`; Eventfrog-Links → `ticket_url` |
| Beitrag «Blog» (1) | `content_item` Typ News | – |
| Medien | `media_asset` (Original) + Renditions | Dubletten per SHA-256; Alt-Text übernehmen, fehlende als Aufgabe (KI-Vorschlag, menschliche Freigabe) |
| Menü | `navigation_item` | inkl. Sprungmarken |
| Titel, Canonical | `page_version.seo` | Meta Descriptions neu (KI-Vorschlag, Freigabe durch Redaktion) |
| Kontaktdaten | `brand_profile.contact` | zentral |
| Formulare | `form_definition` | Felder 1:1, Empfänger aus Phase B |
| Rechtstexte | `legal`-Seite(n) | unverändert übernehmen; Datenschutz anpassen (Auftraggeber) |

**URLs:** Alle Seiten- und Beitrags-URLs bleiben identisch (Pfad mit abschliessendem `/`). Archivseiten (`/tag/*`, `/author/*`, `/category/*`): Vorschlag 301 auf `/veranstaltungen/` bzw. `/blog/`, alternativ als gefilterte Listen nachbauen (Entscheid D9). `/` bleibt Splash (oder Entscheid D12: Splash durch `/start/` ersetzen – wäre eine sichtbare Änderung und braucht ausdrückliche Zustimmung). Medien-URLs `/wp-content/uploads/…` werden per Weiterleitungstabelle auf neue Medien-URLs umgeleitet (externe Verlinkungen, z. B. Preisliste).

**Qualitätssicherung:** Linkprüfung (intern/extern), Vergleich Wortzahl je Seite alt/neu, Liste aller Bilder ohne Alt-Text, Liste unerkannter Daten.

## Phase E – Parallelbetrieb

- Staging unter z. B. `neu.aarbergerhus.ch` (Subdomain, DNS-Eintrag durch Aarbergerhus) oder Plattform-URL; `noindex`, Zugriffsschutz.
- WordPress bleibt die produktive Quelle. Inhaltsänderungen in WordPress während des Parallelbetriebs werden per erneutem Lauf des Migrationsskripts (Delta) übernommen; ab Redaktionsstopp (z. B. 1 Woche vor Go-live) wird nur noch in SolutionContent gearbeitet.
- Schulung der Mitarbeitenden auf Staging.

## Phase F – Abnahme (Briefing §34.1)

| Prüfung | Methode | Kriterium |
|---|---|---|
| Visuell | Screenshot-Diff 3 Viewports, Sichtprüfung durch Aarbergerhus | keine unbeabsichtigten Abweichungen |
| Funktional | Playwright-Checkliste: Menü, Mobile-Menü, Sprungmarken, Akkordeon, Slider, Galerie, Video, Formulare, Newsletter-Anmeldung, Downloads | alle bestanden |
| Responsive | Desktop, Tablet, Smartphone (inkl. echtes iPhone/Android) | wie heute |
| Formulare | Testeinsendungen je Formular, Empfang beim Empfänger | ok, Spam-Schutz aktiv |
| Links | Crawler über Staging, alle 90 alten URLs → 200 oder 301 | 0 Fehler |
| SEO | Titel, Canonical, Sitemap, robots, Redirects, strukturierte Daten | mind. wie heute |
| Accessibility | axe-core automatisiert, Tastaturbedienung | keine kritischen Fehler; Ziel WCAG 2.1 AA für neue Komponenten |
| Performance | Lighthouse mobil | ≥ heutigem Wert, Ziel ≥ 90 |
| Benutzer | Zielwerte Briefing §35 mit 2–3 Mitarbeitenden | erreicht |

## Phase G – Go-live (Cutover-Plan)

Nur nach **ausdrücklicher schriftlicher Freigabe** durch den Auftraggeber.

| Zeitpunkt | Schritt | Verantwortlich |
|---|---|---|
| T–7 Tage | DNS-TTL der Website-Einträge (A/AAAA/CNAME für `@` und `www`) auf 300 s senken; **MX, SPF (TXT), DKIM, DMARC, Autodiscover etc. werden nicht angefasst** – Ist-Zustand als Datei gesichert | Aarbergerhus/Hoster |
| T–7 Tage | Redaktionsstopp in WordPress | Aarbergerhus |
| T–1 Tag | Vollbackup WordPress (Dateien + DB) und SolutionContent; finaler Delta-Migrationslauf; Abnahme der Delta-Inhalte | Projekt |
| T–1 Tag | TLS-Zertifikat für `aarbergerhus.ch` und `www` auf der neuen Plattform vorbereiten (DNS-Validierung oder nach Umschaltung automatisch) | Projekt |
| T (Randzeit) | DNS-Einträge für `@`/`www` auf neue Plattform umstellen | Hoster/Aarbergerhus |
| T + 15 min | Smoke Tests: Startseite, 10 Stichproben-URLs, 301 alter Archiv-URLs, Formular-Testeinsendung, Newsletter-Anmeldung, Downloads, HTTPS/HSTS, **E-Mail-Empfang und -Versand info@ testen** | Projekt |
| T + 1 h | Monitoring aktiv (Uptime, Fehlerquote, 404-Log) | Projekt |
| T + 1–14 Tage | 404-Log auswerten, fehlende Weiterleitungen ergänzen; Search Console: Sitemap einreichen | Projekt |
| Rollback | DNS zurück auf WordPress-Hosting (bleibt mind. 30 Tage unverändert lauffähig); wegen TTL 300 s wirksam in Minuten | Projekt + Hoster |
| T + 30 Tage | Nach Bestätigung: WordPress archivieren (Backup aufbewahren), Hosting kündigen | Aarbergerhus |
