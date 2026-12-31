// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Textarea } from "~/components/ui/textarea";

export function Default() {
  return <Textarea className="w-72" placeholder="Write a note" />;
}

export function Disabled() {
  return <Textarea className="w-72" disabled defaultValue="Read only" />;
}

export function Invalid() {
  return <Textarea className="w-72" aria-invalid defaultValue="" placeholder="Required" />;
}
