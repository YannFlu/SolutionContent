# Integrationsarchitektur und Capability Matrix

Stand: Phase 0 (Vorschlag). Briefing §18–§19, §32.

> **Wichtig:** Die Angaben zu Drittplattformen beruhen auf dem bekannten Stand der offiziellen Schnittstellen und auf dem produktiv laufenden LinkedIn-Code von ASUPTA (API-Version `202601`, verifiziert im Code). Vor der Umsetzung jedes Adapters (Phase 3/4) werden API-Version, Berechtigungen, Limiten und Nutzungsbedingungen anhand der **aktuellen offiziellen Dokumentation** geprüft und in `docs/integrations/<kanal>.md` mit Datum festgehalten (Briefing §18). Punkte mit **[prüfen]** sind ausdrücklich zu verifizieren.

## 1. Adapter-Vertrag [P]

```ts
// packages/integrations/src/adapter.ts (Entwurf)
export interface ChannelAdapter {
  readonly key: ChannelKey;                       // 'website' | 'facebook' | 'instagram' | 'linkedin' | 'whatsapp' | 'mailchimp'
  getCapabilities(conn?: ConnectionContext): Capabilities;
  connect(input: ConnectInput): Promise<ConnectResult>;          // OAuth-Start/-Abschluss oder API-Key
  disconnect(conn: ConnectionContext): Promise<void>;
  validateConnection(conn: ConnectionContext): Promise<ConnectionHealth>;
  validateContent(conn: ConnectionContext, v: VariantPayload): ValidationResult;  // rein lokal, ohne API-Aufruf
  createDraft?(conn: ConnectionContext, v: VariantPayload): Promise<ExternalRef>;
  publish(conn: ConnectionContext, v: VariantPayload, idem: IdempotencyKey): Promise<PublishResult>;
  schedule?(conn: ConnectionContext, v: VariantPayload, at: Date, idem: IdempotencyKey): Promise<PublishResult>;
  getPublicationStatus(conn: ConnectionContext, ref: ExternalRef): Promise<PublicationStatus>;
  deletePublication?(conn: ConnectionContext, ref: ExternalRef): Promise<void>;
  getAnalytics?(conn: ConnectionContext, ref: ExternalRef): Promise<Metrics>;
}
```

- Optionale Methoden fehlen, wenn die Plattform sie nicht anbietet; die UI liest `getCapabilities()` und blendet Funktionen aus bzw. bietet den **manuellen Ersatz** an.
- `schedule` wird nur genutzt, wenn die Plattform natives Planen sicher unterstützt; sonst plant SolutionContent selbst (Job mit `run_at`) – **Standard** für alle Kanäle, damit Status, Wiederholung und Absage einheitlich sind.
- Jeder Aufruf erhält einen **Idempotenzschlüssel** (`publication.id` + Versionsnummer). Nach einem unklaren Fehler (Timeout) fragt der Worker zuerst den Status ab, bevor er erneut publiziert.
- **Mock-Adapter** (`MockAdapter`) implementiert alle Methoden, simuliert Latenz und Fehler (konfigurierbar) und ist in Local/Dev/Staging der einzige aktive Adapter. Echte Adapter werden nur mit `SC_ENVIRONMENT=production` geladen.
- Tokens liegen verschlüsselt in `integration_secret`; Refresh vor Ablauf durch einen Job; abgelaufene Verbindungen erscheinen im Dashboard («Verbindung erneuern»).

## 2. Capability Matrix

Legende: ✔ über API · ◐ eingeschränkt/abhängig von Konto/Freigabe · ✋ manueller Ersatz in der UI · – nicht vorgesehen

