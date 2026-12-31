// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Button } from "~/components/ui/button";
import { SharedTooltipTrigger } from "~/components/ui/shared-tooltip";

export function Default() {
  return (
    <SharedTooltipTrigger
      label="Shared tooltip"
      render={<Button variant="outline">Hover</Button>}
    />
  );
}
