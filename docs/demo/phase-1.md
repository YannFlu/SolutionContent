# Demo Phase 1

Start: `docker compose up --build` oder `pnpm dev:studio` (siehe CLAUDE.md). Studio auf <http://localhost:3000>.

## Beispielpersonen (fiktiv, Entwicklungsanmeldung)

| Person | Rollen | zeigt |
|---|---|---|
| Anna Muster | Redaktion | erstellen, KI nutzen, einreichen |
| Beat Beispiel | Redaktion + Freigabe | freigeben, zurückweisen |
| Claudia Test | Administrator + Freigabe | Benutzer, Einstellungen, Protokoll, Export |
| Daniel Leser | Lesen | sieht alles, kann nichts ändern |
| Eva Verein | Testorganisation «Musterverein» | Organisationstrennung |

## Ablauf (ca. 10 Minuten)

1. **Anna:** Dashboard → «Entwurf mit KI erstellen» mit Stichworten. Der Entwurf öffnet sich; fehlende Angaben sind gelb markiert, «Zur Freigabe senden» ist gesperrt, bis sie ersetzt sind.
2. Im Editor: «Verbessern», «Kürzen», «Titel & SEO» ausprobieren – Vorschläge ändern nichts, bis man «Übernehmen» wählt. Änderungen werden automatisch gespeichert.
3. Platzhalter ersetzen → «Zur Freigabe senden».
4. **Beat:** Dashboard → «Wartet auf Freigabe» → Zurückweisen (mit Kommentar) oder Freigeben. Anna erhält eine Benachrichtigung.
5. **Anna:** Event Studio → «Veranstaltung erfassen» (z. B. ohne Eintrittspreis) → «Kommunikationspaket erstellen»: Texte für Website, Facebook, Instagram, LinkedIn, WhatsApp, Newsletter und Erinnerung; der fehlende Preis ist markiert. WhatsApp-Text kopieren oder «In WhatsApp teilen».
6. Zeitumstellung prüfen: Beginn 28.03.2027, 02:30 → verständliche Fehlermeldung.
7. Media Studio: Bild hochladen (Drag-and-drop), Filter «Ohne Alt-Text», Alt-Text und Rechte ergänzen.
8. Wissensbasis: Eintrag erfassen → Beat gibt ihn frei → erst dann nutzt ihn die KI.
9. **Claudia:** Einstellungen → Kontaktdaten und Tonalität, Person einladen, Protokoll ansehen, Export herunterladen.
10. **Eva:** sieht nur die Inhalte des Musterverein.

Mit echter KI: `SC_AI_PROVIDER=anthropic` und `ANTHROPIC_API_KEY` setzen. Kosten und Verbrauch: Einstellungen → «KI-Nutzung diesen Monat».