| Fähigkeit | Website | Facebook-Seite | Instagram (Business/Creator) | LinkedIn-Organisationsseite | WhatsApp Stufe 1 | WhatsApp Stufe 2 (Business Platform) | Mailchimp |
|---|---|---|---|---|---|---|---|
| Verbinden | intern | ✔ OAuth (Meta-Login, Seitenrechte) | ✔ OAuth (über verknüpfte FB-Seite bzw. Instagram Login) [prüfen] | ✔ OAuth (Community Management API, Freigabe durch LinkedIn nötig) | – | ✔ Business-Verifizierung + Telefonnummer | ✔ OAuth oder API-Key |
| Text | ✔ | ✔ | ✔ (Caption, nur mit Medium) | ✔ | ✋ kopieren | ◐ nur genehmigte Vorlagen ausserhalb 24-h-Fenster | ✔ |
| Bild | ✔ | ✔ | ✔ | ✔ (Upload `/rest/images`) | ✋ | ◐ in Vorlage | ✔ (Content Studio Mailchimp) |
| Link | ✔ | ✔ (Linkvorschau) | ◐ (Links in Captions nicht klickbar) | ✔ | ✋ | ◐ | ✔ |
| Carousel / mehrere Bilder | ✔ | ◐ | ✔ (bis 10 Elemente) [prüfen] | ◐ (Multi-Image) [prüfen] | – | – | – |
| Video / Reels | ◐ (YouTube-Link) | ◐ | ◐ (Reels) – nicht im MVP | ◐ – nicht im MVP | – | – | – |
| Planen (nativ) | – (eigener Job) | ◐ (natives Planen vorhanden) | – | – | – | – | ✔ (`schedule`, je nach Mailchimp-Tarif) [prüfen] |
| Planen in SolutionContent | ✔ | ✔ | ✔ | ✔ | Erinnerung | ✔ | ✔ |
| Entwurf beim Kanal | – | – | – | – | – | – | ✔ (Kampagne als Entwurf) |
| Testversand | Vorschau | – | – | – | – | ◐ an Testnummer | ✔ |
| Status abfragen | ✔ | ✔ | ✔ | ✔ | ✋ «als geteilt markieren» | ✔ (Zustellstatus via Webhook) | ✔ |
| Löschen | ✔ (Depublizieren) | ✔ | ◐ [prüfen] | ✔ | – | – | ◐ (nur unversendete) |
| Analytics | ◐ (eigene, cookiefrei) | ◐ Insights (Seitenrechte) | ◐ Insights (Business-Konto) | ◐ (Organisationsstatistik) | – | ◐ Zustellung/Lesebestätigung | ✔ Reports |
| Personenbezogene Daten in SolutionContent | Formulareingänge | keine | keine | keine | keine | Opt-in-Liste (Telefonnummern) | **keine** (nur Audience-/Segment-IDs und aggregierte Kennzahlen) |

## 3. Kanäle im Detail

### 3.1 Website-Adapter (Phase 2)

- `publish`: erzeugt aus den freigegebenen Seitenversionen einen **Release-Snapshot** (JSON je Seite, Navigation, Redirects, Medien-URLs), schreibt ihn in den Objektspeicher, setzt `current.json` und ruft den signierten Revalidierungs-Endpunkt der Website (`POST /api/revalidate`, HMAC) mit den betroffenen Pfaden auf.
- `schedule`: Job mit `run_at`.
- Rollback: `current.json` auf früheres Release, Revalidierung aller Pfade.
- Vorschau: Studio rendert dieselben Website-Komponenten mit dem Entwurf (Preview-Route mit signiertem, kurzlebigem Token, `noindex`).

### 3.2 Facebook (Phase 3)

- Offizielle **Meta Graph API**; Seitenbeiträge mit Text, Bild, Link über den Seiten-Feed bzw. Foto-Endpunkt mit Page Access Token [prüfen: aktuelle Version und Berechtigungen `pages_manage_posts`, `pages_read_engagement`, App Review].
- Voraussetzungen beim Aarbergerhus: Facebook-Seite vorhanden **[V: verlinkt]**, Admin-Rechte einer Person, Meta-Business-Konto, **Meta-App mit App Review** (Zeitbedarf 1–4 Wochen, Risiko R5).

### 3.3 Instagram (Phase 3)

- Offizielle **Instagram Graph API / Content Publishing** für professionelle Konten: Medien-Container anlegen, dann veröffentlichen; Bilder (JPEG), Carousels; Tageslimit für API-Veröffentlichungen [prüfen].
- Voraussetzung: Instagram-Konto des Aarbergerhus als Business/Creator, verknüpft – **heute nicht auf der Website verlinkt; Existenz offen [O]**.
- Bildformate 1:1, 4:5, 1.91:1 werden aus der Medienbibliothek erzeugt; 9:16 für Stories/Reels erst Phase 5.

