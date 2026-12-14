# Anforderungen

Die verbindlichen Anforderungen stehen im [Briefing](briefing.md) (§4–§32). Dieses Dokument ordnet sie den Lösungsbausteinen und Backlog-Epics zu und hält Präzisierungen aus Phase 0 fest.

| Briefing | Thema | Umsetzung | Backlog | Präzisierung Phase 0 |
|---|---|---|---|---|
| §2 | Erscheinungsbild erhalten | Design Registry, Screenshot-Diff | W-1, W-2, MG-4 | Splash `/` und `/start/` bleiben |
| §5 | Website unabhängig vom Studio | Snapshots (ADR-0003) | W-3, W-5 | – |
| §9 | Organisationen | RLS (ADR-0002) | F-2 | MVP: 1 produktive Organisation, Testorganisation in Seeds |
| §10 | UI/Navigation | UI-Konzept | F-5 | gruppierte Navigation (D13) |
| §11 | Content Studio | Content-Modell | C-1–C-4, A-2 | Platzhalterpflicht für fehlende Fakten |
| §12–13 | Website Studio, Design Lock, Registry | Blocksystem | W-1–W-11 | Blockliste aus Inventar |
| §14 | KI-Website-Pflege | `change_proposal` | W-9 | Zentrale Daten zentral ändern |
| §15 | Event Studio | `event` | EV-1–EV-4 | 48 Rückblicke migrieren |
| §16 | Media Studio | `media_asset`, Renditions | M-1–M-4 | Video nur als Link im MVP |
| §17–18 | Social Media, Adapter | Integrationsarchitektur | S-1–S-7 | Konten IG/LinkedIn klären (D15) |
| §19 | Newsletter | Mailchimp-Adapter | N-1–N-3 | keine Empfängerdaten speichern |
| §20 | Kampagnen | `campaign` | K-1 | – |
| §21 | Kalender | Jobs mit `run_at` | S-6, K-2 | DST-Tests |
| §22 | Wissensbasis | `knowledge_entry` | A-4 | MVP strukturiert + Volltext, RAG später |
| §23 | AI Orchestration/Governance | `packages/ai` | A-1, A-5 | keine KI-Werkzeuge mit Schreibrechten |
| §24–25 | Datenmodell, API | DATA_MODEL, API_DOCUMENTATION | F-2 ff. | Ergänzungen markiert ✚/✎ |
| §26–27 | Workflow, Rollen | Statusmodelle, RBAC | C-3, F-3 | Vier-Augen optional |
| §28 | Security/Datenschutz | SECURITY/PRIVACY_CONCEPT | F-3, F-4 | – |
| §29 | Migration | MIGRATION_STRATEGY | MG-1–MG-6 | – |
| §30 | Öffentliche Website | apps/website | W-3, W-7, W-11 | kein Tracking |
| §31 | Analytics | Publikationsübersicht | K-4 | MVP minimal |
| §32 | Betrieb | DEPLOYMENT_GUIDE | F-1, F-9 | Mock-Adapter ausserhalb Production |
| §37 | Kosten | COST_ESTIMATE, KI-Limiten | A-1 | – |
