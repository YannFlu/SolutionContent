/** Jede Tabelle im Schema public muss Row Level Security aktiv haben (ausser Systemtabellen). */
import { afterAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { connect } from "../src/client";
import { TEST_DB } from "../src/testing";

const { db, close } = connect(TEST_DB.adminUrl, { max: 1 });
afterAll(() => close());

describe("Row Level Security", () => {
  it("ist auf allen Tabellen aktiv", async () => {
    const rows = await db.execute<{ relname: string; relrowsecurity: boolean }>(
      sql`select c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r'`,
    );
    const without = rows.filter((r) => !r.relrowsecurity).map((r) => r.relname);
    expect(without).toEqual([]);
  });

  it("die App-Rolle umgeht RLS nicht", async () => {
    const [r] = await db.execute<{ rolbypassrls: boolean }>(sql`select rolbypassrls from pg_roles where rolname = 'solutioncontent_app'`);
    expect(r?.rolbypassrls).toBe(false);
  });
});
