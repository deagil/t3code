// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Button } from "~/components/ui/button";
import { Popover, PopoverPopup, PopoverTitle, PopoverTrigger } from "~/components/ui/popover";

export function Default() {
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>Open</PopoverTrigger>
      <PopoverPopup>
        <PopoverTitle>Details</PopoverTitle>
        <p className="mt-2 text-sm text-muted-foreground">A short note beside the control.</p>
      </PopoverPopup>
    </Popover>
  );
}

export function Open() {
  return (
    <Popover defaultOpen>
      <PopoverTrigger render={<Button variant="outline" />}>Open</PopoverTrigger>
      <PopoverPopup>Already open.</PopoverPopup>
    </Popover>
  );
}
