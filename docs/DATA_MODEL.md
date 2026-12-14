# Datenmodell

Stand: Phase 0 (Vorschlag). Briefing §9, §24, §26. Umsetzung ab Phase 1 mit Drizzle ORM und PostgreSQL 16 ([ADR-0002](architecture/adr/0002-datenbank-und-organisationstrennung.md)).

## 1. Grundsätze

- **Organisationstrennung:** Jede organisationsbezogene Tabelle hat `organization_id uuid not null`. Row Level Security erlaubt nur Zeilen von Organisationen, in denen die angemeldete Person eine Mitgliedschaft hat. Fremdschlüssel innerhalb einer Organisation sind **zusammengesetzt** (`(id, organization_id)`), damit nie ein Objekt einer fremden Organisation referenziert werden kann (Muster SolutionForge).
- **Schlüssel:** `uuid` (v7, zeitlich sortierbar). Öffentliche Slugs separat.
- **Zeit:** `timestamptz` (UTC). Anzeigezone pro Organisation (`Europe/Zurich`).
- **Versionierung:** Inhalte sind unveränderliche Versionen; der «aktuelle Stand» ist ein Zeiger. Publikationen verweisen immer auf eine konkrete Version (Briefing §17: publizierte Beiträge ändern sich nicht unkontrolliert).
- **Löschen:** Standard ist Archivieren (`archived_at`). Endgültiges Löschen nur durch Administratoren über einen protokollierten Ablauf, nie durch die KI (Briefing §23).
- **Audit:** `audit_log` nur anfügen (Trigger gegen UPDATE/DELETE/TRUNCATE).
- **Strukturierte Inhalte:** Blockinhalte als `jsonb`, validiert gegen das Block-Schema der Design Registry (Zod) beim Schreiben.

## 2. ER-Diagramm (Übersicht)

```mermaid
erDiagram
  ORGANIZATION ||--o{ WORKSPACE : hat
  ORGANIZATION ||--o{ MEMBERSHIP : hat
  USER ||--o{ MEMBERSHIP : hat
  MEMBERSHIP }o--o{ ROLE : "membership_role"
  ORGANIZATION ||--|| BRAND_PROFILE : hat
  ORGANIZATION ||--o{ WEBSITE : hat
  WEBSITE ||--o{ WEBSITE_PAGE : hat
  WEBSITE ||--o{ NAVIGATION_ITEM : hat
  WEBSITE ||--o{ DESIGN_TEMPLATE : "nutzt"
  WEBSITE ||--o{ REDIRECT : hat
  WEBSITE ||--o{ WEBSITE_RELEASE : hat
  WEBSITE_PAGE ||--o{ PAGE_VERSION : hat
  PAGE_VERSION ||--o{ PAGE_BLOCK : enthält
  WEBSITE_PAGE }o--|| DESIGN_TEMPLATE : verwendet
  ORGANIZATION ||--o{ CONTENT_ITEM : hat
  CONTENT_ITEM ||--o{ CONTENT_VERSION : hat
  CONTENT_ITEM ||--o{ CONTENT_VARIANT : hat
  CONTENT_VARIANT ||--o{ CONTENT_VARIANT_VERSION : hat
  EVENT ||--o{ CONTENT_ITEM : "verknüpft"
  ORGANIZATION ||--o{ EVENT : hat
  ORGANIZATION ||--o{ MEDIA_ASSET : hat
  MEDIA_ASSET ||--o{ MEDIA_RENDITION : hat
  MEDIA_ASSET ||--o{ MEDIA_USAGE : "verwendet in"
  ORGANIZATION ||--o{ CAMPAIGN : hat
  CAMPAIGN ||--o{ CAMPAIGN_ITEM : hat
  CAMPAIGN_ITEM }o--|| CONTENT_ITEM : verweist
  ORGANIZATION ||--o{ CHANNEL_CONNECTION : hat
  CHANNEL ||--o{ CHANNEL_CONNECTION : "Typ"
  CHANNEL_CONNECTION ||--o| INTEGRATION_SECRET : "nutzt"
  CONTENT_VARIANT ||--o{ PUBLICATION : hat
  PUBLICATION }o--|| CHANNEL_CONNECTION : "Ziel"
  PUBLICATION ||--o{ PUBLICATION_JOB : hat
  PUBLICATION_JOB ||--o{ PUBLICATION_ATTEMPT : hat
  ORGANIZATION ||--o{ NEWSLETTER : hat
  NEWSLETTER ||--o{ NEWSLETTER_ITEM : hat
  NEWSLETTER_ITEM }o--o| CONTENT_ITEM : "übernimmt"
  ORGANIZATION ||--o{ KNOWLEDGE_SOURCE : hat
  KNOWLEDGE_SOURCE ||--o{ KNOWLEDGE_ENTRY : hat
  ORGANIZATION ||--o{ PROMPT_TEMPLATE : "überschreibt"
  ORGANIZATION ||--o{ AI_EXECUTION : hat
  ORGANIZATION ||--o{ CHANGE_PROPOSAL : hat
  ORGANIZATION ||--o{ APPROVAL : hat
  ORGANIZATION ||--o{ AUDIT_LOG : hat
  USER ||--o{ NOTIFICATION : erhält
  WEBSITE ||--o{ FORM_DEFINITION : hat
  FORM_DEFINITION ||--o{ FORM_SUBMISSION : hat
```

