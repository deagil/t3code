export interface ThoughtSection {
  readonly title: string;
  /** What opening the step adds, or empty when the title already says it all. */
  readonly body: string;
}

const HEADING = /^\s*(?:\*\*([^*\n]+)\*\*|#{1,4}\s+(.+?))\s*$/;

const plain = (line: string) =>
  line
    .replace(/^\s*(#{1,6}|>|[-*+])\s+/, "")
    .replace(/[*_`]/g, "")
    .trim();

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

/** Reasoning split at its headings. Without one, its first line names it. */
export function thoughtSections(text: string): ThoughtSection[] {
  const parts: Array<{ heading?: string; lines: string[] }> = [{ lines: [] }];
  let fenced = false;
  for (const line of text.split("\n")) {
    if (line.trimStart().startsWith("```")) fenced = !fenced;
    const match = fenced ? null : HEADING.exec(line);
    if (match) parts.push({ heading: match[1] ?? match[2]!, lines: [] });
    else parts.at(-1)!.lines.push(line);
  }
  return parts.flatMap(({ heading, lines }) => {
    const body = lines.join("\n").trim();
    if (heading !== undefined) return [{ title: plain(heading), body }];
    const title = plain(body.split("\n", 1)[0] ?? "");
    return title ? [{ title, body: body === title ? "" : body }] : [];
  });
}
