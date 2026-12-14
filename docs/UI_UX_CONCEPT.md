# UI/UX-Konzept

Stand: Phase 0 (Vorschlag). Briefing §10–§21, §35. Klickbarer Prototyp: [`prototype/index.html`](../prototype/index.html) (statisch, Beispieldaten, ohne Backend).

## 1. Zielgruppe und Leitlinien

Mitarbeitende des Aarbergerhus ohne technische Kenntnisse, teils selten im System (z. B. einmal pro Woche). Daraus:

- **Aufgaben statt Module:** Startpunkt ist «Was möchten Sie tun?» (Veranstaltung erfassen, Seite ändern, Beitrag für Social Media, Newsletter vorbereiten) – nicht die Modulliste.
- **Eine Sache pro Bildschirm**, klare Hauptaktion unten rechts, Abbrechen jederzeit.
- **Immer Vorschau vor Veröffentlichung** (Website-Vorschau im echten Design, Social-Vorschau im Plattform-Stil, Newsletter Desktop/Mobile).
- **Automatisches Speichern** mit sichtbarem Hinweis «Gespeichert 14:32».
- **Verständliche Sprache:** «Veröffentlichen» statt «Publish», «Zur Freigabe senden», Fehlermeldungen mit Lösung («Das Bild ist zu klein für Instagram. Wählen Sie ein Bild mit mindestens 1080 Pixel Breite oder lassen Sie es zuschneiden.»).
- **KI als Assistent am Rand**, nie automatisch: Knöpfe «Vorschlag erstellen», «Verbessern», «Kürzen»; Vorschläge erscheinen als Vergleich und werden mit «Übernehmen» eingefügt.
- **Nicht verfügbare Funktionen** werden nicht als nutzbar dargestellt: Menüpunkte späterer Phasen sind ausgeblendet oder als «In Vorbereitung» grau markiert (Entscheid D13).
- Responsive: Desktop zuerst (Redaktionsarbeit), Tablet vollwertig, Smartphone für Freigaben, Kalender, kurze Änderungen und WhatsApp-Texte.
- Barrierefreiheit: WCAG 2.1 AA (Kontrast, Tastatur, Fokus, Labels) – wie SolutionForge.

## 2. Look & Feel

Übernahme aus SolutionForge (ASUPTA-Designsystem): Navy-Kopfzeile, Cyan-Akzent, Montserrat/Source Sans 3, eckige Buttons (Radius 2–4 px), viel Weissraum, Karten mit feiner Linie. Organisationslogo und -name in der Kopfzeile (Workspace-Kontext).

## 3. Navigation

Briefing §10.1 nennt 12 Hauptbereiche. Damit die Navigation für Gelegenheitsnutzer übersichtlich bleibt, wird sie **zweistufig gruppiert** (Vorschlag, Entscheid D13):

| Gruppe | Bereiche |
|---|---|
| Übersicht | **Dashboard**, **Redaktionskalender** |
| Erstellen | **Content Studio** (alle Inhalte), **Event Studio**, **Website Studio**, **Media Studio** |
| Verbreiten | **Social Media Studio**, **Newsletter Studio**, **Campaign Studio** |
| Wissen & Auswertung | **Wissensbasis**, **Analytics** |
| Einstellungen | Organisation, Benutzer, Kanäle, Design (nur Admin), KI-Nutzung |

Desktop: linke Seitenleiste mit Gruppen (einklappbar) + Kopfzeile mit Suche, «+ Neu»-Knopf, Benachrichtigungen, KI-Assistent, Benutzer. Tablet: einklappbare Seitenleiste. Smartphone: untere Leiste (Dashboard, Kalender, + Neu, Freigaben, Menü).

## 4. Hauptbildschirme

### 4.1 Dashboard (Briefing §10.2)

Kacheln (rollenabhängig sortiert):
1. **Schnellzugriffe:** Veranstaltung erfassen · Seite bearbeiten · Social-Beitrag · Newsletter · Mit KI fragen
2. **Wartet auf Sie:** Freigaben (Publisher), zurückgewiesene Entwürfe (Editor)
3. **Geplante Veröffentlichungen** (nächste 14 Tage, nach Kanal)
4. **Nächste Veranstaltungen** mit Kommunikationsstatus je Kanal (Ampel)
5. **Entwürfe / zuletzt bearbeitet**
6. **Letzte Publikationen** mit Links
7. **Nächster Newsletter** (Status, Termin)
8. **Kanalstatus** (verbunden / erneuern / Fehler)
9. **Fehlgeschlagene Publikationen** (rot, mit «Beheben»)
10. **KI-Assistent** (Eingabefeld «Was möchten Sie tun?»)

### 4.2 Content Studio

Liste aller Inhalte mit Filtern (Typ, Status, Kanal, Kampagne, verantwortlich). Editor: links Formular/Block-Editor, rechts Panel «Kanäle» (Varianten je Kanal mit Status) und «KI-Assistent». Versionen-Leiste mit Vergleich und Wiederherstellen.

