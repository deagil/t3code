// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";

export const about = "A segmented control for exclusive or multi choices.";

export function Segmented() {
  return (
    <ToggleGroup defaultValue={["day"]}>
      <ToggleGroupItem value="day">Day</ToggleGroupItem>
      <ToggleGroupItem value="week">Week</ToggleGroupItem>
      <ToggleGroupItem value="month">Month</ToggleGroupItem>
    </ToggleGroup>
  );
}

export function Outline() {
  return (
    <ToggleGroup variant="outline" defaultValue={["left"]}>
      <ToggleGroupItem value="left">Left</ToggleGroupItem>
      <ToggleGroupItem value="center">Center</ToggleGroupItem>
      <ToggleGroupItem value="right">Right</ToggleGroupItem>
    </ToggleGroup>
  );
}

export function Disabled() {
  return (
    <ToggleGroup disabled defaultValue={["day"]}>
      <ToggleGroupItem value="day">Day</ToggleGroupItem>
      <ToggleGroupItem value="week">Week</ToggleGroupItem>
    </ToggleGroup>
  );
}
