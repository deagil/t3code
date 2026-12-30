import { providerModelKey } from "@t3tools/client-runtime/model-ordering";
import {
  isReasoningSelect,
  selectableProviderOptionChoices,
  serviceTierSpeed,
} from "@t3tools/client-runtime/model-traits";
import type { ProviderOptionDescriptor, ProviderOptionSelection } from "@t3tools/contracts/model";
import type { ProviderInstanceId } from "@t3tools/contracts/providerInstance";
import {
  buildProviderOptionSelectionsFromDescriptors,
  getProviderOptionCurrentValue,
  getProviderOptionDescriptors,
  withImplicitFastModeDefault,
} from "@t3tools/shared/model";
import { getProviderModelCapabilities } from "../../providerModels";
import { isProviderInstancePickerReady, type ProviderInstanceEntry } from "../../providerInstances";
import type { ModelEsque } from "./providerIconUtils";

export type QuickPickerModelRef = {
  readonly instanceId: ProviderInstanceId;
  readonly slug: string;
};

export type QuickPickerRow = QuickPickerModelRef & {
  readonly name: string;
  readonly connected: boolean;
  readonly providerName: string;
};

export type EffortLevel = {
  readonly id: string;
  readonly label: string;
};

export type ContextSize = {
  readonly id: string;
  readonly label: string;
};

export type FastControl =
  | { readonly kind: "boolean"; readonly id: string; readonly on: boolean }
  | {
      readonly kind: "serviceTier";
      readonly id: string;
      readonly on: boolean;
      readonly onValue: string;
      readonly offValue: string;
    };

export type QuickModelSettings = {
  readonly effortOptionId: string | null;
  readonly effortLevels: ReadonlyArray<EffortLevel>;
  readonly effortId: string | null;
  readonly effortLabel: string | null;
  readonly fast: FastControl | null;
  readonly contexts: ReadonlyArray<ContextSize>;
  readonly contextId: string | null;
  readonly contextLabel: string | null;
  readonly options: ReadonlyArray<ProviderOptionSelection>;
};

export type QuickPickerKeyAction =
  | { readonly type: "close" }
  | { readonly type: "move"; readonly direction: -1 | 1 }
  | { readonly type: "pickHighlighted" }
  | { readonly type: "pickIndex"; readonly index: number }
  | { readonly type: "stepEffort"; readonly direction: -1 | 1 }
  | { readonly type: "toggleFast" }
  | { readonly type: "cycleContext" }
  | { readonly type: "openAllModels" };

const OFF_LEVELS = new Set(["off", "none"]);

