import { redirect } from "next/navigation";
import { appDb } from "@solutioncontent/database";
import { listNavigationAndRedirects } from "@solutioncontent/core";
import { Card, PageHead } from "@/components/Ui";
import { requireSession } from "@/lib/session";
import { RedirectForm } from "./RedirectForm";

export default async function RedirectsPage() {
  const { ctx, can } = await requireSession();
  if (!can("website.admin")) redirect("/website");
  const { nav, redirects } = await listNavigationAndRedirects(appDb(), ctx);
  const main = nav.filter((n) => n.menu === "main");
  return (
    <>
      <PageHead eyebrow="Website Studio · Administration" title="Navigation und Weiterleitungen" lead="Alte Adressen leiten dauerhaft (301) auf die neue Seite weiter – wichtig für Suchmaschinen und bestehende Links." />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Card title="Hauptmenü">
            <ul className="text-sm">
              {main
                .filter((n) => !n.parentId)
                .map((n) => (
                  <li key={n.id}>
                    <b>{n.label}</b> <span className="text-ink-muted">{n.href}</span>
                    <ul className="ml-5">
                      {main
                        .filter((c) => c.parentId === n.id)
                        .map((c) => (
                          <li key={c.id}>
                            {c.label} <span className="text-ink-muted">{c.href}</span>
                          </li>
                        ))}
                    </ul>
                  </li>
                ))}
            </ul>
            <p className="mt-2 text-xs text-ink-muted">Das Menü bearbeiten folgt; Änderungen bis dahin über den Support.</p>
          </Card>
          <Card title={`Weiterleitungen (${redirects.length})`}>
            <table className="table">
              <thead>
                <tr>
                  <th>Alte Adresse</th>
                  <th>Neue Adresse</th>
                  <th>Herkunft</th>
                </tr>
              </thead>
              <tbody>
                {redirects.map((r) => (
                  <tr key={r.id}>
                    <td className="break-all">{r.fromPath}</td>
                    <td className="break-all">{r.toPath}</td>
                    <td>{r.source === "migration" ? "Migration" : "manuell"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
        <Card title="Neue Weiterleitung">
          <RedirectForm />
        </Card>
      </div>
    </>
  );
}
