// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";

export function Default() {
  return (
    <Alert className="w-80">
      <AlertTitle>Heads up</AlertTitle>
      <AlertDescription>The environment needs a restart.</AlertDescription>
    </Alert>
  );
}