## 3. Entitäten

Pflichtentitäten aus Briefing §24 plus Ergänzungen (✚). Spalten verkürzt; Standardspalten `id`, `organization_id`, `created_at`, `created_by`, `updated_at`, `archived_at` sind nicht wiederholt.

### 3.1 Organisation und Zugriff

| Entität | Zweck | Wichtige Felder |
|---|---|---|
| `organization` | Organisation (Mandant) | `slug` (unique), `name`, `legal_name`, `timezone` (Default `Europe/Zurich`), `locale` (`de-CH`), `status` (aktiv/deaktiviert), `ai_monthly_budget_chf`, `settings jsonb` |
| `workspace` | Arbeitsumgebung (MVP: einer pro Organisation) | `name`, `is_default` |
| `user` | Person (organisationsübergreifend) | `email` (unique, lower), `name`, `entra_oid`, `status`, `last_login_at` |
| `membership` | Person ↔ Organisation | `user_id`, `status` (eingeladen/aktiv/deaktiviert), `invited_by`; unique (`user_id`,`organization_id`) |
| `role` | Rollen (System): `administrator`, `editor`, `publisher`, `viewer` | `key`, `name`, `permissions text[]` |
| `membership_role` ✚ | kombinierbare Rollen (Briefing §27) | `membership_id`, `role_key` |
| `brand_profile` | Corporate Design (Verweis auf Registry) **und Tonalität** für die KI | `design_package` (z. B. `aarbergerhus`), `design_version`, `tone_of_voice text`, `do_list`, `dont_list`, `default_hashtags`, `signature`, `contact jsonb` (Adresse, Telefon, E-Mail – Single Source für Kontaktblöcke) |

### 3.2 Website

