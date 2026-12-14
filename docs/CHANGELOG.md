# Changelog

## [Phase 2] – 2026-12-14
### Hinzugefügt
- Datenmodell Website (Seiten, Versionen, Blöcke, Navigation, Weiterleitungen, Stände, Publikationsaufträge) mit RLS und Sperre eingereichter Versionen
- `packages/design`: Design Registry Aarbergerhus, Block-Schemas (Design Lock), sicherer Rich Text, Snapshot-Format
- Website Studio im Studio, Vorschau im Website-Design, Veröffentlichen/Planen/Rollback
- `apps/website` (öffentliche Website aus Snapshots), `apps/worker` (Outbox)
- `packages/migration`: Übernahme der öffentlichen Aarbergerhus-Website, Migrationsbericht, visueller Vergleich

## [Phase 1] – 2026-12-14
### Hinzugefügt
- `packages/database`: Schema, Migrationen mit Row Level Security, Seeds (fiktive Personen, öffentliche Aarbergerhus-Fakten)
- `packages/core`: Rechte, `execute()` mit Audit, Content- und Event-Workflow, Zeitzonen, Wissensbasis, Einstellungen, Benutzer, Medien, Dashboard, Export
- `packages/ai`: Provider-Abstraktion, Claude (Anthropic SDK), Mock, Prompts, Platzhalter und Faktenwarnungen, Kosten
- `apps/studio`: Anmeldung, Dashboard, Content Studio, Event Studio mit Kommunikationspaket, Media Studio, Wissensbasis, Einstellungen, Protokoll, Export
- CI, Dockerfile, docker compose, Demo-Anleitung `docs/demo/phase-1.md`

## [Phase 0] – 2026-12-14
### Hinzugefügt
- Projektdokumentation Phase 0 (Architektur, Datenmodell, UI/UX, Integrationen, KI-Governance, Security, Datenschutz, Migration, Backlog, Roadmap, Kosten, ADR 0001–0006)
- Bestandsaufnahme aarbergerhus.ch mit URL- und Medieninventar (CSV) und Screenshots
- `CLAUDE.md`, Repository-Struktur, `.env.example`
- Klickbarer UI-Prototyp `prototype/index.html`

## [Phase 0, Nachtrag] – 2026-12-14
### Geändert
- Aufwandsschätzung auf Entwicklung mit Claude Code umgestellt (Referenzwert SolutionForge: Etappen 0–4 an einem Tag). MVP 9–15 PT, Phasen 1–4 16–28 PT; die klassische Schätzung dient nur noch als Vergleich. Roadmap entsprechend verkürzt.
