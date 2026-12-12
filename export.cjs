const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  { execFileSync } = require("node:child_process");
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  const p = await b.newPage();
  p.setDefaultTimeout(6500);
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.goto("http://localhost:3000");
  async function csv(file, all = false) {
    await click("Export");
    const dl = p.waitForEvent("download");
    await click(
      all ? "Download all 50,000 rows as CSV" : "Download selected rows as CSV",
    );
    const item = await dl;
    assert.equal(item.suggestedFilename(), "Alma.csv");
    await item.saveAs("work/" + file + ".csv");
  }
  await p.locator(".part").first().click();
  await csv("sample-selected");
  await p.evaluate(() => (window.print = () => (window.printCalled = true)));
  await click("Export");
  await click("Print current view / Save PDF");
  await p.waitForFunction(() => window.printCalled);
  for (const file of ["dashboard", "report"]) {
    if (file === "report") {
      await click("Export");
      await click("Open business report");
    }
    await click("Export");
    const downloaded = p.waitForEvent("download");
    await p
      .getByRole("dialog")
      .getByText("Download " + file + " PDF")
      .click();
    const actual = await downloaded;
    assert.equal(
      actual.suggestedFilename(),
      "Alma-" + (file === "report" ? "Reports" : "Dashboard") + ".pdf",
    );
    await actual.saveAs("work/direct-" + file + ".pdf");
    assert.match(
      execFileSync("pdftotext", [
        "work/direct-" + file + ".pdf",
        "-",
      ]).toString(),
      /Category = Electronics/,
    );
    const retry = p.waitForEvent("download");
    await p.getByText("Download again").click();
    assert.equal((await retry).suggestedFilename(), actual.suggestedFilename());
    const pdf = await p.pdf({ format: "A4", path: "work/" + file + ".pdf" });
    const content = execFileSync("pdftotext", ["-", "-"], {
      input: pdf,
    }).toString();
    assert.match(content, /Category = Electronics/);
    assert.match(content, /603,700/);
    assert.match(content, /30 rows/);
    console.log(file, "PDF totals and filter verified");
  }
  await click("Import data");
  await p.locator("input[type=file]").setInputFiles("public/sales-50000.csv");
  await p.locator("h1").getByText("sales-50000.csv").waitFor();
  await p.locator(".part").first().click();
  await csv("full", true);
  await click("Datasets");
  await csv("dataset");
  await b.close();
  execFileSync("python", [
    "-c",
    `
import pandas as pd
a=pd.read_csv('work/sample-selected.csv')
assert len(a)==30 and a.Revenue.sum()==603700 and set(a.Category)=={'Electronics'}
for k in ['full','dataset']:
 pd.testing.assert_frame_equal(pd.read_csv('public/sales-50000.csv'),pd.read_csv('work/'+k+'.csv'))
`,
  ]);
  console.log("Filtered CSV and both 50,000-row copies verified");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
