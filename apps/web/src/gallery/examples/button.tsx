// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { PlusIcon } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";

export const about = "Starts something. Give a page one default button for its main action.";

const variants = ["default", "secondary", "outline", "ghost", "destructive", "link"] as const;

export function Variants() {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {variants.map((variant) => (
        <Button key={variant} variant={variant}>
          {variant}
        </Button>
      ))}
    </div>
  );
}

export function Sizes() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Button size="xs">Extra small</Button>
      <Button size="sm">Small</Button>
      <Button>Default</Button>
      <Button size="lg">Large</Button>
    </div>
  );
}

export function IconOnly() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {(["icon-xs", "icon-sm", "icon", "icon-lg"] as const).map((size) => (
        <Button key={size} size={size} variant="outline" aria-label="Add">
          <PlusIcon />
        </Button>
      ))}
    </div>
  );
}

export function Disabled() {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {variants.map((variant) => (
        <Button key={variant} variant={variant} disabled>
          {variant}
        </Button>
      ))}
    </div>
  );
}

export function Loading() {
  return (
    <Button disabled>
      <Spinner />
      Saving
    </Button>
  );
}

export function Invalid() {
  return (
    <Button variant="outline" aria-invalid>
      Choose a date
    </Button>
  );
}
