// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Progress } from "~/components/ui/progress";

export const about = "A thin bar for usage or task completion.";

export function Default() {
  return <Progress aria-label="Usage" className="w-56" value={42} />;
}

export function Tones() {
  return (
    <div className="grid w-56 gap-3">
      <Progress aria-label="Normal" tone="normal" value={48} />
      <Progress aria-label="Warning" tone="warning" value={78} />
      <Progress aria-label="Danger" tone="danger" value={94} />
    </div>
  );
}

export function Sizes() {
  return (
    <div className="grid w-56 gap-3">
      <Progress aria-label="Small" size="sm" value={36} />
      <Progress aria-label="Default" value={58} />
      <Progress aria-label="Large" size="lg" value={80} />
    </div>
  );
}

export function Labelled() {
  return <Progress className="w-56" label="Weekly tokens" value={64} />;
}

export function Complete() {
  return <Progress aria-label="Export" className="w-56" value={100} />;
}

export function Indeterminate() {
  return <Progress aria-label="Loading usage" className="w-56" value={null} />;
}
