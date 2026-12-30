import { useAtomValue } from "@effect/atom-react";
import {
  refreshUsageLimits,
  summarizeUsageLimitRing,
  type UsageLimitRingSummary,
} from "@t3tools/client-runtime/state/usage";
import {
  collectHttpQuotaSources,
  collectLimitAccounts,
  collectLimitPools,
  displayLimitWindows,
  remainingPercent,
  usageLimitDisplayPercent,
  type LimitPool,
  type LimitPoolWindow,
} from "@t3tools/shared/usageLimits";
import {
  collectLimitNotices,
  cursorUsageWindowDetails,
  formatDuration,
  formatResetsIn,
} from "@t3tools/shared/usageLimitsCopy";
import { useNavigate } from "@tanstack/react-router";
import { part, plural, T, useGT, useMessages } from "gt-react";
import { AlertTriangleIcon, ArrowUpRightIcon } from "lucide-react";
import { memo, useRef, useState } from "react";

import { useNowMinute } from "../../hooks/useNowMinute";
import { useClientSettings } from "../../hooks/useSettings";
import { cn } from "../../lib/utils";
import { environmentPresentations } from "../../state/presentation";
import { serverEnvironment } from "../../state/server";
import { useAtomCommand } from "../../state/use-atom-command";
import { ProviderInstanceIcon } from "../chat/ProviderInstanceIcon";
import { providerClients } from "../settings/providerDriverMeta";
import { Button } from "../ui/button";
import { Popover, PopoverPopup, PopoverTrigger } from "../ui/popover";
import { RefreshIcon } from "../ui/refresh-icon";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { SidebarMenuButton, SidebarMenuItem, useSidebarMobile } from "../ui/sidebar";
import { barColor, PaceIcon } from "../usage/UsageLimits";
import { AccountChip } from "../usage/UsageLimitsPooled";
import { readUsagePagePreferences, saveUsagePagePreferences } from "../usage/usagePagePreferences";

const RING_SIZE = 18;
const RING_CENTER = RING_SIZE / 2;
const RING_RADIUS = 6.5;
const RING_STROKE = 2.25;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function UsageLimitsRingIcon({
  summary,
  hasNotices,
}: {
  readonly summary: UsageLimitRingSummary;
  readonly hasNotices: boolean;
}) {
  const topArc = summary.arcs[0] ?? null;
  const usedPercent = topArc?.usedPercent ?? 0;
  const dash = (usedPercent / 100) * RING_CIRCUMFERENCE;
  const stroke = topArc?.driver ? barColor(topArc.driver) : "currentColor";

  return (
    <svg
      viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
      className="size-4 shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx={RING_CENTER}
        cy={RING_CENTER}
        r={RING_RADIUS}
        stroke="currentColor"
        strokeOpacity={0.2}
        strokeWidth={RING_STROKE}
      />
      {topArc && usedPercent > 0 ? (
        <circle
          cx={RING_CENTER}
          cy={RING_CENTER}
          r={RING_RADIUS}
          stroke={stroke}
          strokeWidth={RING_STROKE}
          strokeDasharray={`${dash} ${RING_CIRCUMFERENCE}`}
          strokeLinecap={usedPercent >= 100 ? "butt" : "round"}
          transform={`translate(${RING_SIZE} 0) scale(-1 1) rotate(-90 ${RING_CENTER} ${RING_CENTER})`}
        />
      ) : null}
      {topArc === null && hasNotices ? (
        <circle
          cx={RING_CENTER}
          cy={RING_CENTER - RING_RADIUS}
          r={1.65}
          fill="var(--color-warning)"
        />
      ) : null}
    </svg>
  );
}

