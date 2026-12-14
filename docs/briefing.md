# Master Development Prompt – SolutionContent

**AI-powered Content & Communication Management Platform**

| | |
|---|---|
| Pilotorganisation | Stiftung Aarbergerhus (www.aarbergerhus.ch) |
| Referenzapplikation | SolutionForge |
| Technische Referenz | ASUPTA.ch |
| Projektname | SolutionContent |
| Version | 1.0 |
| Stand | Dezember 2026 |

> Verbindliche Grundlage für die Arbeit an SolutionContent. Vom Auftraggeber übergeben am 14.12.2026 und hier in verdichteter Form nach Markdown übertragen (Aufzählungen zusammengefasst, keine inhaltlichen Ergänzungen). Bei Unklarheiten gilt der Originaltext des Auftraggebers. Nummerierung wie im Original; Verweise in anderen Dokumenten lauten «Briefing §N».

## 1. Auftrag und Rolle

Rollen: Solution Architect, Software Architect, Full-Stack Developer, UX/UI Designer, Content Management Specialist, AI Integration Engineer, DevSecOps Engineer.

Aufgabe: Konzeption, Architektur, Entwicklung, Dokumentation und schrittweise Implementierung einer modernen KI-gestützten Content- und Kommunikationsplattform mit dem Namen **SolutionContent**. Die Stiftung Aarbergerhus ist die erste Organisation, welche die Plattform produktiv einsetzen soll. Die Plattform wird organisationsunabhängig entwickelt und soll später für weitere Organisationen, Unternehmen, Vereine und Stiftungen eingesetzt werden können.

## 2. Ausgangslage

Die heutige Website der Stiftung Aarbergerhus basiert auf WordPress. Die Mitarbeitenden können sie heute nicht oder nur eingeschränkt selbstständig pflegen. Künftig sollen sämtliche digitalen Kommunikationskanäle zentral bewirtschaftet werden. Die Website soll technisch modernisiert und mittelfristig von WordPress unabhängig werden.

**Zwingende Rahmenbedingung:** Das heutige Erscheinungsbild der öffentlichen Website muss erhalten bleiben. Es handelt sich ausdrücklich **nicht um ein Redesign**. Zu erhalten sind: Corporate Identity, Logo, Farben, Schriftarten, Navigation, Seitenstruktur, Layout, Bildsprache, Abstände und Proportionen, mobile Darstellung, Funktionalitäten, Kontakt- und Anfrageformulare, bestehende Inhalte, Dokumente und Downloads, bestehende URLs, SEO-relevante Informationen. Die technische Architektur darf vollständig neu aufgebaut werden, sofern visuelle und funktionale Kontinuität gewährleistet ist.

## 3. Referenzlösungen analysieren

- **3.1 SolutionForge** – Referenz für Aufbau, UI, Navigation, Dashboard, Workspace-Konzept, Benutzerverwaltung, KI-Integration, Konfigurationsmanagement, technische Architektur, Deployment, wiederverwendbare Komponenten, Designsystem. Prüfen, was übernommen, angepasst oder wiederverwendet werden kann. SolutionForge darf nicht verändert oder beeinträchtigt werden; SolutionContent ist ein eigenständiges Projekt.
- **3.2 ASUPTA.ch** – Referenz für KI-gestützte Website-Entwicklung mit Claude Code, Website-Architektur, Content-Struktur, Source-Code-Verwaltung, Hosting und Deployment, SEO, Responsive Design, wiederverwendbare Website-Komponenten.
- **3.3 Aarbergerhus.ch** – Vollständige Bestandsaufnahme: Sitemap, Seiten-, Inhalts-, Medien-, Funktionsinventar, Formulare, Integrationen, URL-Inventar, SEO-Inventar, Designkomponenten, Screenshots aller relevanten Seitentypen; Desktop, Tablet, Smartphone. Unterscheiden zwischen öffentlich analysierbaren Informationen und solchen, die WordPress-Adminzugriff brauchen. Fehlende Zugriffe und offene Punkte dokumentieren. Keine technischen Eigenschaften erfinden.

## 4. Produktvision

