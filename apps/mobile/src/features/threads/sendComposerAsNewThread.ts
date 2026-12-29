import { previewDuplicateOpenInput } from "@t3tools/client-runtime/preview/duplicate";
import { deriveThreadTitleSeed } from "@t3tools/client-runtime/operations";
import { errorDisplayMessage } from "@t3tools/client-runtime/errors";
import {
  executeAtomQuery,
  runAtomCommand,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import { CommandId, MessageId, ThreadId, type ProjectId } from "@t3tools/contracts/baseSchemas";
import type { UploadedMobileAttachment } from "../../lib/attachmentUpload";
import type { OrchestrationMessageContext } from "@t3tools/contracts/composerContext";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import type { ModelSelection } from "@t3tools/contracts/modelSelection";
import type { ProviderInteractionMode, RuntimeMode } from "@t3tools/contracts/providerPolicy";
import { msg } from "gt-react-native";

import * as Dialog from "../../components/ui/Dialog";
import type { MessageResolver } from "../../i18n/messages";
import { uuidv4 } from "../../lib/uuid";
import { appAtomRegistry } from "../../state/atom-registry";
import { previewEnvironment } from "../../state/preview";
import { threadEnvironment } from "../../state/threads";

export async function duplicateMobileThreadPreviews(input: {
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

export async function sendMobileComposerAsNewThread(input: {
  readonly m: MessageResolver;
  readonly source: ScopedThreadRef;
  readonly projectId: ProjectId;
  readonly branch: string | null;
  readonly worktreePath: string | null;
  readonly text: string;
  readonly attachments: ReadonlyArray<UploadedMobileAttachment>;
  readonly context?: OrchestrationMessageContext;
  readonly modelSelection: ModelSelection;
  readonly runtimeMode: RuntimeMode;
  readonly interactionMode: ProviderInteractionMode;
  readonly openThread: (threadId: ThreadId) => void;
}): Promise<boolean> {
  const threadId = ThreadId.make(uuidv4());
  const createdAt = new Date().toISOString();
  const title = deriveThreadTitleSeed(
    { text: input.text, attachments: input.attachments },
    input.m,
  );
  const started = await runAtomCommand(appAtomRegistry, threadEnvironment.startTurn, {
    environmentId: input.source.environmentId,
    input: {
      commandId: CommandId.make(uuidv4()),
      creationSource: "mobile",
      threadId,
      message: {
        messageId: MessageId.make(uuidv4()),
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
    const error = squashAtomCommandFailure(started);
    Dialog.alert(
      input.m(msg("Could not start a new thread")),
      errorDisplayMessage(error, input.m) ?? input.m(msg("Failed to send message.")),
    );
    return false;
  }
  await duplicateMobileThreadPreviews({ from: input.source, toThreadId: threadId }).catch(
    () => undefined,
  );
  Dialog.confirm({
    title: input.m(msg("Started in a new thread")),
    confirmText: input.m(msg({ context: "verb, opens the new thread" })`Open`),
    onConfirm: () => input.openThread(threadId),
  });
  return true;
}
