# Repository-Struktur

Monorepo (pnpm Workspaces) gemäss Briefing §8, ergänzt um `apps/worker` und `packages/design` (Begründung: [ADR-0001](adr/0001-stack-und-monorepo.md)).

```
solutioncontent/
  apps/
    studio/            Redaktionsplattform (Next.js)            → eigenes Deployment
    website/           öffentliche Website (Next.js, SSG)       → eigenes Deployment pro Organisation/Domain
    worker/            Job-Queue, Adapter, Bildverarbeitung     → eigener Prozess, gleiches Image wie studio
  packages/
    ui/  core/  database/  ai/  content/  design/  publishing/
    integrations/  authentication/  configuration/
  prototype/           klickbarer UI-Prototyp (Phase 0, statisch)
  docs/
    briefing.md        verbindliche Grundlage
    DECISIONS.md       Entscheide, offene Fragen, Risiken
    architecture/      Architektur-Ergänzungen, ADRs
    migration/         Inventar (CSV), Screenshots, Mapping
    requirements/ integrations/ security/ testing/ user-guides/
    *.md               Pflichtdokumente aus Briefing §36
  scripts/             z. B. migrate-wordpress
  tests/               übergreifende E2E-/visuelle Tests
  infrastructure/      Docker, compose, Plattform-Konfiguration
  CLAUDE.md  README.md  .env.example
```

**Abhängigkeitsregeln:** `apps/*` → `packages/*`; `packages/core` kennt keine UI und kein Next.js; `packages/integrations` kennt `core`/`database` nur über Schnittstellen; `packages/design` hängt nur von `content` (Block-Schemas) ab. Keine Zyklen (geprüft mit ESLint-Regel `import/no-cycle`).
