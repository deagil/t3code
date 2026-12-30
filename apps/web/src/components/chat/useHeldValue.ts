import { useEffect, useState } from "react";

/**
 * Keeps a value up long enough to read when its replacements arrive faster than that.
 * `key` must change whenever what `value` shows does, or an outdated one can flash past.
 */
export function useHeldValue<T>(value: T, key: string, holdMs: number): T {
  const [held, setHeld] = useState(() => ({ key, value, since: Date.now() }));
  const current = held.key === key;
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- a timer releases a label once it has been readable
  useEffect(() => {
    if (current) return;
    const wait = Math.max(0, held.since + holdMs - Date.now());
    const timer = setTimeout(() => setHeld({ key, value, since: Date.now() }), wait);
    return () => clearTimeout(timer);
  }, [current, held.since, holdMs, key, value]);
  return current ? value : held.value;
}
