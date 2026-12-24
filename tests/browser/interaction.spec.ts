/** Dragging, layout, and the Practice game played from the keyboard. */

import { expect, type Page, test } from "@playwright/test";

// The config sizes its timeout for the fuzz runs.
test.setTimeout(60_000);

type Bounds = { minX: number; minY: number; maxX: number; maxY: number; centerY: number; width: number };
type TestProperty<T> = { value: T };
type SceneNode = {
  children: SceneNode[];
  visible: boolean;
  string?: string;
  globalBounds: Bounds;
  sliderTarget?: SceneNode;
};
type TestModel = {
  scale: {
    readingTicksProperty: TestProperty<number>;
    specProperty: TestProperty<{ format: string; mainDivision: number; divisions: number; ticksPerUnit: number }>;
    zeroErrorTicksProperty: TestProperty<number>;
  };
};
type SimWindow = {
  phet: { joist: { sim: { selectedScreenProperty: TestProperty<{ model: TestModel; view: SceneNode }> } } };
};

/** Records every text put in an aria-live region from now on. */
async function recordAnnouncements(page: Page): Promise<() => Promise<string[]>> {
  await page.evaluate(() => {
    const announcements: string[] = [];
    (window as unknown as { announcements: string[] }).announcements = announcements;
    for (const region of document.querySelectorAll("[aria-live]")) {
      new MutationObserver(() => {
        const text = region.textContent?.trim();
        if (text) {
          announcements.push(text);
        }
      }).observe(region, { childList: true, characterData: true, subtree: true });
    }
  });
  return () => page.evaluate(() => (window as unknown as { announcements: string[] }).announcements);
}

/** Window bounds of the draggable jaw. */
const jawBounds = (page: Page): Promise<Bounds> =>
  page.evaluate(() => {
    const { view } = (window as unknown as SimWindow).phet.joist.sim.selectedScreenProperty.value;
    const find = (node: SceneNode): SceneNode | undefined =>
      node.sliderTarget ?? node.children.map(find).find((found) => found !== undefined);
    const target = find(view);
    if (target === undefined) {
      throw new Error("no caliper on this screen");
    }
    const { minX, minY, maxX, maxY, centerY, width } = target.globalBounds;
    return { minX, minY, maxX, maxY, centerY, width };
  });

/** Window bounds of the first visible text that starts with `start`. */
const textBounds = (page: Page, start: string): Promise<Bounds> =>
  page.evaluate((prefix) => {
    const { view } = (window as unknown as SimWindow).phet.joist.sim.selectedScreenProperty.value;
    const find = (node: SceneNode): SceneNode | undefined => {
      if (!node.visible) {
        return;
      }
      return node.string?.replace(/[\u202a-\u202e]/g, "").startsWith(prefix)
        ? node
        : node.children.map(find).find((found) => found !== undefined);
    };
    const text = find(view);
    if (text === undefined) {
      throw new Error(`no visible text "${prefix}"`);
    }
    const { minX, minY, maxX, maxY, centerY, width } = text.globalBounds;
    return { minX, minY, maxX, maxY, centerY, width };
  }, start);

/** What a student should type for the challenge on screen. */
const correctAnswer = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const { scale } = (window as unknown as SimWindow).phet.joist.sim.selectedScreenProperty.value.model;
    const spec = scale.specProperty.value;
    const ticks = scale.readingTicksProperty.value;
    return spec.format === "fractional"
      ? `${ticks}/${spec.ticksPerUnit}`
      : ((ticks * spec.mainDivision) / spec.divisions).toFixed(3);
  });

