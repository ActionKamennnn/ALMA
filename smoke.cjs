const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  const p = await b.newPage({ viewport: { width: 1366, height: 900 } });
  p.on("pageerror", console.log);
  await p.goto("http://localhost:3000");
  await p.waitForTimeout(800);

  p.setDefaultTimeout(4000);
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await click("Reports");
  await p.getByText("Business performance report", { exact: true }).waitFor();
  await click("Dashboard");
  await click("Import data");
  await p.locator("input[type=file]").setInputFiles({
    name: "test.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "Region,Sales,Cost\nEast,10,2\nEast,10,2\nWest,12,4\nWest,13,6\nWest,100,8\nNorth,,10",
    ),
  });
  await p.getByText("test.csv", { exact: true }).first().waitFor();
  await click("Data quality");
  console.log(await p.locator("article").innerText());
  await click("Review cleaning");
  await p.locator("input[name=dup]").check();
  await p.locator("input[name=missing]").check();
  await click("Approve and clean");
  await p.getByText("test.csv · cleaned", { exact: true }).first().waitFor();
  await click("Ask Alma");
  await click("Total Sales by Region");
  require("node:assert").match(
    await p.locator("[role=dialog]").innerText(),
    /West .*125/,
  );
  await p.mouse.click(5, 5);
  await click("Export");
  const dl = p.waitForEvent("download");
  await click("Download selected rows as CSV");
  console.log(await (await dl).path());
  await p.setViewportSize({ width: 390, height: 830 });
  await p.reload();
  await p.waitForTimeout(500);
  require("node:assert").equal(
    await p.evaluate(() => document.body.scrollWidth),
    390,
  );

  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
