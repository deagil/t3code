import { useState } from "react";
import { DraftInput } from "~/components/ui/draft-input";

export function Default() {
  const [value, setValue] = useState("Caret");
  return <DraftInput className="w-56" value={value} onCommit={setValue} />;
}
