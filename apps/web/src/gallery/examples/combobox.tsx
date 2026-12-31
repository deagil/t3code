// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import {
  Combobox,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
} from "~/components/ui/combobox";

const models = ["Sonnet", "Opus", "Haiku"];

export function Default() {
  return (
    <Combobox items={models}>
      <ComboboxInput className="w-56" placeholder="Find a model" />
      <ComboboxPopup>
        <ComboboxEmpty>No models</ComboboxEmpty>
        <ComboboxList>
          {(model: string) => (
            <ComboboxItem key={model} value={model}>
              {model}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxPopup>
    </Combobox>
  );
}
