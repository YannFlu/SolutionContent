/**
 * Rechte gemäss Briefing §27. Rollen sind kombinierbar; eine Person darf eine
 * Aktion, wenn mindestens eine ihrer Rollen in der aktiven Organisation sie
 * erlaubt. Die Datenbank erzwingt zusätzlich Sichtbarkeit und Schreibschutz (RLS).
 */
import type { RoleKey } from "@solutioncontent/database";

export const ACTIONS = [
  "content.create",
  "content.edit",
  "content.submit",
  "content.approve",
  "content.reject",
  "content.archive",
  "event.create",
  "event.edit",
  "event.approve",
  "media.upload",
  "media.edit",
  "ai.use",
  "knowledge.edit",
  "knowledge.approve",
  "settings.edit",
  "users.manage",
  "audit.read",
  "website.edit",
  "website.publish",
  "website.admin",
] as const;

export type Action = (typeof ACTIONS)[number];

const EDITOR: Action[] = [
  "content.create",
  "content.edit",
  "content.submit",
  "event.create",
  "event.edit",
  "media.upload",
  "media.edit",
  "ai.use",
  "knowledge.edit",
  "website.edit",
];

/** Was jede Rolle darf. Was nicht aufgeführt ist, ist verboten. */
export const PERMISSIONS: Record<RoleKey, readonly Action[]> = {
  viewer: [],
  editor: EDITOR,
  publisher: ["content.approve", "content.reject", "event.approve", "knowledge.approve", "ai.use", "website.publish"],
  administrator: [...EDITOR, "content.archive", "settings.edit", "users.manage", "audit.read", "website.admin"],
};

export function can(roles: readonly string[], action: Action): boolean {
  return roles.some((r) => (PERMISSIONS as Record<string, readonly Action[]>)[r]?.includes(action));
}

export class PermissionError extends Error {
  constructor(public readonly action: Action) {
    super("Für diese Aktion fehlt Ihnen die Berechtigung.");
    this.name = "PermissionError";
  }
}

/** Fachlicher Fehler mit verständlicher Meldung für die Oberfläche. */
export class DomainError extends Error {
  constructor(message: string, public readonly code = "domain") {
    super(message);
    this.name = "DomainError";
  }
}
