import { handle } from "@/lib/service";
import { origin, Problem, safe, serviceCode } from "@/lib/config";
import { ZodError } from "zod";
export const maxDuration = 120;
export async function POST(req: Request) {
  try {
    if (req.headers.get("origin") !== origin)
      throw new Problem("Origin not allowed. Check APP_URL.", 403);
    const length = Number(req.headers.get("content-length"));
    if (length > 1100000 || (!length && !process.env.VERCEL))
      throw new Problem("Request too large or missing size.", 413);
    const multipart = req.headers
      .get("content-type")
      ?.startsWith("multipart/form-data");
    if (!multipart && length > 8000) throw new Problem("Shorten your request.");
    if (
      !length &&
      (await req.clone().arrayBuffer()).byteLength >
        (multipart ? 1100000 : 8000)
    )
      throw new Problem("Request too large.", 413);
    const form = multipart ? await req.formData() : null;
    const file = form?.get("file");
    const result = await handle(
      form
        ? { op: "ingest", confirmed: form.get("confirmed") === "true" }
        : await req.json(),
      process.env.VERCEL
        ? req.headers.get("x-vercel-forwarded-for") || "unknown"
        : "local",
      req.signal,
      file instanceof File ? file : undefined,
    );
    return result instanceof Response ? result : Response.json(result);
  } catch (e) {
    if (e instanceof ZodError)
      return Response.json(
        { error: "Invalid input. Check required fields and lengths." },
        { status: 400 },
      );
    return Response.json(
      { error: safe(e), code: serviceCode(e) },
      { status: e instanceof Problem ? e.status : 500 },
    );
  }
}
