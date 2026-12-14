import { notFound } from "next/navigation";
import { appDb } from "@solutioncontent/database";
import { formatLocal, getMedia } from "@solutioncontent/core";
import { Card, PageHead } from "@/components/Ui";
import { requireSession } from "@/lib/session";
import { MetaForm } from "./MetaForm";

export default async function MediaDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ctx, can } = await requireSession();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const m = await getMedia(appDb(), ctx, id);
  if (!m) notFound();
  return (
    <>
      <PageHead eyebrow="Media Studio" title={m.title || m.filename} lead={`${m.filename} · ${(m.sizeBytes / 1024).toFixed(0)} KB${m.width ? ` · ${m.width}×${m.height} px` : ""} · hochgeladen ${formatLocal(m.createdAt)}`} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Card>
          {m.kind === "image" ? (
            <img src={`/medien/datei/${m.id}`} alt={m.altText} className="max-h-[60vh] w-full bg-surface-alt object-contain" />
          ) : (
            <a href={`/medien/datei/${m.id}`} className="btn btn-ghost">
              PDF öffnen
            </a>
          )}
        </Card>
        <Card title="Angaben">
          <MetaForm
            id={m.id}
            disabled={!can("media.edit")}
            v={{
              title: m.title,
              altText: m.altText,
              tags: m.tags.join(", "),
              photographer: m.photographer ?? "",
              copyright: m.copyright ?? "",
              license: m.license ?? "",
              rightsExpireAt: m.rightsExpireAt ? m.rightsExpireAt.toISOString().slice(0, 10) : "",
            }}
            isImage={m.kind === "image"}
          />
        </Card>
      </div>
    </>
  );
}
