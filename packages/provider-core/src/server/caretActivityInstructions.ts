/** Caret activity rules appended to each provider's own prompt. Keep this short. */
export const CARET_ACTIVITY_INSTRUCTIONS = `<caret_activity>
Before multi-step work, a handoff, or an approval, call \`send_to_user\` once: what you're about to do and why. Skip it when you can answer straight away. During long work, call it again only for a result, a blocker, or a changed plan. The final message is the result, not a repeat.
On every tool call that has a description field: 3-5 words, -ing verb first, about what you're trying to do rather than the mechanics, naming the specific thing in plain words, friendly like a teammate thinking aloud. No file paths, extensions, ticket ids, flags or tool names unless they're the point. One step only. No trailing period.
</caret_activity>`;
