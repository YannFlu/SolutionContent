import { CONTENT_TYPE_LABEL } from "@solutioncontent/core";
import { PageHead } from "@/components/Ui";
import { requireSession } from "@/lib/session";
import { NewContentForm } from "./NewContentForm";

export default async function NewContentPage() {
  await requireSession();
  const types = Object.entries(CONTENT_TYPE_LABEL).filter(([k]) => !["event", "website_page", "campaign", "social_post", "newsletter_item"].includes(k));
  return (
    <>
      <PageHead eyebrow="Content Studio" title="Neuer Inhalt" lead="Veranstaltungen erfassen Sie im Event Studio. Website-Seiten folgen mit dem Website Studio (Phase 2)." />
      <NewContentForm types={types} />
    </>
  );
}
