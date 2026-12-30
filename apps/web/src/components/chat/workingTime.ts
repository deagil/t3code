import type { MessagesTimelineRow } from "./MessagesTimeline.logic";

// Derived rows keep their identity between renders, and the placed copy must too.
const placedRows = new WeakMap<MessagesTimelineRow[], MessagesTimelineRow[]>();

/**
 * Moves the turn's elapsed time from its header row to the bottom of the thread, where the
 * agent's current step is. With no live step (a reply streaming, an approval waiting), the
 * working row itself moves down and shows the time alone. A header that says more than the
 * time (agents, compacting, worktree setup) stays where it is.
 */
export function placeWorkingTime(
  rows: MessagesTimelineRow[],
  keepHeader: boolean,
): MessagesTimelineRow[] {
  if (keepHeader) return rows;
  let placed = placedRows.get(rows);
  if (!placed) {
    placed = placeAtBottom(rows);
    placedRows.set(rows, placed);
  }
  return placed;
}

function placeAtBottom(rows: MessagesTimelineRow[]): MessagesTimelineRow[] {
  const workingIndex = rows.findIndex((row) => row.kind === "working");
  const working = rows[workingIndex];
  if (working?.kind !== "working" || working.agents || working.compacting) return rows;
  const startedAt = working.createdAt;
  if (startedAt === null) return rows;

  const placed = rows.toSpliced(workingIndex, 1);
  const liveIndex = placed.findLastIndex(
    (row) => row.kind === "thinking" || (row.kind === "work-live" && row.active),
  );
  const live = placed[liveIndex];
  const replyFollows = placed
    .slice(liveIndex + 1)
    .some((row) => row.kind === "message" && row.message.role === "assistant");
  if (!replyFollows && (live?.kind === "thinking" || live?.kind === "work-live")) {
    placed[liveIndex] = { ...live, startedAt };
    return placed;
  }
  // Ahead of messages still queued behind this turn, and after everything it has produced.
  let end = placed.length;
  while (end > workingIndex) {
    const row = placed[end - 1];
    if (row?.kind !== "message" || row.message.role !== "user") break;
    end -= 1;
  }
  placed.splice(end, 0, { ...working, tail: true });
  return placed;
}
