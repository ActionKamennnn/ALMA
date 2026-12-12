const assert = require("node:assert/strict"),
  fs = require("node:fs");
(async () => {
  const b = await require("playwright").chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  const p = await b.newPage();
  p.setDefaultTimeout(12000);
  p.on("pageerror", console.error);
  await p.goto("http://localhost:3000");
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  async function load(file, title) {
    await click("Import data");
    await p.locator("input[type=file]").setInputFiles(file);
    await p.getByRole("heading", { name: title, exact: true }).waitFor();
    await click("Data quality");
    await click("Fill missing values");
  }
  const method = (k) => p.getByLabel("Method for " + k, { exact: true });
  await load(
    {
      name: "gaps.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        "Units,Sales,Region,Channel,Empty,OrderID\n1,10,East,A,,1\n2,11,East,B,,2\n3,12,West,A,,3\n4,13,East,B,,4\n5,100,West,,,5\n,,,,,",
      ),
    },
    "gaps.csv",
  );
  for (const [k, v] of Object.entries({
    Units: "Mean",
    Sales: "Median",
    Region: "Mode",
    Channel: "Skip",
    Empty: "Skip",
    OrderID: "Skip",
  }))
    assert.equal(await method(k).inputValue(), v);
  await click("Skip all");
  assert(await p.getByText("Apply fills").isDisabled());
  await click("Use suggestions");
  await method("Sales").selectOption("Mean");
  assert.match(await p.locator(".impute").innerText(), /Fill with 29.2/);
  await method("Sales").selectOption("Median");
  await method("Channel").selectOption("Mode");
  assert(await p.getByText("Apply fills").isDisabled());
  await p.getByLabel("Mode for Channel").selectOption({ label: "B" });
  await click("Apply fills");
  await p.getByText("Undo fills").waitFor();
  await click("Export");
  const dl = p.waitForEvent("download");
  await click("Download selected rows as CSV");
  const csv = fs.readFileSync(await (await dl).path(), "utf8");
  assert.equal(csv.split("\r\n").at(-1), '"3","12","East","B","",""');
  await click("Undo fills");
  assert.match(
    await p.locator("article").first().innerText(),
    /12 missing values/,
  );
  await load("public/sales-50000.csv", "sales-50000.csv");
  assert.equal(await method("Region").inputValue(), "Mode");
  console.log(await p.locator(".fillPreview").innerText());
  await click("Apply fills");
  await p.getByText("Undo fills").waitFor();
  assert.match(
    await p.locator("article").first().innerText(),
    /50000 rows · 11 columns\s+0 missing values/,
  );
  await click("Undo fills");
  assert.match(
    await p.locator("article").first().innerText(),
    /200 missing values/,
  );
  console.log("Imputation and undo verified");
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
