# ADR-0001: Technologie-Stack und Monorepo

- Status: vorgeschlagen (Phase 0) · Datum: 14.12.2026

## Kontext
Briefing §7 schlägt Next.js/TypeScript/Tailwind/PostgreSQL vor und verlangt, zuerst den Stack von SolutionForge zu prüfen. Studio und Website müssen separat deploybar sein (§8). Zeitgesteuerte Publikationen brauchen persistente serverseitige Jobs (§21).

## Entscheid (Vorschlag)
- **pnpm-Monorepo**, Node 22, TypeScript strikt – identisch mit SolutionForge.
- `apps/studio`: **Next.js 16** (App Router, Server Actions), React 19, Tailwind 4 – identisch mit SolutionForge.
- `apps/website`: **Next.js 16** mit Static Generation + On-demand Revalidation.
- `apps/worker`: Node-Prozess für die Job-Queue (gleiches Docker-Image, eigener Start).
- UI: Tailwind mit eigenen Komponenten nach SolutionForge; **shadcn/ui** (Radix) nur für komplexe Bausteine (Dialog, Popover, Kalender, Combobox), kopiert ins Paket `packages/ui`.
- Drizzle ORM, Zod, Vitest, Playwright, GitHub Actions.

## Alternativen
| Option | Vorteile | Nachteile |
|---|---|---|
| Next.js für beide Apps (gewählt) | ein Framework, Komponenten der Website im Studio als Vorschau wiederverwendbar, SolutionForge-Know-how | Next.js-Komplexität |
| Website mit Astro | sehr schnelle statische Seiten | zweites Framework, Vorschau im Studio doppelt implementieren |
| Vite-SPA + Prerender (ASUPTA) | leicht | SSG/ISR selbst bauen, kein Server-Rendering im Studio |
| Microservices | unabhängige Skalierung | unnötige Komplexität (Briefing §7) |

## Folgen
Gleiche Toolchain wie SolutionForge, Wissen und CI übertragbar. Website-Blöcke werden als React-Komponenten in `packages/design` geschrieben und von Website und Studio-Vorschau gemeinsam genutzt.
