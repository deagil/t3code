// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { useState } from "react";
import { Button } from "~/components/ui/button";
import {
  Sheet,
  SheetDescription,
  SheetHeader,
  SheetPopup,
  SheetTitle,
} from "~/components/ui/sheet";

export function Default() {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Open sheet
      </Button>
      <SheetPopup>
        <SheetHeader>
          <SheetTitle>Thread details</SheetTitle>
          <SheetDescription>Inspect the current thread.</SheetDescription>
        </SheetHeader>
      </SheetPopup>
    </Sheet>
  );
}
