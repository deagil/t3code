import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { assert, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as TestClock from "effect/testing/TestClock";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";

import * as ServerSecretStore from "../auth/ServerSecretStore.ts";
import * as ServerConfig from "../config.ts";
import * as ModelBenchmarksService from "./ModelBenchmarksService.ts";

const row = (slug: string, intelligence: number) => ({
  slug,
  model_creator: { slug: "anthropic" },
  evaluations: {
    artificial_analysis_intelligence_index: String(intelligence),
    artificial_analysis_coding_index: null,
    artificial_analysis_agentic_index: null,
  },
  performance: { median_output_tokens_per_second: null },
  performance_v3: { mean_output_tokens_per_second: 84 },
  artificial_analysis_intelligence_index_cost: { cost_per_task: { total_cost: 1.5 } },
});

const layerFeed = (respond: (key: string | undefined, page: string | null) => Response) =>
  ModelBenchmarksService.layer.pipe(
    Layer.provide(
      Layer.succeed(
        HttpClient.HttpClient,
        HttpClient.make((request, url) =>
          Effect.succeed(
            HttpClientResponse.fromWeb(
              request,
              respond(request.headers["x-api-key"], url.searchParams.get("page")),
            ),
          ),
        ),
      ),
    ),
    Layer.provideMerge(ServerSecretStore.layer),
    Layer.provide(ServerConfig.layerTest(process.cwd(), { prefix: "model-benchmarks-test" })),
    Layer.provideMerge(Layer.merge(NodeServices.layer, NodeCrypto.layerSecureRandom)),
  );

it.effect("reads every page, and keeps the last figures when the feed fails later", () => {
  let isDown = false;
  return Effect.gen(function* () {
    const service = yield* ModelBenchmarksService.ModelBenchmarksService;
    assert.deepStrictEqual(yield* service.read, {
      hasApiKey: false,
      fetchedAtMs: null,
      problem: null,
      benchmarks: [],
    });
    const saved = yield* service.setApiKey("good");
    assert.deepStrictEqual(saved.benchmarks, [
      {
        creator: "anthropic",
        base: "claude-opus-5-6",
        effort: "high",
        intelligence: 55,
        costPerTask: 1.5,
        tokensPerSecond: 84,
      },
      {
        creator: "anthropic",
        base: "qwen-max",
        effort: "default",
        intelligence: 40,
        costPerTask: 1.5,
        tokensPerSecond: 84,
      },
    ]);

    isDown = true;
    yield* TestClock.adjust("25 hours");
    const stale = yield* service.read;
    assert.strictEqual(stale.problem, "unreachable");
    assert.deepStrictEqual(stale.benchmarks, saved.benchmarks);

    assert.isFalse((yield* service.setApiKey(null)).hasApiKey);
    assert.deepStrictEqual((yield* service.read).benchmarks, []);
  }).pipe(
    Effect.provide(
      layerFeed((_key, page) =>
        isDown
          ? new Response("", { status: 503 })
          : Response.json(
              page === "1"
                ? { data: [row("claude-opus-5-6-high", 55)], pagination: { has_more: true } }
                : { data: [row("qwen-max", 40)], pagination: { has_more: false } },
            ),
      ),
    ),
  );
});

it.effect("does not replace a working key with one the feed rejects", () =>
  Effect.gen(function* () {
    const service = yield* ModelBenchmarksService.ModelBenchmarksService;
    yield* service.setApiKey("good");
    const error = yield* service.setApiKey("bad").pipe(Effect.flip);
    assert.strictEqual(error.reason, "rejected");
    yield* TestClock.adjust("25 hours");
    const later = yield* service.read;
    assert.isTrue(later.hasApiKey);
    assert.isNull(later.problem);
  }).pipe(
    Effect.provide(
      layerFeed((key) =>
        key === "good"
          ? Response.json({ data: [row("claude-opus-5-6", 55)] })
          : new Response("", { status: 401 }),
      ),
    ),
  ),
);
