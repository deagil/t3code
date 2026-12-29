import { thrownErrorMessage } from "@t3tools/client-runtime/errors";
import { selectAgentBrowserUse } from "@t3tools/client-runtime/preview/agent-browser-use";
import type { PreviewStreamControl } from "@t3tools/client-runtime/preview/server-browser-stream";
import { threadRuntimeIsActive } from "@t3tools/client-runtime/state/models";
import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import { AuthOrchestrationOperateScope } from "@t3tools/contracts/auth";
import type { RunId } from "@t3tools/contracts/baseSchemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { useGT, useMessages } from "gt-react";
import { useState } from "react";
import { create } from "zustand";

import { useBrowserPointerStore } from "~/browser/browserPointerStore";
import { toastManager } from "~/components/ui/toast";
import { newMessageId } from "~/lib/utils";
import { useThreadShell, useThreadStructureValue } from "~/state/entities";
import { useEnvironmentScope } from "~/state/session";
import { threadEnvironment } from "~/state/threads";
import { useOrchestrationCommand } from "~/state/use-orchestration-command";

const HAND_BACK_MESSAGE =
  "I've handed the browser back to you. The page may have changed while I had it, so take a fresh snapshot before you act, then carry on with what you were doing.";

/** The run each tab was taken from, kept while its panel is closed. */
const useTakenTabs = create<Readonly<Record<string, RunId>>>()(() => ({}));

function setTaken(runtimeTabId: string, runId: RunId | null) {
  useTakenTabs.setState((state) => {
    const { [runtimeTabId]: _previous, ...rest } = state;
    return runId === null ? rest : { ...rest, [runtimeTabId]: runId };
  }, true);
}

interface StreamedTabControl {
  readonly control: PreviewStreamControl | null;
  readonly take: () => void;
  readonly release: () => void;
}

/**
 * Who uses the page. A streamed tab's server refuses the agent while a person holds it. The desktop
 * app has no such lock for its own tabs, so taking one of those stops the agent's turn instead.
 */
export function useAgentBrowserControl(input: {
  readonly threadRef: ScopedThreadRef;
  readonly tabId: string | null;
  readonly runtimeTabId: string | null;
  readonly activeTabId: string | null;
  /** Null for a tab the desktop app hosts. */
  readonly streamed: StreamedTabControl | null;
}) {
  const { threadRef, tabId, runtimeTabId, activeTabId, streamed } = input;
  const gt = useGT();
  const messages = useMessages();
  const shell = useThreadShell(threadRef);
  const use = useThreadStructureValue(threadRef, selectAgentBrowserUse);
  const pointerAt = useBrowserPointerStore((state) =>
    runtimeTabId === null ? null : (state.byTabId[runtimeTabId]?.createdAt ?? null),
  );
  const takenRunId = useTakenTabs((state) =>
    runtimeTabId === null ? null : (state[runtimeTabId] ?? null),
  );
  const canOperateThread = useEnvironmentScope(
    threadRef.environmentId,
    AuthOrchestrationOperateScope,
  );
  const interruptTurn = useOrchestrationCommand(threadEnvironment.interruptTurn, {
    reportFailure: false,
  });
  const startTurn = useOrchestrationCommand(threadEnvironment.startTurn, { reportFailure: false });
  const [handingBack, setHandingBack] = useState(false);

  const runId = threadRuntimeIsActive(shell?.runtime)
    ? (shell?.runtime?.activeRunId ?? null)
    : null;
  const runStartedAt = shell?.latestRun?.runId === runId ? shell?.latestRun?.startedAt : null;
  const usedByTool =
    use !== null && use.runId === runId && tabId !== null && (use.tabId ?? activeTabId) === tabId;
  // Some providers run browser tools inside a script, where only the pointer shows them.
  const usedByPointer =
    pointerAt !== null && runStartedAt != null && Date.parse(pointerAt) >= Date.parse(runStartedAt);
  const agentRunId = usedByTool || usedByPointer ? runId : null;
  const takenFromLatestRun = takenRunId !== null && takenRunId === shell?.latestRun?.runId;

  const mine = streamed ? streamed.control?.controller === "you" : takenFromLatestRun;
  // A tab a person opened stays "unclaimed" while the agent uses it.
  const agentMayAct =
    streamed === null ||
    streamed.control?.controller === "agent" ||
    streamed.control?.controller === "unclaimed";
  const agentActive = agentRunId !== null && !mine && agentMayAct;

  const reportFailure = (title: string, error: unknown) =>
    toastManager.add({
      type: "error",
      title,
      description: thrownErrorMessage(error, messages) ?? gt`An error occurred.`,
    });

  const take = async () => {
    if (runtimeTabId === null) return;
    setTaken(runtimeTabId, agentActive ? agentRunId : null);
    if (streamed) {
      streamed.take();
      return;
    }
    const result = await interruptTurn({
      environmentId: threadRef.environmentId,
      input: { threadId: threadRef.threadId },
    });
    if (result._tag === "Success" || isAtomCommandInterrupted(result)) return;
    setTaken(runtimeTabId, null);
    reportFailure(gt`Unable to take control`, squashAtomCommandFailure(result));
  };

  const handBack = async () => {
    if (runtimeTabId === null || handingBack) return;
    streamed?.release();
    if (!takenFromLatestRun || !shell) {
      setTaken(runtimeTabId, null);
      return;
    }
    setHandingBack(true);
    const result = await startTurn({
      environmentId: threadRef.environmentId,
      input: {
        threadId: threadRef.threadId,
        message: {
          messageId: newMessageId(),
          role: "user",
          text: HAND_BACK_MESSAGE,
          attachments: [],
        },
        runtimeMode: shell.runtimeMode,
        interactionMode: shell.interactionMode,
        // A streamed tab's turn kept running, and would only see a queued message once it ended.
        dispatchMode: streamed && runId !== null ? "steer" : "auto",
      },
    });
    setHandingBack(false);
    if (result._tag === "Success") setTaken(runtimeTabId, null);
    else if (!isAtomCommandInterrupted(result)) {
      reportFailure(gt`Unable to hand back control`, squashAtomCommandFailure(result));
    }
  };

  const controller = mine ? ("you" as const) : agentActive ? ("agent" as const) : null;
  const canChange = streamed ? streamed.control?.canOperate === true : canOperateThread;
  return {
    controller,
    /** A streamed page takes no input until someone holds it, so it offers control while idle too. */
    action:
      !canChange || (controller === null && streamed === null)
        ? null
        : mine
          ? ("handBack" as const)
          : ("take" as const),
    disabled: handingBack || streamed?.control?.controller === "another-viewer",
    take,
    handBack,
  };
}