| Entität | Zweck | Wichtige Felder |
|---|---|---|
| `website` | Öffentliche Website | `domain`, `base_url`, `design_package`, `default_locale`, `revalidate_url`, `status` |
| `design_template` | Seitentemplate aus der Registry | `key`, `name`, `allowed_blocks text[]`, `registry_version` |
| `website_page` | Seite (stabile Identität, URL) | `website_id`, `path` (unique je Website), `template_key`, `parent_id`, `sort`, `visibility` (sichtbar/verborgen), `current_version_id`, `published_version_id`, `scheduled_version_id`, `content_item_id` (optional, z. B. Event-Seite) |
| `page_version` | Version einer Seite | `page_id`, `number`, `title`, `seo jsonb` (title, description, og_image, canonical, noindex), `status` (draft/in_review/approved/published/superseded), `source` (manuell/KI/Migration), `ai_execution_id`, `change_note` |
| `page_block` | Block einer Version | `page_version_id`, `parent_block_id` (für Sektionen), `sort`, `type`, `variant`, `content jsonb` (gegen Schema validiert) |
| `navigation_item` | Navigation (Haupt-, Footer-Menü) | `website_id`, `menu` (main/footer), `parent_id`, `label`, `target_page_id` / `anchor` / `url`, `sort`, `visible` |
| `redirect` ✚ | 301/302-Weiterleitungen (Migration) | `website_id`, `from_path`, `to_path`, `status_code`, `source` |
| `website_release` ✚ | publizierter Snapshot (für Rollback, Ausfallsicherheit) | `website_id`, `number`, `manifest jsonb`, `storage_prefix`, `published_by`, `published_at`, `is_current` |
| `form_definition` ✚ | Formular (Kontakt, Gönner, Anmeldung) | `website_id`, `key`, `fields jsonb`, `recipients text[]`, `retention_days` |
| `form_submission` ✚ | Eingang | `form_id`, `data jsonb` (verschlüsselt), `spam_score`, `delete_after` |

### 3.3 Inhalte, Events, Medien

| Entität | Zweck | Wichtige Felder |
|---|---|---|
| `content_item` | Zentraler redaktioneller Inhalt | `type` (website_page, news, event, offer, review, press_release, social_post, newsletter_item, campaign, info, document), `title`, `status` (Content-Lifecycle §4.1), `owner_id`, `current_version_id`, `event_id`, `campaign_id`, `tags text[]`, `locale` |
| `content_version` | Unveränderliche Version | `content_item_id`, `number`, `body jsonb` (Blöcke/Rich Text), `summary`, `fields jsonb` (typabhängig), `source`, `ai_execution_id`, `missing_facts jsonb` (von der KI gemeldete Lücken) |
| `content_variant` | Kanalspezifische Variante | `content_item_id`, `channel_type` (website, facebook, instagram, linkedin, whatsapp, newsletter), `based_on_version_id`, `current_variant_version_id`, `status` |
| `content_variant_version` ✚ | Version einer Variante (Text, Medien, Hashtags, Link) | `variant_id`, `number`, `text`, `media_ids uuid[]`, `link_url`, `hashtags text[]`, `extra jsonb` |
| `event` | Veranstaltung (Briefing §15.1) | `title`, `subtitle`, `event_type`, `description`, `short_description`, `organizer`, `artists jsonb`, `starts_at`, `ends_at`, `all_day`, `venue`, `price_text`, `price_amount numeric(10,2)`, `currency` (CHF), `ticket_url`, `registration_url`, `capacity`, `contact_person`, `main_image_id`, `gallery_ids uuid[]`, `flyer_id`, `document_ids uuid[]`, `status` (§4.3), `publish_at`, `audiences text[]`, `channels text[]`, `slug` |
| `media_asset` | Medium (Original) | `kind` (image, video, document, logo), `storage_key`, `filename`, `mime`, `size_bytes`, `sha256`, `width`, `height`, `duration_s`, `alt_text`, `caption`, `title`, `category`, `tags text[]`, `photographer`, `copyright`, `license`, `rights_expire_at`, `focal_point jsonb`, `source` (Upload/Migration/KI-Vorschlag) |
| `media_rendition` ✚ | Abgeleitete Formate | `asset_id`, `format_key` (banner, 16-9, 4-3, 1-1, 4-5, 9-16, og), `crop jsonb`, `storage_key`, `width`, `height`, `mime` |
| `media_usage` | Verwendungsnachweis | `asset_id`, `used_in_type` (page_block, content_version, variant, event, newsletter_item), `used_in_id`, `published` bool |

