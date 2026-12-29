import type { RunId } from "@t3tools/contracts/baseSchemas";
import { resolveT3McpToolId } from "@t3tools/shared/t3McpToolPresentation";

import type { ThreadStructure } from "../state/models.ts";

export interface AgentBrowserUse {
  readonly runId: RunId;
  /** Null when the agent never named a tab, so it is on the thread's active one. */
  readonly tabId: string | null;
}

function namedTabId(input: unknown): string | null {
  if (typeof input !== "object" || input === null || !("tabId" in input)) return null;
  return typeof input.tabId === "string" ? input.tabId : null;
}

/** The latest run in which the thread's agent used the preview browser, and the tab it used last. */
export function selectAgentBrowserUse(structure: ThreadStructure | null): AgentBrowserUse | null {
  if (structure === null) return null;
  let runId: RunId | null = null;
  for (let index = structure.turnItems.length - 1; index >= 0; index -= 1) {
    const item = structure.turnItems[index]!;
    if (runId !== null && item.runId !== null && item.runId !== runId) break;
    if (item.type !== "dynamic_tool" || item.runId === null) continue;
    const tool = resolveT3McpToolId(item.toolName);
    if (!tool?.startsWith("preview_") || tool === "preview_status") continue;
    runId = item.runId;
    const tabId = namedTabId(item.input);
    if (tabId !== null) return { runId, tabId };
  }
  return runId === null ? null : { runId, tabId: null };
}