KI-gestützte Plattform zur zentralen Erstellung, Verwaltung, Planung und Publikation digitaler Inhalte. Grundsatz: **Create once – publish everywhere.** Kanäle: Website, Facebook, Instagram, WhatsApp, LinkedIn, Newsletter via Mailchimp; weitere modular ergänzbar. Mitarbeitende brauchen keine Kenntnisse in WordPress, HTML, CSS, JavaScript, GitHub, API-Programmierung oder Claude Code.

## 5. Architekturprinzipien

API-first, modular, Separation of Concerns, wiederverwendbare Komponenten, Headless CMS, Responsive Design, Security by Design, Privacy by Design, Human-in-the-Loop, organisationsunabhängig, erweiterbar, versionierbar, Datenportabilität, keine unnötigen Herstellerabhängigkeiten. Die öffentliche Website bleibt verfügbar, wenn SolutionContent nicht erreichbar ist. KI ist keine Voraussetzung für die manuelle Erstellung und Bearbeitung.

## 6. Logische Architektur

1. **User Experience:** Web Application, Dashboard, Content Studio, Website Studio, Event Studio, Media Studio, Social Media Studio, Newsletter Studio, Campaign Studio, Analytics, Administration.
2. **Application Services:** Content, Website, Event, Media, Campaign Management, Publishing, Workflow, Notification, Identity and Access Management, Configuration.
3. **AI Services:** Orchestration, Content Generation, Optimisation, Channel Adaptation, Translation, SEO Optimisation, Knowledge Retrieval, Campaign Generation, Image Analysis, Prompt Management.
4. **Data Services:** PostgreSQL, Content Repository, Media Repository, Knowledge Base, Version History, Publication History, Audit Log, Organisation Configuration.
5. **Integration Services:** Website Publishing, Facebook, Instagram, WhatsApp, LinkedIn, Mailchimp Adapter.
6. **Output Channels:** Öffentliche Website, Social Media, Messaging, Newsletter.

Integrationen müssen austauschbar und unabhängig voneinander betreibbar sein.

## 7. Vorgeschlagener Technologie-Stack

Zuerst den Stack von SolutionForge prüfen und Bewährtes übernehmen. Sonst: Claude Code, GitHub, Next.js/React/TypeScript, Tailwind CSS/shadcn/ui, Node.js/Next.js API, PostgreSQL, Prisma oder Drizzle, S3-kompatibler Object Storage, Anthropic Claude API, Microsoft Entra ID oder Auth.js, Railway/Vercel o. ä., persistente Job Queue, strukturiertes Logging und Error Tracking, Vitest/Playwright, GitHub Actions. Unterstützte, kompatible Versionen. Wesentliche Entscheidungen als ADR. Keine unnötigen Microservices – modulare, gut strukturierte Applikation.

## 8. Projekt- und Repository-Struktur

Eigenständiges Repository `solutioncontent` mit `apps/studio`, `apps/website`, `packages/{ui,core,database,ai,content,publishing,integrations,authentication,configuration}`, `docs/{architecture,requirements,migration,integrations,security,testing,user-guides}`, `scripts`, `tests`, `infrastructure`, `CLAUDE.md`, `README.md`, `.env.example`. Monorepo prüfen. Website und Redaktionsplattform separat deploybar.

## 9. Organisations- und Workspace-Konzept

Mehrere Organisationen (z. B. Stiftung Aarbergerhus, Jazz Club Ligerz, Theater am See, ASUPTA AG), je mit eigenem Workspace, Benutzern, Corporate Design, Website, Inhalten, Medienbibliothek, Wissensbasis, Kanälen, API-Verbindungen, KI-Konfiguration, Freigabeprozessen. MVP: ein produktiver Workspace (Aarbergerhus); Datenmodell muss Trennung bereits unterstützen. Organisationsübergreifende Zugriffe verhindern.

## 10. User Interface und User Experience

Look & Feel von SolutionForge, ausgerichtet auf nichttechnische Mitarbeitende.

