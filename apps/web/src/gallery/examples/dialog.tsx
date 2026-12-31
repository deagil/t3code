// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";

export function Default() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>Open dialog</DialogTrigger>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>Archive thread</DialogTitle>
          <DialogDescription>This hides the thread from the sidebar.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline">Cancel</Button>
          <Button>Archive</Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
