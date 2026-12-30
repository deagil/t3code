// oxlint-disable effecttsgo/global-date -- Activity grid days are calendar dates in the viewer's zone, derived from wall-clock "now" via Intl.
/** Calendar helpers for the 16-week Monday-aligned usage activity heatmap. */

const ACTIVITY_WEEKS = 16;

const WEEKDAY_INDEX: Record<string, number> = {
  Mon: 0,
  Tue: 1,
  Wed: 2,
  Thu: 3,
  Fri: 4,
  Sat: 5,
  Sun: 6,
};

const WEEKDAY_FORMAT = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  weekday: "short",
});

/** Monday is 0. Calendar arithmetic stays on the date key, so DST does not shift a day. */
function weekdayIndexMonday(dateKey: string): number {
  const [year, month, day] = dateKey.split("-").map(Number);
  const utc = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
  const name = WEEKDAY_FORMAT.format(utc);
  const index = WEEKDAY_INDEX[name];
  if (index === undefined) throw new Error("Could not read the weekday");
  return index;
}

function addCalendarDays(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const utc = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
  utc.setUTCDate(utc.getUTCDate() + days);
  const nextYear = utc.getUTCFullYear();
  const nextMonth = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const nextDay = String(utc.getUTCDate()).padStart(2, "0");
  return `${nextYear}-${nextMonth}-${nextDay}`;
}

export interface ActivityDay {
  readonly date: string;
  readonly level: number;
  readonly value: number;
  readonly future: boolean;
}

export interface UsageActivityGridData {
  readonly startedAtDay: string;
  readonly activeDayCount: number;
  readonly days: readonly ActivityDay[];
}

function activityLevelForValue(value: number, sortedPositive: readonly number[]): number {
  if (value <= 0 || sortedPositive.length === 0) return 0;
  if (sortedPositive.length === 1) return 4;
  let rank = 0;
  for (const candidate of sortedPositive) {
    if (candidate <= value) rank += 1;
  }
  const ratio = rank / sortedPositive.length;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

/** Build 16 Monday-aligned weeks ending on `todayKey`'s week, bucketed into intensity levels 0–4. */
export function buildActivityGrid(
  todayKey: string,
  daily: readonly { readonly day: string; readonly value: number }[],
): UsageActivityGridData {
  const weekday = weekdayIndexMonday(todayKey);
  const currentMonday = addCalendarDays(todayKey, -weekday);
  const startMonday = addCalendarDays(currentMonday, -(ACTIVITY_WEEKS - 1) * 7);
  const valuesByDay = new Map<string, number>();
  for (const entry of daily) {
    if (entry.value > 0) {
      valuesByDay.set(entry.day, (valuesByDay.get(entry.day) ?? 0) + entry.value);
    }
  }

  const totalCells = ACTIVITY_WEEKS * 7;
  const rawCells: { readonly date: string; readonly value: number; readonly future: boolean }[] =
    [];
  const positiveValues: number[] = [];
  for (let index = 0; index < totalCells; index++) {
    const date = addCalendarDays(startMonday, index);
    const future = date > todayKey;
    const value = future ? 0 : (valuesByDay.get(date) ?? 0);
    if (value > 0) positiveValues.push(value);
    rawCells.push({ date, value, future });
  }

  const sortedPositive = [...positiveValues].sort((left, right) => left - right);
  let activeDayCount = 0;
  const days: ActivityDay[] = rawCells.map((cell) => {
    const level = cell.future ? 0 : activityLevelForValue(cell.value, sortedPositive);
    if (level > 0) activeDayCount += 1;
    return {
      date: cell.date,
      level,
      value: cell.value,
      future: cell.future,
    };
  });

  return {
    startedAtDay: startMonday,
    activeDayCount,
    days,
  };
}