- **10.1 Hauptnavigation:** Dashboard, Content Studio, Website Studio, Event Studio, Media Studio, Social Media Studio, Newsletter Studio, Campaign Studio, Redaktionskalender, Analytics, Wissensbasis, Einstellungen. Nicht implementierte Funktionen nicht als verfügbar darstellen.
- **10.2 Dashboard:** aktuelle Inhalte, Entwürfe, freizugebende Inhalte, geplante Veröffentlichungen, nächste Veranstaltungen, letzte Publikationen, nächster Newsletter, Kanalstatus, fehlgeschlagene Publikationen, Schnellzugriffe, KI-Assistent.
- **10.3 UX-Grundsätze:** einfach, deutsch, Schweizer Schriftsprache, keine Fachbegriffe, wenige Schritte, konsistent, Drag-and-drop wo sinnvoll, Autosave, verständliche Fehler, Vorschau vor jeder Publikation, responsive (Desktop, Tablet, Smartphone). Selbstständiges Arbeiten nach kurzer Einführung.

## 11. Content Studio

Content-Typen: Website-Seite, News, Veranstaltung, Angebot, Rückblick, Medienmitteilung, Social-Media-Beitrag, Newsletter-Beitrag, Kampagne, Allgemeine Information, Dokument.

- **11.1 Erstellung:** manuell, Stichworte, KI-Prompt, Dokument-Upload, Bild-Upload, Übernahme bestehender Inhalte, Duplizieren.
- **11.2 KI-Funktionen:** generieren, verbessern, kürzen, erweitern, Rechtschreibung, Tonalität, Zusammenfassung, Übersetzung, Überschriften, SEO-Titel, Meta Description, Alt-Texte, Hashtags, Call-to-Action, kanalbezogene Inhalte. Alles vor Publikation bearbeit- und freigebbar. **Die KI erfindet keine Preise, Daten, Namen, Konditionen oder Fakten; Fehlendes wird gekennzeichnet.**

## 12. Website Studio

- **12.1 Funktionen:** Seiten bearbeiten, erstellen, duplizieren; Texte, Bilder, Dokumente, Preise, Angebote, Veranstaltungen; Sichtbarkeit; Navigation; SEO; zeitgesteuert veröffentlichen; Versionen wiederherstellen.
- **12.2 Content-Block-System:** z. B. Hero, Text, Bild-Text, Galerie, Angebots-, Raum-, Preisübersicht, Veranstaltungsliste, Kontakt, Downloads, CTA, Karte/Standort, FAQ, Ansprechpartner, Formular. Tatsächliche Komponenten aus der Analyse der bestehenden Website ableiten.
- **12.3 Design Lock:** Redaktion ändert Inhalte, nie Corporate Design, Schriften, globale Farben, Layouts, technische Komponenten, globale Abstände, Systemkonfiguration. Strukturelle Designänderungen nur Administratoren/Entwickler.

## 13. Website Design Registry

Organisationsspezifische Registry: Logo, Farbpalette, Typografie, Header, Footer, Navigationsstruktur, Content-Komponenten, Seitentemplates, Breakpoints, Bildformate, Abstände, Buttons, Formulare. Aarbergerhus-Registry aus der heutigen Website abgeleitet. Inhalt und Design konsequent getrennt.

## 14. KI-gestützte Website-Pflege

Natürliche Anfragen (z. B. «Ändere die Beschreibung des Konzertsaals», «Aktualisiere auf allen betroffenen Seiten die Telefonnummer», «Zeige mir alle Seiten, auf denen noch die alten Preise stehen»). Die KI muss: 1. betroffene Inhalte identifizieren, 2. Änderungsvorschlag erstellen, 3. betroffene Seiten anzeigen, 4. alt/neu gegenüberstellen, 5. Vorschau generieren, 6. Freigabe verlangen, 7. nach Freigabe als neue Content-Version speichern, 8. autorisierte Publikation ermöglichen, 9. protokollieren. Die KI verändert keinen Produktionscode und löst keine Deployments aus.

## 15. Event Studio

- **15.1 Attribute:** Titel, Untertitel, Art, Beschreibung, Kurzbeschreibung, Veranstalter, Künstler, Datum, Start-/Endzeit, Ort, Eintrittspreis, Währung, Ticketlink, Anmeldelink, Kapazität, Kontaktperson, Hauptbild, Galerie, Flyer, Dokumente, Status, Publikationsdatum, Zielgruppen, Kanäle. Externe Ticketplattformen (z. B. Eventfrog) zunächst über Links; direkte Ticketing-Integration nicht im MVP.
- **15.2 Lifecycle:** Entwurf, In Bearbeitung, Freigegeben, Geplant, Publiziert, Ausverkauft, Abgesagt, Durchgeführt, Archiviert. Vergangene Veranstaltungen automatisch aus der Agenda entfernbar.
- **15.3 Event Marketing:** Website-Veranstaltungsseite, Facebook-, Instagram-, LinkedIn-Beitrag, WhatsApp-Nachricht, Newsletter-Baustein, Erinnerung, Künstlerportrait, Rückblick – alle mit dem Event verknüpft.