### 4.3 Event Studio

Formular in drei Schritten: **1. Das Wichtigste** (Titel, Art, Datum, Zeit, Ort, Preis, Ticketlink, Bild) – **2. Beschreibung** (Text manuell oder «Text aus Stichworten erstellen») – **3. Kommunikation** (Kanäle ankreuzen → KI erzeugt Paket: Website-Seite, Facebook, Instagram, LinkedIn, WhatsApp, Newsletter-Baustein, Erinnerung; alle editierbar; Planung mit Vorschlagsterminen, z. B. 3 Wochen / 1 Woche / 1 Tag vorher). Ziel: < 10 Minuten (Briefing §35).

### 4.4 Website Studio

- Seitenbaum (wie Menü) mit Status (live, Entwurf vorhanden, geplant, verborgen).
- **Seiteneditor im Website-Design** (WYSIWYG auf Blockebene): Klick auf einen Block öffnet rechts ein Formular mit genau den erlaubten Feldern (Design Lock); Blöcke hinzufügen nur aus der für das Template erlaubten Liste; Drag-and-drop zum Umsortieren.
- Kopfzeile: Gerätevorschau (Desktop/Tablet/Mobil), «Änderungen vergleichen», «Zur Freigabe senden» / «Veröffentlichen» / «Planen».
- Versionen: Zeitachse mit Wiederherstellen.
- Navigation und Weiterleitungen (Admin).
- **KI-Änderungsauftrag:** Feld «Was soll geändert werden?» → Liste betroffener Seiten mit Diff → Auswahl → Freigabe.
- Ziel: Text ändern < 3 min, Bild tauschen < 2 min.

### 4.5 Media Studio

Raster mit Suche, Filtern (Typ, Kategorie, Tag, «ohne Alt-Text», «Rechte laufen ab»), Drag-and-drop-Upload. Detail: Vorschau, Metadaten, Alt-Text (mit KI-Vorschlag), Rechte, Fotograf, Ablaufdatum, **Zuschnitte** je Format mit Fokuspunkt, Verwendungsnachweis.

### 4.6 Social Media Studio

Liste/Kalender der Beiträge je Kanal; Editor mit Plattform-Vorschau (Facebook, Instagram, LinkedIn, WhatsApp), Zeichenzähler, Bildformat-Prüfung, Hashtag-Vorschläge; «Planen» / «Jetzt veröffentlichen» (nur Publisher). Nicht unterstützte Funktionen mit manuellem Ersatz («Text kopieren»).

### 4.7 Newsletter Studio

Bausteine aus Events/News/Angeboten per Drag-and-drop, KI-Einleitung/Betreff/Preheader, Vorschau Desktop/Mobile, Testversand, **Bestätigungsdialog** mit Empfängerkreis (Audience/Segment und Anzahl aus Mailchimp), Betreff, Zeitpunkt – Häkchen «Ich habe Empfänger, Betreff, Inhalt und Zeitpunkt geprüft».

### 4.8 Campaign Studio

Assistent: Ziel, Zeitraum, Zielgruppen → KI-Plan (Botschaften, Kanäle, Sequenz) → Übernahme als Entwürfe in Kalender. Kampagnenübersicht als Zeitstrahl.

### 4.9 Redaktionskalender

Ansichten Monat, Woche, Liste, Kampagne; Filter (Kanal, Typ, Event, Kampagne, Status, verantwortlich); Drag-and-drop zum Verschieben (nur geplante, nicht publizierte); Zeitzone Europe/Zurich sichtbar.

### 4.10 Wissensbasis

Bereiche (Stiftung, Geschichte, Angebote, Räume, Preise, …) mit Einträgen, Gültigkeit, Freigabestatus, Quelle; Import von Dokumenten und Website-Seiten; Hinweis «abgelaufen» bei Preisen.

### 4.11 Einstellungen

Organisation (Kontaktdaten zentral), Benutzer und Rollen (Einladen per E-Mail), Kanäle verbinden, Brand Profile (Tonalität, Do/Don't), KI-Nutzung (Verbrauch, Limite), Design (nur Admin: Varianten freischalten, nicht ändern).

## 5. Rollen in der UI

| Rolle | Sieht | Kann |
|---|---|---|
| Viewer | alles lesend, Vorschauen, Berichte | – |
| Editor | alles | erstellen, bearbeiten, KI nutzen, Medien, Events, «Zur Freigabe senden» |
| Publisher | alles | freigeben, zurückweisen, planen, veröffentlichen, Newsletter senden |
| Administrator | alles + Einstellungen | Benutzer, Kanäle, Design-Varianten, Limiten |

**Einfaches Modell für das Aarbergerhus [Vorschlag]:** 1–2 Personen «Publisher + Editor», weitere «Editor»; die Geschäftsleitung «Administrator + Publisher». Vier-Augen-Prinzip optional pro Kanal einstellbar (Standard: aus für Website-Korrekturen, an für Newsletter).
