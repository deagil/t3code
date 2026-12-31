// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Input } from "~/components/ui/input";

export const about = "A single-line field.";

export function Default() {
  return <Input className="w-64" placeholder="Project name" />;
}

export function Sizes() {
  return (
    <div className="grid w-64 gap-2">
      <Input size="sm" placeholder="Small" />
      <Input placeholder="Default" />
      <Input size="lg" placeholder="Large" />
    </div>
  );
}

export function Disabled() {
  return <Input className="w-64" disabled defaultValue="Locked" />;
}

export function Invalid() {
  return <Input className="w-64" aria-invalid defaultValue="bad@" />;
}