function MiniPoolWindowRow({
  window,
  label,
  color,
  now,
  showUsed,
}: {
  readonly window: LimitPoolWindow;
  readonly label?: string | null | undefined;
  readonly color: string;
  readonly now: number;
  readonly showUsed: boolean;
}) {
  const gt = useGT();
  const m = useMessages();
  const remaining = Math.max(0, Math.min(100, window.remainingPercent));
  const displayPercent = usageLimitDisplayPercent(remaining, showUsed);
  const nextReset = window.resets[0];
  const resetText = nextReset
    ? window.members.length > 1
      ? gt`Next reset in ${{ duration: formatDuration(nextReset.at - now, m) }} · +${{ percent: nextReset.restoresPercent }}%`
      : gt`Resets in ${{ duration: formatDuration(nextReset.at - now, m) }}`
    : null;
  const percentClassName =
    remaining <= 10
      ? "text-destructive"
      : remaining <= 20
        ? "text-warning-foreground"
        : "text-foreground";
  const resolvedLabel = label === undefined ? window.label : label;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs text-muted-foreground">{resolvedLabel ?? ""}</span>
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium tabular-nums">
          <span className={percentClassName}>
            {showUsed
              ? gt`${{ used: displayPercent }}% used`
              : gt`${{ remaining: displayPercent }}% left`}
          </span>
          {window.pace ? <PaceIcon pace={window.pace} /> : null}
        </span>
      </div>
      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-input/90">
        <div
          className="h-full rounded-full transition-[width] duration-200"
          style={{ width: `${remaining}%`, backgroundColor: color }}
        />
        {window.paceRemainingPercent !== null ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 w-0.5 -translate-x-1/2 bg-background/90"
            style={{ left: `clamp(2px, ${window.paceRemainingPercent}%, calc(100% - 2px))` }}
          />
        ) : null}
      </div>
      {resetText ? (
        <span className="text-2xs text-muted-foreground tabular-nums">{resetText}</span>
      ) : null}
      {window.members.length > 1 ? (
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-0.5">
          {window.members.map((member) => {
            const memberRemaining = remainingPercent(member.window);
            const memberDisplay = usageLimitDisplayPercent(memberRemaining, showUsed);
            return (
              <span
                key={member.account.key}
                className="inline-flex min-w-0 items-center gap-1 text-2xs text-muted-foreground tabular-nums"
              >
                {member.account.email ? <AccountChip email={member.account.email} /> : null}
                {member.account.displayName ? (
                  <span className="max-w-24 truncate">{member.account.displayName}</span>
                ) : null}
                <span className="text-foreground/80">{`${memberDisplay}%`}</span>
              </span>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function MiniPoolSection({
  pool,
  now,
  showUsed,
}: {
  readonly pool: LimitPool;
  readonly now: number;
  readonly showUsed: boolean;
}) {
  const gt = useGT();
  const m = useMessages();
  const label = providerClients.get(pool.driver)?.label ?? String(pool.driver);
  const color = barColor(pool.driver);
  const windows = displayLimitWindows(pool);

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <ProviderInstanceIcon
            driverKind={pool.driver}
            displayName={label}
            indicatorBackground="var(--popover)"
            className="size-4"
            iconClassName="size-3.5 text-foreground/80"
          />
          <h3 className="truncate text-xs font-medium text-foreground">{label}</h3>
        </div>
        {pool.accounts.length > 1 ? (
          <span className="shrink-0 text-2xs text-muted-foreground tabular-nums">
            {gt`${plural(pool.accounts.length, {
              one: part`${pool.accounts.length} account`,
              other: part`${pool.accounts.length} accounts`,
            })}`}
          </span>
        ) : null}
      </div>
      <div className="flex flex-col gap-2.5">
        {windows.map((window) => {
          const details =
            pool.driver === "cursor" ? cursorUsageWindowDetails(window.id, pool, m) : undefined;
          return (
            <MiniPoolWindowRow
              key={`${window.kind}:${window.id}`}
              window={window}
              label={details?.label}
              color={color}
              now={now}
              showUsed={showUsed}
            />
          );
        })}
      </div>
    </section>
  );
}

export const SidebarUsageLimitsButton = memo(function SidebarUsageLimitsButton() {
  const gt = useGT();
  const m = useMessages();
  const navigate = useNavigate();
  const { isMobile, setOpenMobile } = useSidebarMobile();
  const presentations = useAtomValue(environmentPresentations.presentationsWithProvidersAtom);
  const showUsed = useClientSettings((settings) => settings.usageLimitsShowUsed);
  const nowMinute = useNowMinute();
  const [open, setOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshedAt, setRefreshedAt] = useState<number | null>(null);
  const refreshingRef = useRef(false);
  const refreshProviders = useAtomCommand(serverEnvironment.refreshProviders, {
    reportFailure: false,
  });

  const now = Math.max(Date.parse(`${nowMinute}:00Z`), refreshedAt ?? 0);
  const pools = collectLimitPools(collectLimitAccounts(presentations), now);
  const quotaSources = collectHttpQuotaSources(presentations);
  const notices = collectLimitNotices(presentations, m);

  if (pools.length === 0 && quotaSources.length === 0 && notices.length === 0) {
    return null;
  }

  const ring = summarizeUsageLimitRing(pools, quotaSources);

  const tooltipLabel = (() => {
    if (ring.arcs.length === 0) return gt`Usage limits`;
    const poolsByDriver = new Map(pools.map((pool) => [pool.driver, pool] as const));
    const entries = ring.arcs.map((arc) => {
      const name = arc.driver
        ? (providerClients.get(arc.driver)?.label ?? String(arc.driver))
        : (arc.label ?? "");
      if (arc.driver === "cursor") {
        const cursorPool = poolsByDriver.get(arc.driver);
        const cursorWindows = cursorPool ? displayLimitWindows(cursorPool) : [];
        if (cursorWindows.length > 1) {
          const breakdown = cursorWindows
            .map((window) => {
              const details = cursorPool
                ? cursorUsageWindowDetails(window.id, cursorPool, m)
                : undefined;
              const windowLabel = details?.label ?? window.label;
              const display = usageLimitDisplayPercent(window.remainingPercent, showUsed);
              return `${windowLabel} ${display}%`;
            })
            .join(", ");
          return `${name} (${breakdown})`;
        }
      }
      const display = usageLimitDisplayPercent(arc.remainingPercent, showUsed);
      return `${name} ${display}%`;
    });

    if (ring.arcs.length === 1 && !entries[0]!.includes("(")) {
      const display = usageLimitDisplayPercent(ring.arcs[0]!.remainingPercent, showUsed);
      return showUsed
        ? gt`Usage limits · ${{ used: display }}% used`
        : gt`Usage limits · ${{ remaining: display }}% left`;
    }
    return showUsed
      ? gt`Usage limits (used) · ${{ summary: entries.join(" · ") }}`
      : gt`Usage limits (left) · ${{ summary: entries.join(" · ") }}`;
  })();

  const triggerRefresh = (automatic: boolean) => {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    setRefreshing(true);
    void Promise.allSettled(
      Array.from(presentations, ([environmentId, presentation]) => {
        if (presentation.connection.phase === "connected" && presentation.serverConfig !== null) {
          return refreshUsageLimits(
            environmentId,
            () =>
              refreshProviders({
                environmentId,
                input: { limitsOnly: true, fresh: !automatic },
              }),
            automatic,
          );
        }
        return undefined;
      }),
    ).finally(() => {
      refreshingRef.current = false;
      setRefreshing(false);
      setRefreshedAt(Date.now());
    });
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      setRefreshedAt(Date.now());
      triggerRefresh(true);
    }
  };

  const handleOpenFullLimits = () => {
    saveUsagePagePreferences({ ...readUsagePagePreferences(), metric: "limits" });
    setOpen(false);
    if (isMobile) {
      setOpenMobile(false);
    }
    void navigate({ to: "/usage" });
  };

  return (
    <SidebarMenuItem className="min-w-0 *:max-w-full">
      <Popover open={open} onOpenChange={handleOpenChange}>
        <SharedTooltipTrigger
          render={
            <PopoverTrigger
              render={
                <SidebarMenuButton
                  size="icon"
                  type="button"
                  aria-label={tooltipLabel}
                  isActive={open}
                />
              }
            />
          }
          label={tooltipLabel}
        >
          <UsageLimitsRingIcon summary={ring} hasNotices={notices.length > 0} />
        </SharedTooltipTrigger>
        <PopoverPopup
          side="top"
          align="start"
          padding="none"
          width="md"
          aria-label={gt`Usage limits`}
        >
          <div className="flex items-center justify-between gap-2 border-b border-border/60 px-3 py-2">
            <span className="text-xs font-medium text-foreground">
              <T>Usage limits</T>
            </span>
            <div className="flex items-center gap-0.5">
              <SharedTooltipTrigger
                render={
                  <Button
                    size="icon-xs"
                    variant="ghost-muted"
                    aria-label={gt`Refresh limits`}
                    disabled={refreshing}
                    onClick={() => triggerRefresh(false)}
                  />
                }
                label={gt`Refresh limits`}
              >
                <RefreshIcon size="xs" refreshing={refreshing} />
              </SharedTooltipTrigger>
              <Button size="xs" variant="ghost-muted" onClick={handleOpenFullLimits}>
                <T>Full view</T>
                <ArrowUpRightIcon className="size-3" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div className="flex max-h-80 flex-col gap-3.5 overflow-y-auto px-3 py-2.5">
            {pools.map((pool, index) => (
              <div key={pool.driver} className={cn(index > 0 && "border-t border-border/60 pt-3")}>
                <MiniPoolSection pool={pool} now={now} showUsed={showUsed} />
              </div>
            ))}

            {quotaSources.map((source, index) => (
              <section
                key={source.key}
                className={cn(
                  "flex flex-col gap-2",
                  (pools.length > 0 || index > 0) && "border-t border-border/60 pt-3",
                )}
              >
                <h3 className="text-xs font-medium text-foreground">{source.label}</h3>
                {source.quotaAccounts?.map((account) => (
                  <div key={account.id} className="flex flex-col gap-1.5">
                    {source.quotaAccounts && source.quotaAccounts.length > 1 ? (
                      <span className="text-2xs font-medium text-muted-foreground">
                        {account.label}
                      </span>
                    ) : null}
                    {account.windows.map((window) => {
                      const remaining = remainingPercent(window);
                      const displayPercent = usageLimitDisplayPercent(remaining, showUsed);
                      const reset = formatResetsIn(window, now, m);
                      return (
                        <div key={window.id} className="flex flex-col gap-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="truncate text-muted-foreground">{window.label}</span>
                            <span className="shrink-0 font-medium text-foreground tabular-nums">
                              {showUsed
                                ? gt`${{ used: displayPercent }}% used`
                                : gt`${{ remaining: displayPercent }}% left`}
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-input/90">
                            <div
                              className="h-full rounded-full bg-foreground/75"
                              style={{ width: `${remaining}%` }}
                            />
                          </div>
                          {reset ? (
                            <span className="text-2xs text-muted-foreground tabular-nums">
                              {reset}
                            </span>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </section>
            ))}

            {notices.length > 0 ? (
              <div
                className={cn(
                  "flex items-start gap-2 rounded-md bg-warning/10 px-2.5 py-2 text-xs text-warning-foreground",
                  (pools.length > 0 || quotaSources.length > 0) && "mt-0.5",
                )}
              >
                <AlertTriangleIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <div className="flex min-w-0 flex-col gap-1">
                  {notices.map((notice) => (
                    <p key={notice} className="break-words">
                      {notice}
                    </p>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </PopoverPopup>
      </Popover>
    </SidebarMenuItem>
  );
});
