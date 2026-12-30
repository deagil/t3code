import { ProviderDriverKind, ProviderInstanceId } from "@t3tools/contracts/providerInstance";
import { createModelCapabilities } from "@t3tools/shared/model";
import { describe, expect, it } from "vite-plus/test";

import { deriveProviderInstanceEntries } from "../../providerInstances";
import {
  buildQuickPickerRows,
  cycleQuickContext,
  moveHighlight,
  pickIndexFromBottom,
  rememberedOptionsFor,
  resolveQuickModelSettings,
  resolveQuickPickerKey,
  setQuickEffort,
  stepQuickEffort,
  toggleQuickFast,
  type QuickModelSettings,
} from "./quickModelPicker.logic";

const claudeId = ProviderInstanceId.make("claude");
const grokId = ProviderInstanceId.make("grok");

function key(partial: Partial<Parameters<typeof resolveQuickPickerKey>[0]> & { key: string }) {
  return resolveQuickPickerKey({
    metaKey: false,
    ctrlKey: false,
    altKey: false,
    shiftKey: false,
    repeat: false,
    isComposing: false,
    typing: false,
    ...partial,
  });
}

function entries() {
  return deriveProviderInstanceEntries([
    {
      instanceId: claudeId,
      driver: ProviderDriverKind.make("claudeAgent"),
      enabled: true,
      installed: true,
      version: null,
      status: "ready",
      auth: { status: "authenticated" },
      checkedAt: "2026-01-01T00:00:00.000Z",
      models: [
        {
          slug: "opus",
          name: "Opus 5.6",
          isCustom: false,
          capabilities: createModelCapabilities({
            optionDescriptors: [
              {
                id: "effort",
                label: "Effort",
                type: "select",
                currentValue: "medium",
                options: [
                  { id: "low", label: "Low" },
                  { id: "medium", label: "Medium" },
                  { id: "high", label: "High" },
                ],
              },
              {
                id: "contextWindow",
                label: "Context",
                type: "select",
                currentValue: "200k",
                options: [
                  { id: "200k", label: "200K" },
                  { id: "1m", label: "1M" },
                ],
              },
            ],
          }),
        },
        {
          slug: "haiku",
          name: "Haiku 5.5",
          isCustom: false,
          capabilities: createModelCapabilities({
            optionDescriptors: [
              {
                id: "effort",
                label: "Effort",
                type: "select",
                currentValue: "low",
                options: [
                  { id: "low", label: "Low" },
                  { id: "medium", label: "Medium" },
                ],
              },
              {
                id: "fastMode",
                label: "Fast",
                type: "boolean",
                currentValue: false,
              },
            ],
          }),
        },
      ],
      slashCommands: [],
      skills: [],
    },
    {
      instanceId: grokId,
      driver: ProviderDriverKind.make("grok"),
      enabled: true,
      installed: true,
      version: null,
      status: "error",
      auth: { status: "authenticated" },
      checkedAt: "2026-01-01T00:00:00.000Z",
      models: [{ slug: "opus", name: "Opus 5.6", isCustom: false, capabilities: null }],
      slashCommands: [],
      skills: [],
    },
  ]);
}

describe("quick picker keyboard", () => {
  it("maps open-menu keys and ignores typing in a search field", () => {
    expect(key({ key: "ArrowDown" })).toEqual({ type: "move", direction: 1 });
    expect(key({ key: "ArrowUp" })).toEqual({ type: "move", direction: -1 });
    expect(key({ key: "Enter" })).toEqual({ type: "pickHighlighted" });
    expect(key({ key: "a" })).toEqual({ type: "stepEffort", direction: -1 });
    expect(key({ key: "D" })).toEqual({ type: "stepEffort", direction: 1 });
    expect(key({ key: "ArrowLeft" })).toEqual({ type: "stepEffort", direction: -1 });
    expect(key({ key: "+" })).toEqual({ type: "stepEffort", direction: 1 });
    expect(key({ key: "f" })).toEqual({ type: "toggleFast" });
    expect(key({ key: "c" })).toEqual({ type: "cycleContext" });
    expect(key({ key: "3" })).toEqual({ type: "pickIndex", index: 2 });
    expect(key({ key: "Escape" })).toEqual({ type: "close" });
    expect(key({ key: "m", metaKey: true, shiftKey: true })).toEqual({ type: "openAllModels" });
    expect(key({ key: "a", typing: true })).toBeNull();
    expect(key({ key: "f", typing: true })).toBeNull();
    expect(key({ key: "c", isComposing: true })).toBeNull();
  });

  it("moves the highlight without wrapping and picks from the bottom", () => {
    expect(moveHighlight(["top", "mid", "bottom"], "mid", 1)).toBe("bottom");
    expect(moveHighlight(["top", "mid", "bottom"], "bottom", 1)).toBe("bottom");
    expect(moveHighlight(["top", "mid", "bottom"], null, -1)).toBe("bottom");
    const rows = [
      {
        instanceId: claudeId,
        slug: "opus",
        name: "Opus",
        connected: true,
        providerName: "Claude",
      },
      {
        instanceId: claudeId,
        slug: "haiku",
        name: "Haiku",
        connected: true,
        providerName: "Claude",
      },
    ];
    expect(pickIndexFromBottom(rows, 0)?.slug).toBe("opus");
    expect(pickIndexFromBottom(rows, 1)?.slug).toBe("haiku");
    expect(pickIndexFromBottom(rows, 8)).toBeNull();
  });
});

