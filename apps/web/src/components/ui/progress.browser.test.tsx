import { expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";

import "~/index.css";
import { render } from "../../../test/render";
import { Progress } from "./progress";

it("exposes the current progressbar value", async () => {
  await using _screen = await render(<Progress aria-label="Usage" value={42} />);
  const bar = page.getByRole("progressbar", { name: "Usage" });
  await expect.element(bar).toHaveAttribute("aria-valuenow", "42");
});

it("marks a null value as indeterminate", async () => {
  await using _screen = await render(<Progress aria-label="Loading" value={null} />);
  const loading = page.getByRole("progressbar", { name: "Loading" });
  await expect.element(loading).toHaveAttribute("data-indeterminate");
});
