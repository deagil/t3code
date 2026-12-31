// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { SearchIcon } from "lucide-react";
import { InputGroup, InputGroupAddon, InputGroupInput } from "~/components/ui/input-group";

export function Default() {
  return (
    <InputGroup className="w-64">
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>
      <InputGroupInput placeholder="Search" />
    </InputGroup>
  );
}
