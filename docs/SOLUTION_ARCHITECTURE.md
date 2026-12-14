# Lösungsarchitektur

Stand: Phase 1 umgesetzt für `apps/studio`, `packages/{database,core,ai}`; `apps/website` und `apps/worker` folgen in Phase 2. Grundlage: [Briefing](briefing.md) §5–§8, §18, §23, §30, §32. Entscheide: [ADR](architecture/adr/).

Legende: **[V]** verifiziert · **[A]** Annahme · **[P]** Architekturvorschlag · **[O]** offen.

## 1. Leitidee

SolutionContent besteht aus **zwei separat deploybaren Anwendungen** und **einem Hintergrund-Worker**, die sich eine PostgreSQL-Datenbank und einen Objektspeicher teilen:

| Baustein | Aufgabe | Muss laufen, damit die Website erreichbar ist? |
|---|---|---|
| `apps/studio` | Redaktionsplattform (alle Studios, Administration, interne API, KI) | **Nein** |
| `apps/website` | Öffentliche Website pro Organisation (Rendering, Formulare, SEO) | Ja |
| `apps/worker` | Zeitgesteuerte Publikationen, Kanal-Adapter, Bildverarbeitung, Abgleich | Nein |
| PostgreSQL | Inhalte, Versionen, Workflow, Audit | Nein für die Website (siehe §4) |
| Objektspeicher (S3) | Medien (Original + Varianten), **publizierte Website-Snapshots** | Ja (lesend) |

**[P]** Die öffentliche Website liest nicht live aus der Redaktionsdatenbank, sondern aus **unveränderlichen publizierten Snapshots** (JSON pro Seite + Manifest) im Objektspeicher bzw. einem Cache. Fällt das Studio oder die Datenbank aus, liefert die Website die zuletzt publizierte Version weiter aus (Briefing §5, §30). Siehe [ADR-0003](architecture/adr/0003-website-entkopplung-snapshots.md).

## 2. Architekturdiagramm

```mermaid
flowchart TB
  subgraph L1["Layer 1 – User Experience (apps/studio)"]
    DASH[Dashboard] --- CS[Content Studio] --- WS[Website Studio] --- ES[Event Studio]
    MS[Media Studio] --- SMS[Social Media Studio] --- NS[Newsletter Studio] --- CAS[Campaign Studio]
    KAL[Redaktionskalender] --- AN[Analytics] --- KB[Wissensbasis] --- ADM[Einstellungen]
  end

  subgraph L2["Layer 2 – Application Services (packages/core, content, publishing)"]
    CMS[Content Mgmt] --- WMS[Website Mgmt] --- EMS[Event Mgmt] --- MMS[Media Mgmt]
    CAM[Campaign Mgmt] --- PUB[Publishing] --- WF[Workflow & Freigaben] --- NOT[Notification]
    IAM[Identity & Access] --- CFG[Configuration]
  end

  subgraph L3["Layer 3 – AI Services (packages/ai)"]
    ORC[AI Orchestration] --> PRM[Prompt Templates]
    ORC --> PROV[Provider-Adapter<br/>Claude]
    ORC --> RET[Knowledge Retrieval]
    ORC --> VAL[Output Validation & Kosten]
  end

  subgraph L4["Layer 4 – Data Services (packages/database)"]
    PG[(PostgreSQL + RLS<br/>Content, Versionen, Workflow,<br/>Wissensbasis, Audit Log)]
    S3[(Objektspeicher<br/>Medien, Snapshots)]
  end

  subgraph L5["Layer 5 – Integration Services (packages/integrations)"]
    AW[Website Adapter] --- AF[Facebook] --- AI2[Instagram] --- AWA[WhatsApp]
    AL[LinkedIn] --- AM[Mailchimp] --- AMOCK[Mock/Sandbox]
  end

  subgraph L6["Layer 6 – Output Channels"]
    WEB[apps/website<br/>öffentliche Website] --- SOC[Facebook · Instagram · LinkedIn]
    MSG[WhatsApp] --- NL[Mailchimp-Newsletter]
  end

  L1 -->|Server Actions / interne API| L2
  L2 --> L3
  L2 --> PG
  L2 -->|Outbox: PublicationJob| WRK[apps/worker]
  WRK --> L5
  AW -->|Snapshot schreiben + Revalidierung| S3
  S3 --> WEB
  AF & AI2 & AL --> SOC
  AWA --> MSG
  AM --> NL
```

## 3. Bausteine im Detail

