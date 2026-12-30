import {
  type ComparedModel,
  type ModelCandidate,
  compareModels,
  findSelected,
  resolveOffer,
  standoutModels,
} from "@t3tools/client-runtime/model-comparison/catalog";
import { ratingScales } from "@t3tools/client-runtime/model-comparison/ratings";
import { recommendModels } from "@t3tools/client-runtime/model-comparison/recommendations";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { ModelBenchmark, ModelBenchmarks } from "@t3tools/contracts/modelBenchmarks";
import { useAtomValue } from "@effect/atom-react";
import { useSearch } from "@tanstack/react-router";
import { T, useGT, useLocale, Var } from "gt-react";
import { useState } from "react";

import type { ProviderInstanceEntry } from "../../providerInstances";
import { usePrimaryEnvironmentId } from "../../state/environments";
import { useEnvironmentQuery } from "../../state/query";
import { serverEnvironment } from "../../state/server";
import { useAtomCommand } from "../../state/use-atom-command";
import { AppRouteModal, AppRouteModalClose } from "../AppRouteModal";
import { ProviderInstanceIcon } from "../chat/ProviderInstanceIcon";
import { getDisplayModelName, isSupersededModel } from "../chat/providerIconUtils";
import { Button, InlineButton } from "../ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "../ui/empty";
import { ScrollArea } from "../ui/scroll-area";
import { Skeleton } from "../ui/skeleton";
import { WorkspacePageContainer } from "../WorkspacePageContainer";
import { BenchmarkKeyForm } from "./BenchmarkKeyForm";
import { type ComposerModelTarget, useComposerModelTarget } from "./composerModelTarget";
import { ModelsHeader, useModelProviders } from "./ModelsHeader";
import { ModelsOverview } from "./ModelsOverview";
import { modelsViewAtom } from "./modelsView";

const SOURCE_URL = "https://artificialanalysis.ai";

/** The composer's own provider first, so a model two providers offer stays on the current one. */
function modelCandidates(
  entries: ReadonlyArray<ProviderInstanceEntry>,
  target: ComposerModelTarget | null,
): ReadonlyArray<ModelCandidate> {
  const current = target?.selection.instanceId;
  return entries
    .toSorted(
      (left, right) => Number(right.instanceId === current) - Number(left.instanceId === current),
    )
    .flatMap((entry) => {
      const shown = target?.modelOptionsByInstance.get(entry.instanceId);
      const shownSlugs = shown && new Set(shown.map(({ slug }) => slug));
      return entry.models
        .filter(({ slug }) => !shownSlugs || shownSlugs.has(slug))
        .map((model) => ({
          instanceId: entry.instanceId,
          slug: model.slug,
          name: model.name,
          label: getDisplayModelName(model, { catalog: entry.models }),
          isLatest: model.isLegacy !== true && !isSupersededModel(model, entry.models),
          capabilities: model.capabilities,
        }));
    });
}

export function ModelsPage() {
  const gt = useGT();
  const { composer } = useSearch({ from: "/_chat/models" });
  const target = useComposerModelTarget(composer);
  const primaryEnvironmentId = usePrimaryEnvironmentId();
  const environmentId = target?.environmentId ?? primaryEnvironmentId;

  return (
    <AppRouteModal label={gt`Compare models`}>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex min-h-12 shrink-0 items-center justify-between gap-1 border-b ps-5 pe-2">
          <ModelsHeader environmentId={environmentId} target={target} />
          <AppRouteModalClose />
        </header>
        <ScrollArea className="min-h-0 flex-1" observeContent>
          <WorkspacePageContainer width="wide">
            {environmentId === null ? (
              <p className="text-sm text-muted-foreground">
                <T>Connect an environment to compare its models.</T>
              </p>
            ) : (
              <EnvironmentModels
                key={environmentId}
                environmentId={environmentId}
                target={target}
              />
            )}
          </WorkspacePageContainer>
        </ScrollArea>
      </div>
    </AppRouteModal>
  );
}

function EnvironmentModels({
  environmentId,
  target,
}: {
  readonly environmentId: EnvironmentId;
  readonly target: ComposerModelTarget | null;
}) {
  const query = useEnvironmentQuery(
    serverEnvironment.modelBenchmarks({ environmentId, input: {} }),
  );
  const entries = useModelProviders(environmentId, target);

  if (query.data === null) {
    if (query.error === null) return <ComparisonSkeleton />;
    return (
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <p>{query.error}</p>
        <Button size="xs" variant="outline" onClick={query.refresh}>
          <T>Try again</T>
        </Button>
      </div>
    );
  }
  if (!query.data.hasApiKey) {
    return (
      <Empty size="compact">
        <EmptyHeader>
          <EmptyTitle>
            <T>Add a benchmark key</T>
          </EmptyTitle>
          <EmptyDescription>
            <T>
              Scores, speeds and prices come from{" "}
              <a
                href={SOURCE_URL}
                target="_blank"
                rel="noreferrer noopener"
                className="underline underline-offset-2"
              >
                Artificial Analysis
              </a>
              . Create a free API key there and paste it here. It stays on this machine.
            </T>
          </EmptyDescription>
        </EmptyHeader>
        <BenchmarkKeyForm environmentId={environmentId} onSaved={query.refresh} />
      </Empty>
    );
  }
  return (
    <>
      <ModelComparison
        environmentId={environmentId}
        entries={entries}
        benchmarks={query.data.benchmarks}
        problem={query.data.problem}
        target={target}
      />
      <BenchmarkSource environmentId={environmentId} data={query.data} onChanged={query.refresh} />
    </>
  );
}

