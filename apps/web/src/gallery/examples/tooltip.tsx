// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Button } from "~/components/ui/button";
import { Tooltip, TooltipPopup, TooltipTrigger } from "~/components/ui/tooltip";

export function Default() {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button variant="outline" />}>Hover me</TooltipTrigger>
      <TooltipPopup>Saved just now</TooltipPopup>
    </Tooltip>
  );
}

export function Open() {
  return (
    <Tooltip defaultOpen>
      <TooltipTrigger render={<Button variant="outline" />}>Always open</TooltipTrigger>
      <TooltipPopup>Visible without hover</TooltipPopup>
    </Tooltip>
  );
}