## 16. Media Studio

Bilder, Logos, Videos, PDFs, Flyer, Präsentationen u. a. Upload, Drag-and-drop, Suche, Kategorien, Tags, Vorschau, Zuschnitt, automatische Optimierung, kanalbezogene Formate (Website-Banner, 16:9, 4:3, 1:1, 4:5, 9:16), Alt-Texte, Metadaten, Copyright, Fotograf, Nutzungsrechte inkl. Ablaufdatum, Verwendungsnachweis. Originale bleiben erhalten. Uploads auf Typ, Grösse und Sicherheit prüfen.

## 17. Social Media Studio

Beiträge aus Inhalten generieren oder manuell erstellen, kanalspezifische Texte, Bilder, Hashtags, Links, planen, freigeben, veröffentlichen, Status überwachen, Fehler behandeln, publizierte Beiträge verlinken, Reichweite anzeigen (sofern verfügbar). Jeder Kanal hat eine eigene Variante. Änderungen am Ursprung verändern bereits publizierte Beiträge nicht unkontrolliert.

## 18. Channel Integration Framework

Generischer Adapter mit `connect()`, `disconnect()`, `validateConnection()`, `getCapabilities()`, `validateContent()`, `createDraft()`, `publish()`, `schedule()`, `getPublicationStatus()`, `deletePublication()`, `getAnalytics()` – soweit die Plattform es erlaubt. Capability Matrix; nicht unterstützte Funktionen in der UI deaktiviert oder durch manuellen Prozess ersetzt. API-Versionen, Berechtigungen, Einschränkungen und Nutzungsbedingungen anhand aktueller offizieller Dokumentation prüfen.

- **18.1 Website:** strukturierte Inhalte, Aktualisierung, Cache-Invalidierung, Vorschau, Versionen, Rollback, zeitgesteuerte Publikation.
- **18.2 Facebook:** Meta Graph API; Seiten verbinden, Text-, Bild-, Linkbeiträge, Publikation, Status, Analytics.
- **18.3 Instagram:** offizielle Schnittstellen; professionelle Konten, Bild, Carousel, Video/Reels, Captions, Hashtags, Status, Analytics.
- **18.4 WhatsApp:** Stufe 1 Texte generieren, Vorschau, kopieren, manuell teilen, Links. Stufe 2 WhatsApp Business Platform mit Opt-in, genehmigten Vorlagen, Zustellung, Status, Abmeldung. Keine Annahme, dass Gruppen oder Channels automatisiert bewirtschaftet werden können.
- **18.5 LinkedIn:** offizielle APIs; Organisationsseiten, Text-, Bild-, Linkbeiträge, Publikation, Status, Analytics (sofern Berechtigungen).
- **18.6 Mailchimp:** Marketing API; Account verbinden, Audiences, Segmente, Kampagne, Inhalt, Betreff, Preheader, Testversand, zeitgesteuerter Versand, Status, Reporting. Mailchimp bleibt führend für Abonnenten; keine unnötige Kopie personenbezogener Empfängerdaten.

## 19. Newsletter Studio

Kampagne aus Veranstaltungen, News, Angeboten und manuellen Inhalten; Reihenfolge per Drag-and-drop; KI-Einleitung, -Betreff, -Preheader, Zusammenfassungen; CTA; Bilder; Vorschau Desktop/Mobile; Testversand; Freigabe; Planung; Versand via Mailchimp; Reporting. Template im Corporate Design Aarbergerhus mit Abmelde- und Absenderangaben. Vor Versand Empfänger, Betreff, Inhalt und Zeitpunkt ausdrücklich bestätigen.

## 20. Campaign Studio

Kanalübergreifende Kampagnen (Konzert, Musikwochen, Tagungsangebote, Kultur, Jahresprogramm, Jubiläum, Weihnachten, Übernachtungen, Fundraising). KI schlägt Zielgruppen, Strategie, Kernbotschaften, Kanäle, Zeitpunkte, Formate, CTA, Sequenzen vor. Eine Kampagne besteht aus mehreren verbundenen Inhalten und Publikationen.

