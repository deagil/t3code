import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import { useAtomValue } from "@effect/atom-react";
import { T, useGT } from "gt-react";
import { useState } from "react";

import { serverEnvironment } from "../../state/server";
import { useAtomCommand } from "../../state/use-atom-command";
import { Button } from "../ui/button";
import { Input } from "../ui/input";

/** Saves the Artificial Analysis key on the environment, which checks it first. */
export function BenchmarkKeyForm({
  environmentId,
  onSaved,
}: {
  readonly environmentId: EnvironmentId;
  readonly onSaved: () => void;
}) {
  const gt = useGT();
  const [apiKey, setApiKey] = useState("");
  const [saving, setSaving] = useState(false);
  const canSave = useAtomValue(
    serverEnvironment.setModelBenchmarksApiKey.permissionAtom(environmentId),
  );
  const saveApiKey = useAtomCommand(serverEnvironment.setModelBenchmarksApiKey);

  if (!canSave) {
    return (
      <p className="text-sm text-muted-foreground">
        <T>This connection lacks permission to change the API key.</T>
      </p>
    );
  }
  return (
    <form
      className="flex w-full max-w-sm items-center gap-2"
      onSubmit={async (event) => {
        event.preventDefault();
        const trimmed = apiKey.trim();
        if (!trimmed || saving) return;
        setSaving(true);
        const result = await saveApiKey({ environmentId, input: { apiKey: trimmed } });
        setSaving(false);
        if (result._tag !== "Success") return;
        setApiKey("");
        onSaved();
      }}
    >
      <Input
        type="password"
        autoComplete="off"
        font="mono"
        value={apiKey}
        disabled={saving}
        onChange={(event) => setApiKey(event.target.value)}
        placeholder={gt`API key`}
        aria-label={gt`Artificial Analysis API key`}
      />
      <Button type="submit" disabled={saving || !apiKey.trim()}>
        {saving ? gt`Checking…` : gt`Save`}
      </Button>
    </form>
  );
}
