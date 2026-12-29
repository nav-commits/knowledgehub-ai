import { passwordAction } from "./password";
import { checkPrivacy } from "./privacy";
import { z } from "zod";
import { auth, identity } from "./auth";
import { db, lease, count } from "./db";
import { get, update, approve, createTicket } from "./items";
import { local, chat, model, enabled, Problem, safe } from "./config";
import { ticket, type Member, type Item } from "./shared";
import { embed, generate } from "./ai";
import { ingest, remove, template } from "./documents";
import { ask, search } from "./rag";
import { workflow } from "./agent";
import { explore } from "./mcp";
const input = z.object({
  confirmed: z.boolean().optional(),
  op: z.string().max(30),
  id: z.uuid().optional(),
  text: z.string().trim().min(1).max(900).optional(),
  sample: z.number().int().min(0).max(6).optional(),
  ticket: ticket.optional(),
});
export async function handle(
  raw: unknown,
  ip: string,
  signal: AbortSignal,
  file?: File,
) {
  const { confirmed, op, id, text, sample, ticket } = input.parse(raw);
  if (op === "ingest" && id && (file || sample !== undefined))
    throw new Problem("Conflicting document sources.");
  if (["forgot", "resetPassword", "changePassword"].includes(op))
    return passwordAction(op, raw, ip);
  if (["demo", "login", "register", "logout"].includes(op))
    return auth(op, raw, ip);
  if (op === "session") {
    try {
      const user = await identity();
      return { session: user.demo ? "demo" : "member" };
    } catch (e) {
      if (e instanceof Problem && e.status === 401) return { session: "guest" };
      throw e;
    }
  }
  const user = await identity(),
    q = db(user.id);
  const c = {
    ...user,
    signal: AbortSignal.any([signal, AbortSignal.timeout(100000)]),
  };
  await count("api:" + c.id, 90, 60);
  const role = user.demo
    ? undefined
    : ((await q<Member>("select role from members where id=actor()"))[0]
        ?.role ?? "pending");
  if (role === "pending" || role === "blocked") {
    if (op === "load")
      return { role, email: user.email, demo: false, items: [] };
    throw new Problem("Employee access required.", 403);
  }
  if (op === "allow" || op === "block") {
    if (role !== "admin" || !id)
      throw new Problem("Administrator access required.", 403);
    const rows = await q(
      "update members set role=$1 where id=$2 and role<>'admin' returning id",
      [op === "allow" ? "employee" : "blocked", id],
    );
    if (!rows.length) throw new Problem("Account unavailable.");
    return {};
  }
  if (op === "publish" || op === "unpublish") {
    if (role !== "admin" || !id)
      throw new Problem("Administrator access required.", 403);
    const rows = await q(
      "update items set data=data||jsonb_build_object('published',$1::boolean) where id=$2 and owner=actor() and kind='document' and ($1=false or state='Indexed') returning id",
      [op === "publish", id],
    );
    if (!rows.length) throw new Problem("Document unavailable.");
    return {};
  }
  if (role === "employee" && ["delete", "ingest"].includes(op))
    throw new Problem("Only administrators can manage documents.", 403);
  if (op === "load") {
    const items = await q<Item>(
      "select id,title,kind,state,data,created,updated from items order by updated desc limit 250",
    );
    for (const item of items) {
      if (role === "employee" && item.kind === "document")
        delete item.data.path;
      if (item.kind === "document" && item.data.model !== model)
        item.state = "Reindex required";
      if (
        item.data.expires &&
        item.data.expires < Date.now() &&
        item.state === "Pending"
      )
        item.state = "Expired";
    }
    return {
      role,
      members:
        role === "admin"
          ? await q<Member>(
              "select id,email,role from members where role<>'admin' order by (role='pending') desc,email",
            )
          : undefined,
      items,
      email: user.email,
      demo: user.demo,
      local,
      enabled,
      chat,
      model,
    };
  }
  if (text) checkPrivacy(text);
  if (ticket) {
    checkPrivacy(ticket.title);
    checkPrivacy(ticket.description);
  }
  if (op === "results")
    return db(template)(
      "select created,data->'result' as result from items where kind='evaluation' order by created desc limit 3",
    );
  if (op === "mcp") {
    await count("mcp:" + c.id, 20, 3600);
    return explore(text);
  }
  if (op === "chunks" && id) {
    const item = await get(c.id, id, "document");
    const parts = await q(
      "select seq,body,page,model from chunks where doc=$1 order by seq",
      [id],
    );
    return { parts, source: item.data.sample };
  }
  if (op === "approve" && id) return approve(c.id, id, c.demo);
  if (op === "ticket" && ticket) return createTicket(q, ticket, c.demo);
  if (op === "status" && id) {
    const t = await get(c.id, id, "ticket");
    const state = z.enum(["Open", "In progress", "Resolved"]).parse(text);
    return update(q, id, state, {
      history: [
        ...(t.data.history || []),
        state + " " + new Date().toISOString(),
      ],
    });
  }
  const release = await lease(c.id);
  if (op === "ask" && text) {
    return new Response(
      new ReadableStream({
        async start(controller) {
          const emit = (data: unknown) =>
            controller.enqueue(
              new TextEncoder().encode(JSON.stringify(data) + "\n"),
            );
          try {
            const result = await ask(c, text, id, (delta) => emit({ delta }));
            emit({ id: result.id });
          } catch (e) {
            emit({ error: safe(e) });
          } finally {
            await release();
            controller.close();
          }
        },
      }),
      {
        headers: {
          "Content-Type": "application/x-ndjson",
          "Cache-Control": "no-store",
        },
      },
    );
  }
  try {
    if (op === "ingest") return await ingest(c, id, sample, file, confirmed);
    if (op === "delete" && id) {
      await remove(c, id);
      return {};
    }
    if (text) {
      if (op === "embed") {
        const v = await embed(c, text);
        return { model, dimensions: v.length, preview: v.slice(0, 10) };
      }
      if (op === "search") return await search(c, text);
      if (op === "play") {
        const start = Date.now(),
          r = await generate(c, text);
        return {
          model,
          answer: r.text,
          ms: Date.now() - start,
          usage: r.usageMetadata,
        };
      }
      if (op === "review" || op === "tool" || op === "prepare")
        return await workflow(c, text, op);
    }
    throw new Problem("Invalid operation.");
  } finally {
    await release();
  }
}
