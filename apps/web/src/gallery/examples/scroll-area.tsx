// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { ScrollArea } from "~/components/ui/scroll-area";

export function Default() {
  return (
    <div className="h-40 w-56 rounded-lg border p-3">
      <ScrollArea>
        <div className="grid gap-2 text-sm">
          {Array.from({ length: 20 }, (_, index) => (
            <p key={index}>Row {index + 1}</p>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
