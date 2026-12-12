const assert = require("node:assert/strict");
(async () => {
  const b = await require("playwright").chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  const p = await b.newPage();
  p.setDefaultTimeout(8000);
  p.on("pageerror", console.error);
  await p.goto("http://localhost:3000");
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const sel = (n, v) =>
    p.locator("[role=dialog] select").nth(n).selectOption({ label: v });
  await click("Import data");
  await p.locator("input[type=file]").setInputFiles("public/sales-50000.csv");
  await p.locator("h1").getByText("sales-50000.csv").waitFor();
  await click("Combine");
  await p
    .locator("input[type=file]")
    .setInputFiles({
      name: "regions.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        "Region,Manager\nEast,A\nWest,B\nCentral,C\nNorth,D\nSouth,E",
      ),
    });
  await sel(1, "Region");
  await click("Combine tables");
  await p.getByText("sales-50000.csv · combined").first().waitFor();
  await click("Measure");
  await sel(0, "Ratio %");
  await sel(1, "Profit");
  await sel(2, "Revenue");
  await p.getByPlaceholder("Measure name").fill("Margin");
  await click("Create measure");
  assert.equal(await p.locator(".measures strong").innerText(), "30.21%");
  await click("Filters");
  await sel(0, "Lookup.Manager");
  await p.locator(".options label").filter({ hasText: /^A$/ }).click();
  await click("Apply filter");
  await click("Matrix");
  await sel(0, "Category");
  await sel(1, "Channel");
  await sel(2, "Margin");
  await p.locator(".pivot td button:enabled").first().click();
  assert.equal(await p.locator(".chips button").count(), 4);
  const total = await p.locator(".cards strong").first().innerText();
  await click("Bookmarks");
  await p.getByPlaceholder("Bookmark name").fill("East detail");
  await click("Capture view");
  await p.mouse.click(1, 1);
  await click("Save / Open");
  await click("Save report");
  await p.getByText("Saved on this browser.").waitFor();
  await p.reload();
  await click("Save / Open");
  await click("sales-50000.csv · combined");
  await click("Clear all");
  await click("Bookmarks");
  await click("East detail");
  assert.equal(await p.locator(".cards strong").first().innerText(), total);
  console.log("Verified saved drill-down revenue", total);
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
