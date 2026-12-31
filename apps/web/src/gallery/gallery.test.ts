// oxlint-disable effecttsgo/node-builtin-import -- The gallery coverage check reads component files from disk.
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";
import { describe, expect, it } from "vite-plus/test";

const uiDir = NodePath.join(import.meta.dirname, "../components/ui");
const examplesDir = NodePath.join(import.meta.dirname, "examples");

/** Components whose gallery examples are still to write. Keep this list in the PR. */
export const GALLERY_EXAMPLE_ALLOWLIST: ReadonlyArray<string> = [];

function componentNames(): string[] {
  return NodeFS.readdirSync(uiDir)
    .filter((name) => name.endsWith(".tsx") && !name.includes(".test."))
    .map((name) => name.replace(/\.tsx$/, ""))
    .toSorted();
}

describe("dev gallery", () => {
  it("has an example file for every UI component that is not allowlisted", () => {
    const examples = new Set(
      NodeFS.readdirSync(examplesDir)
        .filter((name) => name.endsWith(".tsx"))
        .map((name) => name.replace(/\.tsx$/, "")),
    );
    const missing = componentNames().filter(
      (name) => !examples.has(name) && !GALLERY_EXAMPLE_ALLOWLIST.includes(name),
    );
    expect(missing).toEqual([]);
  });
});
