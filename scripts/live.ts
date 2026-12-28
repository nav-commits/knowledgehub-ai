import { safe } from "../src/lib/config";
import { db } from "../src/lib/db";
import { template, ingest } from "../src/lib/documents";
import { model, local } from "../src/lib/config";
import { samples, type Item } from "../src/lib/shared";
import { ask } from "../src/lib/rag";
import { explore } from "../src/lib/mcp";
import { embed } from "../src/lib/ai";
async function main() {
  if (local) throw Error("Set hosted DATABASE_URL");
  const c = {
    id: template,
    demo: false,
    email: "seed",
    signal: AbortSignal.timeout(180000),
  };
  const rows = await db(template)<Item>(
    "select * from items where kind='document'",
  );
  if (process.argv[2] === "seed") {
    for (const [i, [name]] of samples.slice(0, 6).entries()) {
      const old = rows.find((r) => r.data.sample === i);
      if (old?.state === "Indexed" && old.data.model === model) continue;
      console.log(name, (await ingest(c, old?.id, i)).state);
    }
  } else {
    console.log("Embedding dimensions", (await embed(c, "vacation")).length);
    const answer = await ask(
      c,
      "How many paid vacation days are provided annually?",
      undefined,
      () => {},
    );
    const turn = answer.data.turns![0];
    console.log("RAG", turn.answer, turn.citations);
    if (!turn.citations.length || !turn.answer.includes("22"))
      throw Error("Grounding failed");
    console.log(await explore("getCompanyDepartments"));
  }
}
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(safe(error));
    console.error(
      "Live check failed. Check hosting, quotas, seed and environment.",
    );
    process.exit(1);
  });