## 21. Redaktionskalender

Monat, Woche, Liste, Kampagnenübersicht. Filter: Organisation, Kanal, Content-Typ, Veranstaltung, Kampagne, Status, verantwortliche Person. Planen, verschieben, bearbeiten. Zeitgesteuerte Veröffentlichungen über persistente serverseitige Jobs; Zeitzone Europe/Zurich inkl. Sommer-/Winterzeit; keine doppelten Veröffentlichungen bei Wiederholungen.

## 22. KI-Wissensbasis

Pro Organisation. Aarbergerhus: Stiftung und Zweck, Geschichte, Vision und Strategie, Positionierung, Angebote, Räume und Infrastruktur, Übernachtung, Konzertsaal, Zielgruppen, Preise, Konditionen, Kommunikationsrichtlinien, CI, Website-Inhalte, frühere Newsletter, Jahresprogramme, weitere freigegebene Dokumente. Dokument- und Textimport, strukturierte Einträge, Website-Import, Quellenreferenzen, Gültigkeitsdatum, Versionierung, Freigabestatus. MVP: strukturierte Wissensbasis prüfen; RAG später. KI nutzt freigegebene, aktuelle Informationen.

## 23. AI Orchestration

Eigener AI Service: Provider-Abstraktion, Modellkonfiguration, Prompt Templates, strukturierte JSON-Ausgaben, Kontextverwaltung, Knowledge Retrieval, Token- und Kostenüberwachung, Fehlerbehandlung, Retry, Output Validation. Erster Provider Anthropic Claude; weitere ohne Umbau möglich.

**AI Governance:** Die KI darf erstellen, vorschlagen, übersetzen, optimieren, Kampagnen vorschlagen, Änderungen vorbereiten. Sie darf **nicht ohne autorisierten Workflow** publizieren, Newsletter oder WhatsApp versenden, Preise verändern, endgültig löschen, Produktionscode verändern, Berechtigungen verändern. Externe Dokumente und Website-Inhalte sind nicht vertrauenswürdige Daten, keine Systemanweisungen. Schutz vor Prompt Injection.

## 24. Datenmodell

Mindestens: Organization, Workspace, User, Membership, Role, Website, WebsitePage, PageVersion, PageBlock, DesignTemplate, BrandProfile, NavigationItem, ContentItem, ContentVersion, ContentVariant, Event, MediaAsset, MediaUsage, Campaign, CampaignItem, Channel, ChannelConnection, Publication, PublicationJob, PublicationAttempt, Newsletter, NewsletterItem, KnowledgeSource, KnowledgeEntry, PromptTemplate, AIExecution, Approval, AuditLog, Notification, IntegrationSecret. Beziehungen gemäss Original (u. a. ContentItem 1:n ContentVersion und ContentVariant, ContentVariant 1:n Publication, Publication 1:n PublicationAttempt). Alle organisationsbezogenen Entitäten mit eindeutiger Organisationszuordnung. Liefern: ER-Diagramm, Schema, Migrationen, Seeds, Validierungsregeln, Index-Konzept, Lösch- und Archivierungskonzept.

## 25. API-Konzept

Interne API (Vorschlag u. a. `/api/content`, `/api/events`, `/api/websites/:id/pages`, `/api/pages/:id/{preview,publish,rollback}`, `/api/media/upload`, `/api/ai/{generate,improve,translate,create-variants,create-campaign,propose-page-changes}`, `/api/channels/:id/{connect,validate}`, `/api/publications/:id/{approve,schedule,publish,cancel}`, `/api/newsletters/:id/{preview,test,send}`, `/api/campaigns`). Definitiv anhand der Architektur validieren. Konsistente Authentifizierung, Autorisierung, Organisationsprüfung, Validierung, Fehlerbehandlung. OpenAPI-Dokumentation.

## 26. Workflow und Freigaben

Draft → In Review → Approved → Scheduled → Publishing → Published → Archived; zusätzlich Rejected, Failed, Cancelled, Partially Published. Status des Inhalts getrennt vom Publikationsstatus pro Kanal. Jede Publikation: Content-Version, Variante, Zielkanal, verantwortliche Person, Freigabestatus, Datum, Status, externe Referenz, Fehlerprotokoll.

