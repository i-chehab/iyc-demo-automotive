import { expect, type Page } from "@playwright/test";

export function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  return errors;
}

export async function waitFor3D(page: Page) {
  await expect(page.getByTestId("stage")).toHaveAttribute("data-status", "ready", { timeout: 60_000 });
}

export function code(page: Page) {
  return page.getByTestId("config-code").first();
}
