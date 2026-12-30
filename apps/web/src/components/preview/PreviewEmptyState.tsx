import { T } from "gt-react";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { parseUrl } from "@t3tools/shared/url";

import type { BrowserHistoryEntry } from "~/browserHistoryStore";
import { SettingsGroup } from "~/components/settings/SettingsGroup";

import { PreviewLocalServerCard } from "./PreviewLocalServerCard";
import { PreviewRecentUrlCard } from "./PreviewRecentUrlCard";
import { useDiscoveredLocalServers } from "./useDiscoveredLocalServers";

// Same inset hairlines as the Welcome page groups: they stop short of the card edge.
const PREVIEW_GROUP_CLASS =
  "overflow-hidden bg-card [&>*:not(:first-child)]:relative [&>*:not(:first-child)]:before:pointer-events-none [&>*:not(:first-child)]:before:absolute [&>*:not(:first-child)]:before:inset-x-3 [&>*:not(:first-child)]:before:top-0 [&>*:not(:first-child)]:before:h-px [&>*:not(:first-child)]:before:bg-border/50 [&>*:not(:first-child)]:before:content-[''] sm:[&>*:not(:first-child)]:before:inset-x-4";

interface Props {
  threadRef: ScopedThreadRef;
  environmentId: EnvironmentId;
  configuredUrls?: ReadonlyArray<string> | undefined;
  recentEntries: ReadonlyArray<BrowserHistoryEntry>;
  onRemoveRecent: (url: string) => void;
  onOpenUrl: (url: string) => void;
  openDisabled: boolean;
}

export function PreviewEmptyState({
  threadRef,
  environmentId,
  configuredUrls,
  recentEntries,
  onRemoveRecent,
  onOpenUrl,
  openDisabled,
}: Props) {
  const servers = useDiscoveredLocalServers({
    environmentId,
    configuredUrls,
  });
  const recents: BrowserHistoryEntry[] = [];
  for (const entry of recentEntries) {
    if (parseUrl(entry.url) !== null) recents.push(entry);
    if (recents.length === 5) break;
  }

  return (
    // The right panel remaps --background to its card surface, so this page uses --canvas
    // to keep Welcome's gray field behind the white groups.
    <div className="relative flex h-full min-h-0 flex-col bg-canvas bg-preview-empty">
      {/* Keeps scrolled rows from colliding with the white toolbar. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-12 bg-linear-to-b from-background to-transparent"
      />
      <div className="scrollbar-gutter-both min-h-0 flex-1 overflow-y-auto px-5 pt-12 pb-8">
        <div className="mx-auto flex w-full max-w-xl flex-col gap-8">
          <div className="flex flex-col gap-2 px-3 sm:px-4">
            <h1 className="text-2xl font-semibold tracking-tight text-balance text-foreground">
              <T>No preview yet</T>
            </h1>
            <p className="text-sm text-muted-foreground">
              <T>
                Type a URL above, or run a dev script. Local servers this thread starts will show up
                here automatically.
              </T>
            </p>
          </div>
          {recents.length > 0 ? (
            <section className="flex flex-col gap-2.5">
              <div className="flex min-h-7 items-center px-3 sm:px-4">
                <h2 className="text-base font-semibold text-foreground">
                  <T>Recently used</T>
                </h2>
              </div>
              <SettingsGroup divided={false} className={PREVIEW_GROUP_CLASS}>
                {recents.map((entry) => (
                  <PreviewRecentUrlCard
                    key={entry.url}
                    threadRef={threadRef}
                    entry={entry}
                    disabled={openDisabled}
                    onOpen={() => onOpenUrl(entry.url)}
                    onRemove={() => onRemoveRecent(entry.url)}
                  />
                ))}
              </SettingsGroup>
            </section>
          ) : null}
          {servers.length > 0 ? (
            <section className="flex flex-col gap-2.5">
              <div className="flex min-h-7 items-center px-3 sm:px-4">
                <h2 className="text-base font-semibold text-foreground">
                  <T>Local servers</T>
                </h2>
              </div>
              <SettingsGroup divided={false} className={PREVIEW_GROUP_CLASS}>
                {servers.map((server) => (
                  <PreviewLocalServerCard
                    key={`${server.host}:${server.port}`}
                    threadRef={threadRef}
                    server={server}
                    disabled={openDisabled}
                    onOpen={() => onOpenUrl(server.requestedUrl)}
                  />
                ))}
              </SettingsGroup>
              <p className="px-3 text-xs text-muted-foreground sm:px-4">
                <T>Select a live local server to open it in this browser tab.</T>
              </p>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
