# Visueller Vergleich alt (WordPress) ↔ neu (SolutionContent)

Stand: 14.12.2026 · Grundlage: Screenshots `screenshots/*` (alt) und `vergleich/neu-*` (neu), Desktop 1440 px und Smartphone 390 px.

**Ergebnis:** Aufbau, Reihenfolge der Inhalte, Farbsektionen, Schriften, Navigation mit Sprungmarken, Kundenstimmen, Aufklapplisten, Agenda/Rückblicke, Downloads und Footer entsprechen der heutigen Website. Für die Abnahme (Phase F) bleiben folgende **bekannte Abweichungen** zu bereinigen:

| Nr. | Seite | Abweichung | Ursache | Massnahme |
|---|---|---|---|---|
| V1 | alle | Logo als Schriftzug statt Bilddatei | Logo-Datei bewusst nicht als Bild verwendet (A29) | Logo-PNG/SVG aus der Medienbibliothek in die Design Registry übernehmen |
| V2 | Start | Kachel-Texte (Kultur, Tagungen …) stehen untereinander mit grossen Abständen statt als Raster | Divi-Spalten werden als einzelne Textblöcke übernommen | Migration: Spalten mit kurzen Link-Texten als «Kacheln» übernehmen |
| V3 | Angebot | Hellgraue Inhaltskarte über dem Headerbild fehlt (Text steht direkt auf Goldbraun) | Zeilen-Hintergründe (Divi-Rows) werden nicht übernommen | Block-Variante «Karte» in der Design Registry |
| V4 | Angebot | Bilder in den Aufklapplisten (Räume) fehlen | Bilder in Toggle-Inhalten werden importiert, aber nicht dem Eintrag zugeordnet | Feld «Bild» für Aufklapp-Einträge |
| V5 | mehrere | Abstände/Bildgrössen weichen leicht ab (z. B. Kulinarik-Bild) | Divi-Einstellungen pro Modul (Breiten, Abstände) nicht übernommen | Pixelvergleich mit Toleranz, Feinschliff der Registry |
| V6 | Beiträge | Flyer werden als Download-Button gezeigt (auf WordPress als defektes Bild eingebunden) | PDF als Bild verlinkt | so belassen (Verbesserung) |
| V7 | Start | YouTube-Video als Link (Zwei-Klick) statt eingebettet | Datenschutz (A30) | Entscheid Auftraggeber |

Die automatischen Pixelvergleiche mit Toleranzen (MIGRATION_STRATEGY Phase C) folgen mit dem Feinschliff; sie brauchen die Original-Theme-Einstellungen aus WordPress (Zugang D8).