for (const size of [
  { width: 768, height: 500 },
  { width: 1920, height: 1080 },
]) {
  test(`the jaw stays under the pointer at ${size.width} × ${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto("/?screens=2&ea");
    const jaws = page.getByRole("slider", { name: "Caliper jaws" });
    await expect(jaws).toBeAttached();

    const before = await jawBounds(page);
    const x = before.minX + before.width / 2;
    await page.mouse.move(x, before.centerY);
    await page.mouse.down();
    await page.mouse.move(x + 20, before.centerY, { steps: 5 });
    await page.mouse.move(x + 50, before.centerY, { steps: 5 });
    await page.mouse.up();

    const after = await jawBounds(page);
    expect(after.minX - before.minX).toBeGreaterThan(49);
    expect(after.minX - before.minX).toBeLessThan(51);
  });
}

test("the jaws are a slider whose value text gives the reading and the coincident line", async ({ page }) => {
  await page.goto("/?screens=2&ea");
  const jaws = page.getByRole("slider", { name: "Caliper jaws" });
  await expect(jaws).toHaveAttribute("aria-valuetext", /^23\.14 mm, vernier line \W?7\W? coincides$/);
  await jaws.press("ArrowRight");
  await expect(jaws).toHaveAttribute("aria-valuetext", /^23\.16 mm, vernier line \W?8\W? coincides$/);
  await expect(jaws).toHaveAttribute("aria-valuenow", "1158");
});

test("Reset All clears both caliper checkboxes", async ({ page }) => {
  await page.goto("/?screens=2&ea");
  const boxes = [
    page.getByRole("checkbox", { name: "Show true value" }),
    page.getByRole("checkbox", { name: "Snap to readable values" }),
  ];
  for (const box of boxes) {
    await box.press("Space");
    await expect(box).toBeChecked();
  }
  await page.getByRole("button", { name: "Reset All" }).press("Enter");
  for (const box of boxes) {
    await expect(box).not.toBeChecked();
  }
});

for (const [locale, label] of [
  ["en", "Reading error"],
  ["fr", "Erreur de lecture"],
  ["es", "Error de lectura"],
] as const) {
  test(`the whole caliper readout is above the navigation bar (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 658 });
    await page.goto(`/?screens=2&ea&showTrueValue=true&locale=${locale}`);
    await expect(page.locator("[role=slider]").first()).toBeAttached();
    await page.evaluate(() => {
      const { model } = (window as unknown as SimWindow).phet.joist.sim.selectedScreenProperty.value;
      model.scale.zeroErrorTicksProperty.value = 3;
    });
    // The navigation bar is 40 of the 658 pixels at this size.
    expect((await textBounds(page, label)).maxY).toBeLessThan(618);
  });
}

test("the reading moves down when the magnified view is switched on in Preferences", async ({ page }) => {
  await page.goto("/?screens=2&ea&startMagnified=false&showTrueValue=true");
  await expect(page.getByRole("slider", { name: "Caliper jaws" })).toBeAttached();
  const hidden = await textBounds(page, "True value");
  await page.getByRole("button", { name: "Preferences" }).press("Enter");
  await page.getByRole("tab", { name: "Overview" }).press("ArrowRight");
  await page.getByRole("checkbox", { name: "Start with the magnified view shown" }).press("Space");
  const magnified = await textBounds(page, "Magnified view");
  const shown = await textBounds(page, "True value");
  expect(shown.minY).toBeGreaterThan(hidden.minY + 50);
  expect(shown.minY).toBeGreaterThan(magnified.maxY + 50);
});

test("a level can be played from the keyboard without losing focus", async ({ page }) => {
  await page.goto("/?screens=4&ea");
  const field = page.getByRole("textbox", { name: "Your answer" });
  await page.getByRole("button", { name: "Level 3, With zero error" }).press("Enter");
  await expect(field).toBeFocused();
  await expect(page.getByText(/^The vernier zero is at or past the/)).toBeVisible();
  await expect(page.getByText(/^Zero error: /)).toBeVisible();
  const announcements = await recordAnnouncements(page);

  // Unreadable twice: announced twice, and it costs nothing.
  await page.keyboard.type("abc");
  await page.keyboard.press("Enter");
  await expect
    .poll(async () => (await announcements()).filter((text) => text.startsWith("That is not a reading")).length)
    .toBe(1);
  await page.keyboard.press("Enter");
  await expect
    .poll(async () => (await announcements()).filter((text) => text.startsWith("That is not a reading")).length)
    .toBe(2);
  await expect(field).toBeFocused();

  // Wrong: on to Try Again, and back to the field with the answer still there.
  await page.keyboard.press("Control+a");
  await page.keyboard.type("0");
  await expect(field).toHaveValue("0");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Try this reading again" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(field).toBeFocused();
  await page.keyboard.press("Control+a");

  for (let challenge = 1; challenge <= 5; challenge++) {
    await page.keyboard.type(await correctAnswer(page));
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Go to the next challenge" })).toBeFocused();
    await page.keyboard.press("Enter");
    if (challenge < 5) {
      await expect(field).toBeFocused();
      await expect
        .poll(async () =>
          (await announcements()).some((text) => new RegExp(`Challenge \\W?${challenge + 1}\\W? of`).test(text)),
        )
        .toBe(true);
    }
  }

  await expect(page.getByRole("button", { name: "Continue" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Level 3, With zero error" })).toBeFocused();
});

test("a press in the answer field puts the caret where it lands", async ({ page }) => {
  await page.goto("/?screens=4&ea");
  await page.getByRole("button", { name: "Level 1, Metric" }).press("Enter");
  await page.keyboard.type("1234");
  const text = await textBounds(page, "1234");
  await page.mouse.click(text.minX + text.width / 2, text.centerY);
  await page.keyboard.type(".");
  await expect(page.getByRole("textbox", { name: "Your answer" })).toHaveValue("12.34");
});
