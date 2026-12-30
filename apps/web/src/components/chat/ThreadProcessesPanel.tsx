import type { ThreadStructure } from "@t3tools/client-runtime/state/shell";
import { commandDisplayText } from "@t3tools/client-runtime/work-log/command-label";
import type { EnvironmentId, ThreadId } from "@t3tools/contracts/baseSchemas";
import type { OrchestrationV2PendingBackgroundTask } from "@t3tools/contracts/orchestrationV2";
import * as DateTime from "effect/DateTime";
import { T, useGT } from "gt-react";

import { Button } from "../ui/button";
import { BackgroundWorkStatus } from "./AgentElapsed";
import { buildBackgroundSections } from "./BackgroundWorkDetails";
import { CommandOutputPanel, useCommandOutputStreaming } from "./CommandOutputPanel";
import { ShellCommandBlock } from "./ShellCommandBlock";

export interface ThreadProcesses {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  readonly tasks: ReadonlyArray<OrchestrationV2PendingBackgroundTask>;
  readonly turnItems: ThreadStructure["turnItems"];
  /** While the agent works, Stop belongs to the composer. */
  readonly stopDisabled: boolean;
  readonly stopping: boolean;
  readonly onStop: () => void;
}

export function ThreadProcessesPanel(props: ThreadProcesses) {
  const gt = useGT();
  const streamsOutput = useCommandOutputStreaming(props.environmentId);
  const rows = buildBackgroundSections(props.tasks, props.turnItems, streamsOutput, undefined, gt);
  if (rows.length === 0) {
    return (
      <div className="p-4 text-sm text-muted-foreground">
        <T>Nothing is running.</T>
      </div>
    );
  }
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
        <span className="text-xs text-muted-foreground">
          {props.stopDisabled && !props.stopping ? (
            <T>You can stop these when the agent finishes.</T>
          ) : null}
        </span>
        <Button size="xs" variant="outline" disabled={props.stopDisabled} onClick={props.onStop}>
          {props.stopping ? <T>Stopping...</T> : <T>Stop all</T>}
        </Button>
      </div>
      <ul className="min-h-0 flex-1 divide-y overflow-y-auto">
        {rows.map(({ task, title, command, commandAsTitle, outputItemId, item }) => (
          <li key={task.taskId} className="space-y-1.5 p-3 text-xs">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-medium wrap-anywhere">{commandAsTitle ? null : title}</span>
              <BackgroundWorkStatus
                environmentId={props.environmentId}
                label={gt({ context: "status of background work" })`Running`}
                timing={
                  item?.startedAt
                    ? {
                        status: item.status,
                        startedAt: DateTime.formatIso(item.startedAt),
                        completedAt: null,
                      }
                    : null
                }
              />
            </div>
            {command || outputItemId ? (
              <ShellCommandBlock command={command && commandDisplayText(command)}>
                {outputItemId ? (
                  <CommandOutputPanel
                    environmentId={props.environmentId}
                    threadId={task.sourceThreadId ?? item?.threadId ?? props.threadId}
                    itemId={outputItemId}
                    resizable="compact"
                  />
                ) : null}
              </ShellCommandBlock>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
