# Backup und Restore

Stand: Phase 0 – Konzept.

| Daten | Backup | Aufbewahrung [A] | Restore-Ziel |
|---|---|---|---|
| PostgreSQL | tägliches Snapshot-Backup + Point-in-Time-Recovery der Plattform; zusätzlich wöchentlicher logischer Dump (`pg_dump`, verschlüsselt) an zweiten Standort | 30 Tage PITR, 12 Wochen Dumps | RPO ≤ 24 h (mit PITR Minuten), RTO ≤ 4 h |
| Objektspeicher (Medien, Snapshots) | Versionierung im Bucket + tägliche Replikation in zweiten Bucket/Anbieter | 30 Tage Versionen | RTO ≤ 4 h |
| Konfiguration/Secrets | im Secret Store der Plattform; Notfallkopie verschlüsselt offline beim Auftraggeber | – | – |
| Code | GitHub | – | – |
| WordPress (Altbestand) | Vollbackup vor Go-live, 12 Monate aufbewahrt | 12 Monate | – |

**Restore-Test:** vor Go-live und danach quartalsweise in eine leere Umgebung, mit Protokoll (Abnahmekriterium §34.6). **Datenexport** pro Organisation zusätzlich jederzeit über die Einstellungen (Portabilität).
