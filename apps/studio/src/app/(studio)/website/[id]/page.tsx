import Link from "next/link";
import { notFound } from "next/navigation";
import { appDb } from "@solutioncontent/database";
import { formatLocal, getPage, listMedia, PAGE_STATUS_LABEL } from "@solutioncontent/core";
import { allowedBlocks, TEMPLATES } from "@solutioncontent/design";
import { Card, PageHead, Pill } from "@/components/Ui";
import { requireSession } from "@/lib/session";
import { BlockEditor } from "./BlockEditor";
import { StepForm } from "./StepForm";

export default async function PageEditor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ctx, can } = await requireSession();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await getPage(appDb(), ctx, id);
  if (!data) notFound();
  const { page, versions, working, blocks } = data;
  const media = (await listMedia(appDb(), ctx, "images")).map((m) => ({ id: m.id, label: m.title || m.filename }));
  const draft = page.draftVersionId ? versions.find((v) => v.id === page.draftVersionId) : undefined;
  const editable = Boolean(draft && draft.status === "draft" && can("website.edit"));
  const steps: [string, string, boolean?][] = [];
  if (!draft && can("website.edit")) steps.push(["edit", "Bearbeiten", true]);
  if (draft?.status === "draft" && can("website.edit")) {
    steps.push(["submit", "Zur Freigabe senden", true]);
    if (page.publishedVersionId) steps.push(["discard", "Entwurf verwerfen"]);
  }
  if (draft?.status === "in_review" && can("website.publish")) steps.push(["approve", "Freigeben", true], ["reject", "Zurückweisen"]);
  if (can("website.publish")) steps.push(page.visibility === "visible" ? ["hide", "Seite ausblenden"] : ["show", "Seite wieder anzeigen"]);

  return (
    <>
      <PageHead
        eyebrow={`Website Studio · ${TEMPLATES[page.template]?.label ?? page.template}`}
        title={working?.title ?? page.path}
        lead={
          <>
            {page.path} · {draft ? <Pill tone={draft.status === "in_review" ? "warn" : draft.status === "approved" ? "info" : undefined}>{PAGE_STATUS_LABEL[draft.status]}</Pill> : <Pill tone="ok">veröffentlicht</Pill>}{" "}
            {page.visibility === "hidden" && <Pill>verborgen</Pill>}
          </>
        }
        actions={
          <Link href={`/vorschau/${id}`} target="_blank" className="btn btn-ghost">
            Vorschau
          </Link>
        }
      />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          {!editable && <p className="hint mb-3">{draft ? "Dieser Stand ist eingereicht oder freigegeben und kann nicht mehr bearbeitet werden." : "Wählen Sie «Bearbeiten», um eine neue Version zu beginnen. Die Website ändert sich erst nach Freigabe und Veröffentlichung."}</p>}
          <BlockEditor pageId={id} initial={{ title: working?.title ?? "", seo: working?.seo ?? {}, blocks }} allowed={allowedBlocks(page.template)} media={media} editable={editable} />
        </div>
        <aside className="space-y-4">
          <Card title="Schritte">
            <StepForm id={id} steps={steps} withComment={draft?.status === "in_review" && can("website.publish")} />
            {draft?.status === "approved" && <p className="mt-2 text-sm text-ink-muted">Freigegeben – wird mit der nächsten Veröffentlichung live.</p>}
          </Card>
          <Card title="Versionen">
            {versions.map((v) => (
              <div key={v.id} className="border-t border-line py-2 text-sm first:border-t-0">
                <b>Version {v.number}</b> <Pill>{PAGE_STATUS_LABEL[v.status]}</Pill>
                <div className="text-xs text-ink-muted">
                  {formatLocal(v.updatedAt)}
                  {v.source === "migration" ? " · aus WordPress übernommen" : ""}
                  {v.changeNote ? ` · ${v.changeNote}` : ""}
                </div>
              </div>
            ))}
          </Card>
        </aside>
      </div>
    </>
  );
}
