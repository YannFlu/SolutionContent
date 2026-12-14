# Abnahmekriterien

Übernommen aus Briefing §34 und §35, ergänzt um Prüfmethode. Abgenommen wird je Phase; die Kriterien gelten, soweit die Funktion in der Phase enthalten ist.

## Website (§34.1) – Phase 2
| Kriterium | Prüfmethode |
|---|---|
| Bestehende Seiten vollständig übernommen | Vergleich URL-Inventar (90 URLs) und Wortzahlen |
| Layout/Design entspricht heutigem Auftritt | Screenshot-Diff 3 Viewports + Sichtprüfung Aarbergerhus |
| Desktop, Tablet, Mobile geprüft | Playwright + echte Geräte |
| URLs funktionieren oder 301 | Crawler auf alle alten URLs |
| Kontaktformulare funktionieren | Testeinsendungen |
| Dokumente und Bilder verfügbar | Linkprüfung inkl. `/wp-content/uploads/`-Weiterleitungen |
| SEO-Daten übernommen | Titel, Canonical, Sitemap, Redirects |
| Keine unbeabsichtigten Designänderungen | Abweichungsliste von Aarbergerhus freigegeben |

## Benutzerfreundlichkeit (§34.2, §35)
| Kriterium | Zielwert | Prüfmethode |
|---|---|---|
| Website-Text ändern | < 3 min | Usability-Test mit 2–3 Mitarbeitenden |
| Bild austauschen | < 2 min | dito |
| Veranstaltung erfassen | < 10 min | dito |
| Social-Varianten generieren | < 5 min | dito (Phase 3) |
| Newsletter vorbereiten | < 20 min | dito (Phase 4) |
| Kampagne vorbereiten | < 15 min | dito (Phase 4) |
| Einführung | ≤ 2 h | Schulungsprotokoll |
| Kein WordPress-/GitHub-Zugang nötig | – | Prüfung der Abläufe |

## KI (§34.3)
Brand-Profile-konforme Texte (Stichprobe), Kanalaufbereitung, Kennzeichnung fehlender Infos (Eval «erfindet keine Preise/Daten» 100 % bestanden), keine unkontrollierte Publikation (Test: KI-Endpunkte schreiben nichts), Nachvollziehbarkeit (`ai_execution`, Audit).

## Integrationen (§34.4) – Phase 3/4
Verbindung autorisierter Kanäle, dokumentierte Capabilities, Publikation auf unterstützten Kanälen, nachvollziehbarer Status, kontrollierte Wiederholung, keine Doppelpublikation (Test mit simuliertem Timeout), manueller Fallback.

## Newsletter (§34.5) – Phase 4
Zusammenstellung aus Inhalten, Corporate Design, Vorschau, Testversand, Versand via Mailchimp, Bestätigung von Empfängern und Zeitpunkt.

## Sicherheit (§34.6)
Nur autorisierte Benutzer, Rollen wirksam (Rechtematrix-Tests), Organisationsgrenzen (RLS-Tests je Tabelle), geschützte Zugangsdaten, protokollierte Freigaben, getesteter Restore, keine Secrets im Repo (gitleaks).

## Betrieb (§34.7)
Unabhängige Deployments, Website bei Studio-Ausfall erreichbar (Test: Studio und DB stoppen, Website erreichbar), dokumentiertes Deployment, Staging verfügbar, Rollback möglich, keine offenen kritischen Fehler.