### 3.4 Kampagnen, Kanäle, Publikation

| Entität | Zweck | Wichtige Felder |
|---|---|---|
| `campaign` | Kampagne | `name`, `goal`, `audiences text[]`, `key_messages text[]`, `starts_on`, `ends_on`, `status`, `ai_plan jsonb` |
| `campaign_item` | Bestandteil | `campaign_id`, `content_item_id`, `channel_type`, `planned_at`, `sort`, `note` |
| `channel` | Kanaltyp (System-Katalog) | `key` (website, facebook, instagram, linkedin, whatsapp, mailchimp), `name`, `capabilities jsonb` (Standard-Capability-Matrix), `adapter_version` |
| `channel_connection` | Autorisierte Verbindung einer Organisation | `channel_key`, `name` (z. B. «Facebook-Seite Aarbergerhus»), `external_account_id`, `status` (verbunden/abgelaufen/fehlerhaft/getrennt), `scopes text[]`, `capabilities jsonb` (tatsächlich), `secret_id`, `token_expires_at`, `last_validated_at`, `environment_lock` (nur production) |
| `integration_secret` | Referenz auf geschützte Zugangsdaten | `ciphertext bytea` (AES-256-GCM, Schlüssel aus KMS/Umgebung), `key_version`, `kind` (oauth_token, api_key), `rotated_at` – **nie** im Klartext lesbar für die App-Rolle ausser über Funktion |
| `publication` | Veröffentlichung einer Variante auf einem Kanal | `variant_id`, `variant_version_id`, `content_version_id`, `connection_id`, `responsible_id`, `approval_id`, `planned_at`, `status` (§4.2), `external_id`, `external_url`, `published_at`, `last_error`, `idempotency_key` (unique) |
| `publication_job` | Auftrag in der Outbox | `publication_id`, `action` (publish, schedule, update, delete, status), `run_at`, `status` (offen/läuft/erledigt/fehlgeschlagen/abgebrochen), `attempts`, `next_attempt_at`, `locked_by`, `locked_until` |
| `publication_attempt` | Einzelversuch | `job_id`, `started_at`, `finished_at`, `outcome`, `http_status`, `error_code`, `error_message`, `request_hash`, `response_excerpt` (ohne Tokens) |

### 3.5 Newsletter

| Entität | Zweck | Wichtige Felder |
|---|---|---|
| `newsletter` | Newsletter-Ausgabe | `title`, `subject`, `preheader`, `intro`, `connection_id` (Mailchimp), `audience_id`, `segment_id` (nur IDs, **keine Empfängerdaten**), `scheduled_at`, `status`, `mailchimp_campaign_id`, `test_sent_at`, `confirmed_by`, `confirmed_at`, `report jsonb` (aggregierte Kennzahlen) |
| `newsletter_item` | Baustein | `newsletter_id`, `sort`, `content_item_id` (optional), `type` (event, news, offer, text, image, cta), `title`, `text`, `image_id`, `link_url` |

### 3.6 Wissensbasis und KI

| Entität | Zweck | Wichtige Felder |
|---|---|---|
| `knowledge_source` | Quelle (Dokument, Website-Seite, manuell) | `kind`, `title`, `media_asset_id`, `url`, `imported_at`, `status` |
| `knowledge_entry` | Strukturierter Wissenseintrag | `source_id`, `area` (stiftung, geschichte, angebote, raeume, preise, konditionen, …), `title`, `body`, `facts jsonb` (z. B. Preise mit Gültigkeit), `valid_from`, `valid_until`, `approval_status` (Entwurf/freigegeben), `version`, `supersedes_id`, `search tsvector` (Volltext deutsch) |
| `prompt_template` | Prompt-Vorlage | `key` (z. B. `content.improve`), `organization_id` (null = global), `version`, `system`, `template`, `output_schema jsonb`, `model_hint`, `status` |
| `ai_execution` | KI-Verarbeitung | `user_id`, `prompt_key`, `prompt_version`, `provider`, `model`, `input_tokens`, `output_tokens`, `cost_chf numeric(10,4)`, `duration_ms`, `status`, `knowledge_entry_ids uuid[]`, `input_hash`, `output jsonb` (Vorschlag), `accepted` (ja/nein/teilweise) |
| `change_proposal` ✚ | KI-Änderungsvorschlag (Briefing §14) | `request_text`, `ai_execution_id`, `status` (vorgeschlagen/freigegeben/abgelehnt/angewendet), `changes jsonb` (pro betroffener Seite/Block: alt, neu, Begründung), `applied_version_ids uuid[]` |

