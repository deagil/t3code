// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { useState } from "react";
import { ColorHueSlider, ColorSaturationValuePlane } from "~/components/ui/color-picker";

export function Default() {
  const [hsv, setHsv] = useState({ h: 24, s: 0.8, v: 0.9 });
  return (
    <div className="grid w-56 gap-3">
      <ColorSaturationValuePlane label="Saturation" value={hsv} onChange={setHsv} />
      <ColorHueSlider label="Hue" value={hsv.h} onChange={(h) => setHsv({ ...hsv, h })} />
    </div>
  );
}
