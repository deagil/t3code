import { useGT, useLocale } from "gt-react";
import { useState } from "react";

import { cn } from "~/lib/utils";

const LISTED = 5;
const DEEPEST = 2;
const RANDOM_ID = /^(?:[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}|[\w-]{24,})$/i;
const MOMENT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}.*(?:Z|[+-]\d{2}:?\d{2})$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isBlank = (value: unknown): boolean => value === undefined || value === null || value === "";

const isEmpty = (value: unknown): boolean =>
  isBlank(value) || (typeof value === "object" && Object.keys(value as object).length === 0);

/** "createdAt" reads as "Created", "file_path" as "File path" and "isPrivate" as "Private". */
export function fieldName(key: string): string {
  const words = key
    .replaceAll(/([a-z\d])([A-Z])/g, "$1 $2")
    .replaceAll(/[_-]+/g, " ")
    .toLowerCase()
    .trim();
  const short = words.replace(/^(is|has) /, "").replace(/(?<=\w) (at|id)$/, "");
  return short === "id" || short === "url"
    ? short.toUpperCase()
    : short.charAt(0).toUpperCase() + short.slice(1);
}

/** The object or list a tool sent as JSON text, or null when it is ordinary text. */
export function parseFieldsText(text: string): object | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return null;
  try {
    const value: unknown = JSON.parse(trimmed);
    return typeof value === "object" && value !== null ? value : null;
  } catch {
    return null;
  }
}

/** Random ids say nothing to a reader, so they are left out where something else tells what it is. */
function tellingEntries(record: Record<string, unknown>): [string, unknown][] {
  // An empty list stays, as "None" says the call found nothing.
  const filled = Object.entries(record).filter(([, value]) => !isBlank(value));
  const telling = filled.filter(
    ([key, value]) => !(/id$/i.test(key) && RANDOM_ID.test(String(value))),
  );
  return telling.length > 0 ? telling : filled;
}

/** One line until clicked, so a long address or output does not push its neighbours away. */
function Text({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={() => setOpen(!open)}
      className={cn(
        "block w-full min-w-0 cursor-pointer rounded-sm text-start select-text focus-visible:outline-2 focus-visible:outline-ring",
        open ? "break-all whitespace-pre-wrap" : "truncate",
      )}
    >
      {text}
    </button>
  );
}

function Value({ value, deep }: { value: unknown; deep: number }) {
  const gt = useGT();
  const locale = useLocale();
  if (isEmpty(value)) return gt`None`;
  if (typeof value === "boolean") return value ? gt`Yes` : gt`No`;
  if (typeof value === "number") return value.toLocaleString(locale);
  if (typeof value === "string") {
    const text =
      MOMENT.test(value) && !Number.isNaN(Date.parse(value))
        ? new Date(value).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" })
        : value;
    return <Text text={text} />;
  }
  if (deep > DEEPEST) return gt`and more`;
  if (Array.isArray(value)) {
    const items = value.filter((each) => !isEmpty(each));
    if (items.length === 0) return gt`None`;
    const rest = items.length - LISTED;
    return (
      <ul className="grid gap-1.5">
        {items.slice(0, LISTED).map((each, index) => (
          // oxlint-disable-next-line react/no-array-index-key -- a finished call's list never reorders
          <li key={index} className="not-last:border-b not-last:pb-1.5">
            <Value value={each} deep={deep + 1} />
          </li>
        ))}
        {rest > 0 ? (
          <li className="text-muted-foreground">{gt`and ${{ count: rest }} more`}</li>
        ) : null}
      </ul>
    );
  }
  if (!isRecord(value)) return null;
  return (
    <dl className={deep === 0 ? "divide-y divide-border/60" : "grid gap-0.5"}>
      {tellingEntries(value).map(([key, each]) => (
        <div
          key={key}
          className={cn(
            "grid grid-cols-[minmax(0,2fr)_minmax(0,5fr)] gap-3",
            deep === 0 && "py-1.5",
          )}
        >
          <dt className="text-muted-foreground">{fieldName(key)}</dt>
          <dd className="min-w-0 wrap-break-word">
            <Value value={each} deep={deep + 1} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** What a tool was sent or gave back, as names and values rather than JSON. */
export function ToolFields({ label, value }: { label: string; value: unknown }) {
  if (isBlank(value)) return null;
  return (
    <div className="grid gap-1 font-sans">
      <p className="text-muted-foreground">{label}</p>
      <div className="max-h-56 overflow-auto rounded-xl bg-foreground/4 px-3 py-0.5 text-foreground select-text [&>:not(dl)]:py-1.5">
        <Value value={value} deep={0} />
      </div>
    </div>
  );
}
