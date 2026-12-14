# ADR-0003: Öffentliche Website aus publizierten Snapshots

- Status: vorgeschlagen · Datum: 14.12.2026

## Kontext
Die Website muss erreichbar bleiben, wenn SolutionContent nicht verfügbar ist; Entwürfe dürfen nie öffentlich sein; Rollback muss möglich sein (Briefing §5, §18.1, §30).

## Entscheid (Vorschlag)
Beim Publizieren erzeugt der Website-Adapter einen **unveränderlichen Release-Snapshot** (JSON je Seite, Navigation, Redirects, Event-Listen, Medien-URLs) im Objektspeicher und setzt einen Zeiger `current.json`. Die Website (`apps/website`) liest nur Snapshots, rendert statisch (SSG) und wird per signiertem Aufruf revalidiert. Medien werden aus dem Objektspeicher/CDN ausgeliefert. Rollback = Zeiger auf früheres Release.

## Alternativen
| Option | Vorteile | Nachteile |
|---|---|---|
| Snapshots im Objektspeicher (gewählt) | Website unabhängig von Studio und DB; Entwürfe technisch unerreichbar; Rollback trivial; günstiges Hosting/CDN | Publikation dauert Sekunden (Snapshot + Revalidierung) |
| Website liest live aus DB (Read-Replica/API) | sofort aktuell | Ausfall der DB = Ausfall Website; Risiko Entwurfs-Leak |
| Vollständiger Static Export + Deploy pro Publikation | maximal robust | Build/Deploy pro Änderung dauert Minuten, braucht CI-Rechte aus dem Studio |

## Folgen
Die Website-App braucht nur Lesezugriff auf den Objektspeicher und ein Revalidierungs-Geheimnis. Formulare der Website schreiben über eine kleine API (Studio oder eigene Route mit DB-Zugang nur auf `form_submission`); fällt diese aus, zeigt das Formular eine Ersatzmeldung mit E-Mail-Adresse.
