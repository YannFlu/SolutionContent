# API-Konzept

Stand: Phase 0 (Vorschlag). Briefing §25. Die OpenAPI-Beschreibung wird ab Phase 1 aus den Zod-Schemas erzeugt und unter `/api/v1/openapi.json` ausgeliefert (Muster SolutionForge).

## 1. Grundsätze

- **Zwei Wege:** Formulare und einfache Mutationen im Studio laufen über **Server Actions**; die **interne REST-API `/api/v1`** dient asynchronen UI-Teilen (Autosave, Upload, KI, Kalender), dem Worker und späteren Clients. Beide rufen dieselben Services in `packages/core` auf.
- **Jeder Endpunkt:** Authentifizierung (Sitzung; später Service-Token) → Organisation aus dem Pfad/Header `X-Organization` gegen Mitgliedschaft geprüft → Recht (`execute()`) → Zod-Validierung → einheitliches Fehlerformat `{ "error": { "code", "message", "details" } }` mit deutschsprachiger `message`.
- **Idempotenz:** POST-Endpunkte mit Nebenwirkung akzeptieren `Idempotency-Key`.
- **Versionierung:** `/api/v1`; Breaking Changes nur mit neuer Version.
- **Paginierung:** `?cursor=&limit=` (max. 100).

## 2. Endpunkte (validiert gegen die Architektur)

Änderungen gegenüber dem Briefing-Vorschlag sind mit ✎ markiert.

| Methode | Pfad | Zweck | Recht |
|---|---|---|---|
| GET | `/api/v1/organizations` | eigene Organisationen | angemeldet |
| GET | `/api/v1/dashboard` | Dashboard-Daten | viewer |
| GET/POST | `/api/v1/content` | Liste/neu | viewer/editor |
| GET/PATCH | `/api/v1/content/:id` | lesen/Arbeitsstand speichern (Autosave) | viewer/editor |
| POST | `/api/v1/content/:id/versions` | Version erstellen | editor |
| POST | `/api/v1/content/:id/versions/:v/restore` ✎ | Version wiederherstellen | editor |
| POST | `/api/v1/content/:id/submit` ✎ | zur Freigabe senden | editor |
| POST | `/api/v1/content/:id/approve` / `reject` ✎ | Freigabe/Zurückweisung | publisher |
| POST | `/api/v1/content/:id/variants` | Kanalvariante anlegen | editor |
| GET/POST/PATCH | `/api/v1/events`, `/api/v1/events/:id` | Events | viewer/editor |
| POST | `/api/v1/events/:id/marketing-package` ✎ | KI-Paket für Kanäle | editor |
| GET | `/api/v1/websites`, `/api/v1/websites/:id/pages` | Websites/Seiten | viewer |
| POST | `/api/v1/websites/:id/pages` | Seite anlegen | editor |
| PATCH | `/api/v1/pages/:id` | Seite/Entwurf bearbeiten | editor |
| POST | `/api/v1/pages/:id/preview` | signierte Vorschau-URL | editor |
| POST | `/api/v1/pages/:id/publish` | veröffentlichen/planen (`at`) | publisher |
| POST | `/api/v1/pages/:id/rollback` | auf Version zurück | publisher |
| GET/PUT | `/api/v1/websites/:id/navigation` ✎ | Navigation | viewer/admin |
| GET/POST | `/api/v1/websites/:id/redirects` ✎ | Weiterleitungen | viewer/admin |
| GET | `/api/v1/media` | Medien suchen | viewer |
| POST | `/api/v1/media/upload` | Upload (multipart; später signierte Upload-URL) | editor |
| PATCH | `/api/v1/media/:id` ✎ | Metadaten, Zuschnitte | editor |
| POST | `/api/v1/ai/generate` · `improve` · `translate` · `create-variants` · `create-campaign` · `propose-page-changes` | KI-Vorschläge (nie speichernd) | editor |
| POST | `/api/v1/ai/proposals/:id/apply` ✎ | ausgewählte Änderungen eines Vorschlags als neue Versionen speichern | editor (publisher für direkte Freigabe) |
| GET | `/api/v1/channels` | Verbindungen + Capabilities | viewer |
| POST | `/api/v1/channels/:id/connect` · `validate` · `disconnect` ✎ | Verbindung | admin |
| GET | `/api/v1/oauth/:channel/callback` ✎ | OAuth-Rückruf | admin (Sitzung + state) |
| GET/POST | `/api/v1/publications` | Liste/anlegen | viewer/editor |
| POST | `/api/v1/publications/:id/approve` · `schedule` · `publish` · `cancel` · `retry` ✎ | Publikationssteuerung | publisher |
| GET/POST | `/api/v1/newsletters` | Newsletter | viewer/editor |
| POST | `/api/v1/newsletters/:id/preview` · `test` | Vorschau, Testversand | editor |
| POST | `/api/v1/newsletters/:id/send` | Versand/Planung – verlangt `confirmation` mit Audience-ID, Betreff-Hash, Zeitpunkt | publisher |
| GET/POST | `/api/v1/campaigns` | Kampagnen | viewer/editor |
| GET | `/api/v1/calendar` ✎ | Kalenderdaten (Zeitraum, Filter) | viewer |
| GET/POST/PATCH | `/api/v1/knowledge` ✎ | Wissensbasis | viewer/editor |
| GET | `/api/v1/ai/usage` ✎ | KI-Verbrauch | admin |
| POST | `/api/v1/webhooks/:channel` ✎ | eingehende Webhooks (Signatur) | – |
| GET | `/api/health` | Health Check | – |

**Öffentliche Website (eigene App):** `POST /api/revalidate` (HMAC), `POST /api/forms/:key` (Spam-Schutz, Rate Limit), `POST /api/newsletter/subscribe` (leitet an Mailchimp weiter).
