# Design Registry

Stand: Phase 0. Briefing §12.2, §12.3, §13. Quelle der Aarbergerhus-Werte: [Website-Bestandsaufnahme](WEBSITE_INVENTORY.md) §7 und `migration/screenshots/styles.json`.

## 1. Konzept [P]

Die Design Registry ist **pro Organisation** ein versioniertes Paket unter `packages/design/<organisation>/` mit:

```
packages/design/
  core/                       Verträge (TypeScript-Typen + Zod-Schemas) für Tokens, Blöcke, Templates
  aarbergerhus/
    tokens.ts                 Farben, Typografie, Abstände, Breakpoints, Radien, Schatten
    blocks/                   React-Komponenten je Blocktyp (nur Darstellung)
    templates/                Seitentemplates (welche Blöcke wo erlaubt sind)
    layout/                   Header, Navigation, Footer, Splash
    newsletter/               E-Mail-Template (MJML oder React Email)
    assets/                   Logo (SVG/PNG), Favicons, OG-Standardbild
    registry.json             Manifest: Version, erlaubte Blöcke, Bildformate, Farbvarianten
```

**Trennung von Inhalt und Design (Design Lock):**

| Ebene | Wer ändert | Wo gespeichert | Beispiel |
|---|---|---|---|
| Tokens, Komponenten, Templates | Entwickler (PR, Review) | Git (`packages/design`) | Schrift, Farben, Abstände, Header |
| Freigegebene Varianten | Administrator in Einstellungen (Auswahl aus Liste) | DB `DesignTemplate` / `BrandProfile` | Sektionsfarbe «Olivgrün» statt «Gold» |
| Inhalte | Editor | DB `PageBlock.content` | Text, Bild, Preis, Link |

Ein Block-Schema definiert genau, welche Felder die Redaktion bearbeiten darf (z. B. `title`, `text`, `image`, `background: 'gold' | 'olive' | 'bordeaux' | 'grey' | 'tan'`). Freie CSS-, HTML- oder Schriftangaben gibt es für Editoren nicht. Rich Text ist auf eine Positivliste beschränkt (Absatz, Fett, Kursiv, Link, Liste, Zwischentitel H3/H4).

## 2. Aarbergerhus-Registry (abgeleitet, verifiziert am 14.12.2026)

### 2.1 Farben [V]

| Token | Wert | Verwendung heute |
|---|---|---|
| `brand.tan` | `#AC906E` | Splash-Hintergrund, Kopfband mit Logo, Sektion «Preise» |
| `brand.olive` | `#778535` | Sektion «Tagungen und Seminare» |
| `brand.gold` | `#EBC378` | Sektion «Übernachten», Rückblicke-Hintergrund, Cookie-Buttons |
| `brand.bordeaux` | `#B53B4A` | Sektion «Das sagen unsere Kunden», Agenda-Band, gefüllte Buttons |
| `brand.accent` | `#CD5C5C` | Links, Button-Rahmen/-Text, aktive Menüpunkte, Akkordeon-Icons |
| `surface.grey` | `#DDDDDD` | Kopfzeile, Inhaltskarten, Footer, Sektion «Kulinarik» |
| `surface.light` | `#F3F3F3` | Karten, Testimonials |
| `text.default` | `#000000` / `#333333` | Fliesstext, Footer-Links |
| `text.muted` | `#707070` | Untertitel (z. B. Kategorie unter Beitragstitel) |
| `text.onDark` | `#FFFFFF` | Titel auf farbigen Sektionen |

### 2.2 Typografie [V]

| Token | Wert |
|---|---|
| `font.display` | Cormorant Garamond (300–700), Titel in Grossbuchstaben |
| `font.body` | Roboto Condensed (300–700) |
| `text.body` | 17 px / 28.9 px, Gewicht 500 (Divi-Einstellung), Farbe Schwarz |
| `text.claim` | Roboto Condensed 300, Grossbuchstaben, ca. 71 px (Splash) |
| `button` | Roboto Condensed 20 px / 34 px, Gewicht 500, Rahmen 2 px, Radius 3 px |
| `nav` | Roboto Condensed, Grossbuchstaben, ca. 14 px |

