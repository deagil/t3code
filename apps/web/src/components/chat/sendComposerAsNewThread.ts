import { thrownErrorMessage } from "@t3tools/client-runtime/errors";
import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import {
  squashAtomCommandFailure,
  type AtomCommandResult,
} from "@t3tools/client-runtime/state/runtime";
import type { EnvironmentId, ProjectId, ThreadId } from "@t3tools/contracts/baseSchemas";
import type { ChatAttachment, UploadChatAttachment } from "@t3tools/contracts/chatAttachment";
import type { OrchestrationMessageContext } from "@t3tools/contracts/composerContext";
import type { ModelSelection } from "@t3tools/contracts/modelSelection";
import type { ProviderInteractionMode, RuntimeMode } from "@t3tools/contracts/providerPolicy";
import { msg } from "gt-react";

import type { OpenPreviewMutation } from "~/browser/openFileInPreview";
import type { MessageResolver } from "~/i18n/messages";
import { newMessageId, newThreadId } from "~/lib/utils";

import type { ComposerThreadTarget } from "../../composerDraftStore";
import { composerDraftHasUserContent, useComposerDraftStore } from "../../composerDraftStore";
import { buildThreadRouteParams } from "../../threadRoutes";
import {
  boundAttachmentIds,
  type ComposerSendSnapshot,
  deriveComposerSendTitle,
  withMessageContext,
} from "../ChatView.logic";
import { duplicateThreadPreviews } from "../preview/duplicateThreadPreviews";
import { stackedThreadToast, toastManager } from "../ui/toast";
import { restoreComposerDraft } from "./chatViewSend";

export function navigateToComposerThread(
  navigate: (options: {
    to: "/$environmentId/$threadId";
    params: ReturnType<typeof buildThreadRouteParams>;
  }) => unknown,
  environmentId: EnvironmentId,
  threadId: ThreadId,
) {
  void navigate({
    to: "/$environmentId/$threadId",
    params: buildThreadRouteParams(scopeThreadRef(environmentId, threadId)),
  });
}

export async function sendComposerAsNewThread<E>(input: {
  readonly m: MessageResolver;
  readonly environmentId: EnvironmentId;
  readonly sourceThreadId: ThreadId;
  readonly projectId: ProjectId;
  readonly branch: string | null;
  readonly worktreePath: string | null;
  readonly runtimeMode: RuntimeMode;
  readonly interactionMode: ProviderInteractionMode;
  readonly modelSelection: ModelSelection;
  readonly sendSnapshot: ComposerSendSnapshot;
  readonly outgoingMessageText: string;
  readonly composerDraftTarget: ComposerThreadTarget;
  readonly fileBlockReason: string | null;
  readonly prepareAttachments: () => Promise<ReadonlyArray<ChatAttachment | UploadChatAttachment>>;
  readonly buildOutgoingMessageContext: (
    attachmentIds: ReadonlyArray<string>,
  ) => OrchestrationMessageContext | undefined;
  readonly clearComposer: () => void;
  readonly writeComposer: (prompt: string) => void;
  readonly startThreadTurn: (request: {
    readonly environmentId: EnvironmentId;
    readonly input: {
      readonly threadId: ThreadId;
      readonly message: {
        readonly messageId: ReturnType<typeof newMessageId>;
        readonly role: "user";
        readonly text: string;
        readonly attachments: ReadonlyArray<ChatAttachment | UploadChatAttachment>;
        readonly context?: OrchestrationMessageContext;
      };
      readonly modelSelection: ModelSelection;
      readonly titleSeed: string;
      readonly runtimeMode: RuntimeMode;
      readonly interactionMode: ProviderInteractionMode;
      readonly bootstrap: {
        readonly createThread: {
          readonly projectId: ProjectId;
          readonly title: string;
          readonly modelSelection: ModelSelection;
          readonly runtimeMode: RuntimeMode;
          readonly interactionMode: ProviderInteractionMode;
          readonly branch: string | null;
          readonly worktreePath: string | null;
          readonly createdAt: string;
        };
      };
      readonly createdAt: string;
      readonly waitForSession: true;
    };
  }) => Promise<AtomCommandResult<unknown, unknown>>;
  readonly openPreview: OpenPreviewMutation<E>;
  readonly navigateToThread: (threadId: ThreadId) => void;
  readonly setThreadError: (message: string) => void;
}): Promise<void> {
  if (input.fileBlockReason !== null) {
    input.setThreadError(input.fileBlockReason);
    return;
  }
  const targetThreadId = newThreadId();
  const createdAt = new Date().toISOString();
  const title = deriveComposerSendTitle(input.sendSnapshot, input.m);
  const messageId = newMessageId();
  const from = scopeThreadRef(input.environmentId, input.sourceThreadId);
  const to = scopeThreadRef(input.environmentId, targetThreadId);
  input.clearComposer();
  try {
    const attachments = await input.prepareAttachments();
    const attachmentIds = boundAttachmentIds(attachments, input.sendSnapshot.attachments);
    const started = await input.startThreadTurn({
      environmentId: input.environmentId,
      input: {
        threadId: targetThreadId,
        message: {
          messageId,
          role: "user",
          attachments,
          ...withMessageContext({
            text: input.outgoingMessageText,
            context: input.buildOutgoingMessageContext(attachmentIds),
          }),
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
        waitForSession: true,
      },
    });
    if (started._tag === "Failure") {
      throw squashAtomCommandFailure(started);
    }
    await duplicateThreadPreviews({
      from,
      to,
      openPreview: input.openPreview,
    }).catch(() => undefined);
    toastManager.add({
      type: "success",
      title: input.m(msg("Started in a new thread")),
      timeout: 5_000,
      actionProps: {
        children: input.m(msg({ context: "verb, opens the new thread" })`Open`),
        onClick: () => input.navigateToThread(targetThreadId),
      },
    });
  } catch (error) {
    if (
      !composerDraftHasUserContent(
        useComposerDraftStore.getState().getComposerDraft(input.composerDraftTarget),
      )
    ) {
      restoreComposerDraft(input.composerDraftTarget, input.sendSnapshot);
      input.writeComposer(input.sendSnapshot.draftText);
    }
    toastManager.add(
      stackedThreadToast({
        type: "error",
        title: input.m(msg("Could not start a new thread")),
        description: thrownErrorMessage(error, input.m) ?? input.m(msg("Failed to send message.")),
      }),
    );
  }
}
