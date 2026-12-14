# Website-Bestandsaufnahme www.aarbergerhus.ch

Stand: 14.12.2026 · Methode: öffentlicher Crawl aller URLs aus `wp-sitemap.xml` (90 URLs), HTML-Auswertung, Screenshots mit Chromium (Desktop 1440 px, Tablet 820 px, Smartphone 390 px). Kein Zugriff auf das WordPress-Backend.

Legende: **[V]** verifiziert (öffentlich beobachtet) · **[A]** Annahme · **[W]** nur mit WordPress-Adminzugang klärbar.

Rohdaten:
- [`migration/url-inventory.csv`](migration/url-inventory.csv) – alle 90 URLs mit Typ, Titel, Kategorie, Änderungsdatum, Wortzahl, Bildern, Dokumenten, Formularen, SEO-Merkmalen und Migrationsvorschlag
- [`migration/media-inventory.csv`](migration/media-inventory.csv) – alle verlinkten Medien mit Alt-Text und Verwendungsnachweis
- [`migration/screenshots/`](migration/screenshots/) – 23 Screenshots von 8 Seitentypen in 3 Ansichten + `styles.json` (ausgelesene Stilwerte)

## 1. Technische Basis [V]

| Merkmal | Befund |
|---|---|
| CMS | WordPress 7.2 (Meta-Generator) |
| Theme / Page Builder | **Divi** (Elegant Themes) mit Divi Theme Builder (Header und Footer als globale Layouts) |
| Plugins (öffentlich sichtbar) | `cookie-notice` (Cookie-Hinweis). Weitere Plugins nicht öffentlich erkennbar **[W]** |
| Sprachen | nur Deutsch (`lang="de"` auf allen 90 Seiten), kein Mehrsprachen-Plugin erkennbar |
| Schriften | Google Fonts, extern geladen: **Cormorant Garamond** (Titel), **Roboto Condensed** (Text, Navigation, Buttons) |
| Sitemap | WordPress-Kernsitemap `wp-sitemap.xml` (Beiträge, Seiten, Kategorien, Schlagwörter, Autoren) |
| robots.txt | Standard WordPress (`Disallow: /wp-admin/`) |
| SEO-Plugin | keines erkennbar; **keine Meta Descriptions**, **keine Open-Graph-Tags**, **kein JSON-LD** auf allen 90 Seiten; Canonical auf 60 von 90 URLs |
| Tracking | kein Google Analytics, Tag Manager, Matomo o. ä. im HTML gefunden |
| Spam-Schutz Formulare | Divi-Rechenaufgabe (Captcha-Feld `et_pb_contact_captcha`) |
| Eingebettete Dienste | YouTube-Video (Startseite `/start/`), Links zu Eventfrog, Facebook, jazzclubligerz.ch, ligerz.ch, gvb.ch |
| Hosting, PHP, Datenbank, Backups, Mailversand | nicht öffentlich erkennbar **[W]** |

## 2. Sitemap und Navigation [V]

Die Domain-Wurzel `/` ist eine **Splash-Seite** (Logo und Claim «Das klingende Haus am Bielersee» auf goldbraunem Grund, ohne Navigation). Die eigentliche Startseite ist **`/start/`** («Home» im Menü).

```
/                         Splash (Logo, Claim)
/start/                   Home
/angebot/                 Angebot
   #kultur                  Kultur
   #tagungen                Tagungen und Seminare
   #kulinarik               Kulinarik
   #ubernachten             Übernachten
   #kunden                  Das sagen unsere Kunden
   #preise                  Preise
/veranstaltungen/         Veranstaltungen
   #agenda                  Agenda
   #ruckblicke              Rückblicke
   #galerie                 Galerie
   #ligerz                  Ligerz
/ueber-uns/               über uns
   #stiftung                Stiftung Aarbergerhus
   #team                    das Aarbergerhus-Team
   #freunde                 Freunde, Gönner und Spenden
   #stellen                 offene Stellen
/30-jahre-bilder/         30-Jahre Bilder
--- nicht im Menü ---
/30-jahre/                Jubiläum 30 Jahre (Inhalt, Sponsoring, Bestellformular-PDF)
/anmeldung-30-jahre/      Anmeldung Festanlass 30 Jahre (Formular)
/newsletter/              Newsletter-Anmeldung
/blog/                    News (Beitragsraster)
/agb/                     AGB, #daten Datenschutzerklärung, #impressum Impressum
/<beitrag>/               49 Beiträge (48 «Rückblicke», 1 «Blog»)
/category/blog/, /category/rueckblicke/, /tag/* (27), /author/* (1)
```

