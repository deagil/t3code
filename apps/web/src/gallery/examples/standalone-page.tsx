// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { StandalonePage, StandalonePageHeader } from "~/components/ui/standalone-page";

export function Default() {
  return (
    <div className="h-64 w-full overflow-hidden rounded-lg border">
      <StandalonePage>
        <StandalonePageHeader
          title="Pair this browser"
          description="Open the pairing link from the server."
        />
      </StandalonePage>
    </div>
  );
}
