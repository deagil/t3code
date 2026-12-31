import * as Effect from "effect/Effect";

import * as McpToolAccess from "../../McpToolAccess.ts";
import { MessageToolkit } from "./tools.ts";

const shown = (text: string) =>
  Effect.succeed({
    sentMessage: text,
    message: "Shown to the user. Don't repeat it.",
  });

const handlers = {
  send_to_user: McpToolAccess.actsAsCaller((input) => shown(input.message)),
  send_message: McpToolAccess.actsAsCaller((input) => shown(input.text)),
} satisfies McpToolAccess.Handlers<typeof MessageToolkit.tools>;

export const layer = McpToolAccess.toLayer(MessageToolkit, handlers);
