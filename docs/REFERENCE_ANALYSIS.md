# Analyse der Referenzlösungen und Wiederverwendung

Stand: 14.12.2026 · Briefing §3.1, §3.2, §39 Punkte 1–5.

Geprüfte Quellen (nur gelesen, nichts verändert):

| Quelle | Zugriff | Stand |
|---|---|---|
| `YannFlu/Solution_Forge` | Quellcode (Commit `ac40b17`), Doku `docs/` | Etappe 4 «in Review» |
| `ynnbnn/asupta-ag` | Quellcode (Commit `7249b63`), Doku `docs/` | produktiv auf www.asupta.ch |
| www.asupta.ch | öffentlich (HTML, Header, Sitemap, robots.txt) | 14.12.2026 |
| Weitere Repos des Kontos | nur Namen gesehen (`intbe_BA`, `dashboard`, `wima`, …) – für SolutionContent nicht relevant | – |

Legende: **[V]** verifiziert im Code · **[B]** Bewertung/Vorschlag.

---

## 1. SolutionForge

### 1.1 Befund [V]

| Thema | Umsetzung in SolutionForge |
|---|---|
| Zweck | Portal über GitHub und Claude Code: Anforderungen erfassen, freigeben, umsetzen lassen |
| Repo | pnpm-Monorepo, Node 22, TypeScript 5.9, `apps/portal`, `packages/{core,db,github,app-client}` |
| Frontend | Next.js 16.5 (App Router, SSR, Server Actions mit `useActionState`), React 19.3, Tailwind 4 mit `@theme`-Tokens, keine UI-Bibliothek (eigene Komponenten `Ui.tsx`, `Formular.tsx`) |
| Designsystem | ASUPTA-Tokens: Navy `#002B53`, Cyan `#00A3C6`, Flächen `#F2F5F8`, Schriften Montserrat (Titel) und Source Sans 3 (Text), selbst gehostet über `@fontsource` (kein Google-Fonts-Abruf, revDSG) |
| Navigation | Navy-Kopfzeile mit App-Name, Kontext, Benutzer, Abmelden; horizontale Hauptnavigation mit Cyan-Unterstreichung; Bereiche aus `texte/de-CH.ts`; Skip-Link «Zum Inhalt» |
| Datenbank | PostgreSQL 16, **Drizzle ORM** (Entscheid E2), SQL-Migrationen, **Row Level Security** mit zwei App-Rollen (`solutionforge_app` ohne BYPASSRLS, `solutionforge_system` eingeschränkt) |
| Mandantenkontext | `mitKontext(db, {benutzerId}, fn)` setzt `app.benutzer_id` per `set_config(..., true)` nur für die Transaktion |
| Rechte | Aktionskatalog + Rechtematrix pro Rolle (`rechte.ts`), Rollen pro Mandant und optional pro Lösung |
| Schreiben | `ausfuehren()`: Rechteprüfung + Aktion + Protokolleintrag in **einer** Transaktion; verweigerte Zugriffe separat protokolliert |
| Protokoll | `protokolleintrag` nur anfügen, Trigger verhindert UPDATE/DELETE/TRUNCATE; CSV-Export (Excel CH) |
| Auth | Auth.js 5 (beta) mit **Microsoft Entra ID** (Single Tenant), nur eingeladene Personen, Dev-Login nur lokal; JWT-Sitzung 8 h, Rollen bei jedem Aufruf frisch aus der DB |
| KI | Schnittstelle `KiAnbieter` im Core; Umsetzung **Claude über Amazon Bedrock** (EU/CH-Region, `@anthropic-ai/bedrock-sdk`); Fallback auf Vorlage, wenn KI fehlt; Nutzung im Protokoll; Benutzereingaben in Tags als Daten gekapselt |
| Hintergrundjobs | **Outbox-Tabelle** + Worker im Portal-Prozess (`instrumentation.ts`), `FOR UPDATE SKIP LOCKED`, Backoff, max. 8 Versuche; Webhooks mit Signaturprüfung und Duplikatschutz |
| Dateien | Schnittstelle `Dateiablage` mit S3 (CH/EU) und Dateisystem (lokal); Signaturprüfung der Dateiinhalte; Aufbewahrungsfristen |
| API | `/api/v1` mit Bearer-Schlüssel (Hash gespeichert), Rate Limit in der DB, OpenAPI unter `/api/v1/openapi.json`, einheitliches Fehlerformat |
| Betrieb | Dockerfile (Ziele `migration`, `portal`), docker compose, Health Check `/api/gesundheit`, plattformneutral |
| CI | GitHub Actions: Lint, Typecheck, Vitest (inkl. RLS-Tests), Build, Playwright, `pnpm audit`, `gitleaks`, Docker-Build |
| Arbeitsweise | `CLAUDE.md` mit Leitplanken, `docs/briefing.md`, `docs/entscheide.md` (E/A/T-Nummern), Etappen = PRs, Demo-Anleitungen |

