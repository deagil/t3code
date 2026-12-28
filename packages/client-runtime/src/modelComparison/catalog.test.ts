import type { ModelBenchmark } from "@t3tools/contracts/modelBenchmarks";
import { ProviderInstanceId } from "@t3tools/contracts/providerInstance";
import { describe, expect, it } from "vite-plus/test";

import { type ModelCandidate, compareModels, findSelected, resolveOffer } from "./catalog.ts";
import { recommendModels } from "./recommendations.ts";

const bench = (
  creator: string,
  base: string,
  effort: string,
  intelligence: number,
  costPerTask: number,
): ModelBenchmark => ({ creator, base, effort, intelligence, costPerTask });

const candidate = (
  slug: string,
  name: string,
  efforts: ReadonlyArray<string> = [],
  instance = "codex",
): ModelCandidate => ({
  instanceId: ProviderInstanceId.make(instance),
  slug,
  name,
  label: name,
  isLatest: true,
  capabilities: {
    optionDescriptors: [
      {
        id: "effort",
        label: "Reasoning",
        type: "select",
        options: efforts.map((id) => ({ id, label: id, isDefault: id === "medium" })),
      },
    ],
  },
});

const scores = (candidates: ReadonlyArray<ModelCandidate>, rows: ReadonlyArray<ModelBenchmark>) =>
  compareModels(candidates, rows).map((model) => model.efforts[0]?.intelligence ?? null);

describe("compareModels", () => {
  it("matches across punctuation and word order, but never another version", () => {
    const rows = [
      bench("anthropic", "claude-4-5-haiku", "default", 30, 1),
      bench("openai", "gpt-4-5", "default", 20, 1),
      bench("openai", "gpt-5-4", "default", 40, 1),
    ];
    expect(
      scores(
        [
          candidate("claude-haiku-4-5", "Claude Haiku 4.5"),
          candidate("gpt-5.4", "GPT-5.4"),
          candidate("gpt-4.5", "GPT-4.5"),
          candidate("gpt-5.4-mini", "GPT-5.4 Mini"),
        ],
        rows,
      ),
    ).toEqual([30, 40, 20, null]);
  });

  it("leaves a model two labs could own unmatched unless its slug names the lab", () => {
    const rows = [
      bench("one", "nova-2", "default", 30, 1),
      bench("two", "nova-2", "default", 50, 1),
    ];
    expect(scores([candidate("nova-2", "Nova 2")], rows)).toEqual([null]);
    expect(scores([candidate("router/two/nova-2", "Nova 2")], rows)).toEqual([50]);
  });

  it("offers only efforts a provider can run, and names the unlabeled top one Max", () => {
    const rows = [
      bench("openai", "gpt-6-1-sol", "minimal", 30, 0.05),
      bench("openai", "gpt-6-1-sol", "medium", 48, 0.2),
      bench("openai", "gpt-6-1-sol", "default", 52, 0.7),
    ];
    const [model] = compareModels(
      [candidate("gpt-6.1-sol", "GPT-6.1 Sol", ["low", "medium", "max"])],
      rows,
    );
    expect(model!.efforts.map(({ effort }) => effort)).toEqual(["medium", "max"]);
    expect(resolveOffer(model!, "max")).toMatchObject({
      offer: { slug: "gpt-6.1-sol" },
      option: { id: "effort", value: "max" },
    });
    expect(
      findSelected([model!], {
        instanceId: ProviderInstanceId.make("codex"),
        model: "gpt-6.1-sol",
        options: [{ id: "effort", value: "max" }],
      }),
    ).toEqual({ modelId: model!.id, effort: "max" });
  });

  it("runs an effort that is its own slug by that slug", () => {
    const rows = [
      bench("google", "gemini-3-8-flash", "low", 30, 0.1),
      bench("google", "gemini-3-8-flash", "high", 40, 0.3),
    ];
    const models = compareModels(
      ["low", "high"].map((effort) =>
        candidate(`gemini-3.8-flash-${effort}`, `Gemini 3.8 Flash (${effort})`, [], "antigravity"),
      ),
      rows,
    );
    expect(models).toHaveLength(1);
    expect(models[0]!.label).toBe("Gemini 3.8 Flash");
    expect(resolveOffer(models[0]!, "high")).toMatchObject({
      offer: { slug: "gemini-3.8-flash-high" },
      option: null,
    });
    expect(
      findSelected(models, {
        instanceId: ProviderInstanceId.make("antigravity"),
        model: "gemini-3.8-flash-low",
      }),
    ).toEqual({ modelId: models[0]!.id, effort: "low" });
  });
});

it("recommends three different models, dearest first", () => {
  const efforts = ["low", "medium", "high"];
  const models = compareModels(
    ["opus", "sonnet", "haiku"].map((name) => candidate(name, name, efforts)),
    [
      bench("lab", "opus", "high", 60, 3),
      bench("lab", "opus", "low", 47, 0.8),
      bench("lab", "sonnet", "medium", 46, 0.4),
      bench("lab", "haiku", "high", 43, 0.1),
    ],
  );
  const names = (offered: typeof models, best: number) =>
    recommendModels(offered, best).map(({ model, effort }) => `${model.label} ${effort}`);
  expect(names(models, 60)).toEqual(["opus low", "sonnet medium", "haiku high"]);
  // Without the leading model, what is on offer is still suggested, and never twice.
  expect(names(models.slice(2), 60)).toEqual(["haiku high"]);
});
