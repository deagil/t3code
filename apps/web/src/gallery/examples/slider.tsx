// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Slider } from "~/components/ui/slider";

export const about = "Picks a value along a range. Arrow keys move the thumb.";

export function Continuous() {
  return <Slider aria-label="Volume" className="w-56" defaultValue={40} />;
}

export function Discrete() {
  return (
    <Slider
      className="w-56"
      defaultValue={2}
      label="Effort"
      max={4}
      min={0}
      showValue
      variant="discrete"
    />
  );
}

export function Sizes() {
  return (
    <div className="grid w-56 gap-4">
      <Slider aria-label="Small" defaultValue={30} size="sm" />
      <Slider aria-label="Default" defaultValue={60} />
    </div>
  );
}

export function ValueLabel() {
  return <Slider className="w-56" defaultValue={72} label="Opacity" showValue />;
}

export function Hue() {
  return (
    <Slider aria-label="Background hue" className="w-56" defaultValue={210} max={360} track="hue" />
  );
}

export function Disabled() {
  return <Slider aria-label="Volume" className="w-56" defaultValue={40} disabled />;
}

export function Invalid() {
  return <Slider aria-invalid aria-label="Volume" className="w-56" defaultValue={12} />;
}

/** Tab to the thumb, then use the arrow keys. Hover the thumb to preview the hover scale. */
export function Focus() {
  return <Slider aria-label="Volume" className="w-56" defaultValue={40} />;
}
