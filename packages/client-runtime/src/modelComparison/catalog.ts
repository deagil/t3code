import type { ModelCapabilities } from "@t3tools/contracts/model";
import type { ModelBenchmark } from "@t3tools/contracts/modelBenchmarks";
import type { ModelSelection } from "@t3tools/contracts/modelSelection";
import type { ProviderInstanceId } from "@t3tools/contracts/providerInstance";
import {
  getProviderOptionCurrentValue,
  getProviderOptionDescriptors,
  selectableProviderOptionChoices,
} from "@t3tools/shared/model";

import { isReasoningSelect } from "../modelTraits.ts";

/** Lowest first. `default` is the provider's own choice, which may be any of the others. */
const EFFORT_ORDER = ["minimal", "low", "medium", "high", "xhigh", "max", "default"];
const DEFAULT_EFFORT = "default";

/** A model one of the user's providers offers. */
export interface ModelCandidate {
  readonly instanceId: ProviderInstanceId;
  readonly slug: string;
  /** The provider's full name for it, which is matched against the benchmarks. */
  readonly name: string;
  readonly label: string;
  readonly isLatest: boolean;
  readonly capabilities: ModelCapabilities | null;
}

/** One way to run a compared model. */
export interface ModelOffer {
  readonly instanceId: ProviderInstanceId;
  readonly slug: string;
  /** Set when the slug itself fixes the effort, as "gemini-3.8-flash-high" does. */
  readonly fixedEffort: string | null;
  readonly capabilities: ModelCapabilities | null;
}

/** A model's figures at one effort. Null is unmeasured, never zero. */
export interface MeasuredEffort {
  readonly effort: string;
  readonly intelligence: number | null;
  readonly costPerTask: number | null;
  readonly tokensPerSecond: number | null;
}

export interface ComparedModel {
  readonly id: string;
  readonly label: string;
  /** The lab that made it, or null for a model without benchmarks. */
  readonly creator: string | null;
  readonly isLatest: boolean;
  readonly offers: ReadonlyArray<ModelOffer>;
  /** Only efforts one of the offers can run, lowest first. Never empty. */
  readonly efforts: ReadonlyArray<MeasuredEffort>;
}

const UNMEASURED: MeasuredEffort = {
  effort: DEFAULT_EFFORT,
  intelligence: null,
  costPerTask: null,
  tokensPerSecond: null,
};

/**
 * Sources disagree on punctuation and word order ("claude-haiku-4.5", "claude-4-5-haiku"), so
 * words are sorted. Digits keep their order, or GPT-5.4 would take GPT-4.5's scores.
 */
function fingerprint(slug: string): string {
  const parts = slug.toLowerCase().match(/[a-z]+|\d+/g) ?? [];
  const words = parts.filter((part) => /[a-z]/.test(part)).sort();
  return `${words.join("-")}#${parts.filter((part) => /\d/.test(part)).join(".")}`;
}

const CHANNEL_SUFFIX = /-(preview|latest|stable|exp|experimental)$/;
const SLUG_EFFORT = /-(minimal|low|medium|high|xhigh|max)$/;
const NAME_EFFORT = /\s*\((?:minimal|low|medium|high|xhigh|max)\)\s*$/i;

const compact = (value: string) => value.toLowerCase().replaceAll(/[^a-z0-9]/g, "");

interface BenchmarkGroup {
  readonly key: string;
  readonly creator: string;
  readonly benchmarks: ModelBenchmark[];
}

function indexBenchmarks(benchmarks: ReadonlyArray<ModelBenchmark>) {
  const groups = new Map<string, BenchmarkGroup>();
  const byFingerprint = new Map<string, Set<BenchmarkGroup>>();
  for (const benchmark of benchmarks) {
    const base = benchmark.base.toLowerCase();
    const print = fingerprint(base);
    const key = `${compact(benchmark.creator)}/${print}`;
    let group = groups.get(key);
    if (!group) {
      group = { key, creator: benchmark.creator, benchmarks: [] };
      groups.set(key, group);
      for (const alias of new Set([print, fingerprint(base.replace(CHANNEL_SUFFIX, ""))])) {
        const sharing = byFingerprint.get(alias) ?? new Set();
        sharing.add(group);
        byFingerprint.set(alias, sharing);
      }
    }
    group.benchmarks.push(benchmark);
  }
  return byFingerprint;
}

type BenchmarkIndex = ReturnType<typeof indexBenchmarks>;

