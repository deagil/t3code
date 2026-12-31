// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Checkbox } from "~/components/ui/checkbox";

export function Default() {
  return <Checkbox aria-label="Accept" />;
}

export function Checked() {
  return <Checkbox defaultChecked aria-label="Accept" />;
}

export function Indeterminate() {
  return <Checkbox indeterminate aria-label="Some" />;
}

export function Disabled() {
  return <Checkbox disabled defaultChecked aria-label="Accept" />;
}

export function Invalid() {
  return <Checkbox aria-invalid aria-label="Accept" />;
}
