import assert from "node:assert/strict";
import { db } from "../src/lib/db";
import { local } from "../src/lib/config";
import { seed } from "../src/lib/documents";
import { add, approve } from "../src/lib/items";
import { nearest } from "../src/lib/rag";
import { ticket } from "../src/lib/shared";

async function verify() {
  if (local) throw Error("Requires a hosted database");
  const a = crypto.randomUUID(),
    b = crypto.randomUUID();
  const first = db(a),
    second = db(b);
  const start = Date.now();
  try {
    await seed(a);
    console.log("Seed time", Date.now() - start, "ms");
    const rows = await first<{ embedding: string; doc: string }>(
      "select embedding::text,doc from chunks",
    );
    assert.equal(rows.length, 6);
    const vector = JSON.parse(rows[0].embedding);
    assert.equal(vector.length, 768);
    assert((await nearest(a, vector)).some((hit) => hit.doc === rows[0].doc));
    assert.equal((await nearest(b, vector)).length, 0);
    for (const kind of ["chat", "run", "ticket"] as const)
      await add(first, kind, "Synthetic isolation test", "Saved", {});
    const proposal = await add(first, "proposal", "Synthetic test", "Pending", {
      ticket: ticket.parse({
        title: "Access request",
        description: "Synthetic only",
        category: "Access",
        priority: "Normal",
      }),
    });
    assert.equal((await second("select * from items")).length, 0);
    assert.equal((await second("select * from chunks")).length, 0);
    await assert.rejects(approve(b, proposal.id, true), /already processed/);
    const results = await Promise.allSettled([
      approve(a, proposal.id, true),
      approve(a, proposal.id, true),
    ]);
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal(
      (await first("select id from items where kind='ticket'")).length,
      2,
    );
    console.log(
      "Hosted SQL isolation, vector retrieval and approval replay passed",
    );
  } finally {
    await first("delete from items where owner=$1", [a]);
    assert.equal((await first("select doc from chunks")).length, 0);
    console.log("Disposable records removed");
  }
}
verify()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error("Isolation check failed", e.code || e.name);
    process.exit(1);
  });
