import {
  ModelBenchmark,
  type ModelBenchmarks,
  ModelBenchmarksApiKeyError,
} from "@t3tools/contracts/modelBenchmarks";
import { writeFileStringAtomically } from "@t3tools/shared/atomicWrite";
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import * as Semaphore from "effect/Semaphore";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";

import * as ServerSecretStore from "../auth/ServerSecretStore.ts";
import * as ServerConfig from "../config.ts";
import { parseBenchmarkPage } from "./artificialAnalysis.ts";

const FEED_URL = "https://artificialanalysis.ai/api/v2/language/models/free";
const API_KEY_SECRET = "artificial-analysis-api-key";
const TTL_MS = 24 * 60 * 60 * 1000;
const RETRY_MS = 5 * 60 * 1000;
const PAGE_TIMEOUT_MS = 15_000;
const MAX_PAGES = 10;

const CacheFile = Schema.fromJsonString(
  Schema.Struct({ fetchedAtMs: Schema.Finite, benchmarks: Schema.Array(ModelBenchmark) }),
);
const decodeCache = Schema.decodeUnknownEffect(CacheFile);
const encodeCache = Schema.encodeEffect(CacheFile);

class FeedError extends Schema.TaggedError<FeedError>()("ModelBenchmarksFeedError", {
  problem: Schema.Literals(["rejected_key", "unreachable"]),
}) {}

const unreachable = () => new FeedError({ problem: "unreachable" });

export class ModelBenchmarksService extends Context.Service<
  ModelBenchmarksService,
  {
    /** Refetches when the saved copy is a day old. Never fails: `problem` says what went wrong. */
    readonly read: Effect.Effect<ModelBenchmarks>;
    /** Checks a new key against the feed before saving it. */
    readonly setApiKey: (
      apiKey: string | null,
    ) => Effect.Effect<ModelBenchmarks, ModelBenchmarksApiKeyError>;
  }
>()("t3/modelBenchmarks/ModelBenchmarksService") {}

