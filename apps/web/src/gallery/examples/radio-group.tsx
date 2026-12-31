// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group";

export function Default() {
  return (
    <RadioGroup defaultValue="light">
      <label className="flex items-center gap-2 text-sm">
        <RadioGroupItem value="light" /> Light
      </label>
      <label className="flex items-center gap-2 text-sm">
        <RadioGroupItem value="dark" /> Dark
      </label>
    </RadioGroup>
  );
}

export function Disabled() {
  return (
    <RadioGroup defaultValue="light" disabled>
      <label className="flex items-center gap-2 text-sm">
        <RadioGroupItem value="light" /> Light
      </label>
    </RadioGroup>
  );
}