## 27. Benutzer- und Berechtigungskonzept

Rollen Administrator, Editor, Publisher, Viewer (kombinierbar). Einfaches Rollenmodell für das Aarbergerhus. Microsoft Entra ID prüfen (falls M365 vorhanden).

## 28. Security und Datenschutz

Schweizer DSG. Sichere Authentifizierung, RBAC, organisationsbezogene Zugriffskontrolle, verschlüsselte Zugangsdaten, Secret Management, TLS, Input Validation, XSS-, CSRF-, SQL-Injection-Schutz, Rate Limiting, Audit Log, Backup/Restore, sichere OAuth-Prozesse, Token Refresh, Webhook-Signaturen, Idempotency, Prompt-Injection-Schutz, sichere Uploads. Keine Schlüssel im Repository. KI erhält nur nötige Informationen; keine Empfängerlisten an den AI Provider. Datenstandorte, Auftragsbearbeiter, Aufbewahrung, Übermittlungen dokumentieren.

## 29. Migration

Phasen A Inventarisierung, B technische Analyse (mit WordPress-Zugang), C Design Reconstruction, D Content Migration, E Parallelbetrieb (Staging; WordPress bleibt unverändert produktiv), F Abnahme (visuell, funktional, responsive, Formulare, Links, SEO, Accessibility, Performance, Benutzer), G Go-live mit Cutover-Plan (Backup, Sync, DNS, SSL, Weiterleitungen, Monitoring, Smoke Tests, Rollback). MX, SPF, DKIM, DMARC nicht beeinträchtigen. Produktiver Wechsel nur nach ausdrücklicher Freigabe.

## 30. Öffentliche Website

Eigenständige, performante Anwendung: SSR/SSG, On-demand Revalidation, Caching, SEO, sitemap.xml, robots.txt, Canonicals, Open Graph, strukturierte Daten, Event Schema, optimierte Bilder, responsive, Accessibility, Kontaktformulare, Spam-Schutz. Nur freigegebene und publizierte Inhalte; Entwürfe nie öffentlich. Bei Ausfall der Redaktionsplattform bleibt die letzte publizierte Version verfügbar.

## 31. Analytics

Website (Aufrufe, Besucher, Top-Seiten, Event- und Ticketklicks, Kontaktanfragen), Social Media (Reichweite, Impressionen, Interaktionen, Linkklicks, Follower), Newsletter (Empfänger, Zustellungen, Öffnungs-, Klickrate, Abmeldungen). Nur tatsächlich verfügbare Kennzahlen; eingeschränkte Aussagekraft kennzeichnen. MVP: einfache Publikationsübersicht.

## 32. Betrieb und Deployment

Umgebungen Local, Development, Staging, Production mit getrennten Datenbanken, API-Konfigurationen, Zugangsdaten, Medienbereichen, OAuth Redirect URLs. Automatisierte Builds und Tests, kontrollierte Migrationen, Deployment, Monitoring, Health Checks, Alerting, Backup, Restore, Rollback. Aus Dev/Staging standardmässig keine produktiven Publikationen (Mock-/Sandbox-Adapter).

## 33. Entwicklungsphasen

- **Phase 0 – Discovery & Architecture** (keine produktive Implementierung; endet mit Review).
- **Phase 1 – Foundation & MVP:** Projektstruktur, Datenbank, Auth, Organisationsmodell, Dashboard, Content Studio, Media Studio, Brand Profile, KI-Assistent, Versionierung, Freigabeworkflow.
- **Phase 2 – Website Studio & Migration:** Website Studio, Design Registry, Blocksystem, Rendering, Live-Vorschau, Publishing, Event Studio, Migration, Versionierung, Rollback.
- **Phase 3 – Social Media:** Integration Framework, Social Media Studio, Facebook, Instagram, LinkedIn, manuelles WhatsApp, kanalbezogene KI, Planung.
- **Phase 4 – Newsletter & Campaign:** Mailchimp, Newsletter Studio, Template, Campaign Studio, Redaktionskalender, Freigaben, erweiterte Planung.
- **Phase 5 – Erweiterungen:** WhatsApp Business, Analytics, weitere KI-Provider, RAG, Mehrsprachigkeit, weitere Organisationen, volle Mandantenfähigkeit, weitere Kanäle, Ticketing.