export function quickPickerModelKey(model: QuickPickerModelRef): string {
  return providerModelKey(model.instanceId, model.slug);
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

export function resolveQuickPickerKey(input: {
  readonly key: string;
  readonly metaKey: boolean;
  readonly ctrlKey: boolean;
  readonly altKey: boolean;
  readonly shiftKey: boolean;
  readonly repeat: boolean;
  readonly isComposing: boolean;
  readonly typing: boolean;
}): QuickPickerKeyAction | null {
  if (input.typing || input.isComposing) return null;
  if (input.metaKey || input.ctrlKey || input.altKey) {
    if (
      (input.metaKey || input.ctrlKey) &&
      input.shiftKey &&
      (input.key === "m" || input.key === "M")
    ) {
      return { type: "openAllModels" };
    }
    return null;
  }
  if (input.key === "Escape") return { type: "close" };
  if (input.key === "ArrowUp") return { type: "move", direction: -1 };
  if (input.key === "ArrowDown") return { type: "move", direction: 1 };
  if (input.key === "Enter") return input.repeat ? null : { type: "pickHighlighted" };
  if (
    input.key === "a" ||
    input.key === "A" ||
    input.key === "ArrowLeft" ||
    input.key === "-" ||
    input.key === "_"
  ) {
    return { type: "stepEffort", direction: -1 };
  }
  if (
    input.key === "d" ||
    input.key === "D" ||
    input.key === "ArrowRight" ||
    input.key === "+" ||
    input.key === "="
  ) {
    return { type: "stepEffort", direction: 1 };
  }
  if (input.key === "f" || input.key === "F") return { type: "toggleFast" };
  if (input.key === "c" || input.key === "C") return { type: "cycleContext" };
  if (/^[1-9]$/.test(input.key)) return { type: "pickIndex", index: Number(input.key) - 1 };
  return null;
}

export function moveHighlight(
  ids: ReadonlyArray<string>,
  current: string | null,
  direction: -1 | 1,
): string | null {
  if (ids.length === 0) return null;
  const index = current === null ? -1 : ids.indexOf(current);
  if (index < 0) return direction < 0 ? (ids[ids.length - 1] ?? null) : (ids[0] ?? null);
  const next = Math.max(0, Math.min(ids.length - 1, index + direction));
  return ids[next] ?? null;
}

export function pickIndexFromBottom(
  connectedBottomFirst: ReadonlyArray<QuickPickerRow>,
  index: number,
): QuickPickerRow | null {
  return connectedBottomFirst[index] ?? null;
}

function findModelOption(
  options: ReadonlyArray<ModelEsque> | undefined,
  slug: string,
): ModelEsque | undefined {
  return options?.find((option) => option.slug === slug);
}

export function buildQuickPickerRows(input: {
  readonly favorites: ReadonlyArray<{
    readonly provider: ProviderInstanceId;
    readonly model: string;
  }>;
  readonly instanceEntries: ReadonlyArray<ProviderInstanceEntry>;
  readonly modelOptionsByInstance: ReadonlyMap<ProviderInstanceId, ReadonlyArray<ModelEsque>>;
  readonly current: QuickPickerModelRef;
}): QuickPickerRow[] {
  const entries = new Map(input.instanceEntries.map((entry) => [entry.instanceId, entry]));
  const seen = new Set<string>();
  const rows: QuickPickerRow[] = [];

  const push = (instanceId: ProviderInstanceId, slug: string) => {
    const key = providerModelKey(instanceId, slug);
    if (seen.has(key)) return;
    const entry = entries.get(instanceId);
    if (!entry) return;
    const option = findModelOption(input.modelOptionsByInstance.get(instanceId), slug);
    const connected = isProviderInstancePickerReady(entry) && option?.isUnavailable !== true;
    if (!option && connected && slug !== input.current.slug) return;
    seen.add(key);
    rows.push({
      instanceId,
      slug,
      name: option?.name ?? slug,
      connected,
      providerName: entry.displayName,
    });
  };

  if (input.favorites.length > 0) {
    for (const favorite of input.favorites) {
      push(favorite.provider, favorite.model);
    }
  } else {
    for (const option of input.modelOptionsByInstance.get(input.current.instanceId) ?? []) {
      if (option.isUnavailable && option.slug !== input.current.slug) continue;
      push(input.current.instanceId, option.slug);
    }
  }

  push(input.current.instanceId, input.current.slug);
  return rows;
}

function orderedEffortLevels(
  descriptor: Extract<ProviderOptionDescriptor, { type: "select" }>,
): EffortLevel[] {
  const choices = selectableProviderOptionChoices(descriptor);
  const listed = choices.filter((choice) => choice.id !== "ultracode");
  const levels = OFF_LEVELS.has(listed.at(-1)?.id ?? "") ? listed.toReversed() : listed;
  return levels.map((choice) => ({ id: choice.id, label: choice.label }));
}

function resolveFastControl(
  descriptors: ReadonlyArray<ProviderOptionDescriptor>,
): FastControl | null {
  const fastMode = descriptors.find(
    (descriptor) => descriptor.id === "fastMode" && descriptor.type === "boolean",
  );
  if (fastMode?.type === "boolean") {
    return { kind: "boolean", id: fastMode.id, on: fastMode.currentValue === true };
  }
  const serviceTier = descriptors.find(
    (descriptor) => descriptor.id === "serviceTier" && descriptor.type === "select",
  );
  if (serviceTier?.type !== "select") return null;
  const fastChoice = serviceTier.options.find((option) => serviceTierSpeed(option) === "fast");
  if (!fastChoice) return null;
  const current = getProviderOptionCurrentValue(serviceTier);
  const offValue =
    serviceTier.options.find((option) => option.isDefault)?.id ??
    serviceTier.options.find((option) => serviceTierSpeed(option) === null)?.id ??
    "default";
  return {
    kind: "serviceTier",
    id: serviceTier.id,
    on: serviceTierSpeed(serviceTier.options.find((option) => option.id === current)) === "fast",
    onValue: fastChoice.id,
    offValue,
  };
}

export function resolveQuickModelSettings(input: {
  readonly entry: ProviderInstanceEntry;
  readonly slug: string;
  readonly remembered: ReadonlyArray<ProviderOptionSelection> | undefined;
}): QuickModelSettings {
  const caps = getProviderModelCapabilities(input.entry.models, input.slug, input.entry.driverKind);
  const selections = withImplicitFastModeDefault(caps, input.remembered);
  const descriptors = getProviderOptionDescriptors({ caps, selections });
  const effortDescriptor = descriptors.find(isReasoningSelect) ?? null;
  const effortLevels = effortDescriptor ? orderedEffortLevels(effortDescriptor) : [];
  const effortValue = effortDescriptor
    ? getProviderOptionCurrentValue(effortDescriptor)
    : undefined;
  const effortId =
    typeof effortValue === "string" && effortLevels.some((level) => level.id === effortValue)
      ? effortValue
      : (effortLevels.find((level) => level.id === "medium")?.id ?? effortLevels[0]?.id ?? null);
  const effortLabel = effortLevels.find((level) => level.id === effortId)?.label ?? null;
  const contextDescriptor = descriptors.find(
    (descriptor) => descriptor.id === "contextWindow" && descriptor.type === "select",
  );
  const contexts =
    contextDescriptor?.type === "select"
      ? selectableProviderOptionChoices(contextDescriptor).map((choice) => ({
          id: choice.id,
          label: choice.label,
        }))
      : [];
  const contextValue =
    contextDescriptor?.type === "select"
      ? getProviderOptionCurrentValue(contextDescriptor)
      : undefined;
  const contextId =
    typeof contextValue === "string" && contexts.some((size) => size.id === contextValue)
      ? contextValue
      : (contexts[0]?.id ?? null);
  const options = buildProviderOptionSelectionsFromDescriptors(descriptors) ?? [];
  return {
    effortOptionId: effortDescriptor?.id ?? null,
    effortLevels,
    effortId,
    effortLabel,
    fast: resolveFastControl(descriptors),
    contexts,
    contextId,
    contextLabel: contexts.find((size) => size.id === contextId)?.label ?? null,
    options,
  };
}

function replaceOption(
  options: ReadonlyArray<ProviderOptionSelection>,
  id: string,
  value: string | boolean,
): ProviderOptionSelection[] {
  return [...options.filter((option) => option.id !== id), { id, value }];
}

export function stepQuickEffort(
  settings: QuickModelSettings,
  direction: -1 | 1,
): QuickModelSettings {
  if (settings.effortLevels.length < 2 || settings.effortId === null) return settings;
  const index = Math.max(
    0,
    settings.effortLevels.findIndex((level) => level.id === settings.effortId),
  );
  const next =
    settings.effortLevels[
      Math.max(0, Math.min(settings.effortLevels.length - 1, index + direction))
    ];
  if (!next || next.id === settings.effortId) return settings;
  if (!settings.effortOptionId) return settings;
  return {
    ...settings,
    effortId: next.id,
    effortLabel: next.label,
    options: replaceOption(settings.options, settings.effortOptionId, next.id),
  };
}

export function setQuickEffort(settings: QuickModelSettings, effortId: string): QuickModelSettings {
  const level = settings.effortLevels.find((candidate) => candidate.id === effortId);
  if (!level || settings.effortId === effortId) return settings;
  if (!settings.effortOptionId) return settings;
  return {
    ...settings,
    effortId: level.id,
    effortLabel: level.label,
    options: replaceOption(settings.options, settings.effortOptionId, level.id),
  };
}

export function toggleQuickFast(settings: QuickModelSettings): QuickModelSettings {
  if (!settings.fast) return settings;
  switch (settings.fast.kind) {
    case "boolean":
      return {
        ...settings,
        fast: { ...settings.fast, on: !settings.fast.on },
        options: replaceOption(settings.options, settings.fast.id, !settings.fast.on),
      };
    case "serviceTier": {
      const on = !settings.fast.on;
      return {
        ...settings,
        fast: { ...settings.fast, on },
        options: replaceOption(
          settings.options,
          settings.fast.id,
          on ? settings.fast.onValue : settings.fast.offValue,
        ),
      };
    }
    default: {
      const exhaustive: never = settings.fast;
      return exhaustive;
    }
  }
}

export function cycleQuickContext(settings: QuickModelSettings): QuickModelSettings {
  if (settings.contexts.length < 2 || settings.contextId === null) return settings;
  const index = settings.contexts.findIndex((size) => size.id === settings.contextId);
  const next = settings.contexts[(index + 1) % settings.contexts.length];
  if (!next) return settings;
  return {
    ...settings,
    contextId: next.id,
    contextLabel: next.label,
    options: replaceOption(settings.options, "contextWindow", next.id),
  };
}

export function rememberedOptionsFor(
  sticky: Partial<
    Record<ProviderInstanceId, Partial<Record<string, ReadonlyArray<ProviderOptionSelection>>>>
  >,
  instanceId: ProviderInstanceId,
  slug: string,
  current: {
    readonly instanceId: ProviderInstanceId;
    readonly slug: string;
    readonly options: ReadonlyArray<ProviderOptionSelection> | undefined;
  },
): ReadonlyArray<ProviderOptionSelection> | undefined {
  if (current.instanceId === instanceId && current.slug === slug) {
    return current.options ?? sticky[instanceId]?.[slug];
  }
  return sticky[instanceId]?.[slug];
}
