# Deployment-Leitfaden

Stand: Phase 0 – Konzept. Wird in Phase 1 mit konkreten Befehlen ergänzt.

## Umgebungen (Briefing §32)
| | Local | Development | Staging | Production |
|---|---|---|---|---|
| Auslöser | `docker compose up` | PR/Branch (optional Preview) | Merge auf `develop` | Merge auf `main` + manuelle Freigabe (GitHub Environment) |
| Datenbank | lokal | eigene | eigene | eigene |
| Objektspeicher | Dateisystem | eigener Bucket | eigener Bucket | eigener Bucket |
| OAuth-Apps/Redirects | – | – | Sandbox/Test-Apps | produktive Apps |
| Kanal-Adapter | Mock | Mock | Mock/Sandbox | echt (pro Kanal freigeschaltet) |
| KI | Mock oder Dev-Key mit Limit | Dev-Key | Dev-Key | Prod-Key mit Budget |
| Website | localhost | Preview | Staging-URL, `noindex`, Zugriffsschutz | aarbergerhus.ch (nach Go-live) |

## Ablauf
1. CI grün (Lint, Typecheck, Tests, Build, E2E, audit, gitleaks, Docker).
2. Datenbankmigrationen laufen als eigener Schritt (`migration`-Image) **vor** dem App-Rollout; nur vorwärtskompatible Migrationen (expand/contract).
3. Rollout Studio und Worker; Website unabhängig.
4. Smoke Test über `/api/health` und E2E-Smoke gegen die Umgebung.
5. Rollback: vorheriges Image; Migrationen sind rückwärtskompatibel bis zum nächsten Release.

## Monitoring und Alerting
Uptime-Check Website und Studio (1 min), Fehlerquote (Error Tracking), Worker-Heartbeat, Anzahl fehlgeschlagener Publikationen, Ablauf von Kanal-Tokens, KI-Budget. Alarme per E-Mail an Betreiber.