### 1.2 Wiederverwendung [B]

Da SolutionForge nicht verändert werden darf und SolutionContent eigenständig ist, werden Muster und Code **kopiert und angepasst** (kein gemeinsames Paket im MVP). Eine spätere Extraktion in ein gemeinsames `@asupta/platform`-Paket ist möglich (Entscheid D14).

| Baustein SolutionForge | Entscheid | Anpassung für SolutionContent |
|---|---|---|
| Monorepo-Gerüst, `tsconfig.base`, ESLint, pnpm, Node 22 | **direkt übernehmen** | Paketnamen `@solutioncontent/*` |
| CI-Workflow (Lint, Typecheck, Test, Build, E2E, audit, gitleaks, Docker) | **direkt übernehmen** | zwei Apps + Worker bauen |
| Dockerfile mit Zielen `migration`/`portal` | **anpassen** | Ziele `migration`, `studio`, `website`, `worker` |
| `mitKontext()` + RLS-Policies + zwei DB-Rollen | **übernehmen, anpassen** | Kontext = Benutzer **und** aktive Organisation; Policies auf `organization_id` |
| `ausfuehren()` + Rechtematrix + Protokoll mit Trigger | **übernehmen, anpassen** | Aktionen für Content/Publikation; Rollen Administrator, Editor, Publisher, Viewer |
| Statusmodell als reine Funktionen mit Tests | **Muster übernehmen** | Content-, Publikations-, Event-Lifecycle |
| Outbox-Warteschlange mit SKIP LOCKED | **übernehmen, erweitern** | `run_at` (Planung), Idempotenzschlüssel, Statusabfrage vor Wiederholung |
| Webhook-Signaturprüfung (`node:crypto`, zeitkonstant) | **direkt übernehmen** | Meta, Mailchimp |
| `Dateiablage` (S3 + Dateisystem) + Dateisignaturprüfung | **übernehmen, erweitern** | Bildvarianten (sharp), Metadaten, Nutzungsrechte |
| Auth.js + Entra ID + Einladungsprinzip + Dev-Login | **übernehmen, erweitern** | zusätzlich E-Mail-Link (Magic Link), falls Aarbergerhus kein M365 nutzt (Entscheid D3) |
| `KiAnbieter`-Schnittstelle + Bedrock-Umsetzung | **Muster übernehmen, ausbauen** | eigenes Paket `packages/ai` mit Prompt-Registry, JSON-Schemas, Kosten (Briefing §23) |
| Design-Tokens ASUPTA, Kopfzeile, Navigation, `.btn`, `.feld`, `.pill`, Schrittanzeige | **übernehmen** für das **Studio** | Navigation mit 12 Bereichen → zweistufig (siehe UI-Konzept) |
| Texte zentral `texte/de-CH.ts` | **direkt übernehmen** | – |
| API-Schlüssel, App-API, GitHub-Anbindung | **nicht übernehmen** | nicht Teil von SolutionContent |
| `docs/entscheide.md`-Format, Etappen-PRs, Demo-Anleitungen | **übernehmen** | als `docs/DECISIONS.md` und ADRs |

