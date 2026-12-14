# Product Backlog und MVP-Abgrenzung

Stand: Phase 0 (Vorschlag zur Freigabe). Priorität: **M** Must (MVP) · **S** Should · **C** Could · **W** Won't (jetzt nicht). Die Spalte PT zeigt die **relative Grösse** einer Story in klassischen Personentagen (für Priorisierung und Reihenfolge). Mit Claude Code ist der tatsächliche Aufwand deutlich kleiner, siehe [COST_ESTIMATE.md](COST_ESTIMATE.md) §1.1.

## 1. MVP-Definition [Vorschlag]

**MVP = Phase 1 + Phase 2** (Briefing §33). Begründung: Der grösste Schmerz des Aarbergerhus ist heute, dass die Mitarbeitenden die Website nicht selbst pflegen können (Briefing §2). Ein MVP ohne Website-Pflege würde diesen Nutzen nicht liefern. Social Media, Newsletter und Kampagnen folgen als Ausbau.

**Das MVP kann:**
1. Sich anmelden (eingeladene Personen), Rollen Editor/Publisher/Administrator/Viewer.
2. Inhalte (News, Angebote, Informationen) im Content Studio erstellen, versionieren, mit KI verbessern, zur Freigabe senden, freigeben.
3. Veranstaltungen strukturiert erfassen; Agenda und Rückblicke der Website füllen sich automatisch.
4. Medien hochladen, mit Alt-Text/Rechten versehen, zuschneiden.
5. Die **gesamte heutige Website** (migriert, visuell identisch) im Website Studio bearbeiten, Vorschau ansehen, veröffentlichen, planen, zurückrollen.
6. KI-Änderungsaufträge für die Website («Telefonnummer überall ändern») mit Vergleich und Freigabe.
7. Für eine Veranstaltung Texte für Facebook/Instagram/LinkedIn/WhatsApp/Newsletter **generieren und kopieren** (ohne automatische Publikation – manueller Ersatz, Brücke bis Phase 3).
8. Dashboard mit Entwürfen, Freigaben, nächsten Events, geplanten Website-Publikationen.

**Nicht im MVP:** automatische Social-Media-Publikation (Phase 3), Mailchimp-Integration und Newsletter Studio (Phase 4), Campaign Studio, voller Redaktionskalender (Phase 4; im MVP einfache Liste geplanter Publikationen), Analytics über eine Publikationsübersicht hinaus, WhatsApp Business, RAG, Mehrsprachigkeit, weitere Organisationen produktiv.

## 2. Epics und Stories

### E1 Fundament (Phase 1)

| ID | Story | Prio | PT |
|---|---|---|---|
| F-1 | Monorepo, CI (Lint, Typecheck, Test, Build, E2E, audit, gitleaks), Docker – aus SolutionForge übernommen | M | 2 |
| F-2 | Datenbank: Organisation, Workspace, User, Membership, Rollen; RLS mit `withOrganization()`; RLS-Tests | M | 4 |
| F-3 | `execute()` mit Rechtematrix und Audit Log (nur anfügen) | M | 2 |
| F-4 | Anmeldung: Auth.js, Entra ID und/oder E-Mail-Link, Einladung, Dev-Login lokal | M | 3 |
| F-5 | Studio-Layout, Navigation (gruppiert), Texte de-CH, Designsystem übernommen | M | 3 |
| F-6 | Einstellungen: Organisation (Kontaktdaten), Benutzer einladen, Rollen | M | 2 |
| F-7 | Objektspeicher-Abstraktion (S3/Dateisystem), Upload-Prüfung | M | 1.5 |
| F-8 | Job-Queue/Worker (Outbox, `run_at`, SKIP LOCKED, Idempotenz), Zeitzonen-Tests | M | 3 |
| F-9 | Strukturiertes Logging, Health Checks, Error Tracking | M | 1 |
| F-10 | Datenexport pro Organisation (JSON/Markdown/Medien) | S | 2 |

### E2 Content Studio + KI (Phase 1)

