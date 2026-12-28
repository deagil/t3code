import { useAtomValue } from "@effect/atom-react";
import { scopedThreadKey } from "@t3tools/client-runtime/environment";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { ProviderOptionSelection } from "@t3tools/contracts/model";
import type { ModelSelection } from "@t3tools/contracts/modelSelection";
import type { ProviderInstanceId } from "@t3tools/contracts/providerInstance";
import * as Atom from "effect/reactivity/Atom";
import { useEffect } from "react";

import type { ProviderInstanceEntry } from "../../providerInstances";
import { appAtomRegistry } from "../../rpc/atomRegistry";
import type { ThreadRouteTarget } from "../../threadRoutes";
import { getAppModalReturnThreadTarget } from "../sidebar/mainAppLocation";

/** What a mounted composer lets the Models page read and change. */
export interface ComposerModelTarget {
  readonly environmentId: EnvironmentId;
  readonly instanceEntries: ReadonlyArray<ProviderInstanceEntry>;
  /** Leaves out the models the user hid. */
  readonly modelOptionsByInstance: ReadonlyMap<
    ProviderInstanceId,
    ReadonlyArray<{ readonly slug: string }>
  >;
  readonly selection: ModelSelection;
  readonly canPick: boolean;
  readonly getDisabledReason: (instanceId: ProviderInstanceId, model: string) => string | null;
  readonly pick: (
    instanceId: ProviderInstanceId,
    model: string,
    option: ProviderOptionSelection | null,
  ) => void;
}

const targetsAtom = Atom.make<ReadonlyMap<string, ComposerModelTarget>>(new Map()).pipe(
  Atom.keepAlive,
  Atom.withLabel("models:composer-targets"),
);

export const composerModelTargetKey = (target: ThreadRouteTarget) =>
  target.kind === "server" ? scopedThreadKey(target.threadRef) : target.draftId;

export function usePublishComposerModelTarget(key: string, target: ComposerModelTarget) {
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- the Models page renders outside the composer's tree and follows its live selection
  useEffect(() => {
    appAtomRegistry.set(targetsAtom, new Map(appAtomRegistry.get(targetsAtom)).set(key, target));
    return () => {
      const targets = new Map(appAtomRegistry.get(targetsAtom));
      if (targets.get(key) === target) targets.delete(key);
      appAtomRegistry.set(targetsAtom, targets);
    };
  }, [key, target]);
}

/** The composer the page was opened from, else the one behind the page. */
export function useComposerModelTarget(openedFrom: string | undefined) {
  const targets = useAtomValue(targetsAtom);
  const behind = getAppModalReturnThreadTarget();
  return (
    (openedFrom === undefined ? undefined : targets.get(openedFrom)) ??
    (behind ? targets.get(composerModelTargetKey(behind)) : undefined) ??
    null
  );
}
