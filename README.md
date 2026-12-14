# SolutionContent

KI-gestützte Content- und Kommunikationsplattform: **Create once – publish everywhere.** Ein Inhalt wird einmal erfasst und – KI-unterstützt, aber immer von Menschen freigegeben – für Website, Facebook, Instagram, LinkedIn, WhatsApp und Newsletter (Mailchimp) aufbereitet. Organisationsunabhängig und wiederverwendbar, nach dem Muster von SolutionForge.

**Pilotorganisation:** Stiftung Aarbergerhus, Ligerz (www.aarbergerhus.ch)

## Stand

| Phase | Inhalt | Stand |
|---|---|---|
| 0 | Discovery & Architecture | abgeschlossen |
| 1 | Foundation & MVP (Content-, Event-, Media Studio, KI, Einstellungen) | umgesetzt |
| 2 | Website Studio, öffentliche Website, Migration | **umgesetzt – Feinschliff/Abnahme mit WordPress-Zugang offen** |
| 3 | Social Media | offen |
| 4 | Newsletter, Kampagnen, Redaktionskalender | offen |
| 5 | Erweiterungen | offen |

## Schnellstart

```bash
docker compose up --build
```

Studio: <http://localhost:3000>, öffentliche Website: <http://localhost:3001>. Anmeldung mit einer Beispielperson (siehe [Demo Phase 1](docs/demo/phase-1.md) und [Demo Phase 2](docs/demo/phase-2.md) inkl. Migration der Aarbergerhus-Website). Ohne KI-Schlüssel antwortet eine Test-KI (Mock); mit `SC_AI_PROVIDER=anthropic` und `ANTHROPIC_API_KEY` arbeitet Claude.

Entwicklung ohne Docker: siehe [CLAUDE.md](CLAUDE.md) → Befehle.

## Einstieg

- **Entscheidungsvorlage und Bericht Phase 0:** [docs/PHASE0_REPORT.md](docs/PHASE0_REPORT.md)
- **Klickbarer Prototyp:** [`prototype/index.html`](prototype/index.html) im Browser öffnen (statisch, Beispieldaten)
- Verbindliche Grundlage: [docs/briefing.md](docs/briefing.md) · Regeln für Claude Code: [CLAUDE.md](CLAUDE.md)

## Dokumentation (Briefing §36)

| Thema | Dokument |
|---|---|
| Vision, Anforderungen | [PROJECT_VISION](docs/PROJECT_VISION.md) · [REQUIREMENTS](docs/REQUIREMENTS.md) |
| Referenzen | [REFERENCE_ANALYSIS](docs/REFERENCE_ANALYSIS.md) (SolutionForge, ASUPTA) |
| Bestand Aarbergerhus | [WEBSITE_INVENTORY](docs/WEBSITE_INVENTORY.md) · [Migration-Daten](docs/migration/) |
| Architektur | [SOLUTION_ARCHITECTURE](docs/SOLUTION_ARCHITECTURE.md) · [ADRs](docs/architecture/adr/) · [Repository-Struktur](docs/architecture/REPOSITORY_STRUCTURE.md) |
| Daten, API | [DATA_MODEL](docs/DATA_MODEL.md) · [API_DOCUMENTATION](docs/API_DOCUMENTATION.md) |
| UI/UX, Design | [UI_UX_CONCEPT](docs/UI_UX_CONCEPT.md) · [DESIGN_REGISTRY](docs/DESIGN_REGISTRY.md) |
| Integrationen, KI | [INTEGRATION_ARCHITECTURE](docs/INTEGRATION_ARCHITECTURE.md) · [AI_GOVERNANCE](docs/AI_GOVERNANCE.md) |
| Sicherheit, Datenschutz | [SECURITY_CONCEPT](docs/SECURITY_CONCEPT.md) · [PRIVACY_CONCEPT](docs/PRIVACY_CONCEPT.md) |
| Migration | [MIGRATION_STRATEGY](docs/MIGRATION_STRATEGY.md) |
| Betrieb | [DEPLOYMENT_GUIDE](docs/DEPLOYMENT_GUIDE.md) · [BACKUP_RESTORE](docs/BACKUP_RESTORE.md) |
| Qualität | [TEST_CONCEPT](docs/TEST_CONCEPT.md) · [ACCEPTANCE_CRITERIA](docs/ACCEPTANCE_CRITERIA.md) |
| Planung | [PRODUCT_BACKLOG](docs/PRODUCT_BACKLOG.md) · [ROADMAP](docs/ROADMAP.md) · [COST_ESTIMATE](docs/COST_ESTIMATE.md) · [DECISIONS](docs/DECISIONS.md) |
| Handbücher | [USER_GUIDE](docs/USER_GUIDE.md) · [ADMIN_GUIDE](docs/ADMIN_GUIDE.md) |
| Status | [PROJECT_STATUS](docs/PROJECT_STATUS.md) · [CHANGELOG](docs/CHANGELOG.md) |

## Geplanter Stack (Vorschlag, siehe ADR-0001)

pnpm-Monorepo · Node 22 · TypeScript · Next.js 16 (Studio und Website) · Tailwind 4 · PostgreSQL 16 mit Row Level Security · Drizzle · Auth.js (Entra ID / E-Mail-Link) · S3-kompatibler Speicher · Claude (Anthropic) · Vitest · Playwright · GitHub Actions · Docker
