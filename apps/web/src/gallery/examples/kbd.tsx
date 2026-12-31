import { Kbd, KbdGroup } from "~/components/ui/kbd";

export function Default() {
  return <Kbd>⌘K</Kbd>;
}

export function Outline() {
  return <Kbd variant="outline">Esc</Kbd>;
}

export function Group() {
  return (
    <KbdGroup>
      <Kbd>⌘</Kbd>
      <Kbd>⇧</Kbd>
      <Kbd>P</Kbd>
    </KbdGroup>
  );
}
