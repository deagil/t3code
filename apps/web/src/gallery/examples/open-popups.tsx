// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Button } from "~/components/ui/button";
import { Dialog, DialogPopup, DialogTitle, DialogTrigger } from "~/components/ui/dialog";

export const about = "Tracks open popups so Escape and Back close the top one.";

export function UsedByDialog() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>Open</DialogTrigger>
      <DialogPopup>
        <DialogTitle>Tracked popup</DialogTitle>
      </DialogPopup>
    </Dialog>
  );
}