### 3.4 LinkedIn (Phase 3)

- Grundlage: produktiver ASUPTA-Code (OAuth, `/rest/posts`, `/rest/images`, Header `LinkedIn-Version`) [V].
- Für Posts im Namen einer **Organisationsseite** braucht die LinkedIn-App Zugriff auf die Community Management API (Antrag bei LinkedIn) [prüfen]. Ob das Aarbergerhus eine LinkedIn-Seite hat, ist offen **[O]**.

### 3.5 WhatsApp

- **Stufe 1 (Phase 3, MVP-tauglich):** KI erzeugt WhatsApp-Text (kurz, Emojis optional, Link), Vorschau im WhatsApp-Stil, «Text kopieren», «In WhatsApp öffnen» (`https://wa.me/?text=…`, öffnet die eigene App zur manuellen Auswahl von Chat/Gruppe), danach «als geteilt markieren». Keine automatisierte Bewirtschaftung von Gruppen oder Channels (Briefing §18.4).
- **Stufe 2 (Phase 5):** WhatsApp Business Platform (Cloud API): Business-Verifizierung, eigene Nummer, **Opt-in-Verwaltung** (Telefonnummern = Personendaten, Speicherung in CH/EU, Löschung bei Abmeldung), **genehmigte Nachrichtenvorlagen** (Marketing-Kategorie, kostenpflichtig pro Konversation [prüfen]), Zustellstatus per signiertem Webhook, Abmeldung per Stichwort.

### 3.6 Mailchimp (Phase 4)

- Offizielle **Mailchimp Marketing API**: Audiences und Segmente lesen (nur IDs, Namen, Anzahl), Kampagne anlegen, Inhalt setzen (HTML aus dem Newsletter-Template), Betreff, Preheader, Absender, Testversand, Planen oder Senden, Status, Reports [prüfen: Tarif-Abhängigkeit von Planen und Testversand].
- **Mailchimp bleibt führend für Abonnenten.** SolutionContent speichert keine Empfängerlisten; die Newsletter-Anmeldung auf der Website schreibt direkt in die Mailchimp-Audience (Double-Opt-in bei Mailchimp).
- Versand nur nach expliziter Bestätigung im Studio (Empfängerkreis, Betreff, Inhalt, Zeitpunkt – Briefing §19), protokolliert.
- Ob das Aarbergerhus heute Mailchimp nutzt (Hinweis im Seitenquelltext), ist mit WordPress-/Mailchimp-Zugang zu bestätigen **[W]**.

## 4. Fehlerbehandlung

| Fehlerart | Verhalten |
|---|---|
| Vorübergehend (5xx, 429, Netzwerk) | Wiederholung mit Backoff (1, 2, 4 … min, max. 8), Status «wird erneut versucht» |
| Unklar (Timeout nach Absenden) | Statusabfrage beim Kanal vor erneutem Versuch → keine Doppelpublikation |
| Dauerhaft (4xx Validierung, Rechte) | Status «fehlgeschlagen», verständliche Meldung («Bild zu klein für Instagram: mind. 320 px»), Benachrichtigung an verantwortliche Person, Button «korrigieren und erneut senden» |
| Token abgelaufen/entzogen | Verbindung «muss erneuert werden», alle betroffenen Jobs pausieren, Hinweis im Dashboard |
| Kanal-API geändert | Adapter-Version im Katalog, Contract-Tests gegen aufgezeichnete Antworten, Monitoring der Fehlerquote |

## 5. Webhooks (eingehend)

Signaturprüfung (HMAC, zeitkonstanter Vergleich, Muster SolutionForge `signatur.ts`), Duplikatschutz über Liefer-ID, Verarbeitung asynchron über die Queue. Relevant: Meta (Seiten-/Instagram-Ereignisse, optional), WhatsApp-Zustellstatus (Stufe 2), Mailchimp (Abmeldungen nur als Zahl, Kampagnenstatus).
