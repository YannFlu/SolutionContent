# Roadmap

Stand: 14.12.2026 (Vorschlag). Dauer in Kalenderwochen bei einer Hauptperson mit Claude Code und ca. 3 PT/Woche Projektkapazität **[A]**; Abhängigkeiten von Zugängen und Freigaben des Aarbergerhus eingerechnet.

```mermaid
gantt
  dateFormat YYYY-MM-DD
  title SolutionContent – Vorschlag
  section Phase 0
  Discovery & Architektur          :done, p0, 2026-12-14, 3d
  Review & Freigabe Auftraggeber    :milestone, m0, 2027-01-08, 0d
  section Phase 1 – Foundation & MVP-Teil 1
  Fundament, Auth, RLS, Queue       :p1a, 2027-01-11, 4w
  Content Studio, KI, Media         :p1b, after p1a, 5w
  Review Phase 1                    :milestone, m1, after p1b, 0d
  section Phase 2 – Website & Migration
  Zugänge + techn. Analyse (B)      :p2a, 2027-01-11, 2w
  Design Registry & Blöcke          :p2b, after p1b, 5w
  Website Studio & Publishing       :p2c, after p2b, 4w
  Event Studio                      :p2d, after p2b, 2w
  Migration, Staging, Abnahme       :p2e, after p2c, 4w
  Go-live (nach Freigabe)           :milestone, m2, after p2e, 0d
  section Phase 3 – Social Media
  Meta App Review beantragen        :p3r, 2027-03-01, 6w
  Framework, FB, IG, LinkedIn       :p3, after m2, 7w
  section Phase 4 – Newsletter & Kampagnen
  Mailchimp, Newsletter, Kalender   :p4, after p3, 7w
```

| Meilenstein | Ergebnis | Kriterium |
|---|---|---|
| M0 | Architektur und MVP freigegeben | Entscheidungsvorlage unterschrieben, D1–D8 entschieden |
| M1 | Redaktion arbeitet im Content Studio (Staging) | Inhalte erstellen, KI nutzen, freigeben |
| M2 | Website läuft auf SolutionContent | Abnahme Phase F, Go-live-Freigabe |
| M3 | Social Media aus einem Ort | erste echte Publikation FB/IG nach Freigabe |
| M4 | Newsletter und Kampagnen | erster Newsletter über Mailchimp |
| M5 | zweite Organisation (optional) | eigener Workspace + Website |
