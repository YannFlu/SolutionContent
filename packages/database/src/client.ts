import { sql } from "drizzle-orm";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

export interface Connection {
  db: Database;
  close: () => Promise<void>;
}

/**
 * Baut eine Verbindung. Die App verwendet `DATABASE_URL` (Rolle
 * `solutioncontent_app`, unterliegt Row Level Security). Nur Migrationen und
 * Seeds verwenden `DATABASE_URL_ADMIN`.
 */
export function connect(url: string, options: { max?: number } = {}): Connection {
  if (!url) throw new Error("Datenbank-URL fehlt (DATABASE_URL).");
  const client = postgres(url, { max: options.max ?? 10, onnotice: () => {} });
  return { db: drizzle(client, { schema }), close: () => client.end() };
}

let appConnection: Connection | undefined;

/** Gemeinsame Verbindung der Applikation (Rolle `solutioncontent_app`). */
export function appDb(): Database {
  appConnection ??= connect(process.env.DATABASE_URL ?? "");
  return appConnection.db;
}

export async function databaseReachable(db: Database): Promise<boolean> {
  try {
    await db.execute(sql`select 1`);
    return true;
  } catch {
    return false;
  }
}
