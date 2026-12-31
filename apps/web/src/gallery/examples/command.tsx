// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Command, CommandInput, CommandItem, CommandList } from "~/components/ui/command";

const items = ["New thread", "Open settings", "Toggle sidebar"];

export function Default() {
  return (
    <div className="w-72">
      <Command items={items}>
        <CommandInput placeholder="Search commands" />
        <CommandList>
          {(item: string) => (
            <CommandItem key={item} value={item}>
              {item}
            </CommandItem>
          )}
        </CommandList>
      </Command>
    </div>
  );
}