**Footer (global) [V]:** Logo · Adresse «Aarbergerhus Ligerz, Hauptstrasse 19, 2514 Ligerz» · Telefon · E-Mail · Links AGB / Datenschutz / Impressum · «© aarbergerhus.ch» · Buttons «Kontakt» (mailto) und «Newsletter» · Facebook-Icon.

**Auffälligkeiten:** Die Untermenüs sind Sprungmarken (`#…`) innerhalb langer Seiten. Datenschutz und Impressum sind Abschnitte der Seite `/agb/`. Kontakt ist ein `mailto:`-Link, kein Formular.

## 3. Seiteninventar [V]

| URL | Typ | Wörter | Inhalte und Komponenten | Formular / Dokumente |
|---|---|---|---|---|
| `/` | Splash | 31 | Logo, Claim, Hintergrundfarbe | – |
| `/start/` | Startseite | 206 | Vollbild-Slider, Willkommenstext, Kachel-Links zu Angebot (Kultur, Tagungen, Kulinarik, Übernachten), Veranstaltungen, über uns, Kundenstimmen, YouTube-Video, Promo/CTA | – |
| `/angebot/` | Inhaltsseite lang | 881 | Header-Bild, farbige Vollbreite-Sektionen je Angebot, Bild-Text, Infrastruktur, Raumliste («Raumgrösse»), **Akkordeon «unsere Räume»** (Pro Patria, Täferzimmer, Esssaal, Rotarysaal, Cheminée), **Kundenstimmen** (5 Testimonials), Preise-Text | PDF «Preisliste 2026» |
| `/veranstaltungen/` | Übersicht | 1123 | **Agenda** (Beitragsraster Kategorie Konzerte – aktuell «Keine Ergebnisse gefunden»), «andere Aktivitäten», **Rückblicke** (Raster aller Beiträge), **Galerie**, «Ligerz erleben» (Link ligerz.ch) | Suchfeld |
| `/ueber-uns/` | Inhaltsseite | 534 | Stiftung, Stiftungsrat, Team, Betriebsverein, Freunde/Gönner/Spenden, offene Stellen | **Formular «Freund/in werden»** (Name, E-Mail, Nachricht, Betrag CHF als Auswahl, Captcha) |
| `/30-jahre/` | Kampagnenseite | 1541 | Jubiläum, Zweck, Vision, Veranstaltungen, Ausstellung, Sponsoring, Partner | PDF «Bestellformular Sponsoren» |
| `/30-jahre-bilder/` | Galerie | 115 | Slider, Galerie, Dank | – |
| `/anmeldung-30-jahre/` | Formular | 130 | Anmeldung Festanlass | **Formular** (Name, Begleitung, 4 Checkbox-Gruppen, Captcha) |
| `/newsletter/` | Formular | 98 | Slider, Text | **Newsletter-Anmeldung** (Vorname, Nachname, E-Mail) – Divi-Modul «E-Mail-Optin» |
| `/blog/` | Liste | 176 | Beitragsraster «News» mit Paginierung | – |
| `/agb/` | Rechtstexte | 3558 | AGB, Datenschutzerklärung, Impressum | – |

**Beiträge (49) [V]:** Je Veranstaltung ein Beitrag (Titel, 1–3 Bilder, Flyer-PDF bei 6 Beiträgen, Datum/Uhrzeit als Text, teils Link auf Eventfrog oder jazzclubligerz.ch). 48 in Kategorie «Rückblicke», 1 in «Blog» (Auszeichnung Swiss Location Award). Änderungsdaten 09.2023–12.2026. Mehrere Titel doppelt (z. B. sechs Mal «öffentliche Probe», drei Mal «Abschlusskonzert»). Veranstaltungsdaten sind **nicht strukturiert** erfasst (Datum und Zeit stehen im Fliesstext, z. B. «Freitag 13.02.26 19:30»).

**Archivseiten (30) [V]:** 2 Kategorien, 27 Schlagwörter, 1 Autorenseite – ohne eigenen Inhalt, automatisch erzeugt.

## 4. Inhalts- und Medieninventar [V]

