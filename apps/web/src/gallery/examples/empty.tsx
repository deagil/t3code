// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "~/components/ui/empty";

export function Default() {
  return (
    <Empty className="w-80">
      <EmptyHeader>
        <EmptyTitle>No threads</EmptyTitle>
        <EmptyDescription>Start a thread to see it here.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
