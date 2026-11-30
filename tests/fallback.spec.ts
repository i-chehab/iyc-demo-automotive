import { expect, test } from "@playwright/test";
import { code } from "./helpers";

test.describe("non-WebGL fallback (forced)", () => {
  test("?no3d shows the still render and options still work", async ({ page }) => {
    await page.goto("/en/configure/?no3d");
    await expect(page.getByTestId("fallback")).toBeVisible();
    await expect(page.getByTestId("stage")).toHaveAttribute("data-status", "fallback");
    await expect(page.locator(".viewer__poster")).toBeVisible();
    await page.locator("label", { hasText: "Chalk" }).click();
    await expect(code(page)).toHaveText("A01-CHK-VAN-GRA-STU");
  });
});