| Kennzahl | Wert |
|---|---|
| Seiten mit Redaktionsinhalt | 11 (inkl. Splash, Rechtstexte) |
| Beiträge (Veranstaltungen/News) | 49 |
| Medien verlinkt (Grössenvarianten zusammengefasst) | ca. 150, davon 11 PDF, ca. 140 Bilder (überwiegend PNG) |
| Bilder ohne Alt-Text | ca. 90 (rund 60 %) |
| Dokumente | Preisliste 2026, Bestellformular Sponsoren, 6 Veranstaltungs-Flyer (A5) |
| Wörter gesamt (Seiten) | ca. 6 400, davon 3 558 Rechtstexte |

Nur öffentlich verlinkte Medien sind erfasst. Die vollständige Medienbibliothek (inkl. nicht verlinkter Dateien, Originalauflösungen, Rechteangaben) ist nur mit Backend-Zugang einsehbar **[W]**.

## 5. Funktions- und Formularinventar

| Funktion | Umsetzung heute | Befund | Zielbild |
|---|---|---|---|
| Kontakt | `mailto:info@…` | [V] | Kontaktblock + optional Kontaktformular (Entscheid D10) |
| Freund/in werden (Gönner) | Divi-Kontaktformular, Mail an ? | [V] Felder; Empfänger [W] | Formular-Block «Gönner», Versand per Mail, Ablage mit Löschfrist |
| Anmeldung Festanlass 30 Jahre | Divi-Kontaktformular | [V] | Formular-Block «Anmeldung» (Anlass ist 2026; ggf. archivieren) |
| Newsletter-Anmeldung | Divi «E-Mail-Optin»; Anbieter im Seitenquelltext als `mailchimp` referenziert, Liste/Konto nicht öffentlich | [V]/[W] | Direkte Mailchimp-Anmeldung (Double-Opt-in bei Mailchimp) |
| Veranstaltungsagenda | Divi-Blogmodul, gefiltert nach Kategorie | [V] zeigt aktuell leer | Strukturierte Events mit automatischer Agenda (Briefing §15) |
| Rückblicke | Divi-Blogmodul | [V] | Events mit Status «Durchgeführt» |
| Galerien, Slider | Divi-Module | [V] | Blöcke «Galerie», «Bildband» |
| Video | YouTube-Einbettung | [V] | Block «Video» mit Zwei-Klick-Lösung (Datenschutz) |
| Cookie-Hinweis | Plugin `cookie-notice` | [V] | Entfällt, falls keine Cookies/Tracking (Entscheid D11) |
| Suche | Feld auf `/veranstaltungen/` | [V] | optional |
| Social | Facebook-Seite verlinkt | [V] | Instagram/LinkedIn nicht verlinkt; Konten [O] |
| Ticketing | Links auf Eventfrog im Text | [V] | Feld «Ticketlink» pro Event |

## 6. SEO-Inventar [V]

- Seitentitel nach Muster «<Titel> | Aarbergerhus Ligerz»; Startseite «Aarbergerhus Ligerz | Das klingende Haus am Bielersee».
- **Keine** Meta Descriptions, **keine** Open-Graph-/Twitter-Tags, **keine** strukturierten Daten.
- Canonical-Tag auf 60 von 90 URLs (fehlt auf Archivseiten).
- Bilder: ca. 60 % ohne Alt-Text.
- Doppelte bzw. fast gleiche Beitragstitel; Slugs mit Zählern (`-2`, `-3`).
- Sprungmarken-Navigation (`/angebot#kultur`) statt eigener URLs.
- Interne Weiterleitungen (z. B. alte URLs) sind nicht öffentlich erkennbar **[W]**.

**Folgerung:** Die Migration kann SEO verbessern, ohne das Erscheinungsbild zu ändern (Descriptions, OG, Event-Schema, Alt-Texte, Sitemap). Alle 90 URLs bleiben erreichbar oder erhalten eine 301-Weiterleitung (siehe [MIGRATION_STRATEGY.md](MIGRATION_STRATEGY.md)).

## 7. Design-Analyse [V]

Details und Tokens: [DESIGN_REGISTRY.md](DESIGN_REGISTRY.md).

