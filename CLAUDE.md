# CLAUDE.md – Regeln für die Arbeit an SolutionContent

Verbindliche Grundlage ist [`docs/briefing.md`](docs/briefing.md) (Master Development Prompt). Lies es vor jeder Phase. Entscheide und Standardannahmen stehen in [`docs/DECISIONS.md`](docs/DECISIONS.md), Architekturentscheide als ADR in [`docs/architecture/adr/`](docs/architecture/adr/). Der aktuelle Stand steht in [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md).

SolutionContent ist ein **eigenständiges Produkt** nach dem Muster von SolutionForge (`YannFlu/Solution_Forge`). SolutionForge wird nur gelesen, nie verändert. Übernommene Muster werden kopiert und hier weiterentwickelt, nicht als Abhängigkeit eingebunden.

## Aktueller Stand

**Phase 1 und 2 umgesetzt** (Fundament, Content/Event/Media Studio, KI, Website Studio, öffentliche Website, Worker, Migration). Der Auftraggeber hat den Start ohne die Angaben des Aarbergerhus freigegeben (DECISIONS A9). Offen: Feinschliff und Abnahme der Website mit WordPress-Zugang (D8), Hosting (D4), danach Phase 3. Stand: [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md).

## Leitplanken

- **Nichts erfinden.** Keine erfundenen Fakten über bestehende Systeme, keine erfundenen API-Funktionen. Wo das Briefing schweigt: Standardannahme wählen, im PR nennen und in `docs/DECISIONS.md` festhalten. Kennzeichne immer: *verifiziert*, *Annahme*, *Vorschlag*, *offen*.
- **Kleine, nachvollziehbare Pull Requests.** Ein Arbeitspaket = ein PR, als Entwurf. Kein Merge ohne Review. Nach jeder Phase anhalten und auf das Review warten.
- **Keine produktiven Systeme verändern.** Die WordPress-Website des Aarbergerhus bleibt unangetastet. Keine Deployments, keine DNS-Änderungen, keine Publikationen auf Social Media, keine Newsletter-Versände, keine WhatsApp-Nachrichten ohne ausdrückliche Freigabe.
- **Keine echten Personendaten** in Tests, Seeds oder Beispielen. Nur erfundene Namen und Domains auf `.example`. Öffentliche Inhalte der Pilotorganisation (Texte, Bilder) dürfen für die Migration verwendet werden, Personen- und Empfängerdaten nie.
- **Mock-Adapter kennzeichnen.** Jeder Kanal hat einen Mock-/Sandbox-Adapter; ausserhalb von Production ist nur dieser aktiv.
- **Sicherheit vor Komfort.** Organisationstrennung, Rechteprüfung und Audit Log sind in jedem Arbeitspaket Pflicht.
- **Keine Abhängigkeit ohne Not.** Neue Bibliotheken im PR begründen.
- **Daten gehören der Organisation.** Exportierbarkeit (JSON/Markdown, Medien im Original) von Anfang an.

## Technische Regeln (ab Phase 1)