/** A wrong match shows one model's scores under another's name, so anything ambiguous is no match. */
function findGroup(index: BenchmarkIndex, slug: string, maker: string | null) {
  for (const key of new Set([fingerprint(slug), fingerprint(slug.replace(CHANNEL_SUFFIX, ""))])) {
    const sharing = [...(index.get(key) ?? [])];
    if (sharing.length === 1) return sharing[0]!;
    const byMaker = sharing.filter((group) => maker && compact(group.creator) === compact(maker));
    if (byMaker.length === 1) return byMaker[0]!;
  }
  return null;
}

function matchCandidate(index: BenchmarkIndex, candidate: ModelCandidate) {
  // "openrouter/openai/gpt-6-luna" names its maker just before the model.
  const path = candidate.slug.toLowerCase().split("/");
  const maker = path.at(-2) ?? null;
  const slugs = [path.at(-1)!, candidate.name.toLowerCase().replaceAll(/[^a-z0-9.]+/g, "-")].map(
    (slug) => slug.replace(/-+$/, ""),
  );
  for (const slug of slugs) {
    const exact = findGroup(index, slug, maker);
    if (exact) return { group: exact, fixedEffort: null };
    const effort = SLUG_EFFORT.exec(slug);
    if (!effort) continue;
    const group = findGroup(index, slug.slice(0, effort.index), maker);
    if (group) return { group, fixedEffort: effort[1]! };
  }
  return null;
}

const reasoningSelect = (capabilities: ModelCapabilities | null) =>
  capabilities?.optionDescriptors?.find(isReasoningSelect) ?? null;

function offersEffort(offer: ModelOffer, effort: string): boolean {
  if (offer.fixedEffort !== null) return offer.fixedEffort === effort;
  const descriptor = reasoningSelect(offer.capabilities);
  return (
    descriptor !== null &&
    selectableProviderOptionChoices(descriptor).some((choice) => choice.id === effort)
  );
}

/** How to run a model at an effort. A `default` effort leaves the reasoning option alone. */
export function resolveOffer(model: ComparedModel, effort: string) {
  const offer =
    model.offers.find((candidate) => offersEffort(candidate, effort)) ??
    (effort === DEFAULT_EFFORT ? model.offers[0] : undefined);
  if (!offer) return null;
  const descriptor = reasoningSelect(offer.capabilities);
  return {
    offer,
    option:
      offer.fixedEffort === null && effort !== DEFAULT_EFFORT && descriptor
        ? { id: descriptor.id, value: effort }
        : null,
  };
}

const byEffort = (left: MeasuredEffort, right: MeasuredEffort) =>
  EFFORT_ORDER.indexOf(left.effort) - EFFORT_ORDER.indexOf(right.effort);

function isSamePoint(left: MeasuredEffort, right: MeasuredEffort): boolean {
  if (Math.abs((left.intelligence ?? 0) - (right.intelligence ?? 0)) > 0.5) return false;
  if (left.costPerTask === null || right.costPerTask === null) {
    return left.costPerTask === right.costPerTask;
  }
  const scale = Math.max(left.costPerTask, right.costPerTask, 0.01);
  return Math.abs(left.costPerTask - right.costPerTask) / scale <= 0.08;
}

/**
 * Artificial Analysis leaves the effort out of the slug it measured at Max, so an unnamed point
 * above the named ones is Max for a model that has it. One that repeats a named point is dropped.
 */
function measuredEfforts(
  benchmarks: ReadonlyArray<ModelBenchmark>,
  offers: ReadonlyArray<ModelOffer>,
): ReadonlyArray<MeasuredEffort> {
  const points = benchmarks.map((benchmark) => ({
    effort: benchmark.effort,
    intelligence: benchmark.intelligence,
    costPerTask: benchmark.costPerTask ?? null,
    tokensPerSecond: benchmark.tokensPerSecond ?? null,
  }));
  const named = points.filter((point) => point.effort !== DEFAULT_EFFORT);
  const unnamed = points
    .filter((point) => point.effort === DEFAULT_EFFORT)
    .sort((left, right) => right.intelligence - left.intelligence)[0];
  const isMax =
    unnamed !== undefined &&
    offers.some((offer) => offersEffort(offer, "max")) &&
    named.every((point) => point.effort !== "max" && point.intelligence <= unnamed.intelligence);
  const all: MeasuredEffort[] =
    unnamed === undefined || named.some((point) => isSamePoint(point, unnamed))
      ? named
      : [...named, isMax ? { ...unnamed, effort: "max" } : unnamed];
  const runnable = all.filter(
    ({ effort }) =>
      effort === DEFAULT_EFFORT || offers.some((offer) => offersEffort(offer, effort)),
  );
  return runnable.length > 0 ? runnable.sort(byEffort) : [UNMEASURED];
}

