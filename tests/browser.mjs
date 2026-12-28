import { chromium } from "playwright";
import assert from "node:assert/strict";
import { problems } from "../src/catalog.ts";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    permissions: ["clipboard-write", "clipboard-read"],
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(4500);
  const home = process.env.TEST_URL || "http://127.0.0.1:5180/";
  const byName = (name) => page.getByRole("button", { name, exact: true });
  const click = async (name) => byName(name).click();
  const field = (label) => page.getByLabel(label, { exact: true });
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() =>
    localStorage.setItem("algovisualize:theme", "light"),
  );
  await page.goto(home);
  await page.locator(".visualization").waitFor();
  assert.equal(await page.locator(".brand").textContent(), "AlgoVisualize");
  assert.match(await page.title(), /AlgoVisualize$/);
  assert.equal(
    await page.locator(".utilities a").getAttribute("href"),
    "https://github.com/Sagarsen2003/AlgoVisualize",
  );
  await page.locator(".brand img").evaluate((img) => img.decode());
  assert.equal(
    await page.locator(".brand img").getAttribute("src"),
    await page.locator('link[rel="icon"]').getAttribute("href"),
  );
  const checkDark = async () => {
    const root = page.locator("html");
    assert.equal(
      await root.evaluate((el) => getComputedStyle(el).colorScheme),
      "dark",
    );
    assert.equal(
      await root.evaluate((el) => getComputedStyle(el).backgroundColor),
      "rgb(14, 20, 32)",
    );
    assert.equal(
      await page.getByRole("button", { name: /^(light|dark) mode$/i }).count(),
      0,
    );
  };
  await checkDark();
  await click("Next step");
  assert.match(await page.locator(".detail h3").innerText(), /right half/);
  await click("Previous step");
  await field("Speed").selectOption("3×");
  await click("Play");
  await page.waitForTimeout(950);
  await click("Pause");
  assert.ok(+(await field("Step").inputValue()) > 1);
  await click("Restart");
  await click("Edit input");
  await page.locator("form input").first().fill("5, 2");
  await click("Apply input");
  await page.getByRole("alert").waitFor();
  await page.locator("form input").first().fill("2, 5, 9");
  await click("Apply input");
  await page.keyboard.press("ArrowRight");
  await click("Expand visualization");
  await click("Exit expanded view");
  await click("Copy code");
  assert.match(
    await page.evaluate(() => navigator.clipboard.readText()),
    /int searchInsert/,
  );
  await click("Save problem");
  await page.locator('nav a[href="#saved"]').click();
  await page.reload();
  await page.locator(".index-row a").click();
  await click("Remove from saved");
  await page.locator('nav a[href="#library"]').click();
  assert.equal(await page.locator(".index-row").count(), 19);
  await field("Difficulty").selectOption("Hard");
  assert.equal(await page.locator(".index-row").count(), 2);
  await field("Search problems").fill("440");
  await page.locator(".index-row a").click();
  await page.locator(".visualization").waitFor();
  await checkDark();
  await page.setViewportSize({ width: 390, height: 844 });
  await click("Browse topics");
  await field("Search problems").fill("word break");
  await page.locator(".problem-link").click();
  await page.waitForURL((url) => url.hash === "#139");
  await checkDark();
  for (const size of [375, 1280]) {
    await page.setViewportSize({ width: size, height: 820 });
    for (const p of problems) {
      await page.goto(home + "#" + p.id);
      await page.locator("h1").filter({ hasText: p.name }).waitFor();
      assert.ok(await page.locator(".hit").count());
      for (let n = 0; n < 3; n++) {
        await field("Example").selectOption("Example " + (n + 1));
        const layout = await page.evaluate(() => {
          const out = [];
          const pos = (el) => el.getBoundingClientRect();
          const canvas = pos(document.querySelector(".canvas"));
          const tags = Array.from(document.querySelectorAll(".pointer b")).map(
            pos,
          );
          if (document.documentElement.scrollWidth > innerWidth)
            out.push("page overflow");
          if (tags.some((t) => t.left < canvas.left || t.right > canvas.right))
            out.push("clipped label");
          if (
            tags.some((t, i) =>
              tags.some((u, j) => i < j && u.left < t.right && u.top === t.top),
            )
          )
            out.push("overlapping pointers");
          const badge = pos(document.querySelector(".tag"));
          if (
            badge.right > pos(document.querySelector(".intro-actions")).left &&
            badge.y === pos(document.querySelector(".difficulty")).y
          )
            out.push("tag");
          return out;
        });
        if (layout.length) console.log(size, p.id, n, layout);
        const slider = field("Step");
        await slider.press("End");
        assert.equal(
          await slider.inputValue(),
          await slider.getAttribute("max"),
        );
        assert.ok(await page.locator(".hit").count());
      }
    }
  }
  assert.deepEqual(errors, []);
  console.log("Browser checks passed");
} finally {
  await browser.close();
}
