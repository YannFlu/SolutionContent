# ADR-0005: Hosting und Betrieb

- Status: vorgeschlagen, **Anbieter offen (Entscheid D4)** · Datum: 14.12.2026

## Kontext
Briefing §7 nennt Railway, Vercel oder vergleichbar; §28 Datenschutz; §37 kostengünstig und wartungsarm. SolutionForge ist plattformneutral (Docker), ASUPTA läuft auf Cloudflare Workers.

## Entscheid (Vorschlag)
- **Studio, Worker, PostgreSQL, Objektspeicher:** Docker-Image auf einer PaaS mit Rechenzentrum in der Schweiz oder EU und verwalteter PostgreSQL-Datenbank mit täglichen Backups und Point-in-Time-Recovery. Kandidaten (Auswahl im Entscheid, Preise/Standorte [prüfen]): Schweizer Anbieter (z. B. Infomaniak, Exoscale, Swisscom/Nine), Railway (EU-Region), Render (Frankfurt), Fly.io (Frankfurt).
- **Öffentliche Website:** statische Next.js-Ausgabe mit Revalidierung auf einer CDN-Plattform (z. B. Cloudflare – bewährt bei ASUPTA – oder Vercel) oder auf derselben PaaS hinter einem CDN.

## Alternativen
| Option | Vorteile | Nachteile |
|---|---|---|
| CH-PaaS + CDN (Empfehlung) | Daten in CH, revDSG-freundlich, vertrauensbildend für Stiftung | evtl. weniger Komfort, Preise variieren |
| Vercel (Studio + Website) + Neon/Supabase (DB) | sehr komfortabel, Preview-Deployments | US-Anbieter, Kosten steigen mit Nutzung, Worker separat nötig |
| Railway | einfach, Docker, Postgres integriert | EU-Region, kein CH-Standort |
| Cloudflare komplett (wie ASUPTA) | sehr günstig | kein PostgreSQL mit RLS nativ (Hyperdrive + externe DB nötig) |

## Folgen
Docker-Image und `docker compose` bleiben Referenz (Local/CI). Umgebungen Dev/Staging/Production getrennt (Briefing §32). Wechsel des Anbieters ohne Codeänderung möglich.
