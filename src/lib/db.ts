import { Pool } from "pg";
import { readFile } from "node:fs/promises";
import type { PGlite } from "@electric-sql/pglite";
import { local, Problem } from "./config";
async function memory() {
  const { PGlite } = await import("@electric-sql/pglite");
  const { vector } = await import("@electric-sql/pglite-pgvector");
  const db = new PGlite({ extensions: { vector } });
  await db.exec(
    await readFile(process.cwd() + "/supabase/migrations/001_hub.sql", "utf8"),
  );
  return db;
}
const cache = globalThis as typeof globalThis & {
  hubDB?: Promise<PGlite>;
  hubPool?: Pool;
};
type Rows = { rows: unknown[] };
export type Query = <R = Record<string, unknown>>(
  sql: string,
  args?: unknown[],
) => Promise<R[]>;
export async function tx<T>(owner: string, work: (q: Query) => Promise<T>) {
  async function run(query: (s: string, p?: unknown[]) => Promise<Rows>) {
    const q: Query = async <R>(s: string, p?: unknown[]) =>
      (await query(s, p)).rows as R[];
    if (local) await q("set local role hub_runtime");
    else if (!(await q("select 1 where current_user='hub_runtime'")).length)
      throw new Problem("Use the restricted database role.");
    await q("set local search_path=hub,extensions,public");
    await q("select set_config('hub.actor',$1,true)", [owner]);
    return work(q);
  }
  if (local)
    return (await (cache.hubDB ??= memory())).transaction((t) =>
      run((s, p) => t.query(s, p)),
    );
  if (!process.env.DATABASE_URL)
    throw new Problem("Database configuration required.");
  const raw = process.env.DATABASE_URL.trim()
    .replace(/^DATABASE_URL\s*=\s*/, "")
    .replace(/^(['"])(.*)\1$/, "$2");
  const connection = new URL(raw);
  if (!["postgres:", "postgresql:"].includes(connection.protocol))
    throw new Problem("Invalid database URL.", 503);
  if (connection.hostname.endsWith(".pooler.supabase.com")) {
    connection.searchParams.set("sslmode", "verify-full");
    connection.searchParams.set(
      "sslrootcert",
      process.cwd() + "/supabase/prod-ca-2021.crt",
    );
  }
  const pool = (cache.hubPool ??= new Pool({
    connectionString: connection.href,
    max: 3,
    connectionTimeoutMillis: 6000,
  }));
  const client = await pool.connect();
  try {
    await client.query("begin");
    const result = await run((s, p) => client.query(s, p));
    await client.query("commit");
    return result;
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
  }
}
export function db(owner: string): Query {
  return (s, p) => tx(owner, (q) => q(s, p));
}
export async function count(key: string, max: number, seconds = 86400, n = 1) {
  if (n > max) throw new Problem("Usage limit reached.", 429);
  const rows = await db("")(
    `insert into usage as u values($1,$2,now()+$3*interval '1 second') on conflict(key) do update set n=case when u.expires<=now() then excluded.n else u.n+excluded.n end, expires=case when u.expires<=now() then excluded.expires else u.expires end where u.expires<=now() or u.n+excluded.n<=$4 returning n`,
    [key, n, seconds, max],
  );
  if (!rows.length)
    throw new Problem("Usage limit reached. Try again later.", 429);
}
export async function lease(owner: string) {
  const id = await tx(owner, async (q) => {
    await q("select pg_advisory_xact_lock(27190)");
    const [row] = await q<{ id: string }>(
      "insert into leases(owner) select actor() where (select count(*) from leases where expires>now())<4 and not exists(select from leases where owner=actor() and expires>now()) returning id",
    );
    if (!row)
      throw new Problem("Another task is running. Try again shortly.", 429);
    return row.id;
  });
  return () => db(owner)("delete from leases where id=$1", [id]);
}
