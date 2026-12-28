import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Workspace from "@/features/workspace";
export default async function Page() {
  const jar = await cookies();
  if (
    !jar.has("kh-demo") &&
    !jar.getAll().some((c) => c.name.startsWith("sb-"))
  )
    redirect("/login");
  return <Workspace />;
}
