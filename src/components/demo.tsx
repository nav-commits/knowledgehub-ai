"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { request } from "@/lib/client";
import { Button } from "./ui/button";
export function Demo() {
  const router = useRouter();
  const [state, set] = useState("");
  return (
    <div>
      <Button
        size="lg"
        disabled={state === "pending"}
        onClick={async () => {
          set("pending");
          try {
            await request("demo");
            router.push("/workspace");
          } catch (e) {
            set((e as Error).message);
          }
        }}
      >
        {state === "pending" ? (
          <>
            Opening…
            <LoaderCircle className="animate-spin" />
          </>
        ) : (
          <>
            Try Live Demo <ArrowRight />
          </>
        )}
      </Button>
      {state && state !== "pending" && <p role="alert">{state}</p>}
    </div>
  );
}
