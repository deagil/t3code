import { describe, expect, it } from "vite-plus/test";

import { assistantTextIsThinking, visibleAssistantText } from "./thoughtSections";

describe("assistant thinking", () => {
  it("detects thinking sent as an ordinary assistant message", () => {
    expect(assistantTextIsThinking("<think>Need a helper.</think>")).toBe(true);
    expect(assistantTextIsThinking("<thinking>Still deciding.")).toBe(true);
    expect(visibleAssistantText("<think>Need a helper.</think>\nAdded clamp.")).toBe(
      "Added clamp.",
    );
    expect(assistantTextIsThinking("Added clamp.")).toBe(false);
    expect(visibleAssistantText("Added clamp.")).toBe("Added clamp.");
  });
});