**[P]** Schriften werden **selbst ausgeliefert** (`@fontsource/cormorant-garamond`, `@fontsource/roboto-condensed`) statt über Google Fonts – gleiche Darstellung, keine Datenübermittlung an Google (revDSG; gleicher Entscheid wie SolutionForge T4). Lizenz: SIL Open Font License **[V]**.

### 2.3 Layout und Abstände [V]/[A]

- Inhaltsbreite: Divi-Standard 80 % bis max. 1080 px **[A]**, Sektionen vollbreit.
- Breakpoints: Divi 981 px (Desktop), 768–980 px (Tablet), ≤ 767 px (Smartphone) **[A, Divi-Standard; im Theme-Export zu bestätigen]**.
- Sektionsabstände: Divi-Standard (oben/unten ca. 4 % bzw. 54 px) **[A]**.
- Genaue Werte werden in Phase 2 per Pixelvergleich (Playwright-Screenshot-Diff) gegen die bestehende Website abgeglichen.

### 2.4 Globale Layout-Komponenten [V]

| Komponente | Beschreibung |
|---|---|
| `Splash` | Vollfläche `brand.tan`, Logo zentriert, Claim; Klick/Weiter zu `/start/` |
| `TopNav` | Hellgraue Leiste, Menü links, Dropdowns (Sprungmarken), Hamburger auf Mobile |
| `PageHeaderBand` | `brand.tan`-Band mit Logo links und Seitentitel (Cormorant, weiss) |
| `Footer` | Logo · Adresse · Telefon/E-Mail · AGB/Datenschutz/Impressum · © · Buttons «Kontakt», «Newsletter» · Facebook-Icon |

### 2.5 Content-Blöcke (aus der Analyse abgeleitet)

Nur Blöcke, die auf der heutigen Website tatsächlich vorkommen, plus zwingend benötigte Erweiterungen (markiert).

| Block | Heute verwendet auf | Redaktionelle Felder |
|---|---|---|
| `hero-image` | Angebot, Veranstaltungen, über uns | Bild, Alt-Text, Fokuspunkt |
| `hero-slider` | Start, Newsletter, 30-Jahre-Bilder | 1–n Bilder, optional Text |
| `content-card` (Karte über Bild) | Angebot «Kultur», Veranstaltungen «Agenda» | Titel, Rich Text |
| `color-section` | Angebot (Tagungen, Kulinarik, Übernachten, Preise) | Titel, Hintergrundvariante, verschachtelte Blöcke |
| `text` | überall | Titel (optional), Rich Text |
| `image-text` | Angebot (Flügel, Räume) | Bild, Titel, Rich Text, Bildposition links/rechts |
| `icon-link` | Angebot «Infrastruktur» | Icon (Auswahl), Text, Link |
| `teaser-tiles` | Start (Angebot, Veranstaltungen, über uns) | 2–6 Kacheln: Bild, Titel, Ziel-Link |
| `room-accordion` (Raumübersicht) | Angebot «unsere Räume» | je Raum: Name, Beschreibung, Grösse, Bilder |
| `fact-list` | Angebot «Raumgrösse» | Liste von Einträgen |
| `testimonials` | Start, Angebot | je Stimme: Text, Name, Funktion, Foto (optional), Datum |
| `price-info` (Preisübersicht) | Angebot «Preise» | Text, Dokument (Preisliste), optional strukturierte Preistabelle **(Erweiterung)** |
| `event-list` (Agenda) | Veranstaltungen, Start **(Erweiterung: automatisch aus Events)** | Filter (Kategorie, Zeitraum), Anzahl |
| `event-archive` (Rückblicke) | Veranstaltungen | Filter, Anzahl |
| `post-grid` (News) | Blog | Kategorie, Anzahl |
| `gallery` | Veranstaltungen, 30-Jahre-Bilder | Bilder, Darstellung Raster/Slider |
| `video` | Start | YouTube-URL (Zwei-Klick-Einbettung) |
| `cta` / `button` | Start, Angebot (Preisliste), Footer | Text, Ziel (Seite, Dokument, E-Mail, extern) |
| `download-list` | Angebot, 30 Jahre, Beiträge (Flyer) | Dokumente aus Medienbibliothek |
| `contact-block` | Footer, über uns | aus Organisationsdaten (Adresse, Telefon, E-Mail) – zentral gepflegt |
| `people` (Ansprechpartner/Team) | über uns (Stiftungsrat, Team) | je Person: Name, Funktion, Foto (optional), Kontakt (optional) |
| `form` | über uns (Gönner), Anmeldung 30 Jahre, Newsletter | Formulartyp (Auswahl), Empfänger (Admin), Texte |
| `newsletter-signup` | Newsletter | Texte; Liste aus Mailchimp-Verbindung |
| `divider` | überall | – |
| `external-links` | Veranstaltungen «Ligerz erleben» | Links |
| `legal-text` | AGB/Datenschutz/Impressum | Rich Text |
| `map` **(Erweiterung, optional)** | heute nicht vorhanden | Adresse; statische Karte ohne Tracking |
| `faq` **(Erweiterung, optional)** | heute nicht vorhanden | Fragen/Antworten |

