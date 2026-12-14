# Demo Phase 2 – Website Studio und Migration

## Starten

```bash
docker compose up --build
```

- Studio: <http://localhost:3000> · öffentliche Website: <http://localhost:3001>
- Die Website zeigt «Die Website wird eingerichtet», bis zum ersten Mal veröffentlicht wurde.

## Bestehende Website übernehmen (Migration)

Liest www.aarbergerhus.ch nur (GET) und legt Seiten, Veranstaltungen, Bilder, Navigation und Weiterleitungen an. Dauer beim ersten Mal 10–20 Minuten (Bilder), danach Sekunden (Cache).

```bash
docker compose run --rm -e SC_ORGANIZATION_ID=0b7e0a1c-0000-4000-8000-000000000001 -e SC_STORAGE_PATH=/app/ablage -e SC_MIGRATION_CACHE=/app/ablage/.cache -v solutioncontent_media-data:/app/ablage migration pnpm --filter @solutioncontent/migration migrate:aarbergerhus
```

Ohne Docker: siehe Kopf von `packages/migration/src/cli.ts`. Ergebnis und Prüfliste: `docs/migration/MIGRATION_REPORT.md`.

## Ablauf (ca. 10 Minuten)

1. **Beat** (Freigabe) → Website Studio: alle übernommenen Seiten stehen auf «Freigegeben». Rechts «Website veröffentlichen» → nach einigen Sekunden «Stand 1 live».
2. <http://localhost:3001> öffnen: Splash, dann «Home», Menü mit Untermenüs, Angebot, Veranstaltungen (Agenda und Rückblicke), über uns. Alte Adressen wie `/tag/jazz/` oder `/wp-content/uploads/…/Preisliste_2026-1.pdf` leiten weiter.
3. **Anna** (Redaktion) → Website Studio → «Angebot» → «Bearbeiten». Block «Kulinarik» aufklappen, Text ändern, «Entwurf speichern», «Vorschau» (neuer Tab, im echten Design). Farben sind nur aus der Palette wählbar, Schriften gar nicht (Design Lock). «Zur Freigabe senden».
4. **Beat** → Seite öffnen → «Freigeben» → Website Studio → «Website veröffentlichen». Die Änderung ist live; die alte Version bleibt erhalten.
5. Planen: Zeitpunkt in der Zukunft eintragen → Auftrag «geplant», kann abgebrochen werden.
6. Rollback: bei «Veröffentlichte Stände» einen früheren Stand «zurücksetzen».
7. Event Studio: Eine neue Veranstaltung freigeben und veröffentlichen → erscheint automatisch in der Agenda auf der Website.
8. **Claudia** (Admin) → Website Studio → «Weiterleitungen»: Menü und 40 übernommene Weiterleitungen ansehen, eine neue anlegen.
9. Ausfallsicherheit: Studio und Datenbank stoppen (`docker compose stop studio worker db`) – die Website auf Port 3001 läuft weiter.
