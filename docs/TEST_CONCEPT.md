# Testkonzept

| Ebene | Werkzeug | Inhalt | Wann |
|---|---|---|---|
| Unit | Vitest | Statusmodelle, Rechtematrix, Block-Schemas, Zeitzonenlogik (DST 29.03./25.10.), Diff, Formatierung je Kanal | jeder PR |
| Integration DB | Vitest + PostgreSQL (CI-Service) | RLS je Tabelle («Organisation A sieht B nicht»), `execute()` + Audit, Queue (SKIP LOCKED, Idempotenz) | jeder PR |
| Adapter-Contract | Vitest + aufgezeichnete Antworten | Mock-Adapter und echte Adapter gegen gleiche Testfälle; Fehlerklassen; Timeout → Statusabfrage | jeder PR |
| KI-Evals | eigenes Skript, Mock in CI; echter Anbieter manuell | Platzhalter bei fehlenden Fakten, keine erfundenen Preise, Tonalität, Injection-Fälle, Schema-Treue | bei Prompt-Änderungen |
| E2E | Playwright | Hauptabläufe: anmelden, Inhalt erstellen → freigeben → publizieren (Mock), Event erfassen, Bild tauschen, Rollback | jeder PR (Smoke), nightly (voll) |
| Visuell | Playwright Screenshots | Website alt vs. neu (Migration), danach Regressionsschutz der Website | Phase 2, dann jeder PR an `packages/design` |
| Accessibility | axe-core in Playwright | Studio und Website | jeder PR |
| Performance | Lighthouse CI | Website mobil ≥ 90 | nightly |
| Sicherheit | `pnpm audit`, gitleaks, Dependabot; manueller Review (ASVS L1) | – | jeder PR / vor Go-live |
| Restore | Skript | Backup einspielen in leere Umgebung, Smoke Test | vor Go-live, danach quartalsweise |
| Usability | Moderierte Tests mit Mitarbeitenden | Zielwerte §35 | Prototyp (Phase 0/1), Ende Phase 2 |

Testdaten: Seeds mit fiktiven Personen (`.example`); migrierte öffentliche Inhalte nur in Staging. Keine echten Kanäle in Tests.
