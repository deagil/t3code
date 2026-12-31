import { RefreshIcon } from "~/components/ui/refresh-icon";

export function Idle() {
  return <RefreshIcon />;
}

export function Refreshing() {
  return <RefreshIcon refreshing />;
}
