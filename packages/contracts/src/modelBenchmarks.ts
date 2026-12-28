import * as Schema from "effect/Schema";

import { TrimmedNonEmptyString } from "./baseSchemas.ts";

/** One model at one reasoning effort, as Artificial Analysis measured it. */
export const ModelBenchmark = Schema.Struct({
  creator: TrimmedNonEmptyString,
  /** The model's slug without its effort, so every effort of a model shares it. */
  base: TrimmedNonEmptyString,
  /** `default` when the source names no effort. */
  effort: TrimmedNonEmptyString,
  intelligence: Schema.Finite,
  /** USD to finish one benchmark task. */
  costPerTask: Schema.optionalKey(Schema.Finite),
  tokensPerSecond: Schema.optionalKey(Schema.Finite),
});
export type ModelBenchmark = typeof ModelBenchmark.Type;

export const ModelBenchmarks = Schema.Struct({
  hasApiKey: Schema.Boolean,
  fetchedAtMs: Schema.NullOr(Schema.Finite),
  /** Why the last fetch failed. Older benchmarks stay in place when there are any. */
  problem: Schema.NullOr(Schema.Literals(["rejected_key", "unreachable"])),
  benchmarks: Schema.Array(ModelBenchmark),
});
export type ModelBenchmarks = typeof ModelBenchmarks.Type;

export const ModelBenchmarksSetApiKeyInput = Schema.Struct({
  /** Null removes the key and the benchmarks fetched with it. */
  apiKey: Schema.NullOr(TrimmedNonEmptyString),
});
export type ModelBenchmarksSetApiKeyInput = typeof ModelBenchmarksSetApiKeyInput.Type;

export class ModelBenchmarksApiKeyError extends Schema.TaggedError<ModelBenchmarksApiKeyError>()(
  "ModelBenchmarksApiKeyError",
  { reason: Schema.Literals(["rejected", "not_saved"]) },
) {
  override get message(): string {
    return this.reason === "rejected"
      ? "Artificial Analysis did not accept this API key."
      : "The API key could not be saved on this machine.";
  }
}