| ID | Story | Prio | PT |
|---|---|---|---|
| C-1 | Content-Typen, Liste mit Filtern, Editor (Rich Text mit Positivliste), Autosave | M | 5 |
| C-2 | Versionierung, Vergleich (Diff), Wiederherstellen | M | 3 |
| C-3 | Freigabeworkflow (Draft → In Review → Approved; Zurückweisen mit Kommentar), Benachrichtigungen in-app | M | 3 |
| C-4 | Duplizieren, Übernahme bestehender Inhalte | S | 1 |
| A-1 | `packages/ai`: Provider Claude, Prompt Templates, JSON-Schemas, Kostenerfassung, Limiten | M | 4 |
| A-2 | KI-Funktionen: generieren, verbessern, kürzen, erweitern, korrigieren, Tonalität, Zusammenfassung, Titel/SEO/Meta, Hashtags, CTA – mit `missing_facts`-Markierung | M | 4 |
| A-3 | Brand Profile (Tonalität, Do/Don't) | M | 1 |
| A-4 | Wissensbasis strukturiert (Bereiche, Gültigkeit, Freigabe), Volltextsuche, Import aus Text/PDF | M | 4 |
| A-5 | Eval-Suite für Prompts (inkl. «erfindet keine Preise», Injection) | M | 2 |
| A-6 | Übersetzung FR/EN | C | 1 |
| A-7 | KI-Assistent im Dashboard (Aufgabe beschreiben → passende Aktion) | S | 2 |

### E3 Media Studio (Phase 1)

| ID | Story | Prio | PT |
|---|---|---|---|
| M-1 | Upload (Drag-and-drop), Typ-/Grössenprüfung, Metadaten, Suche, Tags, Kategorien | M | 3 |
| M-2 | Renditions (Formate §2.7 Design Registry) mit Fokuspunkt/Zuschnitt, WebP/AVIF | M | 3 |
| M-3 | Rechte, Fotograf, Ablaufdatum mit Warnung, Verwendungsnachweis | M | 2 |
| M-4 | Alt-Text-Vorschlag per KI | S | 1 |
| M-5 | Video-Upload und -Transcoding | W (Phase 5) | – |

### E4 Website Studio + öffentliche Website (Phase 2)

| ID | Story | Prio | PT |
|---|---|---|---|
| W-1 | Design Registry Aarbergerhus: Tokens, Schriften lokal, Splash, TopNav, Kopfband, Footer | M | 5 |
| W-2 | Blockbibliothek (ca. 26 Blöcke gemäss Registry) inkl. Schemas und Editor-Formularen | M | 10 |
| W-3 | `apps/website`: Rendering aus Snapshots, SSG + Revalidierung, Redirects, sitemap.xml, robots, Canonical, OG, JSON-LD (Event, Organization) | M | 5 |
| W-4 | Website Studio: Seitenbaum, Blockeditor mit Vorschau im Design, Drag-and-drop, Gerätevorschau | M | 8 |
| W-5 | Website-Publishing: Release-Snapshot, Planen, Rollback, Sichtbarkeit | M | 4 |
| W-6 | Navigation verwalten, Weiterleitungen (Admin) | M | 2 |
| W-7 | Formulare (Gönner, Anmeldung, Kontakt) mit Spam-Schutz, E-Mail, Ablage mit Löschfrist | M | 3 |
| W-8 | Newsletter-Anmeldeblock → Mailchimp (oder bisherige Lösung) | M | 1.5 |
| W-9 | KI-Änderungsaufträge (Briefing §14): Suche, Vorschlag, Diff, Auswahl, Freigabe | M | 5 |
| W-10 | SEO-Felder je Seite mit KI-Vorschlag | M | 1 |
| W-11 | Barrierefreiheit (axe), Performance-Budget | M | 2 |

### E5 Event Studio (Phase 2)

| ID | Story | Prio | PT |
|---|---|---|---|
| EV-1 | Event-Formular (alle Attribute §15.1), Lifecycle, Agenda/Rückblicke automatisch, Event-Seite | M | 5 |
| EV-2 | Event-Marketing-Paket per KI (alle Kanaltexte), Kopieren/Teilen (WhatsApp Stufe 1) | M | 3 |
| EV-3 | Automatisch «Durchgeführt» nach Ende, aus Agenda entfernen | M | 0.5 |
| EV-4 | Ticketlinks (Eventfrog) | M | inkl. |
| EV-5 | Ticketing-Integration | W | – |

### E6 Migration (Phase 2)

| ID | Story | Prio | PT |
|---|---|---|---|
| MG-1 | Technische Analyse mit WordPress-Zugang (Phase B) | M | 2 |
| MG-2 | Migrationsskript Seiten (Divi → Blöcke), Medien, Menü, SEO | M | 6 |
| MG-3 | Beiträge → Events (Datum-Parser + Prüfliste) | M | 2 |
| MG-4 | Visueller Regressionstest alt/neu, Feinschliff Design | M | 5 |
| MG-5 | Staging, Parallelbetrieb, Delta-Migration | M | 2 |
| MG-6 | Abnahmetests (Phase F), Schulung, Go-live, Hypercare | M | 5 |

### E7 Social Media (Phase 3)

| ID | Story | Prio | PT |
|---|---|---|---|
| S-1 | Channel Integration Framework, Capability Matrix, Mock-Adapter, Verbindungsverwaltung (OAuth, verschlüsselte Tokens, Refresh) | M | 5 |
| S-2 | Social Media Studio: Varianten, Plattform-Vorschau, Validierung, Planen, Status, Fehler | M | 6 |
| S-3 | Facebook-Adapter (inkl. App Review) | M | 4 |
| S-4 | Instagram-Adapter (Bild, Carousel) | M | 4 |
| S-5 | LinkedIn-Adapter (aus ASUPTA übernommen) | S | 2.5 |
| S-6 | Kalender-Grundansicht (Liste/Monat) | M | 3 |
| S-7 | Reichweitenstatistik | C | 2 |

### E8 Newsletter, Kampagnen, Kalender (Phase 4)

| ID | Story | Prio | PT |
|---|---|---|---|
| N-1 | Mailchimp-Adapter (Audiences, Segmente, Kampagne, Test, Planen, Senden, Report) | M | 4 |
| N-2 | Newsletter-Template Aarbergerhus (E-Mail-tauglich, Abmelde-/Absenderangaben) | M | 3 |
| N-3 | Newsletter Studio (Bausteine, Drag-and-drop, KI-Texte, Vorschau, Bestätigung) | M | 5 |
| K-1 | Campaign Studio (KI-Plan, Kampagnenobjekte, Zeitstrahl) | M | 5 |
| K-2 | Redaktionskalender vollständig (Woche/Monat/Liste/Kampagne, Filter, Drag-and-drop) | M | 4 |
| K-3 | Erweiterte Freigabeprozesse (Vier-Augen pro Kanal) | S | 2 |
| K-4 | Publikationsübersicht/Analytics einfach | S | 2 |

### E9 Erweiterungen (Phase 5)

WhatsApp Business Platform (W), erweiterte Analytics (C), weitere KI-Provider (C), RAG mit pgvector (C), Mehrsprachigkeit Website/Inhalte (C), weitere Organisationen inkl. Self-Service-Onboarding (S, sobald 2. Kunde), Ticketing (W), Video/Reels (C).

## 3. Offene Punkte (laufend)

Siehe [DECISIONS.md](DECISIONS.md) §2 «Offene Entscheidungen» und §3 «Risiken».
