// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Button } from "~/components/ui/button";
import { Dialog, DialogTrigger } from "~/components/ui/dialog";
import { WizardFooter, WizardHeader, WizardPopup } from "~/components/ui/wizard";

export function Default() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>Open wizard</DialogTrigger>
      <WizardPopup>
        <WizardHeader title="Add a project" description="Choose a folder on this machine." />
        <WizardFooter>
          <Button>Continue</Button>
        </WizardFooter>
      </WizardPopup>
    </Dialog>
  );
}
