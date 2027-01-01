const HEADING = /^\s*(?:\*\*([^*\n]+)\*\*|#{1,4}\s+(.+?))\s*$/;

const THINK_BLOCK = /<\s*(think|thinking)\s*>[\s\S]*?<\s*\/\s*\1\s*>/gi;
const THINK_OPEN = /^\s*<\s*(think|thinking)\s*>/i;
const THINK_CLOSE = /<\s*\/\s*(think|thinking)\s*>/i;

/** Assistant text with tagged thinking removed. */
export function visibleAssistantText(text: string): string {
  if (!/<\s*\/?\s*(think|thinking)\s*>/i.test(text)) return text;
  return text
    .replace(THINK_BLOCK, "")
    .replace(/<\s*(think|thinking)\s*>[\s\S]*$/i, "")
    .trim();
}

/** A provider sent thinking as an ordinary assistant message. */
export function assistantTextIsThinking(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed === "") return false;
  if (visibleAssistantText(text) !== "") return false;
  return THINK_OPEN.test(trimmed) || THINK_CLOSE.test(trimmed);
}

/** The heading a block of reasoning opens with, when the model wrote one. */
export function thoughtHeading(text: string | undefined): string | undefined {
  const match = HEADING.exec(text?.trimStart().split("\n", 1)[0] ?? "");
  return match ? (match[1] ?? match[2]) : undefined;
}
