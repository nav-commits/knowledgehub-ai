import { createClient } from "@supabase/supabase-js";
import { db } from "../src/lib/db";
import assert from "node:assert/strict";
async function login(prefix: string) {
  const client = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false } },
  );
  const { data } = await client.auth.signInWithPassword({
    email: process.env[prefix + "_EMAIL"]!,
    password: process.env[prefix + "_PASSWORD"]!,
  });
  assert(data.user);
  return { id: data.user.id, bucket: client.storage.from("hub-originals") };
}
async function main() {
  const a = await login("TEST"),
    b = await login("SECOND");
  assert.notEqual(a.id, b.id);
  const path = a.id + "/" + crypto.randomUUID();
  await db(a.id)("insert into uploads(path) values($1)", [path]);
  try {
    assert(
      !(await a.bucket.upload(path, "Synthetic", { contentType: "text/plain" }))
        .error,
    );
    assert((await b.bucket.download(path)).error);
    await b.bucket.remove([path]);
    assert((await a.bucket.download(path)).data);
  } finally {
    await a.bucket.remove([path]);
    await db(a.id)("delete from uploads where path=$1", [path]);
  }
}
main()
  .then(() => {
    console.log("Storage isolation passed");
    process.exit(0);
  })
  .catch(() => {
    console.error("Storage check failed");
    process.exit(1);
  });