### 3.7 Workflow und Betrieb

| Entität | Zweck | Wichtige Felder |
|---|---|---|
| `approval` | Freigabe | `subject_type` (page_version, content_version, variant_version, publication, newsletter, change_proposal), `subject_id`, `requested_by`, `decided_by`, `decision` (freigegeben/abgelehnt), `comment`, `decided_at` |
| `audit_log` | Änderungsprotokoll (nur anfügen) | `user_id`, `actor_type` (user/system/ai), `action`, `object_type`, `object_id`, `before jsonb`, `after jsonb`, `ip`, `request_id` |
| `notification` | Benachrichtigung | `user_id`, `kind`, `title`, `link`, `read_at`, `channel` (in-app/e-mail) |
| `ai_usage_month` ✚ | Aggregat für Limiten (View oder Tabelle) | `month`, `tokens`, `cost_chf` |

## 4. Statusmodelle

### 4.1 Content-Lifecycle (Briefing §26)

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> InReview: einreichen
  InReview --> Draft: zurückweisen (Rejected → Draft mit Kommentar)
  InReview --> Approved: freigeben (Publisher)
  Approved --> Scheduled: planen
  Approved --> Publishing: jetzt veröffentlichen
  Scheduled --> Publishing: Zeitpunkt erreicht (Worker)
  Scheduled --> Approved: Planung abbrechen (Cancelled)
  Publishing --> Published: alle Kanäle ok
  Publishing --> PartiallyPublished: mind. ein Kanal fehlgeschlagen
  Publishing --> Failed: alle fehlgeschlagen
  Failed --> Publishing: kontrolliert wiederholen
  PartiallyPublished --> Publishing: fehlgeschlagene wiederholen
  Published --> Draft: neue Version bearbeiten (publizierte bleibt live)
  Published --> Archived
  Draft --> Archived
```

Der Status des `content_item` ist ein **abgeleiteter Gesamtstatus**; massgeblich sind die Status der einzelnen `publication`s.

### 4.2 Publikationsstatus (pro Kanal)

`draft → awaiting_approval → approved → scheduled → publishing → published` · Nebenzustände `failed`, `cancelled`, `deleted_externally`, `manual_pending` (für Kanäle ohne API, z. B. WhatsApp Stufe 1: «Text kopiert – als geteilt markieren»).

### 4.3 Event-Lifecycle (Briefing §15.2)

`Entwurf → In Bearbeitung → Freigegeben → Geplant → Publiziert → (Ausverkauft | Abgesagt) → Durchgeführt → Archiviert`. Ein täglicher Job setzt Events nach `ends_at` (bzw. Tagesende) auf «Durchgeführt»; die Agenda zeigt nur Events mit `starts_at ≥ heute`; Rückblicke zeigen «Durchgeführt».

## 5. Validierungsregeln (Auswahl)

- `event.ends_at ≥ starts_at`; `price_amount ≥ 0`; `currency` ISO 4217; URLs nur `https://`.
- `website_page.path` beginnt mit `/`, endet mit `/` (wie WordPress), nur `[a-z0-9-/]`; eindeutig je Website; Redirect-Schleifen werden abgewiesen.
- `page_block.content` muss das Schema des Blocktyps erfüllen; Rich Text wird serverseitig gegen Positivliste bereinigt.
- `media_asset`: MIME-Typ per Dateisignatur geprüft; Bilder ≤ 25 MB, PDF ≤ 20 MB, Video ≤ 200 MB (MVP: Video nur als Link) **[A]**; SVG nur für Administratoren (XSS-Risiko) und bereinigt.
- `publication.planned_at` in der Zukunft (≥ 2 Minuten); Zeitpunkt wird in `Europe/Zurich` eingegeben und als UTC gespeichert; nicht existierende Ortszeiten (Zeitumstellung im März, 02:00–02:59) werden abgewiesen, doppelte (Oktober) mit Hinweis eindeutig gemacht.
- `newsletter`: Versand nur, wenn `confirmed_by` gesetzt, Testversand erfolgt und Audience gewählt.
- `knowledge_entry.valid_until ≥ valid_from`; abgelaufene Einträge werden der KI nicht mehr gegeben.

