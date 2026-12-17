import { test, expect } from "@playwright/test";

test.describe("Crystal People E2E Flows", () => {
  test("unauthenticated visitors are redirected to /login", async ({ page }) => {
    await page.goto("/manager");
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/employee");
    await expect(page).toHaveURL(/\/login/);
  });

  test("manager can sign in, filter directory, view & edit a review, and persist across refresh", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Demo Manager/i }).click();
    await expect(page).toHaveURL(/\/manager/, { timeout: 15_000 });
    await expect(
      page.getByRole("heading", { name: /Team Performance Reviews/i })
    ).toBeVisible({ timeout: 15_000 });

    // Filter to completed employees & search for Aarav Patel
    await page.getByRole("tab", { name: "Completed" }).click();
    await page.getByLabel(/Search by employee name/i).fill("Aarav Patel");
    await expect(
      page.getByText("Aarav Patel").locator("visible=true").first()
    ).toBeVisible();

    // Open Edit Review modal (visible button works on both desktop and mobile)
    await page.getByRole("button", { name: /^Edit/i }).locator("visible=true").first().click();
    await expect(
      page.getByRole("heading", { name: /Edit Monthly Performance Review/i })
    ).toBeVisible();

    const commentBox = page.getByLabel(/Written Manager Comment/i);
    const originalComment = await commentBox.inputValue();
    const updatedComment = `${originalComment.trim()} Verified in browser.`;
    await commentBox.fill(updatedComment);
    await page.getByRole("button", { name: /Save Changes/i }).click();

    await expect(
      page.getByRole("heading", { name: /Edit Monthly Performance Review/i })
    ).toBeHidden();

    // Reload and confirm persistence, then restore original comment
    await page.reload();
    await page.getByLabel(/Search by employee name/i).fill("Aarav Patel");
    await page.getByRole("button", { name: /^Edit/i }).locator("visible=true").first().click();
    await expect(page.getByLabel(/Written Manager Comment/i)).toHaveValue(
      updatedComment
    );
    await page.getByLabel(/Written Manager Comment/i).fill(originalComment);
    await page.getByRole("button", { name: /Save Changes/i }).click();
    await expect(
      page.getByRole("heading", { name: /Edit Monthly Performance Review/i })
    ).toBeHidden();
  });

  test("employee is isolated from /manager and sees dashboard, chart, AI coach, and timeline", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /^Demo Employee /i }).click();
    await expect(page).toHaveURL(/\/employee/, { timeout: 15_000 });
    await expect(page.getByText(/Latest Manager Feedback/i)).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText(/AI Performance Coach/i)).toBeVisible();

    // Verify AI Performance Coach refresh succeeds cleanly
    const refreshBtn = page.getByRole("button", {
      name: /Refresh Insights|Generate AI Insights|Regenerate Insights/i,
    });
    await expect(refreshBtn).toBeVisible({ timeout: 15_000 });
    await refreshBtn.click();
    await expect(page.getByText(/Coaching Summary/i)).toBeVisible({
      timeout: 25_000,
    });
    await expect(page.getByText(/Could not generate AI insights/i)).toBeHidden();

    // Attempt direct navigation to /manager -> redirected back to /employee
    await page.goto("/manager");
    await expect(page).toHaveURL(/\/employee/, { timeout: 15_000 });

    // Navigate to Timeline (on mobile, open menu drawer first if hidden)
    const timelineLink = page.getByRole("link", {
      name: "Timeline",
      exact: true,
    });
    if (!(await timelineLink.isVisible())) {
      await page.getByRole("button", { name: /Open navigation menu/i }).click();
    }
    await timelineLink.click();
    await expect(page).toHaveURL(/\/employee\/timeline/);
    await expect(
      page.getByRole("heading", { name: /Performance Timeline/i })
    ).toBeVisible();
  });
});
