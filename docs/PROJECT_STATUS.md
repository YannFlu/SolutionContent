# Projektstatus

| | |
|---|---|
| Phase | **1 – Foundation & MVP-Teil 1: umgesetzt, wartet auf Review** |
| Stand | 14.12.2026 |
| Nächster Schritt | Review; Angaben des Aarbergerhus (Zugänge, Entscheide D1–D8); danach Phase 2 (Website Studio, Migration) |

## Umgesetzt in Phase 1

| Backlog | Inhalt | Stand |
|---|---|---|
| F-1 | Monorepo, CI (Lint, Typen, Tests, Build, E2E, audit, gitleaks, Docker), Dockerfile, docker compose | ✔ |
| F-2 | Datenbank mit Organisation, Mitgliedschaft, kombinierbaren Rollen; RLS auf allen Tabellen; RLS-Tests | ✔ |
| F-3 | `execute()` mit Rechtematrix und unveränderbarem Audit Log | ✔ |
| F-4 | Anmeldung (Entra ID konfigurierbar, Entwicklungsanmeldung lokal) | ✔ (E-Mail-Link offen, D3) |
| F-5 | Studio-Layout, gruppierte Navigation, nicht verfügbare Module markiert | ✔ |
| F-6 | Einstellungen: Organisation/Kontakt, Brand Profile, Benutzer einladen, Rollen, Deaktivieren | ✔ |
| F-7 | Speicher-Abstraktion (Dateisystem), Upload-Prüfung | ✔ (S3 offen, D4) |
| F-8 | Job-Queue/Worker | offen – erst mit Publikationen (Phase 2) |
| F-9 | Health Check | ✔ (strukturiertes Logging/Error Tracking mit Hosting-Entscheid) |
| F-10 | Datenexport JSON | ✔ |
| C-1…C-4 | Content Studio: Typen, Liste, Editor mit Autosave, Versionen, Vergleich, Wiederherstellen, Einreichen, Freigeben/Zurückweisen, Vier-Augen, Duplizieren, Archivieren | ✔ |
| A-1…A-5 | KI: Provider (Claude, Mock), Prompts, Schemas, Kosten, Budget, Brand Profile, Wissensbasis mit Volltextsuche, Platzhalterpflicht, Faktenwarnungen | ✔ (Eval mit echtem Modell offen) |
| M-1, M-3 | Media Studio: Upload (Drag-and-drop), Suche, Filter, Alt-Text, Rechte, Ablaufdatum | ✔ (M-2 Zuschnitte offen) |
| EV-1, EV-2 | Event Studio (vorgezogen aus Phase 2): Erfassen, Lifecycle, Agenda/Rückblicke, KI-Kommunikationspaket, WhatsApp-Teilen (Stufe 1) | ✔ |

**Tests:** 39 Vitest (davon RLS- und Workflow-Integrationstests gegen PostgreSQL), 9 Playwright-E2E.

## Blockiert / offen
- Zugänge und Angaben des Aarbergerhus (D8) für die Migration
- Entscheide D1–D17 (insbesondere Hosting D4, KI-Zugang D5, Anmeldung D3)
