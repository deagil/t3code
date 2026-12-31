// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import {
  Autocomplete,
  AutocompleteEmpty,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  AutocompletePopup,
} from "~/components/ui/autocomplete";

const items = ["main", "feat/caret", "fix/theme"];

export function Default() {
  return (
    <Autocomplete items={items}>
      <AutocompleteInput className="w-56" placeholder="Branch" />
      <AutocompletePopup>
        <AutocompleteEmpty>No branches</AutocompleteEmpty>
        <AutocompleteList>
          {(item: string) => (
            <AutocompleteItem key={item} value={item}>
              {item}
            </AutocompleteItem>
          )}
        </AutocompleteList>
      </AutocompletePopup>
    </Autocomplete>
  );
}