describe("remembered settings per model", () => {
  it("reads each model's own effort, fast and context, and falls back to the live pick", () => {
    const sticky = {
      [claudeId]: {
        opus: [
          { id: "effort", value: "high" },
          { id: "contextWindow", value: "1m" },
        ],
        haiku: [
          { id: "effort", value: "medium" },
          { id: "fastMode", value: true },
        ],
      },
    };
    expect(
      rememberedOptionsFor(sticky, claudeId, "haiku", {
        instanceId: claudeId,
        slug: "opus",
        options: [{ id: "effort", value: "low" }],
      }),
    ).toEqual([
      { id: "effort", value: "medium" },
      { id: "fastMode", value: true },
    ]);
    expect(
      rememberedOptionsFor(sticky, claudeId, "opus", {
        instanceId: claudeId,
        slug: "opus",
        options: [{ id: "effort", value: "low" }],
      }),
    ).toEqual([{ id: "effort", value: "low" }]);
  });

  it("steps effort, toggles fast, and cycles context on that model's capabilities", () => {
    const [claude] = entries();
    if (!claude) throw new Error("expected Claude");
    const opus = resolveQuickModelSettings({
      entry: claude,
      slug: "opus",
      remembered: [
        { id: "effort", value: "medium" },
        { id: "contextWindow", value: "200k" },
      ],
    });
    expect(opus.effortLabel).toBe("Medium");
    expect(opus.fast).toBeNull();
    expect(opus.contexts.map((size) => size.label)).toEqual(["200K", "1M"]);
    expect(stepQuickEffort(opus, 1).effortLabel).toBe("High");
    expect(cycleQuickContext(opus).contextLabel).toBe("1M");

    const haiku = resolveQuickModelSettings({
      entry: claude,
      slug: "haiku",
      remembered: [{ id: "fastMode", value: false }],
    });
    expect(haiku.fast?.on).toBe(false);
    expect(haiku.contexts).toEqual([]);
    expect(toggleQuickFast(haiku).fast?.on).toBe(true);
    expect(setQuickEffort(haiku, "medium").effortLabel).toBe("Medium");
    expect(cycleQuickContext(haiku)).toEqual(haiku);
    expect(toggleQuickFast(opus)).toEqual(opus);
  });

  it("keeps disconnected favorites visible and restores remembered effort labels", () => {
    const instanceEntries = entries();
    const rows = buildQuickPickerRows({
      favorites: [
        { provider: claudeId, model: "opus" },
        { provider: grokId, model: "opus" },
      ],
      instanceEntries,
      modelOptionsByInstance: new Map([
        [claudeId, [{ slug: "opus", name: "Opus 5.6" }]],
        [grokId, [{ slug: "opus", name: "Opus 5.6" }]],
      ]),
      current: { instanceId: claudeId, slug: "opus" },
    });
    expect(rows.map((row) => `${row.instanceId}:${row.slug}:${row.connected}`)).toEqual([
      "claude:opus:true",
      "grok:opus:false",
    ]);
    const grok = instanceEntries.find((entry) => entry.instanceId === grokId);
    if (!grok) throw new Error("expected Grok");
    const settings: QuickModelSettings = resolveQuickModelSettings({
      entry: grok,
      slug: "opus",
      remembered: undefined,
    });
    expect(settings.effortLevels).toEqual([]);
  });
});