- **Seitenaufbau:** graue Kopfzeile mit Textmenü (Roboto Condensed, Grossbuchstaben), darunter goldbraunes Band mit Logo und Seitentitel (Cormorant Garamond, Kapitälchen-Wirkung), Vollbreite-Headerbild, Inhaltskarte (hellgrau) über dem Bild, danach **farbige Vollbreite-Sektionen** (olivgrün, hellgrau, gold, bordeaux, goldbraun) mit weissem bzw. schwarzem Text, Footer hellgrau.
- **Farben (aus CSS und Rendering):** Goldbraun `#AC906E`, Olivgrün `#778535`, Gold `#EBC378`, Bordeaux `#B53B4A`, Akzent Indischrot `#CD5C5C` (Links, Buttons), Hellgrau `#DDDDDD`/`#F3F3F3`, Schwarz, Weiss, Text `#333333`.
- **Typografie:** Titel Cormorant Garamond (Serif, Grossbuchstaben), Fliesstext Roboto Condensed 17 px / 28.9 px, Buttons Roboto Condensed 20 px mit 2 px Rahmen, Radius 3 px.
- **Bildsprache:** Fotos des Hauses und des Rebbergs am Bielersee, Musik- und Probenfotos, Flyer als Bild.
- **Responsive:** Divi-Standardbreakpoints (980 px, 767 px); auf Mobile Hamburger-Menü, Sektionen einspaltig (siehe Screenshots `*-mobile.jpg`).

## 8. Screenshots [V]

| Seitentyp | Desktop | Tablet | Smartphone |
|---|---|---|---|
| Splash (`/`) | [startseite-desktop](migration/screenshots/startseite-desktop.jpg) | [tablet](migration/screenshots/startseite-tablet.jpg) | [mobile](migration/screenshots/startseite-mobile.jpg) |
| Angebot | [desktop](migration/screenshots/angebot-desktop.jpg) | [tablet](migration/screenshots/angebot-tablet.jpg) | [mobile](migration/screenshots/angebot-mobile.jpg) |
| Veranstaltungen | [desktop](migration/screenshots/veranstaltungen-desktop.jpg) | [tablet](migration/screenshots/veranstaltungen-tablet.jpg) | [mobile](migration/screenshots/veranstaltungen-mobile.jpg) |
| Veranstaltung (Beitrag) | [desktop](migration/screenshots/veranstaltung-detail-desktop.jpg) | [tablet](migration/screenshots/veranstaltung-detail-tablet.jpg) | [mobile](migration/screenshots/veranstaltung-detail-mobile.jpg) |
| über uns | – (Ladeabbruch beim Crawl) | [tablet](migration/screenshots/ueber-uns-tablet.jpg) | [mobile](migration/screenshots/ueber-uns-mobile.jpg) |
| Blog | [desktop](migration/screenshots/blog-desktop.jpg) | [tablet](migration/screenshots/blog-tablet.jpg) | [mobile](migration/screenshots/blog-mobile.jpg) |
| Newsletter | [desktop](migration/screenshots/newsletter-desktop.jpg) | [tablet](migration/screenshots/newsletter-tablet.jpg) | [mobile](migration/screenshots/newsletter-mobile.jpg) |
| Beitrag Jazz Club | [desktop](migration/screenshots/jazz-club-ligerz-desktop.jpg) | [tablet](migration/screenshots/jazz-club-ligerz-tablet.jpg) | [mobile](migration/screenshots/jazz-club-ligerz-mobile.jpg) |

Hinweis: Auf allen Screenshots ist der Cookie-Hinweis eingeblendet. `/start/` wurde nicht separat fotografiert (folgt in Phase 2 mit dem visuellen Vergleichstest).

## 9. Offene Punkte – nur mit WordPress-Zugang klärbar [W]

1. Vollständige Plugin-Liste und Versionen, Divi-Version, Child Theme, eigenes CSS/JS.
2. Empfänger und Verarbeitung der Divi-Formulare (wohin gehen Anfragen, werden sie gespeichert?).
3. Newsletter: Mailchimp-Konto, Audience, Double-Opt-in, Verknüpfung im Divi-Modul (API-Key in WordPress hinterlegt?).
4. Vollständige Medienbibliothek, Originaldateien, Bildrechte/Fotografen.
5. Weiterleitungen, Permalink-Einstellungen, alte URLs.
6. Hosting-Anbieter, PHP-Version, Backups, Mailversand (SMTP), DNS-Verwaltung und **E-Mail-Einträge (MX, SPF, DKIM, DMARC)**.
7. Benutzerkonten und Rollen in WordPress; wer pflegt heute was.
8. Entwürfe, private und geplante Beiträge/Seiten (nicht in der Sitemap).
9. Nutzungsrechte der Schriften (Google Fonts frei) und Fotos; Logo als Vektordatei.
10. Search-Console-Daten (meistbesuchte URLs, externe Links) für die Weiterleitungsplanung.
