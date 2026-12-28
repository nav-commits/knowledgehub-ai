import { checkPrivacy } from "./privacy";
import { hash, supabase } from "./auth";
import { chunks } from "./chunk";
import { embed, type Context } from "./ai";
import { db, count } from "./db";
import { get, update, add } from "./items";
import { samples, type Item } from "./shared";
import { Problem, safe, model } from "./config";
const bucket = "hub-originals";
function checkedPages(pages: string[]) {
  const parts = chunks(pages);
  checkPrivacy(pages.join(" "));
  return parts;
}
async function extract(bytes: Uint8Array, name: string) {
  if (!bytes.length || bytes.length > 1048576)
    throw new Problem("Choose a nonempty file up to 1 MiB.");
  if (/\.pdf$/i.test(name)) {
    if (Buffer.from(bytes.slice(0, 5)).toString() !== "%PDF-")
      throw new Problem("Invalid PDF.");
    const { getDocumentProxy, extractText } = await import("unpdf");
    const pdf = await getDocumentProxy(bytes.slice());
    try {
      if (pdf.numPages > 20) throw new Problem("Maximum 20 pages.");
      return checkedPages((await extractText(pdf, { mergePages: false })).text);
    } finally {
      await pdf.cleanup();
    }
  }
  if (!/\.(txt|md)$/i.test(name) || bytes.includes(0))
    throw new Problem("Only PDF, UTF-8 TXT and Markdown are supported.");
  try {
    return checkedPages([
      new TextDecoder("utf-8", { fatal: true }).decode(bytes),
    ]);
  } catch (e) {
    if (e instanceof Problem) throw e;
    throw new Problem("Save as UTF-8 text.");
  }
}
export async function ingest(
  c: Context,
  id?: string,
  sample?: number,
  file?: File,
  confirmed = false,
) {
  if (file) {
    if (c.demo) throw new Problem("Only supplied samples are allowed.", 403);
    if (!confirmed)
      throw new Problem(
        "Confirm that the document contains only fictional information.",
      );
    checkPrivacy(file.name);
  }
  const q = db(c.id);
  let doc = id ? await get(c.id, id, "document") : undefined;
  if (doc) sample = doc.data.sample;
  if (c.demo && sample === undefined)
    throw new Problem("Choose a supplied sample.");
  let path = doc?.data.path;
  if (path && sample === undefined) {
    const storage = (await supabase()).storage.from(bucket);
    const { data } = await storage.download(path);
    if (!data) throw new Problem("Original unavailable.");
    file = new File([data], doc!.title);
  }
  const name =
    doc?.title ??
    (sample !== undefined
      ? samples[sample][0] + ".md"
      : file?.name.slice(0, 130));
  if (!name) throw new Problem("Select a file.");
  const bytes =
    sample !== undefined
      ? new TextEncoder().encode(samples[sample][1])
      : new Uint8Array(await file!.arrayBuffer());
  const parts = await extract(bytes, name);
  const digest = hash(bytes);
  if (!doc) {
    const existing = await q<Item>(
      "select * from items where kind='document' and data->>'hash'=$1",
      [digest],
    );
    if (existing.length)
      throw new Problem("Already added. Choose Refresh in Documents.");
    await count("docs:" + c.id, c.demo ? 10 : 20);
    const storage =
      sample === undefined ? (await supabase()).storage.from(bucket) : null;
    if (storage) {
      path = c.id + "/" + crypto.randomUUID();
      await q("insert into uploads(path) values($1)", [path]);
      const { error } = await storage.upload(path, bytes, {
        contentType: /\.pdf$/i.test(name) ? "application/pdf" : "text/plain",
      });
      await q("delete from uploads where path=$1", [path]);
      if (error)
        throw new Problem("Storage upload failed. Check bucket configuration.");
    }
    try {
      doc = await add(q, "document", name, "Ready", {
        path,
        hash: digest,
        sample,
        size: bytes.length,
        total: parts.length,
      });
    } catch (e) {
      if (path) await storage?.remove([path]);
      throw e;
    }
  }
  if (doc.data.hash !== digest)
    throw new Problem("Source changed. Delete and upload again.");
  const key = doc.id;
  if (
    doc.data.model !== model ||
    doc.state === "Indexed" ||
    doc.data.total !== parts.length
  )
    await q("delete from chunks where doc=$1", [key]);
  await update(q, key, "Indexing", { model, total: parts.length, error: "" });
  try {
    const done = (await q("select seq from chunks where doc=$1", [key])).length;
    for (let i = done; i < Math.min(done + 3, parts.length); i++) {
      const part = parts[i],
        values = await embed(c, part.body, true);
      await q(
        "insert into chunks(doc,seq,page,body,model,embedding) values($1,$2,$3,$4,$5,$6)",
        [key, i, part.page, part.body, model, JSON.stringify(values)],
      );
    }
    return await update(
      q,
      key,
      done + 3 >= parts.length ? "Indexed" : "Continue",
      {},
    );
  } catch (e) {
    await update(q, key, "Failed", { error: safe(e) });
    throw e;
  }
}
export async function remove(c: Context, id: string) {
  const {
    data: { path },
  } = await get(c.id, id, "document");
  if (path) {
    const { error } = await (
      await supabase()
    ).storage
      .from(bucket)
      .remove([path]);
    if (error) throw new Problem("Could not remove original. Retry.");
  }
  await db(c.id)("delete from items where id=$1", [id]);
}
export const template = "00000000-0000-4000-8000-000000000001";
export async function seed(owner: string) {
  const cached = await db(template)<{ hash: string; vector: string }>(
    "select data->>'hash' hash,embedding::text vector from chunks c join items i on i.id=c.doc where c.model=$1 and state='Indexed' and data->>'total'='1'",
    [model],
  );
  const docs = samples.slice(0, 6).map(([title, body], sample) => {
    const bytes = new TextEncoder().encode(body);
    const digest = hash(bytes);
    const vector = cached.find((r) => r.hash === digest)?.vector;
    return {
      id: crypto.randomUUID(),
      title: title + ".md",
      body,
      vector,
      state: vector ? "Indexed" : "Ready",
      data: { sample, hash: digest, size: bytes.length, total: 1, model },
    };
  });
  // Create the six documents and their cached vectors in one atomic statement.
  await db(owner)(
    `with source as (
    select * from jsonb_to_recordset($1::jsonb) as s(id uuid,title text,body text,vector text,state text,data jsonb)
  ), created as (
    insert into items(id,kind,title,state,data)
    select id,'document',title,state,data from source returning id
  )
  insert into chunks(doc,seq,page,body,model,embedding)
  select c.id,0,1,s.body,$2,s.vector::vector from created c join source s on s.id=c.id where s.vector is not null`,
    [JSON.stringify(docs), model],
  );
}
