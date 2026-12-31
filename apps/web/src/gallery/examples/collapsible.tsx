// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "~/components/ui/collapsible";

export function Default() {
  return (
    <Collapsible>
      <CollapsibleTrigger>Details</CollapsibleTrigger>
      <CollapsiblePanel>Hidden until the trigger opens it.</CollapsiblePanel>
    </Collapsible>
  );
}

export function Open() {
  return (
    <Collapsible defaultOpen>
      <CollapsibleTrigger>Details</CollapsibleTrigger>
      <CollapsiblePanel>Already open.</CollapsiblePanel>
    </Collapsible>
  );
}
