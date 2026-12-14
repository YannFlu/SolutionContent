/**
 * Integrationstests gegen PostgreSQL mit der App-Rolle (RLS aktiv).
 * Die Datenbank wird pro Datei frisch migriert und mit Seeds geladen.
 */
import { afterAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { MockProvider } from "@solutioncontent/ai";
import { connect, schema, withOrganization } from "@solutioncontent/database";
import { SEED, SEED_EMAIL } from "@solutioncontent/database/seed-ids";
import { TEST_DB } from "@solutioncontent/database/testing";
import {
  aiUsageThisMonth,
  assist,
  auditEntries,
  checkLogin,
  completePastEvents,
  createContent,
  createEvent,
  createVersion,
  decideContent,
  getContent,
  inviteMember,
  listContent,
  listMembers,
  loadWorkspace,
  PermissionError,
  restoreVersion,
  saveWorkingCopy,
  setMemberActive,
  submitContent,
  upcomingEvents,
} from "../src";

const { db, close } = connect(TEST_DB.appUrl, { max: 3 });
afterAll(() => close());

const O = SEED.org;
const U = SEED.user;
const anna = { userId: U.anna, organizationId: O.aarbergerhus };
const beat = { userId: U.beat, organizationId: O.aarbergerhus };
const claudia = { userId: U.claudia, organizationId: O.aarbergerhus };
const daniel = { userId: U.daniel, organizationId: O.aarbergerhus };
const eva = { userId: U.eva, organizationId: O.musterverein };

describe("Organisationstrennung (RLS)", () => {
  it("ohne Kontext ist nichts sichtbar", async () => {
    const rows = await db.select().from(schema.contentItem);
    expect(rows).toHaveLength(0);
  });

  it("jede Organisation sieht nur ihre Inhalte", async () => {
    const a = await listContent(db, anna);
    const e = await listContent(db, eva);
    expect(a.map((r) => r.id)).toContain(SEED.content.award);
    expect(a.map((r) => r.id)).not.toContain(SEED.content.vereinNews);
    expect(e.map((r) => r.id)).toEqual([SEED.content.vereinNews]);
  });

  it("eine fremde Organisation im Kontext zeigt nichts (keine Mitgliedschaft)", async () => {
    const rows = await withOrganization(db, { userId: U.anna, organizationId: O.musterverein }, (tx) => tx.select().from(schema.contentItem));
    expect(rows).toHaveLength(0);
  });

  it("Schreiben in eine fremde Organisation scheitert an der Datenbank", async () => {
    await expect(
      withOrganization(db, anna, (tx) => tx.insert(schema.contentItem).values({ organizationId: O.musterverein, type: "news", title: "Einbruch" })),
    ).rejects.toThrow();
  });

  it("deaktivierte Personen sehen nichts und können sich nicht anmelden", async () => {
    const rows = await withOrganization(db, { userId: U.fritz, organizationId: O.aarbergerhus }, (tx) => tx.select().from(schema.contentItem));
    expect(rows).toHaveLength(0);
    expect(await checkLogin(db, { email: SEED_EMAIL.fritz, entraOid: null })).toEqual({ ok: false, reason: "inactive" });
  });

  it("Viewer kann auch direkt in der Datenbank nicht schreiben", async () => {
    await expect(
      withOrganization(db, daniel, (tx) => tx.insert(schema.contentItem).values({ organizationId: O.aarbergerhus, type: "news", title: "x" })),
    ).rejects.toThrow();
  });
});

describe("Anmeldung und Arbeitsbereich", () => {
  it("lässt eingeladene Personen zu und kennt ihre Rollen", async () => {
    const r = await checkLogin(db, { email: SEED_EMAIL.beat.toUpperCase(), entraOid: null });
    expect(r).toMatchObject({ ok: true, userId: U.beat });
    const ws = await loadWorkspace(db, U.beat);
    expect(ws?.organization.slug).toBe("aarbergerhus");
    expect(ws?.roles.sort()).toEqual(["editor", "publisher"]);
    expect(await checkLogin(db, { email: "unbekannt@example.com", entraOid: null })).toEqual({ ok: false, reason: "unknown" });
  });
});

describe("Content-Workflow", () => {
  it("Entwurf → Version → Einreichen → Freigabe, mit Audit", async () => {
    const id = await createContent(db, anna, { type: "news", title: "Winterkonzert", body: "Erster Text" });
    await saveWorkingCopy(db, anna, id, { title: "Winterkonzert", body: "Zweiter Text", summary: "" });
    expect(await createVersion(db, anna, id, { changeNote: "erste Fassung" })).toBe(1);

    // Platzhalter verhindern das Einreichen
    await saveWorkingCopy(db, anna, id, { title: "Winterkonzert", body: "Eintritt [[FEHLT: Eintrittspreis]]", summary: "" });
    await expect(submitContent(db, anna, id)).rejects.toThrow(/fehlen noch Angaben/);

    await saveWorkingCopy(db, anna, id, { title: "Winterkonzert", body: "Eintritt frei, Kollekte.", summary: "" });
    await submitContent(db, anna, id);

    // Editor darf nicht freigeben
    await expect(decideContent(db, anna, id, "approve")).rejects.toBeInstanceOf(PermissionError);
    // Zurückweisen braucht eine Begründung
    await expect(decideContent(db, beat, id, "reject")).rejects.toThrow(/begründen/);
    await decideContent(db, beat, id, "approve");

    const c = await getContent(db, anna, id);
    expect(c?.item.status).toBe("approved");
    expect(c?.versions.map((v) => v.number)).toEqual([2, 1]);
    expect(c?.approvals[0]?.decision).toBe("approved");

    // Freigegeben → nicht direkt bearbeitbar
    await expect(saveWorkingCopy(db, anna, id, { title: "x", body: "y", summary: "" })).rejects.toThrow(/Nur Entwürfe/);

    const log = await auditEntries(db, claudia);
    expect(log.map((l) => l.action)).toEqual(expect.arrayContaining(["content.create", "content.submit", "content.approve", "access.denied"]));
  });

  it("Version wiederherstellen erzeugt eine neue Version", async () => {
    const id = await createContent(db, anna, { type: "info", title: "Öffnungszeiten", body: "Montag bis Freitag" });
    await createVersion(db, anna, id);
    await saveWorkingCopy(db, anna, id, { title: "Öffnungszeiten", body: "Täglich", summary: "" });
    await createVersion(db, anna, id);
    await restoreVersion(db, anna, id, 1);
    const c = await getContent(db, anna, id);
    expect(c?.item.workingBody).toBe("Montag bis Freitag");
    expect(c?.versions[0]?.changeNote).toBe("Wiederhergestellt aus Version 1");
  });

  it("Vier-Augen-Prinzip, wenn eingeschaltet", async () => {
    const admin = connect(TEST_DB.adminUrl, { max: 1 });
    await admin.db.update(schema.organization).set({ requireFourEyes: true }).where(sql`id = ${O.aarbergerhus}`);
    const id = await createContent(db, beat, { type: "news", title: "Eigener Beitrag", body: "Text" });
    await submitContent(db, beat, id);
    await expect(decideContent(db, beat, id, "approve")).rejects.toThrow(/Vier-Augen/);
    await decideContent(db, claudia, id, "approve");
    await admin.db.update(schema.organization).set({ requireFourEyes: false }).where(sql`id = ${O.aarbergerhus}`);
    await admin.close();
  });

  it("Versionen und Audit Log sind unveränderlich", async () => {
    const admin = connect(TEST_DB.adminUrl, { max: 1 });
    await expect(admin.db.execute(sql`update content_version set body = 'x'`)).rejects.toThrow();
    await expect(admin.db.execute(sql`delete from audit_log`)).rejects.toThrow();
    await expect(admin.db.execute(sql`truncate audit_log`)).rejects.toThrow();
    await admin.close();
  });

  it("Audit Log lesen nur Administratoren", async () => {
    await expect(auditEntries(db, anna)).rejects.toBeInstanceOf(PermissionError);
  });
});

describe("Veranstaltungen", () => {
  it("erfasst mit Ortszeit und zeigt in der Agenda", async () => {
    const id = await createEvent(db, anna, { title: "Klavierrezital", eventType: "Konzert", startsLocal: "2027-03-05T19:30", venue: "Aarbergerhus Ligerz", priceAmount: "30" });
    const list = await upcomingEvents(db, anna, new Date("2027-01-01T00:00:00Z"));
    const e = list.find((x) => x.id === id);
    expect(e?.startsAt.toISOString()).toBe("2027-03-05T18:30:00.000Z");
    expect(e?.slug).toBe("klavierrezital-2027");
    expect(e?.priceAmount).toBe("30.00");
  });

  it("prüft Eingaben", async () => {
    await expect(createEvent(db, anna, { title: "", eventType: "Konzert", startsLocal: "2027-03-05T19:30" })).rejects.toThrow();
    await expect(createEvent(db, anna, { title: "X", eventType: "Konzert", startsLocal: "2027-03-05T19:30", ticketUrl: "http://unsicher.example" })).rejects.toThrow();
  });

  it("setzt vergangene freigegebene Veranstaltungen auf «Durchgeführt»", async () => {
    const n = await completePastEvents(db, anna, new Date("2027-08-01T00:00:00Z"));
    expect(n).toBeGreaterThanOrEqual(1); // Singwoche 11.07.2027
  });
});

describe("KI-Assistent", () => {
  it("liefert Vorschläge, protokolliert und speichert keinen Inhalt", async () => {
    const before = await listContent(db, anna);
    const r = await assist(db, anna, new MockProvider(), "content.generate", { keywords: "Winterkonzert, Bläserquintett", contentType: "news" });
    expect(r.missingFacts).toContain("Datum und Ort");
    expect(r.executionId).toMatch(/[0-9a-f-]{36}/);
    expect((await listContent(db, anna)).length).toBe(before.length);
    const usage = await aiUsageThisMonth(db, anna);
    expect(usage.count).toBeGreaterThanOrEqual(1);
  });

  it("Viewer darf die KI nicht nutzen", async () => {
    await expect(assist(db, daniel, new MockProvider(), "content.summarize", { text: "abc" })).rejects.toBeInstanceOf(PermissionError);
  });

  it("ohne Anbieter: verständlicher Fehler, Arbeit geht ohne KI weiter", async () => {
    await expect(assist(db, anna, null, "content.summarize", { text: "abc" })).rejects.toThrow(/nicht verfügbar/);
  });
});

describe("Benutzerverwaltung", () => {
  it("Admin lädt ein, Personen sind organisationsübergreifend", async () => {
    await inviteMember(db, claudia, { name: "Gina Neu", email: "gina.neu@aarbergerhus.example", roles: ["editor"] });
    // Eva (Musterverein) existiert schon – nur Mitgliedschaft wird angelegt
    await inviteMember(db, claudia, { name: "Eva Verein", email: SEED_EMAIL.eva, roles: ["viewer"] });
    const members = await listMembers(db, claudia);
    expect(members.find((m) => m.email === "gina.neu@aarbergerhus.example")?.roles).toEqual(["editor"]);
    expect(members.find((m) => m.email === SEED_EMAIL.eva)?.roles).toEqual(["viewer"]);
    // Eva sieht beim Musterverein weiterhin nur ihre Organisation
    expect((await listContent(db, eva)).map((c) => c.id)).toEqual([SEED.content.vereinNews]);
  });

  it("Editor darf nicht einladen; niemand deaktiviert sich selbst", async () => {
    await expect(inviteMember(db, anna, { name: "X", email: "x@aarbergerhus.example", roles: ["editor"] })).rejects.toBeInstanceOf(PermissionError);
    const me = (await listMembers(db, claudia)).find((m) => m.userId === U.claudia);
    await expect(setMemberActive(db, claudia, me!.membershipId, false)).rejects.toThrow(/selbst/);
  });
});