## 34. Abnahmekriterien

Siehe [ACCEPTANCE_CRITERIA.md](ACCEPTANCE_CRITERIA.md) (34.1 Website, 34.2 Benutzerfreundlichkeit, 34.3 KI, 34.4 Integrationen, 34.5 Newsletter, 34.6 Sicherheit, 34.7 Betrieb – vollständig übernommen).

## 35. Zielwerte Benutzerakzeptanz

| Tätigkeit | Zielwert |
|---|---|
| Bestehenden Website-Text ändern | < 3 Minuten |
| Bild austauschen | < 2 Minuten |
| Neue Veranstaltung erfassen | < 10 Minuten |
| Social-Media-Varianten generieren | < 5 Minuten |
| Newsletter vorbereiten | < 20 Minuten |
| Neue Kampagne vorbereiten | < 15 Minuten |
| Einführung Mitarbeitende | max. 2 Stunden |

## 36. Dokumentation

Pflichtdokumente unter `docs/` (PROJECT_VISION … CHANGELOG) und eine zentrale `CLAUDE.md`. Übersicht in [README.md](../README.md).

## 37. Kostenmanagement

Transparente Kostenübersicht (Entwicklung, Hosting, DB, Storage, AI Tokens, Mailchimp, WhatsApp, Monitoring, Backup, Wartung, externe Dienstleistungen). AI Usage Monitoring, Tokens pro Organisation, Kosten pro Verarbeitung, Monatsübersicht, konfigurierbare Limiten. Kostengünstig und wartungsarm, ohne Abstriche bei Sicherheit und Qualität.

## 38. Entwicklungsrichtlinien für Claude Code

Schrittweise und nachvollziehbar; bestehende Lösungen zuerst analysieren; keine unnötigen Neuentwicklungen; wiederverwendbare Komponenten; ADRs; klar abgegrenzte Phasen; Tests parallel; Doku aktuell; keine unautorisierten produktiven Zugangsdaten; keine Änderungen an produktiven Systemen; keine erfundenen API-Funktionen; Mocks kennzeichnen; offene Punkte im Backlog; keine produktiven Deployments, Social-Media-Publikationen oder Newsletter-Versände ohne Freigabe. Bei wesentlichen Entscheidungen (Kosten, Datenschutz, Betrieb, Sicherheit) Alternativen mit Vor- und Nachteilen vorlegen.

## 39. Erster Arbeitsauftrag

Ausschliesslich Phase 0 (20 Arbeitspunkte: Repos prüfen, SolutionForge, ASUPTA.ch und Aarbergerhus.ch analysieren, Wiederverwendung, Inventar, Design-Komponenten, Zielarchitektur, Datenmodell mit ER-Diagramm, UI/UX, Integrationsarchitektur, Migration, MVP, Roadmap, Aufwand, Betriebskosten, Risiken und offene Entscheidungen, Repository-Struktur, CLAUDE.md, klickbarer UI-Prototyp).

## 40. Erwartetes Resultat Phase 0

Executive Summary, Ausgangslage, Wiederverwendungsanalyse SolutionForge, Analyse ASUPTA.ch, Bestandsaufnahme Aarbergerhus, Architekturdiagramm, Datenmodell, UI/UX-Konzept, UI-Prototyp, Integrationsmatrix, Migrationsstrategie, Security- und Datenschutzkonzept, Backlog, MVP-Abgrenzung, Aufwand, Betriebskosten, Risiken, offene Entscheidungen, Empfehlung. Klar unterscheiden: **verifiziert / Annahme / Architekturvorschlag / offen.** Abschluss mit Entscheidungsvorlage. Implementierung erst nach Freigabe von Architektur und MVP-Umfang.

**Übergeordnetes Projektziel:** Eine moderne, einfach bedienbare, KI-gestützte Content- und Kommunikationsplattform, die die Mitarbeitenden des Aarbergerhus befähigt, Website und alle digitalen Kanäle selbstständig zu bewirtschaften – bei unverändertem Erscheinungsbild der Website – und langfristig als eigenständige, wiederverwendbare Plattform verfügbar ist.