/**
 * Joins the models the user's providers offer with their benchmarks. A model several providers
 * offer is one entry, and the earlier candidate is the one a pick runs on.
 */
export function compareModels(
  candidates: ReadonlyArray<ModelCandidate>,
  benchmarks: ReadonlyArray<ModelBenchmark>,
): ReadonlyArray<ComparedModel> {
  const index = indexBenchmarks(benchmarks);
  const entries = new Map<
    string,
    { group: BenchmarkGroup | null; candidates: ModelCandidate[]; offers: ModelOffer[] }
  >();
  for (const candidate of candidates) {
    const match = matchCandidate(index, candidate);
    const id = match?.group.key ?? `unrated:${candidate.slug}`;
    const entry = entries.get(id) ?? { group: match?.group ?? null, candidates: [], offers: [] };
    entry.candidates.push(candidate);
    entry.offers.push({
      instanceId: candidate.instanceId,
      slug: candidate.slug,
      fixedEffort: match?.fixedEffort ?? null,
      capabilities: candidate.capabilities,
    });
    entries.set(id, entry);
  }
  return [...entries].map(([id, { group, candidates: named, offers }]) => {
    const fixed = offers.every((offer) => offer.fixedEffort !== null);
    const label =
      named[offers.findIndex((offer) => offer.fixedEffort === null)]?.label ?? named[0]!.label;
    return {
      id,
      label: fixed ? label.replace(NAME_EFFORT, "") : label,
      creator: group?.creator ?? null,
      isLatest: named.some((candidate) => candidate.isLatest),
      offers,
      efforts: group ? measuredEfforts(group.benchmarks, offers) : [UNMEASURED],
    };
  });
}

/** The entry and effort the composer runs now. The effort is null when it was not measured. */
export function findSelected(
  models: ReadonlyArray<ComparedModel>,
  selection: ModelSelection,
): { readonly modelId: string; readonly effort: string | null } | null {
  for (const model of models) {
    const offer = model.offers.find(
      ({ instanceId, slug }) => instanceId === selection.instanceId && slug === selection.model,
    );
    if (!offer) continue;
    const effort =
      offer.fixedEffort ??
      getProviderOptionCurrentValue(
        reasoningSelect(
          offer.capabilities && {
            optionDescriptors: getProviderOptionDescriptors({
              caps: offer.capabilities,
              selections: selection.options,
            }),
          },
        ),
      );
    const measured =
      model.efforts.find((point) => point.effort === effort) ??
      model.efforts.find((point) => point.effort === DEFAULT_EFFORT);
    return { modelId: model.id, effort: measured?.effort ?? null };
  }
  return null;
}

/** The best score the model reaches at any effort, or null without benchmarks. */
export function peakIntelligence(model: ComparedModel): number | null {
  const scores = model.efforts.flatMap(({ intelligence }) => intelligence ?? []);
  return scores.length > 0 ? Math.max(...scores) : null;
}

/** Best first for intelligence and speed, cheapest first for cost. Unmeasured models are null. */
export function modelMetricBound(
  model: ComparedModel,
  kind: "intelligence" | "speed" | "cost",
): number | null {
  const values = model.efforts.flatMap((figures) => {
    const value =
      kind === "intelligence"
        ? figures.intelligence
        : kind === "speed"
          ? figures.tokensPerSecond
          : figures.costPerTask;
    return value === null ? [] : [value];
  });
  if (values.length === 0) return null;
  return kind === "cost" ? Math.min(...values) : Math.max(...values);
}

const STANDOUT_SHARE = 0.65;
const STANDOUTS_PER_CREATOR = 4;

/**
 * The models worth choosing between: the latest of each, near enough to the best score, and only a
 * few per lab so one that ships many sizes does not crowd out the rest. Strongest first.
 */
export function standoutModels(models: ReadonlyArray<ComparedModel>): ReadonlyArray<ComparedModel> {
  const ranked = models
    .flatMap((model) => {
      const peak = peakIntelligence(model);
      return peak === null || !model.isLatest ? [] : [{ model, peak }];
    })
    .sort((left, right) => right.peak - left.peak);
  const floor = (ranked[0]?.peak ?? 0) * STANDOUT_SHARE;
  const perCreator = new Map<string, number>();
  return ranked.flatMap(({ model, peak }) => {
    const creator = model.creator ?? "";
    const taken = perCreator.get(creator) ?? 0;
    if (peak < floor || taken >= STANDOUTS_PER_CREATOR) return [];
    perCreator.set(creator, taken + 1);
    return [model];
  });
}
