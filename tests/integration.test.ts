import { test, expect } from "vitest";
import { db, count, lease } from "../src/lib/db";
import { add, approve, get } from "../src/lib/items";
import { nearest } from "../src/lib/rag";
import { model, local } from "../src/lib/config";
import { registry } from "../src/lib/tools";
import { seed } from "../src/lib/documents";
import { serve, explore } from "../src/lib/mcp";
import { vi } from "vitest";
const a = crypto.randomUUID(),
  b = crypto.randomUUID(),
  q = db(a);
test("RLS protects all records and pgvector across two independent owners", async () => {
  expect(local).toBe(true);
  await seed(a);
  const [doc] = await q<{ id: string }>(
    "select id from items where kind='document' limit 1",
  );
  const v = [1, ...Array(767).fill(0)];
  await q("update items set state='Indexed' where id=$1", [doc.id]);
  await q(
    "insert into chunks(doc,seq,page,model,embedding,body) values($1,0,1,$2,$3,$4)",
    [doc.id, model, JSON.stringify(v), "tenant A"],
  );
  for (const kind of ["chat", "ticket", "run"] as const)
    await add(q, kind, "private", "Open", {});
  expect((await nearest(a, v))[0].body).toBe("tenant A");
  expect(await nearest(b, v)).toHaveLength(0);
  expect(await db(b)("select * from chunks")).toHaveLength(0);
  expect(await db(b)("select * from items")).toHaveLength(0);
  await expect(get(b, doc.id, "document")).rejects.toThrow();
  await expect(
    db(b)(
      "insert into items(owner,kind,title,state) values($1,'ticket','spoof','Open')",
      [a],
    ),
  ).rejects.toThrow();
  await q("update chunks set model=$1", ["obsolete"]);
  expect(await nearest(a, v)).toHaveLength(0);
}, 30000);
test("validated tool, unauthorized approval and replay", async () => {
  const out = await registry.prepareSupportTicket.execute(
    { id: a, demo: true, email: "test", signal: AbortSignal.timeout(10000) },
    {
      title: "VPN issue",
      description: "Cannot connect",
      priority: "Normal",
      category: "Access",
    },
  );
  const { proposal } = out.result as { proposal: string };
  await expect(approve(b, proposal, true)).rejects.toThrow();
  const results = await Promise.allSettled([
    approve(a, proposal, true),
    approve(a, proposal, true),
  ]);
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
});
test("atomic quota and lease", async () => {
  await count(a, 1);
  await expect(count(a, 1)).rejects.toThrow(/limit/);
  const release = await lease(a);
  await expect(lease(a)).rejects.toThrow(/running/);
  await release();
});
test("MCP SDK HTTP discovery and execution", async () => {
  vi.stubGlobal("fetch", (u: RequestInfo | URL, i?: RequestInit) =>
    serve(new Request(u, i)),
  );
  try {
    const result = await explore("getCompanyDepartments");
    expect(result.tools).toHaveLength(3);
    expect(result.result).toContain("Engineering");
  } finally {
    vi.unstubAllGlobals();
  }
});

test("confirmed team members require approval and can only read shared material", async () => {
  const { PGlite } = await import("@electric-sql/pglite");
  const { vector } = await import("@electric-sql/pglite-pgvector");
  const { readFile } = await import("node:fs/promises");
  const p = new PGlite({ extensions: { vector } });
  try {
    for (const file of ["001_hub", "003_team"]) {
      if (file === "003_team")
        await p.exec(
          "create schema auth; create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz); insert into auth.users values('" +
            a +
            "','owner@example.org',now())",
        );
      await p.exec(
        await readFile("supabase/migrations/" + file + ".sql", "utf8"),
      );
    }
    await p.exec(`update hub.members set role='admin' where id='${a}';
 insert into auth.users values('${b}','staff@example.org',null);
 update auth.users set email_confirmed_at=now() where id='${b}';
 set role hub_runtime; set search_path=hub,extensions,public; set hub.actor='${a}';
 insert into items(kind,title,state,data) values ('document','Policy','Indexed','{"published":true}'),('document','Draft','Indexed','{}'),('chat','private','Open','{}');
 insert into chunks(doc,seq,page,body,model,embedding) select id,0,1,title,'test',array_fill(1::real,array[768])::vector from items where kind='document';`);
    const visible = async () =>
      (await p.query("select body from chunks join items on doc=id")).rows;
    await p.exec(`set hub.actor='${b}'`);
    expect(await visible()).toEqual([]);
    expect(
      (await p.query("update members set role='admin' returning id")).rows,
    ).toEqual([]);
    await p.exec(
      `set hub.actor='${a}';update members set role='employee' where id='${b}';set hub.actor='${b}'`,
    );
    expect(await visible()).toEqual([{ body: "Policy" }]);
    expect((await p.query("select title from items")).rows).toEqual([
      { title: "Policy" },
    ]);
    expect((await p.query("delete from items returning id")).rows).toEqual([]);
    await p.exec(
      `set hub.actor='${a}';update members set role='blocked' where id='${b}';set hub.actor='${b}'`,
    );
    expect(await visible()).toEqual([]);
  } finally {
    await p.close();
  }
}, 60000);