### 3.1 Monorepo **[P]**

Siehe [ADR-0001](architecture/adr/0001-stack-und-monorepo.md) und [REPOSITORY_STRUCTURE.md](architecture/REPOSITORY_STRUCTURE.md).

```
apps/studio          Next.js (App Router): Redaktionsoberfläche, Server Actions, interne API /api/v1, Auth
apps/website         Next.js: öffentliche Website, rendert Snapshots mit der Design Registry
apps/worker          Node-Prozess: Job-Queue (Outbox), Adapter, Bildvarianten, Abgleich, Aufräumen
packages/core        Fachlogik ohne UI: Rechte, execute(), Workflow-Statusmodelle, Validierung
packages/database    Drizzle-Schema, Migrationen, RLS-Policies, Seeds, withOrganization()
packages/content     Content-Typen, Block-Schemas, Versionierung, Diff, Snapshot-Erzeugung
packages/design      Design Registry: Tokens, Block-Komponenten-Verträge, Templates (pro Organisation)
packages/ui          Studio-UI-Komponenten (Designsystem SolutionForge/ASUPTA, Tailwind)
packages/ai          AI Orchestration: Provider-Abstraktion, Prompts, Schemas, Kosten
packages/publishing  Publikationsablauf, Job-Queue, Idempotenz, Zeitplanung (Europe/Zurich)
packages/integrations Kanal-Adapter (Website, Meta, LinkedIn, Mailchimp, WhatsApp, Mock)
packages/authentication Auth.js-Konfiguration, Provider (Entra ID, E-Mail-Link), Sitzung
packages/configuration Umgebungen, Feature Flags, Kanal-Freischaltung, Limiten
```

Gegenüber Briefing §8 zusätzlich: `apps/worker` (separater Prozess für zuverlässige Zeitsteuerung) und `packages/design` (Design Registry als eigener Baustein, Briefing §13). Begründung in ADR-0001.

### 3.2 Studio (Redaktionsplattform)

- Next.js App Router, serverseitig gerendert, Server Actions für Formulare (Muster SolutionForge T8).
- Interne API unter `/api/v1/*` für asynchrone UI-Teile (Autosave, Upload, KI-Aufrufe, Kalender) und spätere Clients. OpenAPI wird aus Zod-Schemas erzeugt (siehe [API_DOCUMENTATION.md](API_DOCUMENTATION.md)).
- Jede schreibende Aktion: `execute(ctx, action, fn)` → Rechteprüfung → Änderung → Audit Log in derselben Transaktion.
- Autosave: Entwürfe werden alle 5 s bzw. beim Verlassen eines Feldes als *Arbeitsstand* gespeichert; eine **Version** entsteht beim bewussten Speichern, beim Einreichen zur Freigabe und bei jeder Freigabe.

### 3.3 Öffentliche Website **[P]**

- Eigene Next.js-App, eine Instanz pro Organisation (Konfiguration über `SC_ORGANIZATION_SLUG`), später optional mehrere Domains pro Instanz.
- Rendering: **Static Generation + On-demand Revalidation**. Beim Publizieren schreibt der Website-Adapter den Snapshot und ruft einen signierten Revalidierungs-Endpunkt der Website auf.
- Datenquelle: `snapshots/<org>/<release-id>/pages/*.json` + `current.json` (Zeiger auf das aktuelle Release) im Objektspeicher. Rollback = Zeiger auf ein früheres Release setzen.
- Formulare: eigene Route mit Spam-Schutz (Honeypot + Zeitprüfung + optional Captcha ohne Tracking, z. B. Friendly Captcha oder Cloudflare Turnstile **[O]**), Versand per E-Mail (SMTP der Organisation) und Ablage als `FormSubmission` mit Löschfrist.
- SEO: `sitemap.xml`, `robots.txt`, Canonicals, Open Graph, JSON-LD (`Organization`, `Event`, `BreadcrumbList`), 301-Weiterleitungen aus der Weiterleitungstabelle.
- Design: Komponenten aus `packages/design/<org>`; die Aarbergerhus-Registry bildet das heutige Divi-Layout nach (siehe [DESIGN_REGISTRY.md](DESIGN_REGISTRY.md)).

### 3.4 Worker und Job-Queue **[P]**

