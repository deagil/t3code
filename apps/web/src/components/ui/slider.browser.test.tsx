import { expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import "~/index.css";
import { render } from "../../../test/render";
import { Slider } from "./slider";

it("moves a discrete slider with the keyboard and exposes slider ARIA", async () => {
  await using _screen = await render(
    <Slider defaultValue={1} label="Effort" max={4} min={0} variant="discrete" />,
  );

  const thumb = page.getByRole("slider", { name: "Effort" });
  await expect.element(thumb).toHaveAttribute("min", "0");
  await expect.element(thumb).toHaveAttribute("max", "4");
  await expect.element(thumb).toHaveAttribute("aria-valuenow", "1");

  await userEvent.tab();
  await expect.element(thumb).toHaveFocus();
  await userEvent.keyboard("{ArrowRight}");
  await expect.element(thumb).toHaveAttribute("aria-valuenow", "2");

  await userEvent.keyboard("{Home}");
  await expect.element(thumb).toHaveAttribute("aria-valuenow", "0");

  await userEvent.keyboard("{End}");
  await expect.element(thumb).toHaveAttribute("aria-valuenow", "4");
});
