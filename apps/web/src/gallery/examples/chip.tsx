// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { TerminalIcon, ZapIcon } from "lucide-react";
import { useState } from "react";

import { Chip, ChipButton, ChipToggle } from "~/components/ui/chip";
import { Kbd } from "~/components/ui/kbd";

export const about = "A small pill for a value, a cycling control, or a pressed toggle.";

const contexts = ["32k", "128k", "200k"] as const;

export function Static() {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <Chip>128k</Chip>
      <Chip variant="secondary">Beta</Chip>
      <Chip variant="warning">Limited</Chip>
    </div>
  );
}

export function Clickable() {
  const [index, setIndex] = useState(1);
  const value = contexts[index] ?? contexts[0];
  return (
    <ChipButton
      aria-label={`Context ${value}`}
      onClick={() => setIndex((current) => (current + 1) % contexts.length)}
    >
      {value}
      <span aria-hidden className="font-mono text-3xs">
        C
      </span>
    </ChipButton>
  );
}

export function Toggle() {
  const [pressed, setPressed] = useState(true);
  return (
    <ChipToggle aria-label="Fast mode" onPressedChange={setPressed} pressed={pressed}>
      <ZapIcon />
      Fast
    </ChipToggle>
  );
}

export function Sizes() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Chip size="sm">Small</Chip>
      <Chip>Default</Chip>
      <ChipButton size="sm">Cycle</ChipButton>
      <ChipToggle size="sm" aria-label="Fast">
        <ZapIcon />
      </ChipToggle>
    </div>
  );
}

export function Disabled() {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <ChipButton disabled>128k</ChipButton>
      <ChipToggle aria-label="Fast mode" disabled>
        <ZapIcon />
        Fast
      </ChipToggle>
    </div>
  );
}

export function Unavailable() {
  return (
    <Chip variant="outline">
      <TerminalIcon />
      Terminal
      <Kbd>⌘T</Kbd>
    </Chip>
  );
}

export function Invalid() {
  return (
    <ChipButton aria-invalid aria-label="Context">
      Choose
    </ChipButton>
  );
}

/** Tab to a chip, then press Enter or Space. Hover a clickable chip to preview hover. */
export function Focus() {
  return <ChipButton aria-label="Context 128k">128k</ChipButton>;
}
