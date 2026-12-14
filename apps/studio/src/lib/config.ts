/** Konfiguration aus der Umgebung (siehe .env.example). */
export function environment(): string {
  return process.env.SC_ENVIRONMENT ?? "local";
}

/**
 * Entwicklungsanmeldung ohne Identity Provider: nur mit AUTH_DEV_LOGIN=true und
 * nie in Production (SC_ENVIRONMENT=production).
 */
export function devLoginEnabled(): boolean {
  return process.env.AUTH_DEV_LOGIN === "true" && environment() !== "production";
}

export function entraConfigured(): boolean {
  return Boolean(process.env.AUTH_MICROSOFT_ENTRA_ID_ID && process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET && process.env.AUTH_MICROSOFT_ENTRA_ID_ISSUER);
}
