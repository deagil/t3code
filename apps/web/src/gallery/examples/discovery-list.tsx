// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { FolderIcon } from "lucide-react";
import { DiscoveryList, DiscoveryListRow } from "~/components/ui/discovery-list";

export function Default() {
  return (
    <DiscoveryList>
      <DiscoveryListRow
        icon={<FolderIcon className="size-4" />}
        title="t3code"
        description="Local checkout"
      />
      <DiscoveryListRow
        icon={<FolderIcon className="size-4" />}
        title="godu"
        description="Web app"
      />
    </DiscoveryList>
  );
}