Übernahme des bewährten Outbox-Musters aus SolutionForge (Entscheid T12): Tabelle `publication_job`, entsteht in derselben Transaktion wie die Freigabe/Planung, Abarbeitung mit `FOR UPDATE SKIP LOCKED`, exponentielles Backoff (1, 2, 4 … min, max. 8 Versuche), Idempotenzschlüssel pro Publikation und Versuch (`PublicationAttempt`). Zusätzlich:

- Fälligkeit `run_at timestamptz` (UTC); die UI rechnet in `Europe/Zurich` um. Sommer-/Winterzeit-Übergänge werden mit `Temporal`/`date-fns-tz` korrekt behandelt (Tests für 29.03.2026 02:30 und 25.10.2026 02:30).
- **Doppelpublikationsschutz:** vor jedem externen Aufruf wird geprüft, ob die Publikation bereits eine `external_id` hat; nach einem Zeitüberschreitungsfehler wird zuerst der Status beim Kanal abgefragt (`getPublicationStatus`), bevor erneut publiziert wird.
- Separater Prozess (`apps/worker`), gleiches Docker-Image, damit Studio-Deployments keine geplanten Publikationen verzögern. Für den MVP kann der Worker auch im Studio-Prozess laufen (Schalter wie SolutionForge `SF_HINTERGRUND`).

### 3.5 AI Services

Siehe [AI_GOVERNANCE.md](AI_GOVERNANCE.md) und [ADR-0004](architecture/adr/0004-ki-anbieter.md). Kurz: Paket `packages/ai` mit Schnittstelle `AiProvider`, erste Umsetzung Claude (über Amazon Bedrock in EU/CH-Region **oder** Anthropic API – Entscheid offen), Prompt Templates versioniert in der Datenbank (`PromptTemplate`), strukturierte JSON-Ausgaben mit Schema-Validierung, Kosten- und Tokenerfassung pro Aufruf (`AIExecution`), Limiten pro Organisation.

### 3.6 Integrationen

Siehe [INTEGRATION_ARCHITECTURE.md](INTEGRATION_ARCHITECTURE.md). Gemeinsame Schnittstelle `ChannelAdapter` mit Capability Matrix; pro Kanal ein Paketmodul; Mock-Adapter für alle Nicht-Produktionsumgebungen (Briefing §32).

## 4. Verfügbarkeit und Ausfallverhalten

| Ausfall | Wirkung auf öffentliche Website | Wirkung auf Redaktion |
|---|---|---|
| Studio down | keine | keine Bearbeitung |
| Datenbank down | keine (Snapshots im Objektspeicher + CDN-Cache) | keine Bearbeitung, keine Publikation |
| Worker down | keine; geplante Publikationen verzögert, holen nach | Status «verzögert» im Dashboard |
| KI-Anbieter down | keine | manuelle Bearbeitung möglich (Briefing §5) |
| Kanal-API down | keine | Publikation «fehlgeschlagen», Wiederholung kontrolliert |
| Objektspeicher down | Website liefert aus Next.js-Cache bzw. CDN (statische Seiten) | Uploads nicht möglich |

## 5. Umgebungen

| Umgebung | Zweck | Kanäle | Daten |
|---|---|---|---|
| Local | Entwicklung (docker compose) | nur Mock | Seeds |
| Development | Integrationsumgebung pro PR/Branch (optional) | nur Mock | Seeds |
| Staging | Abnahme, Parallelbetrieb zur WordPress-Site | Mock bzw. Sandbox-Konten | Migrierte Inhalte (Kopie) |
| Production | Betrieb | echte Kanäle nach Freischaltung | Produktiv |

Kanal-Adapter für echte Plattformen werden nur geladen, wenn `SC_ENVIRONMENT=production` **und** der Kanal in der Organisation freigeschaltet ist. Siehe [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md).

## 6. Querschnitt

- **Sicherheit:** [SECURITY_CONCEPT.md](SECURITY_CONCEPT.md). **Datenschutz:** [PRIVACY_CONCEPT.md](PRIVACY_CONCEPT.md).
- **Logging:** strukturiert (JSON, `pino`), Korrelations-ID pro Anfrage und Job; keine Inhalte von Formularen oder Tokens im Log.
- **Error Tracking:** Sentry-kompatibel (selbst gehostet oder EU-Region) **[O]**.
- **Health Checks:** `/api/health` in Studio und Website, Worker meldet Heartbeat in die Datenbank.
- **Mehrsprachigkeit:** Datenmodell sieht `locale` pro Version vor; UI nur Deutsch im MVP (Briefing §33 Phase 5). Die heutige Website ist einsprachig Deutsch **[V]**.
