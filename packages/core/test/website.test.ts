import { afterAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { connect, withOrganization } from "@solutioncontent/database";
import { SEED } from "@solutioncontent/database/seed-ids";
import { TEST_DB } from "@solutioncontent/database/testing";
import { snapshotKeys, type SiteSnapshot } from "@solutioncontent/design";
import { createPage, decidePage, getPage, listPages, MemoryStorage, PermissionError, requestPublish, requestRollback, runDueJobs, saveDraft, startDraft, submitPage } from "../src";

const { db, close } = connect(TEST_DB.appUrl, { max: 3 });
afterAll(() => close());
const O = SEED.org;
const U = SEED.user;
const anna = { userId: U.anna, organizationId: O.aarbergerhus };
const beat = { userId: U.beat, organizationId: O.aarbergerhus };
const daniel = { userId: U.daniel, organizationId: O.aarbergerhus };
const eva = { userId: U.eva, organizationId: O.musterverein };
const storage = new MemoryStorage();
const read = async (key: string) => JSON.parse(new TextDecoder().decode((await storage.get(key))!));

describe("Website Studio", () => {
  let pageId = "";

  it("legt eine Seite an und prüft Blöcke gegen Schema und Vorlage (Design Lock)", async () => {
    pageId = await createPage(db, anna, { path: "/angebot/", title: "Angebot", template: "long-page" });
    await expect(createPage(db, anna, { path: "angebot", title: "x", template: "long-page" })).rejects.toThrow(/Adresse/);
    await expect(saveDraft(db, anna, pageId, { title: "Angebot", seo: {}, blocks: [{ type: "splash", content: {} }] })).rejects.toThrow(/nicht erlaubt/);
    await expect(saveDraft(db, anna, pageId, { title: "Angebot", seo: {}, blocks: [{ type: "text", content: { background: "pink" } }] })).rejects.toThrow(/Eingaben/);
    await saveDraft(db, anna, pageId, {
      title: "Angebot",
      seo: { description: "Kultur, Tagungen, Kulinarik und Übernachten am Bielersee." },
      blocks: [
        { type: "text", content: { title: "Kultur", body: "Räume für Chöre.", background: "grey", anchor: "kultur", fontSize: "99px" } },
        { type: "accordion", content: { title: "Unsere Räume", items: [{ title: "Pro Patria", body: "Saal" }] } },
      ],
    });
    const p = await getPage(db, anna, pageId);
    expect(p?.blocks).toHaveLength(2);
    expect(p?.blocks[0]?.content).not.toHaveProperty("fontSize");
  });

  it("Editor reicht ein, Publisher gibt frei; eingereichte Blöcke sind gesperrt", async () => {
    await submitPage(db, anna, pageId);
    await expect(saveDraft(db, anna, pageId, { title: "x", seo: {}, blocks: [] })).rejects.toThrow(/eingereicht/);
    // Auch direkt in der Datenbank nicht änderbar
    await expect(withOrganization(db, anna, (tx) => tx.execute(sql`delete from page_block where page_version_id in (select draft_version_id from website_page where id = ${pageId})`))).rejects.toThrow();
    await expect(decidePage(db, anna, pageId, "approve")).rejects.toBeInstanceOf(PermissionError);
    await decidePage(db, beat, pageId, "approve");
  });

  it("nur Publisher können veröffentlichen; der Worker baut den Snapshot ohne Entwürfe", async () => {
    await expect(requestPublish(db, anna)).rejects.toBeInstanceOf(PermissionError);
    await expect(requestPublish(db, daniel)).rejects.toBeInstanceOf(PermissionError);
    // Eine zweite Seite bleibt Entwurf und darf nicht öffentlich werden
    await createPage(db, anna, { path: "/geheim/", title: "Entwurf", template: "long-page" });
    await requestPublish(db, beat, { note: "erster Stand" });
    const r = await runDueJobs(db, { storage });
    expect(r).toEqual({ done: 1, failed: 0 });
    const keys = snapshotKeys(O.aarbergerhus);
    const pointer = await read(keys.current);
    expect(pointer.release).toBe(1);
    const snap: SiteSnapshot = await read(pointer.key);
    expect(snap.pages.map((p) => p.path)).toEqual(["/angebot/"]);
    expect(snap.site.contact.phone).toBe("032 315 75 20");
    expect(snap.pages[0]?.seo.description).toMatch(/Bielersee/);
    const pages = await listPages(db, anna);
    expect(pages.find((p) => p.path === "/angebot/")?.published?.status).toBe("published");
  });

  it("neue Bearbeitung ändert die Website erst nach erneuter Veröffentlichung; Rollback setzt den alten Stand", async () => {
    await startDraft(db, anna, pageId);
    await saveDraft(db, anna, pageId, { title: "Angebot 2027", seo: {}, blocks: [{ type: "text", content: { title: "Neu", body: "Preise 2027" } }] });
    await submitPage(db, anna, pageId);
    await decidePage(db, beat, pageId, "approve");
    await requestPublish(db, beat);
    await runDueJobs(db, { storage });
    const keys = snapshotKeys(O.aarbergerhus);
    expect((await read(keys.current)).release).toBe(2);
    expect(((await read((await read(keys.current)).key)) as SiteSnapshot).pages[0]?.title).toBe("Angebot 2027");
    await requestRollback(db, beat, 1);
    await runDueJobs(db, { storage });
    expect((await read(keys.current)).release).toBe(1);
  });

  it("geplante Veröffentlichung wartet bis zum Zeitpunkt", async () => {
    await requestPublish(db, beat, { atLocal: "2030-06-01T08:00" });
    expect(await runDueJobs(db, { storage })).toEqual({ done: 0, failed: 0 });
  });

  it("andere Organisationen sehen keine Seiten", async () => {
    expect(await listPages(db, eva)).toEqual([]);
    expect(await getPage(db, eva, pageId)).toBeNull();
  });
});
