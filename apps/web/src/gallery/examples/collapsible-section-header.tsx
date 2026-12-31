// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { CollapsibleSectionHeader } from "~/components/ui/collapsible-section-header";

export function Collapsed() {
  return <CollapsibleSectionHeader expanded={false}>Projects</CollapsibleSectionHeader>;
}

export function Expanded() {
  return <CollapsibleSectionHeader expanded>Projects</CollapsibleSectionHeader>;
}
