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