Geschätzte Einsparung durch Wiederverwendung: erprobte Muster für Gerüst, Sicherheitsmodell, CI, Auth, Ablage und Queue – weniger Risiko und weniger Review-Aufwand, siehe [COST_ESTIMATE.md](COST_ESTIMATE.md).

### 1.3 Lücken gegenüber dem Bedarf von SolutionContent

- Kein Rich-Text-/Block-Editor, keine Versionierung von Inhalten, kein Diff.
- Keine Bildverarbeitung, keine Medienbibliothek mit Metadaten.
- Keine öffentliche Website-Ausgabe, keine Design Registry.
- Keine OAuth-Integrationen zu Drittplattformen mit verschlüsselten Tokens.
- Keine Zeitplanung mit Zeitzone; Queue kennt nur «sofort mit Backoff».
- Nur Plattform-Admins verwalten (A18) – SolutionContent braucht Organisations-Admins.

---

## 2. ASUPTA.ch (`ynnbnn/asupta-ag`)

### 2.1 Befund [V]

| Thema | Umsetzung |
|---|---|
| Architektur | **Cloudflare Worker** (`worker/index.ts`, eigener Router) + statische Assets; Vite 6 + React 18 SPA, Tailwind 3 |
| SEO | **Prerendering** aller statischen Routen nach dem Build (`scripts/prerender.mjs`: React SSR → HTML pro Route mit eigenem Title, Description, Canonical, OG); dynamische Routen (Blog, Mediathek) mit serverseitiger Meta-Injektion und dynamischer `sitemap.xml` (`functions/_lib/seo.ts`) |
| Daten | Cloudflare **D1** (SQLite) mit mehreren Schema-Dateien; Bilder in **R2**; **Vectorize** für semantische Suche (Mediathek) |
| CMS | eigenes Admin (`/admin`): Blog-Editor (`RichTextEditor`), Mediathek-Verwaltung, «Mediathek → Blog»-Übernahme, Unsplash-Bildsuche |
| KI | **OpenAI** (`gpt-4o-mini`) über eigene Provider-Abstraktion `ai-service.ts`; strukturierte JSON-Antworten; Antwort-Cache; **Token- und Kostenledger** (`token_usage`); Prompt-Templates; Eingabebereinigung gegen Prompt Injection (`input-safety.ts`) |
| Social | **LinkedIn-Anbindung**: OAuth (`r_basicprofile`, `w_member_social`, `w_organization_social`, `r_organization_social`, `rw_organization_admin`), API-Version `202601`, Posts über `/rest/posts`, Bild-Upload über `/rest/images?action=initializeUpload`, Auswahl Person oder Organisationsseite, Umwandlung HTML → LinkedIn-Text mit Unicode-Fett/Kursiv |
| Sicherheit | Eigene Sitzungs-Cookies + PBKDF2, Rate Limiting (D1), Cloudflare Turnstile, Security-Audit-Log, Rollen admin/editor/viewer vorbereitet |
| Datenschutz | Cookie-Consent mit Protokoll, pseudonyme Analytics, täglicher **Retention-Cron** (Fristen gemäss Datenschutzerklärung) |
| Umgebungen | Worker `asupta-ag` (Prod, `main`) und `asupta-ag-dev` (`develop`) mit getrennten D1/R2/Keys; Deploy über Cloudflare Workers Builds |
| CI | GitHub Actions: Typecheck App + Worker, ESLint (nicht blockierend), Build, Schema-Syntaxprüfung |
| Entwicklung | mit Claude Code, Doku `docs/AI_ADVISOR.md`, `docs/DEPLOYMENT.md` |

### 2.2 Bewertung für SolutionContent [B]

