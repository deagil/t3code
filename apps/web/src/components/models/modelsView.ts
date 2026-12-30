import type { MeasuredEffort } from "@t3tools/client-runtime/model-comparison/catalog";
import type { ProviderInstanceId } from "@t3tools/contracts/providerInstance";
import * as Atom from "effect/reactivity/Atom";
import { msg } from "gt-react";

export type ModelMetric = "intelligence" | "speed" | "cost";

export const METRIC_OPTIONS = [
  { value: "intelligence", label: msg`Intelligence` },
  { value: "speed", label: msg`Speed` },
  { value: "cost", label: msg`Cost` },
] as const;

/** Shared by the page's header and body, and kept while the app is open. */
export const modelsViewAtom = Atom.make<{
  readonly provider: ProviderInstanceId | null;
}>({ provider: null }).pipe(Atom.keepAlive, Atom.withLabel("models:view"));

export const measure = (metric: ModelMetric, figures: MeasuredEffort) =>
  metric === "intelligence"
    ? figures.intelligence
    : metric === "speed"
      ? figures.tokensPerSecond
      : figures.costPerTask;
