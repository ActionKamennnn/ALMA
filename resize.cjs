const assert = require("node:assert/strict");
(async () => {
  const b = await require("playwright").chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  const p = await b.newPage({ viewport: { width: 1400, height: 950 } });
  p.setDefaultTimeout(6000);
  p.on("pageerror", console.error);
  await p.goto("http://localhost:3000");
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const grip = p.locator(".grip").first();
  await grip.waitFor();
  async function drag(el, x, y) {
    await el.scrollIntoViewIfNeeded();
    const r = await el.boundingBox();
    await p.mouse.move(r.x + 12, r.y + 12);
    await p.mouse.down();
    await p.mouse.move(r.x + 12 + x, r.y + 12 + y, { steps: 6 });
    await p.mouse.up();
  }
  const trend = p.locator(".plot").first();
  const start = await trend.boundingBox();
  await drag(grip, -150, 70);
  const end = await trend.boundingBox();
  console.log(start, end);
  assert(end.width < start.width && end.height > start.height);
  await click("Add visual");
  await click("Add to dashboard");
  const custom = p.locator(".extra .grip").first();
  await custom.press("ArrowLeft");
  await custom.press("ArrowDown");
  await p.waitForTimeout(500);
  const height = await p
    .locator(".extra .main-svg")
    .first()
    .getAttribute("height");
  console.log(height);
  assert.equal(height, "324");
  await click("Save / Open");
  await click("Save report");
  await p.getByText("Saved on this browser.").waitFor();
  await p.reload();
  await click("Save / Open");
  await click("Retail sales");
  await custom.waitFor();
  assert.equal((await trend.boundingBox()).height, end.height);
  assert.equal(
    await p.locator(".extra .main-svg").first().getAttribute("height"),
    "324",
  );
  await grip.press("Home");
  assert.equal((await trend.boundingBox()).height, start.height);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(500);
  assert.equal(await p.evaluate(() => document.body.scrollWidth), 390);
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