const make = Effect.gen(function* () {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const config = yield* ServerConfig.ServerConfig;
  const secrets = yield* ServerSecretStore.ServerSecretStore;
  const httpClient = yield* HttpClient.HttpClient;
  const lock = yield* Semaphore.make(1);
  const cachePath = path.join(config.stateDir, "model-benchmarks.json");

  let benchmarks: ReadonlyArray<ModelBenchmark> = [];
  let fetchedAtMs: number | null = null;
  let lastAttemptMs: number | null = null;
  let problem: ModelBenchmarks["problem"] = null;

  const loadCache = yield* Effect.cached(
    fileSystem.readFileString(cachePath).pipe(
      Effect.flatMap(decodeCache),
      Effect.map((cache) => {
        benchmarks = cache.benchmarks;
        fetchedAtMs = cache.fetchedAtMs;
      }),
      Effect.ignoreCause,
    ),
  );

  const readApiKey = secrets.get(API_KEY_SECRET).pipe(
    Effect.map(
      Option.match({
        onNone: () => null,
        onSome: (bytes) => new TextDecoder().decode(bytes) || null,
      }),
    ),
    Effect.catch((error) =>
      Effect.logWarning("Could not read the Artificial Analysis API key", { error }).pipe(
        Effect.as(null),
      ),
    ),
  );

  const fetchPage = Effect.fn("ModelBenchmarksService.fetchPage")(function* (
    apiKey: string,
    page: number,
  ) {
    const response = yield* httpClient
      .execute(
        HttpClientRequest.get(FEED_URL).pipe(
          HttpClientRequest.setUrlParam("page", String(page)),
          HttpClientRequest.setHeader("x-api-key", apiKey),
        ),
      )
      .pipe(Effect.mapError(unreachable));
    if (response.status === 401 || response.status === 403) {
      return yield* new FeedError({ problem: "rejected_key" });
    }
    if (response.status !== 200) return yield* unreachable();
    const parsed = parseBenchmarkPage(yield* response.json.pipe(Effect.mapError(unreachable)));
    return parsed ?? (yield* unreachable());
  });

  const fetchAll = Effect.fn("ModelBenchmarksService.fetchAll")(function* (apiKey: string) {
    const all: ModelBenchmark[] = [];
    for (let page = 1; page <= MAX_PAGES; page += 1) {
      const next = yield* fetchPage(apiKey, page).pipe(
        Effect.timeoutOrElse({
          duration: PAGE_TIMEOUT_MS,
          orElse: () => Effect.fail(unreachable()),
        }),
      );
      all.push(...next.benchmarks);
      if (!next.hasMore) break;
    }
    // An empty feed is a changed format, and must not replace benchmarks that work.
    if (all.length === 0) return yield* unreachable();
    return all;
  });

  const refresh = Effect.fn("ModelBenchmarksService.refresh")(function* (apiKey: string) {
    const now = yield* Clock.currentTimeMillis;
    lastAttemptMs = now;
    const fetched = yield* fetchAll(apiKey).pipe(
      Effect.catch((error) =>
        Effect.sync(() => {
          problem = error.problem;
          return null;
        }),
      ),
    );
    if (fetched === null) return;
    benchmarks = fetched;
    fetchedAtMs = now;
    problem = null;
    yield* encodeCache({ fetchedAtMs: now, benchmarks: fetched }).pipe(
      Effect.flatMap((contents) => writeFileStringAtomically({ filePath: cachePath, contents })),
      Effect.provideService(FileSystem.FileSystem, fileSystem),
      Effect.provideService(Path.Path, path),
      Effect.ignoreCause,
    );
  });

  const clear = Effect.gen(function* () {
    benchmarks = [];
    fetchedAtMs = null;
    lastAttemptMs = null;
    problem = null;
    yield* fileSystem.remove(cachePath, { force: true }).pipe(Effect.ignore);
  });

  const snapshot = (hasApiKey: boolean): ModelBenchmarks =>
    hasApiKey
      ? { hasApiKey, fetchedAtMs, problem, benchmarks }
      : { hasApiKey, fetchedAtMs: null, problem: null, benchmarks: [] };

  const read = Effect.gen(function* () {
    const apiKey = yield* readApiKey;
    if (apiKey === null) return snapshot(false);
    yield* loadCache;
    const now = yield* Clock.currentTimeMillis;
    const isWithin = (sinceMs: number | null, windowMs: number) =>
      sinceMs !== null && now >= sinceMs && now - sinceMs < windowMs;
    if (!isWithin(fetchedAtMs, TTL_MS) && !isWithin(lastAttemptMs, RETRY_MS)) {
      yield* refresh(apiKey);
    }
    return snapshot(true);
  }).pipe(lock.withPermits(1), Effect.withSpan("ModelBenchmarksService.read"));

  const saveFailed = () => new ModelBenchmarksApiKeyError({ reason: "not_saved" });

  const setApiKey = Effect.fn("ModelBenchmarksService.setApiKey")(function* (
    apiKey: string | null,
  ) {
    yield* loadCache;
    if (apiKey === null) {
      yield* secrets.remove(API_KEY_SECRET).pipe(Effect.mapError(saveFailed));
      yield* clear;
      return snapshot(false);
    }
    // A key with other characters cannot be sent in a header, so it is a bad paste.
    if (!/^[\x21-\x7e]+$/.test(apiKey)) {
      return yield* new ModelBenchmarksApiKeyError({ reason: "rejected" });
    }
    const previousProblem = problem;
    yield* refresh(apiKey);
    if (problem === "rejected_key") {
      problem = previousProblem;
      return yield* new ModelBenchmarksApiKeyError({ reason: "rejected" });
    }
    yield* secrets
      .set(API_KEY_SECRET, new TextEncoder().encode(apiKey))
      .pipe(Effect.mapError(saveFailed));
    return snapshot(true);
  }, lock.withPermits(1));

  return ModelBenchmarksService.of({ read, setApiKey });
});

export const layer = Layer.effect(ModelBenchmarksService, make);