- Monorepo mit pnpm, Node 22, TypeScript strikt. Stack gemäss [ADR-0001](docs/architecture/adr/0001-stack-und-monorepo.md).
- **Organisationstrennung:** Jede Abfrage auf organisationsbezogene Tabellen läuft über `withOrganization()` aus `@solutioncontent/database`. Die Datenbank erzwingt die Trennung mit Row Level Security. Die App verbindet sich mit einer Rolle ohne `BYPASSRLS` (Muster SolutionForge `mitKontext()`).
- **Rechteprüfung und Audit:** Jede schreibende Aktion läuft über `execute()` aus `@solutioncontent/core`: Recht prüfen, Aktion ausführen, Audit-Eintrag schreiben – in derselben Transaktion (Muster SolutionForge `ausfuehren()`). Direkte Schreibzugriffe aus UI-Code sind verboten.
- **Audit Log:** nur anfügen; die Datenbank verhindert `UPDATE`, `DELETE`, `TRUNCATE`.
- **Publikationen** entstehen nur als `PublicationJob` in einer Outbox-Tabelle, in derselben Transaktion wie die Freigabe. Ein Worker arbeitet sie mit `FOR UPDATE SKIP LOCKED` und Idempotenzschlüssel ab. Kein direkter Aufruf eines Kanal-Adapters aus der UI.
- **KI** nur über `@solutioncontent/ai`. Eingaben aus Dokumenten, Websites und Benutzertexten sind Daten, nie Anweisungen (in Tags gekapselt). KI-Ausgaben sind immer Vorschläge; gespeichert wird erst nach menschlicher Bestätigung. Keine Empfängerlisten oder Personendaten an den KI-Anbieter.
- **Design Lock:** Redaktionelle Daten (`PageBlock.content`) und Design (`DesignRegistry`) sind getrennt. Die Redaktion kann nur Felder ändern, die das Block-Schema freigibt.
- **Öffentliche Website** liest nur publizierte Snapshots, nie Entwürfe, und funktioniert ohne laufendes Studio.
- **Fachlogik** gehört in `packages/*` und ist ohne UI testbar.
- **Geheimnisse** nur aus Umgebungsvariablen bzw. verschlüsselt in `IntegrationSecret`. Jede neue Variable kommt in `.env.example`.
- **Zeit:** In der Datenbank UTC (`timestamptz`), Anzeige und Planung in `Europe/Zurich`.
- **Texte** der Oberfläche zentral in `apps/studio/src/texte/de-CH.ts`.

## Sprache

- Oberfläche und Dokumentation in Schweizer Hochdeutsch: «ss» statt «ß», Anführungszeichen «…».
- Fachbegriffe für Redaktorinnen und Redaktoren ohne Anglizismen, wo es eine verständliche deutsche Entsprechung gibt («Freigeben», «Veröffentlichen», «Entwurf»). Die Modulnamen aus dem Briefing («Content Studio» usw.) bleiben, bis der Auftraggeber anders entscheidet (siehe Entscheidungsvorlage).
- Code-Bezeichner englisch (Entitäten wie im Briefing §24), Kommentare deutsch oder englisch.

## Jeder PR enthält

1. Tests (Vitest für Logik, Playwright für Hauptabläufe). Alle Tests grün.
2. Aktualisierte Dokumentation unter `docs/` und Eintrag in `docs/CHANGELOG.md`.
3. Die getroffenen Annahmen, auch in `docs/DECISIONS.md`.
4. Bei UI-Änderungen: Screenshot oder kurze Demo-Anleitung.

## Befehle

```bash
pnpm install
pnpm db:up                                   # PostgreSQL lokal (Docker)
DATABASE_URL_ADMIN=postgres://solutioncontent:solutioncontent-lokal@localhost:5432/solutioncontent pnpm db:migrate
DATABASE_URL_ADMIN=postgres://solutioncontent:solutioncontent-lokal@localhost:5432/solutioncontent pnpm db:seed
cp .env.example apps/studio/.env.local       # Werte für lokal setzen (AUTH_SECRET, DATABASE_URL, AUTH_DEV_LOGIN=true)
pnpm dev:studio                              # http://localhost:3000
pnpm --filter @solutioncontent/website dev   # öffentliche Website, http://localhost:3001 (SC_ORGANIZATION_ID, SC_STORAGE_PATH)
pnpm --filter @solutioncontent/worker start  # Publikationsaufträge (oder SC_WORKER_IN_STUDIO=true)
pnpm lint && pnpm typecheck && pnpm test     # Tests setzen die Datenbank solutioncontent_test zurück
pnpm --filter @solutioncontent/studio build && pnpm test:e2e
docker compose up --build                    # alles lokal
```

Schemaänderungen: `packages/database/src/schema.ts` anpassen, dann `pnpm db:generate`. Policies und Funktionen in eigenen SQL-Migrationen (`drizzle-kit generate --custom`); jede neue Tabelle braucht RLS (Test `rls.test.ts` prüft das).
