import { afterAll, describe, expect, it } from "vitest";
import { connect } from "@solutioncontent/database";
import { SEED } from "@solutioncontent/database/seed-ids";
import { TEST_DB } from "@solutioncontent/database/testing";
import { getMedia, imageSize, listMedia, MemoryStorage, PermissionError, sniffMime, updateMediaMeta, uploadMedia } from "../src";

const { db, close } = connect(TEST_DB.appUrl, { max: 2 });
afterAll(() => close());
const anna = { userId: SEED.user.anna, organizationId: SEED.org.aarbergerhus };
const daniel = { userId: SEED.user.daniel, organizationId: SEED.org.aarbergerhus };
const eva = { userId: SEED.user.eva, organizationId: SEED.org.musterverein };

// 1×1-PNG
const PNG = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"));

describe("Medien", () => {
  it("erkennt Typ und Grösse am Inhalt", () => {
    expect(sniffMime(PNG)).toBe("image/png");
    expect(imageSize(PNG, "image/png")).toEqual({ width: 1, height: 1 });
    expect(sniffMime(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });

  it("lädt hoch, erkennt Dubletten, verlangt Rechte und trennt Organisationen", async () => {
    const storage = new MemoryStorage();
    const a = await uploadMedia(db, anna, storage, { filename: "Haus am See.png", data: PNG });
    expect(a.duplicateOf).toBeNull();
    const b = await uploadMedia(db, anna, storage, { filename: "kopie.png", data: PNG });
    expect(b.duplicateOf).toBe(a.id);
    const m = await getMedia(db, anna, a.id);
    expect(m?.storageKey).toMatch(/^org\/.+\/Haus-am-See\.png$/);
    expect(storage.files.size).toBe(2);
    expect((await listMedia(db, anna, "missing-alt")).length).toBe(2);
    await updateMediaMeta(db, anna, a.id, { title: "Haus", altText: "Das Aarbergerhus am Bielersee", tags: "haus, see", photographer: "", copyright: "© Beispiel", license: "", rightsExpireAt: "2027-12-31" });
    expect((await listMedia(db, anna, "missing-alt")).length).toBe(1);
    expect(await getMedia(db, eva, a.id)).toBeNull();
    await expect(uploadMedia(db, daniel, storage, { filename: "x.png", data: PNG })).rejects.toBeInstanceOf(PermissionError);
  });

  it("weist falsche Dateitypen ab", async () => {
    await expect(uploadMedia(db, anna, new MemoryStorage(), { filename: "boese.svg", data: new TextEncoder().encode("<svg/>") })).rejects.toThrow(/nicht erlaubt/);
  });
});
