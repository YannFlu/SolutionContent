import { appDb } from "@solutioncontent/database";
import { aiUsageThisMonth, getBrand } from "@solutioncontent/core";
import { Card } from "@/components/Ui";
import { requireSession } from "@/lib/session";
import { BrandForm } from "./Forms";

export default async function SettingsPage() {
  const { ctx, can } = await requireSession();
  const [{ brand, organization }, usage] = await Promise.all([getBrand(appDb(), ctx), aiUsageThisMonth(appDb(), ctx)]);
  const c = brand?.contact ?? {};
  const v = {
    address: c.address ?? "",
    postalCode: c.postalCode ?? "",
    city: c.city ?? "",
    phone: c.phone ?? "",
    email: c.email ?? "",
    website: c.website ?? "",
    toneOfVoice: brand?.toneOfVoice ?? "",
    doList: (brand?.doList ?? []).join("\n"),
    dontList: (brand?.dontList ?? []).join("\n"),
    defaultHashtags: (brand?.defaultHashtags ?? []).join(" "),
  };
  return (
    <div className="space-y-4">
      <h1>{organization?.name}</h1>
      {!can("settings.edit") && <p className="hint">Nur Administratorinnen und Administratoren können diese Angaben ändern.</p>}
      <BrandForm v={v} disabled={!can("settings.edit")} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="KI-Nutzung diesen Monat">
          <p>
            <b>CHF {usage.costChf.toFixed(2)}</b> von CHF {usage.budgetChf.toFixed(2)} Budget · {usage.count} Vorschläge · {usage.tokens.toLocaleString("de-CH")} Tokens
          </p>
          <p className="mt-1 text-sm text-ink-muted">Bei 100 % des Budgets ist die KI bis Monatsende gesperrt. Die Arbeit ohne KI bleibt möglich.</p>
        </Card>
        {can("settings.edit") && (
          <Card title="Datenexport">
            <p className="mb-2 text-sm text-ink-muted">Alle Inhalte, Versionen, Veranstaltungen und die Wissensbasis als JSON-Datei. Der Export wird protokolliert.</p>
            <a className="btn btn-ghost" href="/einstellungen/export">
              Export herunterladen
            </a>
          </Card>
        )}
      </div>
    </div>
  );
}