## 6. Index-Konzept

- Alle Fremdschlüssel indexiert; zusammengesetzte Indizes beginnen mit `organization_id` (RLS-Filter + Abfrage).
- `website_page (website_id, path)` unique; `redirect (website_id, from_path)` unique.
- `event (organization_id, starts_at)`; partiell `where status in ('published','scheduled')`.
- `publication_job (status, run_at)` partiell `where status = 'offen'` (Worker-Abfrage).
- `publication (idempotency_key)` unique; `publication (connection_id, external_id)`.
- `content_item (organization_id, type, status, updated_at desc)` für Listen und Dashboard.
- `media_asset (organization_id, sha256)` (Dubletten); GIN auf `tags`; Volltext (`tsvector`, deutsch) auf Titel/Alt-Text.
- `knowledge_entry` GIN auf `search`; später `pgvector` für RAG (Phase 5).
- `audit_log (organization_id, created_at desc)`, `(object_type, object_id)`.

## 7. Lösch- und Archivierungskonzept

| Objekt | Standard | Endgültig löschen | Frist |
|---|---|---|---|
| Inhalte, Seiten, Events | archivieren | Administrator, protokolliert; nur wenn nicht publiziert | – |
| Versionen | bleiben | nur mit dem Inhalt | – |
| Medien | archivieren; Löschen nur ohne aktive Verwendung | Administrator | Rechteablauf → Warnung 30 Tage vorher |
| Formulareingänge | automatisch löschen | Job | 12 Monate **[A]**, pro Formular einstellbar |
| KI-Ausführungen (`output`) | Inhalt nach 12 Monaten leeren, Metadaten behalten | Job | 12 Monate **[A]** |
| Publikationsversuche | behalten | Job | 24 Monate **[A]** |
| Audit Log | nie ändern | separater, protokollierter Ablauf | 10 Jahre (wie SolutionForge A10) **[A]** |
| Personen | deaktivieren | auf Wunsch anonymisieren (Name/E-Mail ersetzen) | – |
| Organisation | deaktivieren, Export bereitstellen | nach Vertragsende und Export | 90 Tage **[A]** |

**Datenexport:** pro Organisation als ZIP (JSON je Entität, Markdown-Fassung der Inhalte, Medien im Original) – Briefing §5 «Portabilität der Daten».

## 8. Seeds

- Organisationen: «Stiftung Aarbergerhus» (Pilot, Inhalte aus der Migration nur in Staging) und «Musterverein Seeland» (fiktiv, `.example`) zum Testen der Organisationstrennung.
- Personen: fiktive Redaktorin, Publisherin, Administrator, Leserin (`*@aarbergerhus.example`).
- Kanäle: alle Kanaltypen mit Mock-Verbindung.
- Prompt Templates: globale Standardvorlagen.
- Beispielinhalte: 3 Events, 2 News, 1 Newsletter-Entwurf, 1 Kampagne.
