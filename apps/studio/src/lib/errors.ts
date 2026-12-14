import { AiRefusedError, AiUnavailableError } from "@solutioncontent/ai";
import { DomainError, fieldErrors, PermissionError } from "@solutioncontent/core";
import { ZodError } from "zod";

export interface ActionState {
  ok?: boolean;
  message?: string;
  error?: string;
  fields?: Record<string, string>;
}

/** Übersetzt Fehler in verständliche Meldungen; technische Details gehen ins Log, nicht in die UI. */
export function toActionState(error: unknown): ActionState {
  if (error instanceof ZodError) return { error: "Bitte prüfen Sie die markierten Felder.", fields: fieldErrors(error) };
  if (error instanceof DomainError || error instanceof PermissionError || error instanceof AiUnavailableError || error instanceof AiRefusedError) return { error: error.message };
  if (error && typeof error === "object" && "digest" in error) throw error; // redirect() / notFound()
  console.error(error);
  return { error: "Das hat nicht geklappt. Bitte versuchen Sie es erneut. Bleibt der Fehler, melden Sie sich beim Support." };
}
