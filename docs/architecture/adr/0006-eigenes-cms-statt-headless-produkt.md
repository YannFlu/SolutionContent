# ADR-0006: Eigenes Content-Modell statt Headless-CMS-Produkt

- Status: vorgeschlagen · Datum: 14.12.2026

## Kontext
Briefing verlangt Headless Content Management, Design Lock, KI-Workflows, Kanalvarianten, Publikationsjobs und Mandantenfähigkeit unter einer einfachen, deutschsprachigen Oberfläche.

## Entscheid (Vorschlag)
Content-Modell, Versionierung und Block-Editor werden **selbst** in PostgreSQL umgesetzt (Blöcke mit Zod-Schemas aus der Design Registry). Editor: Formularbasiert pro Block mit Live-Vorschau im echten Website-Design; Rich Text mit **Tiptap** (ProseMirror) mit Positivliste.

## Alternativen
| Option | Vorteile | Nachteile |
|---|---|---|
| Eigenes Modell (gewählt) | volle Kontrolle über Design Lock, Workflow, KI, Mandanten, Daten in eigener DB, keine Lizenzkosten | Editor-Aufwand selbst |
| Payload CMS (Next.js-nativ, Open Source) | Admin-UI, Versionen, Blöcke fertig | eigene UX schwer an «nichttechnische Mitarbeitende» anzupassen, Mandanten/RLS-Modell fremd, zweites Datenmodell neben Publikationen |
| Strapi / Directus | ausgereift | separater Dienst, eigene Rechte-/Mandantenlogik, UX generisch |
| Sanity / Contentful / Storyblok (SaaS) | starke Editoren | Herstellerabhängigkeit, Kosten pro Organisation, Daten ausserhalb CH, widerspricht «Vermeidung unnötiger Herstellerabhängigkeiten» |
| WordPress headless weiter nutzen | bestehende Daten | Ziel ist Unabhängigkeit von WordPress (Briefing §2) |

## Folgen
Mehr Eigenentwicklung beim Editor (in Backlog W-2/W-4 eingeplant), dafür ein durchgängiges Modell von Inhalt → Variante → Publikation.
