/**
 * Zeitzonen: Speicherung in UTC, Eingabe und Anzeige in Europe/Zurich
 * (Briefing §21). Nicht existierende Ortszeiten (Umstellung auf Sommerzeit)
 * werden abgewiesen, mehrdeutige (Umstellung auf Winterzeit) eindeutig gemacht.
 */
import { DomainError } from "./permissions";

export const ZONE = "Europe/Zurich";

function offsetMinutes(utc: Date, zone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(utc);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - utc.getTime()) / 60000);
}

/** «2027-03-28T02:30» (Ortszeit) → UTC-Date. Wirft bei nicht existierender Ortszeit. */
export function localToUtc(local: string, zone = ZONE): Date {
  const m = local.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (!m) throw new DomainError("Ungültiges Datum.");
  const [y, mo, d, h, mi] = m.slice(1).map(Number) as [number, number, number, number, number];
  const naive = Date.UTC(y, mo - 1, d, h, mi);
  // Zwei Kandidaten (Offset vor und nach einer Umstellung); der frühere gewinnt bei Mehrdeutigkeit.
  const candidates = [...new Set([offsetMinutes(new Date(naive - 12 * 3600_000), zone), offsetMinutes(new Date(naive + 12 * 3600_000), zone)])]
    .map((off) => new Date(naive - off * 60_000))
    .filter((c) => formatLocalInput(c, zone) === local)
    .sort((a, b) => a.getTime() - b.getTime());
  const first = candidates[0];
  if (!first) throw new DomainError(`Diese Uhrzeit gibt es am ${d}.${mo}.${y} wegen der Umstellung auf Sommerzeit nicht.`);
  return first;
}

/** UTC → «2027-01-15T19:30» (für Formularfelder). */
export function formatLocalInput(utc: Date, zone = ZONE): string {
  const parts = new Intl.DateTimeFormat("sv-SE", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(utc);
  return parts.replace(" ", "T");
}

/** UTC → «Fr, 15.01.2027, 19:30» */
export function formatLocal(utc: Date, zone = ZONE): string {
  return new Intl.DateTimeFormat("de-CH", { timeZone: zone, weekday: "short", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(utc);
}
