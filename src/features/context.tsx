import { createContext, useContext } from "react";
import type { Snapshot } from "@/lib/shared";
import { Button } from "@/components/ui/button";
type State = Snapshot & {
  go: (page: number) => void;
  busy: boolean;
  run: (work: () => Promise<void>, notice?: string) => Promise<void>;
  act: (op: string, fields: object) => void;
};
export const Hub = createContext<State | null>(null);
export const useHub = () => useContext(Hub)!;
export function Prompt({
  label,
  placeholder,
  submit,
  initial = "",
}: {
  label: string;
  placeholder: string;
  submit: (text: string) => void;
  initial?: string;
}) {
  const { busy } = useHub();
  return (
    <form
      className="row"
      onSubmit={(e) => {
        e.preventDefault();
        const f = e.currentTarget;
        submit(String(new FormData(f).get("text")));
      }}
    >
      <input
        name="text"
        aria-label={placeholder}
        defaultValue={initial}
        placeholder={placeholder}
        required
        maxLength={900}
      />
      <Button disabled={busy}>{label}</Button>
    </form>
  );
}
