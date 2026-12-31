// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardRow, CardSection } from "~/components/ui/card";
import { Switch } from "~/components/ui/switch";

export const about = "A grouped section with an optional header and divided rows.";

export function Borderless() {
  return (
    <CardSection className="w-80">
      <CardHeader title="Usage" />
      <Card variant="borderless">
        <CardContent>
          <p className="text-sm text-muted-foreground">4.2M tokens this week</p>
        </CardContent>
      </Card>
    </CardSection>
  );
}

export function Bordered() {
  return (
    <Card className="w-80" variant="bordered">
      <CardContent>
        <p className="text-sm">A bordered card with padding.</p>
      </CardContent>
    </Card>
  );
}

export function Header() {
  return (
    <CardSection className="w-80">
      <CardHeader
        action={
          <Button size="xs" variant="ghost">
            Edit
          </Button>
        }
        description="Shown above the grouped rows."
        title="Account"
      />
      <Card divided="full">
        <CardRow>
          <span className="text-sm">Email</span>
          <span className="text-sm text-muted-foreground">dylan@example.com</span>
        </CardRow>
        <CardRow>
          <span className="text-sm">Plan</span>
          <span className="text-sm text-muted-foreground">Pro</span>
        </CardRow>
      </Card>
    </CardSection>
  );
}

export function Rows() {
  return (
    <Card className="w-80" divided="full">
      <CardRow>
        <span className="text-sm">Notifications</span>
        <Switch defaultChecked aria-label="Notifications" />
      </CardRow>
      <CardRow>
        <span className="text-sm">Sounds</span>
        <Switch aria-label="Sounds" />
      </CardRow>
      <CardRow>
        <span className="text-sm">Badges</span>
        <Switch defaultChecked aria-label="Badges" />
      </CardRow>
    </Card>
  );
}

export function InsetDividers() {
  return (
    <Card className="w-80" divided="inset" variant="borderless">
      <CardRow>
        <span className="text-sm">Recently used</span>
        <span className="text-xs text-muted-foreground">localhost:5173</span>
      </CardRow>
      <CardRow>
        <span className="text-sm">Local server</span>
        <span className="text-xs text-muted-foreground">localhost:3000</span>
      </CardRow>
    </Card>
  );
}

export function BorderlessRows() {
  return (
    <Card className="w-80" divided="full" variant="borderless">
      <CardRow>
        <span className="text-sm">Input</span>
        <span className="text-sm tabular-nums">1.2M</span>
      </CardRow>
      <CardRow>
        <span className="text-sm">Output</span>
        <span className="text-sm tabular-nums">840K</span>
      </CardRow>
    </Card>
  );
}
