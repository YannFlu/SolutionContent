# ADR-0004: KI-Anbieter Claude hinter Provider-Abstraktion

- Status: vorgeschlagen, **Anbieterzugang offen (Entscheid D5)** · Datum: 14.12.2026

## Kontext
Briefing §23 verlangt Anthropic Claude als ersten Anbieter, austauschbar. SolutionForge nutzt Claude über Amazon Bedrock in einer EU/CH-Region (E7, T10); ASUPTA nutzt OpenAI. Datenschutz (revDSG) und Kosten sind relevant.

## Entscheid (Vorschlag)
Paket `packages/ai` mit Schnittstelle `AiProvider`; erste Umsetzung **Claude**, Standardmodell **Claude Opus 5.5** (`claude-opus-5-5`; über Bedrock `anthropic.claude-opus-5-5`), offizielle SDKs (`@anthropic-ai/sdk` bzw. `@anthropic-ai/bedrock-sdk`). Strukturierte Ausgaben (JSON-Schema), adaptive Thinking mit niedriger Effort-Stufe für Routineaufgaben, Prompt-Caching für Systemprompt und Brand Profile.

## Alternativen (Zugang)
| Option | Vorteile | Nachteile |
|---|---|---|
| (a) Claude über Amazon Bedrock, Region EU/CH | Verarbeitung in EU/CH, AWS-Vertrag, gleich wie SolutionForge | AWS-Konto nötig, Funktionen/Modelle teils später verfügbar, Preise abweichend [prüfen] |
| (b) Anthropic API direkt | neueste Funktionen zuerst, einfache Einrichtung, transparente Preise | Verarbeitung primär USA; DPA/Übermittlung prüfen |
| (c) anderer Anbieter (OpenAI wie ASUPTA) | vorhandenes Wissen | widerspricht Briefing §23 |

## Folgen
Der Anbieterwechsel ist eine Konfigurationsfrage (`SC_AI_PROVIDER=bedrock|anthropic|mock`). Für Tests und Staging gibt es einen Mock-Provider mit festen Antworten.
