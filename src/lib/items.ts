import { db, tx, type Query } from "./db";
import { requireRow, Problem } from "./config";
import type { Item, Data, Ticket } from "./shared";
export async function get(owner: string, id: string, kind: Item["kind"]) {
  return requireRow(
    (
      await db(owner)<Item>("select * from items where id=$1 and kind=$2", [
        id,
        kind,
      ])
    )[0],
  );
}
export async function add(
  q: Query,
  kind: Item["kind"],
  title: string,
  state: string,
  data: Data,
) {
  return requireRow(
    (
      await q<Item>(
        "insert into items(kind,title,state,data) values($1,$2,$3,$4) returning *",
        [kind, title, state, JSON.stringify(data)],
      )
    )[0],
  );
}
export async function update(q: Query, id: string, state: string, data: Data) {
  return requireRow(
    (
      await q<Item>(
        "update items set state=$2,data=data||$3::jsonb,updated=now() where id=$1 returning *",
        [id, state, JSON.stringify(data)],
      )
    )[0],
  );
}
export async function createTicket(q: Query, ticket: Ticket, demo: boolean) {
  await q("select pg_advisory_xact_lock(hashtext(actor()::text))");
  const [r] = await q<{ n: number }>(
    "select count(*)::int n from items where kind='ticket'",
  );
  if (r.n >= (demo ? 3 : 100)) throw new Problem("Ticket limit reached.");
  return add(q, "ticket", ticket.title, "Open", {
    ticket,
    history: ["Opened " + new Date().toISOString()],
  });
}
export function approve(owner: string, id: string, demo: boolean) {
  return tx(owner, async (q) => {
    const p = requireRow(
      (
        await q<Item>(
          "update items set state='Executed',updated=now() where id=$1 and kind='proposal' and state='Pending' and created>now()-interval '15 minutes' returning *",
          [id],
        )
      )[0],
    );
    if (!p.data.ticket) throw new Problem("Missing ticket");
    const t = await createTicket(q, p.data.ticket, demo);
    await update(q, p.id, "Executed", { result: t.id });
    await q(
      "update items set state='Completed',updated=now(),data=data||jsonb_build_object('result',$2::text) where kind='run' and data->>'proposal'=$1",
      [id, t.id],
    );
    return t;
  });
}
