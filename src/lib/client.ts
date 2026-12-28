export async function request<T>(
  op: string,
  fields: object = {},
  file?: File,
): Promise<T> {
  const form = new FormData();
  if (file) {
    form.set("file", file);
    if ("confirmed" in fields && fields.confirmed === true)
      form.set("confirmed", "true");
  }
  const r = await fetch("/api/hub", {
    method: "POST",
    headers: file ? {} : { "Content-Type": "application/json" },
    body: file ? form : JSON.stringify({ op, ...fields }),
  });
  const data = await r.json();
  if (r.status === 401) location.replace(new URL("/login", location.origin));
  if (!r.ok) throw new Error(data.error || "Request failed.");
  return data;
}
