// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Switch } from "~/components/ui/switch";

export const about = "Turns a setting on or off.";

export function Default() {
  return <Switch aria-label="Notifications" />;
}

export function Checked() {
  return <Switch defaultChecked aria-label="Notifications" />;
}

export function Small() {
  return <Switch size="sm" defaultChecked aria-label="Compact" />;
}

export function Mixed() {
  return <Switch mixed aria-label="Mixed" />;
}

export function Disabled() {
  return <Switch disabled defaultChecked aria-label="Disabled" />;
}
