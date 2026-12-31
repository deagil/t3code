import { Spinner } from "~/components/ui/spinner";

export function Sizes() {
  return (
    <div className="flex items-center gap-3">
      <Spinner size="xs" />
      <Spinner size="sm" />
      <Spinner size="md" />
      <Spinner size="lg" />
    </div>
  );
}
