// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";

export function Default() {
  return (
    <div className="grid w-64 gap-1.5">
      <Label htmlFor="gallery-label">Name</Label>
      <Input id="gallery-label" />
    </div>
  );
}
