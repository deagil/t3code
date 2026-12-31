// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";

export function Default() {
  return (
    <Select defaultValue="sonnet">
      <SelectTrigger className="w-48">
        <SelectValue />
      </SelectTrigger>
      <SelectPopup>
        <SelectItem value="sonnet">Sonnet</SelectItem>
        <SelectItem value="opus">Opus</SelectItem>
        <SelectItem value="haiku">Haiku</SelectItem>
      </SelectPopup>
    </Select>
  );
}

export function Disabled() {
  return (
    <Select defaultValue="sonnet" disabled>
      <SelectTrigger className="w-48">
        <SelectValue />
      </SelectTrigger>
      <SelectPopup>
        <SelectItem value="sonnet">Sonnet</SelectItem>
      </SelectPopup>
    </Select>
  );
}

export function Sizes() {
  return (
    <Select defaultValue="sm">
      <SelectTrigger size="sm" className="w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectPopup>
        <SelectItem value="sm">Small</SelectItem>
      </SelectPopup>
    </Select>
  );
}
