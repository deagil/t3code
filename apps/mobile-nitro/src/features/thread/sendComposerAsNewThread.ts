import { previewDuplicateOpenInput } from "@t3tools/client-runtime/preview/duplicate";
import { deriveThreadTitleSeed } from "@t3tools/client-runtime/operations";
import {
  atomCommandFailureMessage,
  executeAtomQuery,
  runAtomCommand,
} from "@t3tools/client-runtime/state/runtime";
import { CommandId, MessageId, ThreadId, type ProjectId } from "@t3tools/contracts/baseSchemas";
import type { ChatAttachment } from "@t3tools/contracts/chatAttachment";
import type { OrchestrationMessageContext } from "@t3tools/contracts/composerContext";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import type { ModelSelection } from "@t3tools/contracts/modelSelection";
import type { ProviderInteractionMode, RuntimeMode } from "@t3tools/contracts/providerPolicy";
import { msg } from "gt-i18n";

import { m } from "../../i18n/messages.ts";
import { openAppLink } from "../../navigation/rootNavigation.ts";
import { randomUUID } from "../../platform/native.ts";
import { appAtomRegistry } from "../../state/registry.ts";
import { previewEnvironment } from "../../state/preview.ts";
import { threadEnvironment } from "../../state/threads.ts";
import { confirmAlert, showAlert } from "../../ui/uikit.ts";

export async function duplicateNitroThreadPreviews(input: {
  readonly from: ScopedThreadRef;
  readonly toThreadId: ThreadId;
}): Promise<void> {
  const listed = await executeAtomQuery(
    appAtomRegistry,
    previewEnvironment.list({
      environmentId: input.from.environmentId,
      input: { threadId: input.from.threadId },
    }),
    { reportFailure: false },
  );
  if (listed._tag !== "Success") return;
  for (const session of listed.value.sessions) {
    const openInput = previewDuplicateOpenInput(input.toThreadId, session);
    if (openInput === null) continue;
    await runAtomCommand(appAtomRegistry, previewEnvironment.open, {
      environmentId: input.from.environmentId,
      input: openInput,
    });
  }
}

export async function sendNitroComposerAsNewThread(input: {
  readonly source: ScopedThreadRef;
  readonly projectId: ProjectId;
  readonly branch: string | null;
  readonly worktreePath: string | null;
  readonly text: string;
  readonly attachments: ReadonlyArray<ChatAttachment>;
  readonly context?: OrchestrationMessageContext;
  readonly modelSelection: ModelSelection;
  readonly runtimeMode: RuntimeMode;
  readonly interactionMode: ProviderInteractionMode;
}): Promise<boolean> {
  const threadId = ThreadId.make(randomUUID());
  const createdAt = new Date().toISOString();
  const title = deriveThreadTitleSeed({ text: input.text, attachments: input.attachments }, m);
  const started = await runAtomCommand(appAtomRegistry, threadEnvironment.startTurn, {
    environmentId: input.source.environmentId,
    input: {
      commandId: CommandId.make(randomUUID()),
      creationSource: "mobile",
      threadId,
      message: {
        messageId: MessageId.make(randomUUID()),
        role: "user",
        text: input.text,
        attachments: input.attachments,
        ...(input.context ? { context: input.context } : {}),
      },
      modelSelection: input.modelSelection,
      titleSeed: title,
      runtimeMode: input.runtimeMode,
      interactionMode: input.interactionMode,
      bootstrap: {
        createThread: {
          projectId: input.projectId,
          title,
          modelSelection: input.modelSelection,
          runtimeMode: input.runtimeMode,
          interactionMode: input.interactionMode,
          branch: input.branch,
          worktreePath: input.worktreePath,
          createdAt,
        },
      },
      createdAt,
    },
  });
  if (started._tag === "Failure") {
    void showAlert(
      m(msg("Could not start a new thread")),
      atomCommandFailureMessage(started, m) ?? m(msg("Failed to send message.")),
    );
    return false;
  }
  await duplicateNitroThreadPreviews({ from: input.source, toThreadId: threadId }).catch(
    () => undefined,
  );
  if (
    await confirmAlert({
      title: m(msg("Started in a new thread")),
      message: m(msg("The current thread stays open.")),
      confirmTitle: m(msg({ context: "verb, opens the new thread" })`Open`),
    })
  ) {
    openAppLink({ kind: "thread", environmentId: input.source.environmentId, threadId });
  }
  return true;
}
