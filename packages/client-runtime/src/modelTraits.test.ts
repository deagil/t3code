import type { ProviderOptionDescriptor } from "@t3tools/contracts/model";
import { describe, expect, it } from "vite-plus/test";

import { buildTraitsTriggerDisplay, getDescriptorStringValue } from "./modelTraits.ts";

describe("buildTraitsTriggerDisplay", () => {
  it.each([
    { currentValue: undefined, defaultValue: undefined, value: null, label: "Thinking" },
    { currentValue: undefined, defaultValue: "high", value: "high", label: "High" },
    { currentValue: "low", defaultValue: undefined, value: "low", label: "Low" },
    { currentValue: "max", defaultValue: "high", value: "max", label: "Max" },
    { id: "effort", currentValue: undefined, defaultValue: undefined, value: null, label: "" },
  ])("labels Pi thinking without inventing a selection: $label ($value)", (input) => {
    const descriptor: Extract<ProviderOptionDescriptor, { type: "select" }> = {
      id: input.id ?? "thinking",
      label: "Thinking",
      type: "select",
      options: ["low", "high", "max"].map((id) => ({
        id,
        label: id[0]!.toUpperCase() + id.slice(1),
        ...(id === input.defaultValue ? { isDefault: true } : {}),
      })),
      ...(input.currentValue ? { currentValue: input.currentValue } : {}),
    };

    expect(
      buildTraitsTriggerDisplay({
        descriptors: [descriptor],
        primarySelectDescriptorId: descriptor.id,
        ultrathinkPromptControlled: false,
      }).label,
    ).toBe(input.label);
    expect(getDescriptorStringValue(descriptor)).toBe(input.value);
  });

  it("keeps the Fast indicator when a custom preset's tier labels are translated", () => {
    const display = buildTraitsTriggerDisplay({
      descriptors: [
        {
          id: "serviceTier",
          label: "Velocidad",
          type: "select",
          options: [
            { id: "default", label: "Estándar", isDefault: true },
            { id: "fast", label: "Rápido" },
          ],
          currentValue: "fast",
        },
      ],
      primarySelectDescriptorId: null,
      ultrathinkPromptControlled: false,
    });

    expect(display).toMatchObject({ label: "Rápido", speedIcon: "fast" });
  });

  it("leaves a default context window out of the trigger label", () => {
    const contextWindow: Extract<ProviderOptionDescriptor, { type: "select" }> = {
      id: "contextWindow",
      label: "Context",
      type: "select",
      currentValue: "256k",
      options: [
        { id: "256k", label: "256K", isDefault: true },
        { id: "500k", label: "500K" },
      ],
    };
    expect(
      buildTraitsTriggerDisplay({
        descriptors: [contextWindow],
        primarySelectDescriptorId: null,
        ultrathinkPromptControlled: false,
      }).label,
    ).toBe("");
    expect(
      buildTraitsTriggerDisplay({
        descriptors: [{ ...contextWindow, currentValue: "500k" }],
        primarySelectDescriptorId: null,
        ultrathinkPromptControlled: false,
      }).label,
    ).toBe("500K");
  });
});