### 2.6 Seitentemplates

| Template | Verwendet für | Erlaubte Blöcke |
|---|---|---|
| `splash` | `/` | fix (nur Claim änderbar) |
| `home` | `/start/` | hero-slider, text, teaser-tiles, event-list, testimonials, video, cta, divider |
| `long-page` | Angebot, über uns, 30 Jahre | alle ausser splash/legal |
| `listing` | Veranstaltungen, Blog | hero-image, content-card, event-list, event-archive, post-grid, gallery, external-links |
| `event-detail` | jede Veranstaltung | Felder des Events + text, gallery, download-list, cta (Ticketlink) |
| `post-detail` | News | text, image-text, gallery, download-list |
| `form-page` | Newsletter, Anmeldungen | hero-slider, text, form, newsletter-signup |
| `legal` | AGB/Datenschutz/Impressum | legal-text |

### 2.7 Bildformate

| Name | Seitenverhältnis | Verwendung | Zielbreiten |
|---|---|---|---|
| `banner` | ca. 3.4:1 (Divi-Headerbild) **[A]** | Headerbild Website | 1920, 1440, 768 |
| `landscape-16-9` | 16:9 | Website, Facebook, LinkedIn, YouTube-Vorschau | 1920, 1200, 600 |
| `landscape-4-3` | 4:3 | Karten, Bild-Text | 1200, 600 |
| `square` | 1:1 | Instagram, Testimonials | 1080, 400 |
| `portrait-4-5` | 4:5 | Instagram Feed | 1080×1350 |
| `story-9-16` | 9:16 | Instagram Story/Reel-Cover | 1080×1920 |
| `og` | 1.91:1 | Open Graph | 1200×630 |

Originale bleiben unverändert erhalten; Varianten werden mit Fokuspunkt erzeugt (sharp), als WebP/AVIF + JPEG-Fallback.

## 3. Studio-Design (Redaktionsplattform)

Das Studio übernimmt das **SolutionForge/ASUPTA-Designsystem** (Navy `#002B53`, Cyan `#00A3C6`, Montserrat/Source Sans 3, siehe [REFERENCE_ANALYSIS.md](REFERENCE_ANALYSIS.md) §1.1). Pro Organisation wird nur das Logo und eine Akzentfarbe im Studio angezeigt (Wiedererkennung), nicht das Website-Design.

## 4. Neue Organisationen

Für eine neue Organisation wird `packages/design/<org>` aus `packages/design/starter` kopiert (generische Blöcke, neutrale Tokens) und angepasst. Ziel: eine neue einfache Website in 3–5 PT, wenn die Blockbibliothek reicht. Die Blockverträge (`core`) sind für alle Organisationen gleich, damit Content Studio, KI und Migration organisationsübergreifend funktionieren.
