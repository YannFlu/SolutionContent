# Sicherheitskonzept

Stand: Phase 0 (Vorschlag). Briefing §28, §32. Datenschutz: [PRIVACY_CONCEPT.md](PRIVACY_CONCEPT.md).

## 1. Schutzziele und Bedrohungen

| Schutzobjekt | Hauptbedrohung | Massnahme (Kurz) |
|---|---|---|
| Öffentliche Website | Defacement durch kompromittiertes Konto, unbeabsichtigte Publikation | Freigabeworkflow, Rollen, Audit, Rollback in 1 Klick |
| Social-/Mailchimp-Konten | Missbrauch gestohlener Tokens, Fehlversand | verschlüsselte Tokens, minimale Scopes, Bestätigungsdialog, nur Production |
| Daten anderer Organisationen | Zugriff über Organisationsgrenzen | RLS in der Datenbank + Rechteprüfung + Tests |
| Formulareingänge (Personendaten) | Abfluss, zu lange Speicherung | Verschlüsselung, Löschfristen, Zugriff nur Admin |
| KI | Prompt Injection, Datenabfluss | siehe [AI_GOVERNANCE.md](AI_GOVERNANCE.md) §5 |
| Uploads | Schadcode, XSS über SVG/HTML | Typprüfung per Signatur, Grössenlimit, SVG-Bereinigung, separate Medien-Domain |

## 2. Massnahmen (Briefing §28)

| Anforderung | Umsetzung |
|---|---|
| Sichere Authentifizierung | Auth.js; Microsoft Entra ID (MFA via Conditional Access) **oder** E-Mail-Link (Magic Link, 10 min gültig, einmalig) – Entscheid D3; nur eingeladene Personen; Sitzung 8 h (JWT, httpOnly, Secure, SameSite=Lax); Rollen bei jedem Request frisch aus der DB (Deaktivierung wirkt sofort) |
| RBAC | Rollen Administrator, Editor, Publisher, Viewer, kombinierbar; Aktionskatalog mit Rechtematrix in `packages/core` (Muster SolutionForge) |
| Organisationsbezogene Zugriffskontrolle | PostgreSQL RLS (`organization_id`), App-Rolle ohne `BYPASSRLS`, Kontext pro Transaktion; zusammengesetzte Fremdschlüssel; automatisierte Tests «Person A sieht nichts von Organisation B» für jede Tabelle |
| Verschlüsselte Zugangsdaten | `integration_secret` AES-256-GCM, Datenschlüssel aus Umgebung/KMS, Schlüsselversion für Rotation; Klartext nur im Worker-Speicher während des Aufrufs |
| Secret Management | nur Umgebungsvariablen bzw. Secret Store der Plattform; `.env.example` ohne Werte; `gitleaks` in der CI |
| TLS | überall HTTPS, HSTS (inkl. Preload nach Go-live), TLS 1.2+ |
| Input Validation | Zod-Schemas an jeder Grenze (Server Actions, API, Webhooks, Adapter) |
| XSS | React-Escaping; Rich Text nur Positivliste (serverseitig bereinigt); Content Security Policy mit Nonces; keine `dangerouslySetInnerHTML` ausser für bereinigten Rich Text |
| CSRF | Server Actions (Origin-Prüfung von Next.js), SameSite-Cookies, CSRF-Token für Formulare der öffentlichen Website |
| SQL Injection | nur parametrisierte Abfragen (Drizzle, `sql`-Template) |
| Rate Limiting | Login, KI-Endpunkte, Formulare der Website, API; Zähler in der DB (Muster SolutionForge A47) bzw. am CDN |
| Audit Logging | jede schreibende Aktion, jede Freigabe, jede Publikation, jeder KI-Aufruf, Anmeldung, verweigerte Zugriffe; nur anfügen |
| Backup und Restore | siehe [BACKUP_RESTORE.md](BACKUP_RESTORE.md) |
| Sichere OAuth-Prozesse | Authorization Code (mit PKCE wo unterstützt), `state` an Sitzung gebunden, Redirect-URLs pro Umgebung fest registriert, minimale Scopes |
| Token Refresh | Job prüft täglich Ablaufdaten; Refresh vor Ablauf; Benachrichtigung bei Fehlschlag |
| Webhook-Signaturen | HMAC-Prüfung, zeitkonstanter Vergleich, Zeitfenster, Duplikatschutz (Liefer-ID) |
| Idempotency | Idempotenzschlüssel je Publikation, Unique-Constraint, Statusabfrage vor Wiederholung |
| Prompt Injection | siehe AI Governance |
| Sichere Uploads | Grösse, MIME per Signatur, Bild-Neukodierung (entfernt Metadaten/Payloads), EXIF-GPS entfernen, SVG nur Admin + Bereinigung, PDFs nicht inline im Studio-Origin rendern, Auslieferung mit `Content-Disposition` und `X-Content-Type-Options: nosniff` |

## 3. Umgebungsschutz

- Echte Kanal-Adapter nur bei `SC_ENVIRONMENT=production`; in allen anderen Umgebungen ist der Mock-Adapter fest verdrahtet (Briefing §32).
- Getrennte Datenbanken, Buckets, OAuth-Apps/Redirect-URLs und Schlüssel je Umgebung.
- Staging mit `noindex`, Basic-Auth oder Zugriffsbeschränkung.
- Produktions-Deployments nur über freigegebene PRs auf `main` und manuellen Freigabeschritt (GitHub Environments).

## 4. Sicherheitsprüfungen

CI: Lint, Typecheck, Unit- und RLS-Tests, `pnpm audit --prod`, `gitleaks`, Dependabot. Vor Go-live: interner Security-Review (OWASP ASVS Level 1 als Checkliste), Test der Organisationstrennung, Test der Rechtematrix, Restore-Test.
