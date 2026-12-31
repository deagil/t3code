// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Button } from "~/components/ui/button";
import { Popover, PopoverPopup, PopoverTrigger } from "~/components/ui/popover";

export const about = "Internal helper used by popovers, menus, and selects while they close.";

export function UsedByPopover() {
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>Open</PopoverTrigger>
      <PopoverPopup>The positioner stays mounted through the close animation.</PopoverPopup>
    </Popover>
  );
}
