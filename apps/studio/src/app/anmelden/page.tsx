import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { devLoginEnabled, entraConfigured } from "@/lib/config";

const REASONS: Record<string, string> = {
  unknown: "Diese Adresse ist nicht eingeladen. Bitte wenden Sie sich an die Administration Ihrer Organisation.",
  inactive: "Ihr Zugang ist deaktiviert.",
  "no-membership": "Sie haben noch keine Rolle in einer Organisation.",
  CredentialsSignin: "Diese Adresse ist nicht eingeladen oder deaktiviert.",
};

const DEMO = [
  ["anna.muster@aarbergerhus.example", "Anna Muster – Redaktion"],
  ["beat.beispiel@aarbergerhus.example", "Beat Beispiel – Redaktion und Freigabe"],
  ["claudia.test@aarbergerhus.example", "Claudia Test – Administration und Freigabe"],
  ["daniel.leser@aarbergerhus.example", "Daniel Leser – nur lesen"],
  ["eva.verein@musterverein.example", "Eva Verein – Testorganisation"],
] as const;

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ fehler?: string; error?: string }> }) {
  const p = await searchParams;
  const reason = p.fehler ?? p.error;
  async function devLogin(form: FormData) {
    "use server";
    try {
      await signIn("development", { email: String(form.get("email") ?? ""), redirectTo: "/" });
    } catch (e) {
      if (e instanceof AuthError) redirect("/anmelden?fehler=CredentialsSignin");
      throw e;
    }
  }
  async function entraLogin() {
    "use server";
    await signIn("microsoft-entra-id", { redirectTo: "/" });
  }
  return (
    <main className="mx-auto max-w-lg p-8">
      <div className="eyebrow">SolutionContent</div>
      <h1 className="mb-4">Anmelden</h1>
      {reason && (
        <p role="alert" className="error-hint mb-4">
          {REASONS[reason] ?? "Die Anmeldung hat nicht geklappt."}
        </p>
      )}
      {entraConfigured() && (
        <form action={entraLogin} className="card mb-4">
          <button className="btn w-full">Mit Microsoft-Konto anmelden</button>
        </form>
      )}
      {devLoginEnabled() && (
        <form action={devLogin} className="card">
          <h2>Entwicklungsanmeldung</h2>
          <p className="mb-2 text-sm text-ink-muted">Nur lokal und in Testumgebungen. Beispielpersonen (fiktiv):</p>
          <label className="label" htmlFor="email">
            E-Mail-Adresse
          </label>
          <select id="email" name="email" className="feld">
            {DEMO.map(([e, l]) => (
              <option key={e} value={e}>
                {l}
              </option>
            ))}
          </select>
          <button className="btn mt-4 w-full">Anmelden</button>
        </form>
      )}
      {!entraConfigured() && !devLoginEnabled() && <p className="hint">Es ist noch keine Anmeldemethode konfiguriert (siehe .env.example).</p>}
    </main>
  );
}
