const { chromium } = require("playwright"),
  fs = require("node:fs");
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  const p = await b.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(6000);
  await p.goto("http://localhost:3000");
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await click("Import data");
  const data = fs
    .readFileSync("public/sales-50000.csv", "utf8")
    .trim()
    .split("\n")
    .map(
      (r, i) =>
        r +
        "," +
        (i ? ["Canada", "India", "Brazil", "France"][i % 4] : "Country"),
    )
    .join("\n");
  await p
    .locator("input[type=file]")
    .setInputFiles({
      name: "global.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(data),
    });
  await p.locator("h1").getByText("global.csv").waitFor();
  await click("Add visual");
  const list = await p.locator(".gallery button").allTextContents();
  for (const t of list) {
    await p
      .locator(".gallery")
      .getByRole("button", { name: t, exact: true })
      .click();
    await p.waitForTimeout(180);
    if (await p.locator(".stage").getByText("Loading chart…").count())
      await p.locator(".advanced").waitFor();
    const [ok, note] = await p
      .locator(".stage")
      .evaluate((el) => [
        !!el.querySelector(
          ".advanced svg path,.multi,.js-plotly-plot .main-svg path,.js-plotly-plot .pielayer path,table,.bigKpi,.options,.story",
        ),
        el.querySelector("sub")?.innerText,
      ]);
    if (!ok) errors.push([t, note]);
  }
  console.log(list.length, errors);
  await click("Add to dashboard");
  await p.locator(".extra .story").waitFor();
  await b.close();
  if (errors.length) process.exit(1);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
