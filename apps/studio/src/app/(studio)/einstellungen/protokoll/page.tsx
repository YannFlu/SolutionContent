import { redirect } from "next/navigation";
import { appDb } from "@solutioncontent/database";
import { auditEntries, formatLocal } from "@solutioncontent/core";
import { requireSession } from "@/lib/session";

export default async function AuditPage() {
  const { ctx, can } = await requireSession();
  if (!can("audit.read")) redirect("/einstellungen");
  const rows = await auditEntries(appDb(), ctx);
  return (
    <>
      <p className="mb-3 text-sm text-ink-muted">Die letzten 200 Einträge. Das Protokoll kann nicht verändert oder gelöscht werden.</p>
      <table className="table">
        <thead>
          <tr>
            <th>Zeit</th>
            <th>Person</th>
            <th>Aktion</th>
            <th>Objekt</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="whitespace-nowrap">{formatLocal(r.createdAt)}</td>
              <td>
                {r.userName ?? "System"}
                {r.actorType === "ai" ? " (KI-Vorschlag)" : ""}
              </td>
              <td>
                <code>{r.action}</code>
              </td>
              <td className="text-xs text-ink-muted">{r.objectType ? `${r.objectType} ${r.objectId?.slice(0, 8) ?? ""}` : "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
