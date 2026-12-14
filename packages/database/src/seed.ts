/**
 * Beispieldaten für Local/Development/Staging und Tests.
 * Personen sind fiktiv (.example). Kontaktdaten und Wissenseinträge des
 * Aarbergerhus stammen von der öffentlichen Website (Stand 14.12.2026).
 * Läuft mit der Admin-Verbindung und ist idempotent (on conflict do nothing).
 */
import { connect, type Database } from "./client";
import * as s from "./schema";
import { SEED, SEED_EMAIL } from "./seed-ids";

export async function loadSeed(adminUrl: string): Promise<void> {
  const { db, close } = connect(adminUrl, { max: 1 });
  try {
    await seed(db);
  } finally {
    await close();
  }
}

async function seed(db: Database): Promise<void> {
  const O = SEED.org;
  const U = SEED.user;

  await db
    .insert(s.organization)
    .values([
      { id: O.aarbergerhus, slug: "aarbergerhus", name: "Stiftung Aarbergerhus", legalName: "Stiftung Aarbergerhus" },
      { id: O.musterverein, slug: "musterverein", name: "Musterverein Seeland (Testorganisation)" },
    ])
    .onConflictDoNothing();

  await db
    .insert(s.workspace)
    .values([
      { organizationId: O.aarbergerhus, name: "Redaktion" },
      { organizationId: O.musterverein, name: "Redaktion" },
    ])
    .onConflictDoNothing();

  await db
    .insert(s.appUser)
    .values([
      { id: U.anna, email: SEED_EMAIL.anna, name: "Anna Muster" },
      { id: U.beat, email: SEED_EMAIL.beat, name: "Beat Beispiel" },
      { id: U.claudia, email: SEED_EMAIL.claudia, name: "Claudia Test" },
      { id: U.daniel, email: SEED_EMAIL.daniel, name: "Daniel Leser" },
      { id: U.eva, email: SEED_EMAIL.eva, name: "Eva Verein" },
      { id: U.fritz, email: SEED_EMAIL.fritz, name: "Fritz Alt", status: "deactivated" },
    ])
    .onConflictDoNothing();

  const members: { user: string; org: string; roles: s.RoleKey[] }[] = [
    { user: U.anna, org: O.aarbergerhus, roles: ["editor"] },
    { user: U.beat, org: O.aarbergerhus, roles: ["editor", "publisher"] },
    { user: U.claudia, org: O.aarbergerhus, roles: ["administrator", "publisher"] },
    { user: U.daniel, org: O.aarbergerhus, roles: ["viewer"] },
    { user: U.eva, org: O.musterverein, roles: ["editor", "publisher", "administrator"] },
    { user: U.fritz, org: O.aarbergerhus, roles: ["editor"] },
  ];
  for (const m of members) {
    const [row] = await db
      .insert(s.membership)
      .values({ userId: m.user, organizationId: m.org })
      .onConflictDoUpdate({ target: [s.membership.userId, s.membership.organizationId], set: { status: "active" } })
      .returning({ id: s.membership.id });
    if (!row) continue;
    await db
      .insert(s.membershipRole)
      .values(m.roles.map((role) => ({ membershipId: row.id, organizationId: m.org, role })))
      .onConflictDoNothing();
  }

  await db
    .insert(s.brandProfile)
    .values([
      {
        organizationId: O.aarbergerhus,
        designPackage: "aarbergerhus",
        toneOfVoice: "Herzlich, kultiviert und einladend. Sachlich bei Fakten. Leserinnen und Leser werden gesiezt. Schweizer Hochdeutsch (ss statt ß).",
        doList: ["Das klingende Haus am Bielersee", "Musik, Kultur und Begegnung", "konkrete Angaben zu Datum, Zeit und Ort"],
        dontList: ["Superlative ohne Beleg", "Anglizismen, wo es ein deutsches Wort gibt", "erfundene Preise oder Daten"],
        defaultHashtags: ["aarbergerhus", "ligerz", "bielersee"],
        contact: {
          address: "Hauptstrasse 19",
          postalCode: "2514",
          city: "Ligerz",
          phone: "032 315 75 20",
          email: "info@aarbergerhus.ch",
          website: "https://www.aarbergerhus.ch",
        },
      },
      { organizationId: O.musterverein, designPackage: "starter", toneOfVoice: "Freundlich und knapp.", contact: { email: "info@musterverein.example" } },
    ])
    .onConflictDoNothing();

  await db
    .insert(s.contentItem)
    .values([
      {
        id: SEED.content.award,
        organizationId: O.aarbergerhus,
        type: "news",
        title: "Aarbergerhus Ligerz gehört zu den schönsten Tagungslocations der Schweiz",
        workingBody:
          "Das Aarbergerhus Ligerz wurde beim Swiss Location Award 2025 mit 8.4 von 10 Punkten ausgezeichnet und erhielt das Gütesiegel «Ausgezeichnet».",
        ownerId: U.anna,
        createdBy: U.anna,
        status: "draft",
      },
      {
        id: SEED.content.tagung,
        organizationId: O.aarbergerhus,
        type: "offer",
        title: "Tagungen und Seminare",
        workingBody:
          "Mit seinen jahrhundertealten Räumen, teils prachtvoll getäfert und mit Cheminée und Kachelofen ausgestattet, ist das Aarbergerhus ein stimmungsvoller Rahmen für Sitzungen, Tagungen und Konferenzen, Workshops und Retreats.",
        ownerId: U.beat,
        createdBy: U.beat,
        status: "draft",
      },
      {
        id: SEED.content.vereinNews,
        organizationId: O.musterverein,
        type: "news",
        title: "Generalversammlung des Musterverein (Test)",
        workingBody: "Nur für Tests der Organisationstrennung.",
        ownerId: U.eva,
        createdBy: U.eva,
      },
    ])
    .onConflictDoNothing();

  const day = (iso: string) => new Date(iso);
  await db
    .insert(s.event)
    .values([
      {
        id: SEED.event.ostwind,
        organizationId: O.aarbergerhus,
        slug: "konzert-ensemble-ostwind",
        title: "Konzert Ensemble Ostwind",
        eventType: "Konzert",
        shortDescription: "Bläserquintett mit Werken von Mozart, Reicha und Ibert (Beispieldaten).",
        startsAt: day("2027-01-15T18:30:00Z"),
        endsAt: day("2027-01-15T20:00:00Z"),
        venue: "Aarbergerhus Ligerz",
        status: "draft",
        createdBy: U.anna,
      },
      {
        id: SEED.event.singwoche,
        organizationId: O.aarbergerhus,
        slug: "singwoche-oeffentliche-probe-2027",
        title: "Singwoche – öffentliche Probe",
        eventType: "Öffentliche Probe",
        startsAt: day("2027-07-11T15:00:00Z"),
        venue: "Aarbergerhus Ligerz",
        status: "approved",
        createdBy: U.beat,
      },
      {
        id: SEED.event.jazzTour,
        organizationId: O.aarbergerhus,
        slug: "jugend-jazz-orchester-tour-2026",
        title: "Jugend Jazz Orchester Tour 2026",
        eventType: "Konzert",
        startsAt: day("2026-02-13T18:30:00Z"),
        venue: "Aarbergerhus Ligerz",
        status: "completed",
        createdBy: U.beat,
      },
    ])
    .onConflictDoNothing();

  await db
    .insert(s.website)
    .values([
      { id: SEED.website.aarbergerhus, organizationId: O.aarbergerhus, name: "Aarbergerhus Ligerz", baseUrl: "https://www.aarbergerhus.ch", designPackage: "aarbergerhus" },
      { id: SEED.website.musterverein, organizationId: O.musterverein, name: "Musterverein", baseUrl: "https://www.musterverein.example", designPackage: "starter" },
    ])
    .onConflictDoNothing();

  const existing = await db.select({ id: s.knowledgeEntry.id }).from(s.knowledgeEntry).limit(1);
  if (existing.length > 0) return;
  await db
    .insert(s.knowledgeEntry)
    .values([
      {
        organizationId: O.aarbergerhus,
        area: "raeume",
        title: "Räume für Seminare",
        body: "Plenarraum im Parterre (80 m²) für bis zu 15 Personen in U-Form oder 25 Personen mit Seminarbestuhlung; drei Räume im ersten Stock (je 30 bis 35 m²); kleiner Arbeitsraum (24 m²) mit Kopiergerät; Essraum, ausserhalb der Essenszeiten als Gruppenraum nutzbar.",
        sourceNote: "aarbergerhus.ch/angebot, 14.12.2026",
        status: "approved",
      },
      {
        organizationId: O.aarbergerhus,
        area: "uebernachten",
        title: "Übernachten im Louis-Haus",
        body: "Im Louis-Haus, wenige Minuten vom Aarbergerhus, stehen 13 Zimmer für bis zu 40 Personen zur Verfügung. Toiletten und Duschen befinden sich auf den Etagen. Aufenthaltsraum «Boucherie».",
        sourceNote: "aarbergerhus.ch/angebot, 14.12.2026",
        status: "approved",
      },
      {
        organizationId: O.aarbergerhus,
        area: "kulinarik",
        title: "Verpflegung",
        body: "Frühstück, Halb- oder Vollpension; der Essraum bietet Platz für rund 40 Personen; Weinproben bei einem Ligerzer Winzer auf Anfrage.",
        sourceNote: "aarbergerhus.ch/angebot, 14.12.2026",
        status: "approved",
      },
      {
        organizationId: O.aarbergerhus,
        area: "preise",
        title: "Preisliste 2026",
        body: "Die Preise stehen in der Preisliste 2026 (PDF). Sie umfassen die exklusive Nutzung sämtlicher Räume und Infrastruktur, Verpflegung und Unterkunft. Preise unterscheiden sich nach Benutzergruppe.",
        sourceNote: "aarbergerhus.ch/angebot, Preisliste_2026-1.pdf",
        validUntil: day("2026-12-31T22:59:59Z"),
        status: "approved",
      },
    ])
    .onConflictDoNothing();
}
