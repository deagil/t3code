import type { ComparedModel } from "@t3tools/client-runtime/model-comparison/catalog";
import { peakIntelligence } from "@t3tools/client-runtime/model-comparison/catalog";
import { type Msg, msg } from "gt-react";

const EFFORT_LABELS: Record<string, string | Msg> = {
  minimal: msg({ context: "model reasoning effort" })`Minimal`,
  low: msg({ context: "model reasoning effort" })`Low`,
  medium: msg({ context: "model reasoning effort" })`Medium`,
  high: msg({ context: "model reasoning effort" })`High`,
  xhigh: msg({ context: "model reasoning effort" })`Extra High`,
  max: msg({ context: "model reasoning effort" })`Max`,
};

/** Null for the provider's own default, which needs no name beside the model's. */
export const effortLabel = (effort: string) => EFFORT_LABELS[effort] ?? null;

/** Max and Extra High think much longer for a small gain. */
export const EFFORT_TONES: Record<string, string> = {
  xhigh: "text-warning-foreground",
  max: "text-destructive-foreground",
};

/** Brand colors, keyed by the lab names Artificial Analysis uses. */
const LAB_COLORS: Record<string, string> = {
  alibaba: "#615ced",
  anthropic: "#d97757",
  deepseek: "#4d6bfe",
  google: "#3086ff",
  kimi: "#007cff",
  meta: "#0081fb",
  minimax: "#e73562",
  mistral: "#fa520f",
  moonshotai: "#007cff",
  openai: "var(--contrast-foreground)",
  xai: "#8b8b8b",
  xiaomi: "#ff6900",
  zai: "#19a974",
};

/** One color per lab, fading from its strongest model down so a lab's lines stay apart. */
export function modelColors(models: ReadonlyArray<ComparedModel>): ReadonlyMap<string, string> {
  const ranks = new Map<string, number>();
  return new Map(
    models
      .toSorted((left, right) => (peakIntelligence(right) ?? 0) - (peakIntelligence(left) ?? 0))
      .map((model) => {
        const lab = (model.creator ?? "").toLowerCase().replaceAll(/[^a-z0-9]/g, "");
        const rank = ranks.get(lab) ?? 0;
        ranks.set(lab, rank + 1);
        const color = LAB_COLORS[lab] ?? "var(--muted-foreground)";
        const strength = Math.max(40, 100 - rank * 18);
        return [model.id, `color-mix(in oklab, ${color} ${strength}%, var(--background))`];
      }),
  );
}
