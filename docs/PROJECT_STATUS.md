# Projektstatus

| | |
|---|---|
| Phase | **2 – Website Studio & Migration: umgesetzt (ohne WordPress-Zugang), wartet auf Review** |
| Stand | 14.12.2026 |
| Nächster Schritt | Review; Zugänge des Aarbergerhus (D8) für Feinschliff und Abnahme; Hosting-Entscheid (D4) für Staging |

## Phase 2 – umgesetzt

| Backlog | Inhalt | Stand |
|---|---|---|
| W-1 | Design Registry Aarbergerhus (Farben, Schriften lokal, Kopfzeile mit Dropdown- und Mobile-Menü, Kopfband, Footer, Splash) | ✔ (Logo als Schriftzug, V1) |
| W-2 | Blockbibliothek: 17 Blocktypen mit Schemas (Design Lock) | ✔ |
| W-3 | `apps/website`: Rendering aus Snapshots ohne Studio/DB, Weiterleitungen, sitemap.xml, robots.txt, Canonical, Open Graph | ✔ (JSON-LD Event offen) |
| W-4 | Website Studio: Seitenliste, Block-Editor, Vorschau im Design, Hinzufügen/Sortieren/Entfernen | ✔ (Drag-and-drop: Pfeile statt Ziehen) |
| W-5 | Veröffentlichen sofort/geplant über Outbox und Worker, Stände, Rollback, Sichtbarkeit | ✔ |
| W-6 | Weiterleitungen (Admin) | ✔ (Menü bearbeiten offen) |
| W-7 | Formulare mit Spam-Schutz, Versand per E-Mail nach Konfiguration | ✔ (Empfänger offen, D8) |
| W-8 | Newsletter-Anmeldung | Platzhalter bis Phase 4 |
| W-9 | KI-Änderungsaufträge für die Website | offen |
| W-10 | SEO-Felder je Seite | ✔ (KI-Vorschlag dafür offen) |
| EV-3 | Agenda/Rückblicke automatisch nach Datum | ✔ |
| MG-2, MG-3 | Migration: 60 Seiten, 48 Veranstaltungen, 127 Medien, 40 Weiterleitungen, Bericht | ✔ |
| MG-4 | Visueller Vergleich | Screenshots ✔, Abweichungen V1–V7 offen |
| MG-1, MG-5, MG-6 | Technische Analyse mit WordPress-Zugang, Staging, Abnahme, Go-live | blockiert (D4, D8) |

**Tests:** 54 Vitest (inkl. RLS auf allen Tabellen, Website-Workflow, Snapshot, Rollback, Divi-Konverter, Rich Text), 11 Playwright-E2E.

## Phase 1 – umgesetzt
Fundament, Content Studio, Event Studio, Media Studio, KI, Einstellungen (siehe CHANGELOG).
