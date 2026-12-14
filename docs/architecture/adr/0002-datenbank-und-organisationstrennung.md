# ADR-0002: PostgreSQL, Drizzle und Organisationstrennung mit Row Level Security

- Status: vorgeschlagen · Datum: 14.12.2026

## Kontext
Mehrere Organisationen müssen getrennt sein (Briefing §9, §28). SolutionForge setzt Drizzle + RLS mit zwei DB-Rollen erfolgreich ein (Entscheide E2, T2, T3).

## Entscheid (Vorschlag)
PostgreSQL 16, **Drizzle ORM**, eine Datenbank für alle Organisationen mit `organization_id` auf jeder organisationsbezogenen Tabelle und **RLS**. App-Rolle `solutioncontent_app` ohne `BYPASSRLS`; Kontext (`app.user_id`, `app.organization_id`) pro Transaktion via `set_config(..., true)`. Worker-Rolle `solutioncontent_worker` mit eng begrenzten Rechten (Publikationstabellen, Lesen der zu publizierenden Versionen). Zusammengesetzte Fremdschlüssel verhindern organisationsfremde Verweise.

## Alternativen
| Option | Vorteile | Nachteile |
|---|---|---|
| Eine DB + RLS (gewählt) | günstig, einfache Migrationen, in SolutionForge bewährt | Sorgfalt bei Policies nötig (Tests) |
| Schema pro Organisation | stärkere Trennung | Migrationen × N, komplexer |
| DB pro Organisation | maximale Trennung | teuer, Betriebsaufwand |
| Prisma | verbreitet | RLS/Kontext pro Transaktion umständlich (SolutionForge E2) |
| Cloudflare D1 (ASUPTA) | günstig, serverlos | kein RLS, SQLite-Grenzen; Briefing verlangt PostgreSQL |

## Folgen
Jede Tabelle braucht Policies und einen RLS-Test. Spätere Mandanten mit Sonderanforderungen (eigene DB) bleiben möglich, weil der Zugriff über `withOrganization()` gekapselt ist.
