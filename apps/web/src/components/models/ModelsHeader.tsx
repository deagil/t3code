import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import { useAtom, useAtomValue } from "@effect/atom-react";
import { T, useGT } from "gt-react";
import { ChevronDownIcon } from "lucide-react";

import {
  deriveProviderInstanceEntries,
  isProviderInstancePickerReady,
} from "../../providerInstances";
import { serverEnvironment } from "../../state/server";
import { ProviderInstanceIcon } from "../chat/ProviderInstanceIcon";
import { InlineButton } from "../ui/button";
import { Menu, MenuPopup, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "../ui/menu";
import {
  WorkspaceBreadcrumb,
  WorkspaceBreadcrumbItem,
  WorkspaceBreadcrumbSeparator,
} from "../WorkspaceBreadcrumb";
import type { ComposerModelTarget } from "./composerModelTarget";
import { modelsViewAtom } from "./modelsView";

const ALL_PROVIDERS = "all";

/** The providers on the page, from the composer it opened over when there is one. */
export function useModelProviders(
  environmentId: EnvironmentId,
  target: ComposerModelTarget | null,
) {
  const config = useAtomValue(serverEnvironment.configValueAtom(environmentId));
  return (target?.instanceEntries ?? deriveProviderInstanceEntries(config?.providers ?? [])).filter(
    isProviderInstancePickerReady,
  );
}

export function ModelsHeader({
  environmentId,
  target,
}: {
  readonly environmentId: EnvironmentId | null;
  readonly target: ComposerModelTarget | null;
}) {
  const gt = useGT();
  return (
    <div className="flex w-full min-w-0 items-center gap-3 py-2">
      <WorkspaceBreadcrumb ariaLabel={gt`Models breadcrumb`} className="min-w-0">
        <WorkspaceBreadcrumbItem>
          <h1>
            <T>Compare models</T>
          </h1>
        </WorkspaceBreadcrumbItem>
        {environmentId !== null ? (
          <>
            <WorkspaceBreadcrumbSeparator />
            <WorkspaceBreadcrumbItem current className="min-w-10">
              <ProviderMenu environmentId={environmentId} target={target} />
            </WorkspaceBreadcrumbItem>
          </>
        ) : null}
      </WorkspaceBreadcrumb>
    </div>
  );
}

function ProviderMenu({
  environmentId,
  target,
}: {
  readonly environmentId: EnvironmentId;
  readonly target: ComposerModelTarget | null;
}) {
  const gt = useGT();
  const [view, setView] = useAtom(modelsViewAtom);
  const entries = useModelProviders(environmentId, target);
  const current = entries.find(({ instanceId }) => instanceId === view.provider);
  return (
    <Menu>
      <MenuTrigger render={<InlineButton />} className="min-w-0 max-w-full">
        <span className="min-w-0 truncate">{current?.displayName ?? gt`All providers`}</span>
        <ChevronDownIcon
          className="size-3.5 shrink-0 text-muted-foreground opacity-60"
          aria-hidden
        />
      </MenuTrigger>
      <MenuPopup align="start">
        <MenuRadioGroup
          value={current?.instanceId ?? ALL_PROVIDERS}
          onValueChange={(value) =>
            setView({
              ...view,
              provider: entries.find(({ instanceId }) => instanceId === value)?.instanceId ?? null,
            })
          }
        >
          <MenuRadioItem closeOnClick value={ALL_PROVIDERS}>
            <T>All providers</T>
          </MenuRadioItem>
          {entries.map((entry) => (
            <MenuRadioItem key={entry.instanceId} closeOnClick value={entry.instanceId}>
              <span className="flex min-w-0 items-center gap-2">
                <ProviderInstanceIcon
                  driverKind={entry.driverKind}
                  displayName={entry.displayName}
                  iconClassName="size-3.5"
                />
                <span className="truncate">{entry.displayName}</span>
              </span>
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuPopup>
    </Menu>
  );
}
