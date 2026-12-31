// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Separator } from "~/components/ui/separator";

export function Horizontal() {
  return (
    <div className="w-56">
      <p className="text-sm">Above</p>
      <Separator className="my-2" />
      <p className="text-sm">Below</p>
    </div>
  );
}