function ModelComparison({
  environmentId,
  entries,
  benchmarks,
  problem,
  target,
}: {
  readonly environmentId: EnvironmentId;
  readonly entries: ReadonlyArray<ProviderInstanceEntry>;
  readonly benchmarks: ReadonlyArray<ModelBenchmark>;
  readonly problem: ModelBenchmarks["problem"];
  readonly target: ComposerModelTarget | null;
}) {
  const gt = useGT();
  const view = useAtomValue(modelsViewAtom);
  // The saved provider may belong to another environment.
  const providerFilter =
    entries.find(({ instanceId }) => instanceId === view.provider)?.instanceId ?? null;
  const shownEntries = entries.filter(
    ({ instanceId }) => providerFilter === null || instanceId === providerFilter,
  );
  const models = compareModels(modelCandidates(shownEntries, target), benchmarks);
  const scales = ratingScales(benchmarks);
  const standouts = standoutModels(models);
  const selected = target ? findSelected(models, target.selection) : null;

  const disabledReason = (model: ComparedModel, effort: string) => {
    const run = resolveOffer(model, effort);
    return run && target ? target.getDisabledReason(run.offer.instanceId, run.offer.slug) : null;
  };
  const pick = target?.canPick
    ? (model: ComparedModel, effort: string) => {
        const run = resolveOffer(model, effort);
        if (!run || disabledReason(model, effort) !== null) return;
        target.pick(run.offer.instanceId, run.offer.slug, run.option);
      }
    : null;
  // A started thread is often tied to its provider, so suggest what it can still run.
  const usable = pick
    ? standouts.filter((model) =>
        model.efforts.some(({ effort }) => disabledReason(model, effort) === null),
      )
    : standouts;
  const frame =
    providerFilter === null
      ? standouts
      : standoutModels(compareModels(modelCandidates(entries, target), benchmarks));
  const picks = recommendModels(usable.length > 0 ? usable : standouts, scales.bestIntelligence);
  const pickTitles = {
    capable: gt`Most capable`,
    balanced: gt`Best balance`,
    efficient: gt`Most efficient`,
  };
  const providerIcon = (model: ComparedModel, effort: string) => {
    const instanceId = resolveOffer(model, effort)?.offer.instanceId;
    const entry = entries.find((candidate) => candidate.instanceId === instanceId);
    return entry ? (
      <ProviderInstanceIcon
        driverKind={entry.driverKind}
        displayName={entry.displayName}
        iconClassName="size-3.5"
      />
    ) : null;
  };

  const problemNotice = problem ? (
    <p role="status" className="text-sm text-warning-foreground">
      {problem === "rejected_key"
        ? gt`Artificial Analysis no longer accepts the saved API key, so these figures may be old.`
        : gt`Artificial Analysis could not be reached, so these figures may be old.`}
    </p>
  ) : null;

  return (
    <>
      {problemNotice}
      <ModelsOverview
        environmentId={environmentId}
        models={models}
        standouts={standouts}
        frame={frame}
        scales={scales}
        picks={picks}
        pickTitles={pickTitles}
        selected={selected}
        providerIcon={providerIcon}
        disabledReason={disabledReason}
        onPick={pick}
      />
    </>
  );
}

function BenchmarkSource({
  environmentId,
  data,
  onChanged,
}: {
  readonly environmentId: EnvironmentId;
  readonly data: ModelBenchmarks;
  readonly onChanged: () => void;
}) {
  const locale = useLocale();
  const [changingKey, setChangingKey] = useState(false);
  const canChangeKey = useAtomValue(
    serverEnvironment.setModelBenchmarksApiKey.permissionAtom(environmentId),
  );
  const saveApiKey = useAtomCommand(serverEnvironment.setModelBenchmarksApiKey);
  const updated =
    data.fetchedAtMs === null
      ? null
      : new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(data.fetchedAtMs);
  return (
    <footer className="flex flex-col gap-3 text-xs text-muted-foreground">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>
          <T>
            Benchmarks by{" "}
            <a
              href={SOURCE_URL}
              target="_blank"
              rel="noreferrer noopener"
              className="underline underline-offset-2"
            >
              Artificial Analysis
            </a>
          </T>
          {updated ? (
            <>
              {", "}
              <T>
                updated <Var>{updated}</Var>
              </T>
            </>
          ) : null}
        </span>
        <span>
          <T>
            Coding and agentic indices are unavailable. Artificial Analysis no longer publishes
            them.
          </T>
        </span>
        {canChangeKey ? (
          <>
            <InlineButton tone="muted" onClick={() => setChangingKey(!changingKey)}>
              <T>Change key</T>
            </InlineButton>
            <InlineButton
              tone="muted"
              onClick={async () => {
                const result = await saveApiKey({ environmentId, input: { apiKey: null } });
                if (result._tag === "Success") onChanged();
              }}
            >
              <T>Remove key</T>
            </InlineButton>
          </>
        ) : null}
      </div>
      {changingKey ? (
        <BenchmarkKeyForm
          environmentId={environmentId}
          onSaved={() => {
            setChangingKey(false);
            onChanged();
          }}
        />
      ) : null}
    </footer>
  );
}

function ComparisonSkeleton() {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        {["capable", "balanced", "efficient"].map((kind) => (
          <Skeleton key={kind} shape="card" className="h-36" />
        ))}
      </div>
      <Skeleton shape="card" className="h-80" />
    </>
  );
}
