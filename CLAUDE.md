# CLAUDE.md – Regeln für die Arbeit an SolutionContent

Verbindliche Grundlage ist [`docs/briefing.md`](docs/briefing.md) (Master Development Prompt). Lies es vor jeder Phase. Entscheide und Standardannahmen stehen in [`docs/DECISIONS.md`](docs/DECISIONS.md), Architekturentscheide als ADR in [`docs/architecture/adr/`](docs/architecture/adr/). Der aktuelle Stand steht in [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md).

SolutionContent ist ein **eigenständiges Produkt** nach dem Muster von SolutionForge (`YannFlu/Solution_Forge`). SolutionForge wird nur gelesen, nie verändert. Übernommene Muster werden kopiert und hier weiterentwickelt, nicht als Abhängigkeit eingebunden.

## Aktueller Stand

**Phase 0 – Discovery & Architecture.** Es gibt noch keinen produktiven Code. Implementierung erst nach Freigabe von Architektur und MVP-Umfang durch den Auftraggeber (Briefing §39, §40). Bis dahin nur Dokumentation, ADRs und der klickbare Prototyp unter `prototype/`.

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

Phase 0: keine Build-Befehle. Prototyp ansehen: `prototype/index.html` im Browser öffnen.

Ab Phase 1 (geplant, analog SolutionForge):

```bash
pnpm install
pnpm db:up && pnpm db:migrate && pnpm db:seed
pnpm dev:studio        # Redaktionsplattform
pnpm dev:website       # öffentliche Website
pnpm lint && pnpm typecheck && pnpm test
pnpm test:e2e
```
