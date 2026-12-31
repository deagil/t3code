// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Button } from "~/components/ui/button";
import { toastManager } from "~/components/ui/toast";

export function Default() {
  return (
    <Button
      variant="outline"
      onClick={() => toastManager.add({ title: "Saved", description: "The thread was updated." })}
    >
      Show toast
    </Button>
  );
}
