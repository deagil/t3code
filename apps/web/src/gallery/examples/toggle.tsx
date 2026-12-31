// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { BoldIcon } from "lucide-react";
import { Toggle } from "~/components/ui/toggle";

export function Default() {
  return (
    <Toggle aria-label="Bold">
      <BoldIcon />
    </Toggle>
  );
}

export function Pressed() {
  return (
    <Toggle defaultPressed aria-label="Bold">
      <BoldIcon />
    </Toggle>
  );
}

export function Outline() {
  return (
    <Toggle variant="outline" aria-label="Bold">
      <BoldIcon />
    </Toggle>
  );
}

export function Disabled() {
  return (
    <Toggle disabled aria-label="Bold">
      <BoldIcon />
    </Toggle>
  );
}