**Übernehmen (als Muster bzw. Code mit Anpassung):**

1. **LinkedIn-Adapter:** OAuth-Ablauf, Scopes, Organisations-URN-Ermittlung, Bild-Upload und Post-Erstellung sind bereits gegen die aktuelle LinkedIn-REST-API umgesetzt → Grundlage für `packages/integrations/linkedin` (erprobt gegen die aktuelle API). Anpassen: Tokens **verschlüsselt** speichern (bei ASUPTA im Klartext in D1 [V]), Token-Refresh, Statusabfrage, Idempotenz.
2. **HTML → Social-Text-Formatierung** (`linkedin-format.ts`) als Basis für kanalspezifische Textaufbereitung.
3. **Token-/Kostenledger** und Antwort-Cache als Vorlage für `AIExecution` und Nutzungslimiten.
4. **Prompt-Injection-Vorfilter** (`input-safety.ts`) als zusätzliche Schicht – die Hauptmassnahme bleibt die strikte Trennung von Daten und Anweisungen.
5. **Prerender-/SEO-Ansatz:** pro Route eigene Meta-Tags, dynamische Sitemap – bestätigt den SSG-Ansatz für die Aarbergerhus-Website (in Next.js nativ über `generateMetadata` und `sitemap.ts`).
6. **Retention-Job** (täglich, Fristen aus der Datenschutzerklärung) für Formulareingänge und KI-Protokolle.
7. **Zwei-Umgebungen-Modell** mit getrennten Ressourcen und Keys; Branch `develop` → Staging.

**Nicht übernehmen:**

- **Laufzeitplattform Cloudflare Workers/D1** für die Redaktionsplattform: D1 (SQLite) bietet keine Row Level Security und keine Transaktionsgarantien wie PostgreSQL; das Briefing verlangt PostgreSQL. Für die **öffentliche Website** ist Cloudflare (Pages/Workers + R2 + CDN) hingegen eine sehr gute, günstige Hosting-Option (siehe [ADR-0005](architecture/adr/0005-hosting.md)).
- **OpenAI** als Anbieter – Briefing §23 nennt Anthropic Claude.
- **SPA-Ansatz** mit nachträglichem Prerender – Next.js liefert SSG/ISR direkt.
- Eigene Passwort-Authentifizierung – SolutionForge-Muster (Auth.js, Einladung, Entra ID/Magic Link) ist robuster.

---

## 3. Gap-Analyse: was neu entwickelt werden muss

| Fähigkeit | SolutionForge | ASUPTA | Neu für SolutionContent |
|---|---|---|---|
| Multi-Organisation mit RLS | ✔ | – | anpassen |
| Rollen, Rechte, Audit | ✔ | teilweise | anpassen |
| Rich-Text/Block-Editor | – | Rich-Text (einfach) | **neu** (Block-Editor mit Schemas) |
| Content-Versionierung, Diff, Rollback | – | – | **neu** |
| Content-Varianten pro Kanal | – | LinkedIn-Format | **neu** |
| Medienbibliothek mit Varianten/Rechten | Ablage | R2-Upload | **neu** (auf Ablage aufbauend) |
| Website-Rendering mit Design Registry | – | Prerender | **neu** |
| Event-Modell, Agenda, Event-Schema | – | – | **neu** |
| Job-Queue mit Zeitplanung | Outbox | Cron | erweitern |
| KI-Funktionen mit Wissensbasis | Auftrag-Entwurf | Advisor + Vectorize | **neu** (Muster vorhanden) |
| LinkedIn | – | ✔ | anpassen |
| Facebook/Instagram (Meta) | – | – | **neu** |
| Mailchimp | – | – | **neu** |
| WhatsApp Stufe 1 (manuell) | – | – | **neu** (einfach) |
| Redaktionskalender | – | – | **neu** |
| Migration WordPress → Blöcke | – | – | **neu** (einmalig) |
