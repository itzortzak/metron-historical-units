import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";

const { chromium } = await import(process.env.METRON_PLAYWRIGHT_MODULE
  ? pathToFileURL(process.env.METRON_PLAYWRIGHT_MODULE).href : "playwright");
const root = fileURLToPath(new URL("../out/", import.meta.url));
const base = "/metron-historical-units/";
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };

test("static converter interaction on desktop and small mobile screens", { timeout: 90000 }, async () => {
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      if (!url.pathname.startsWith(base)) { res.writeHead(404).end(); return; }
      const relative = decodeURIComponent(url.pathname.slice(base.length)) || "index.html";
      const file = path.resolve(root, relative);
      if (!file.startsWith(path.resolve(root) + path.sep)) { res.writeHead(403).end(); return; }
      const data = await readFile(file);
      res.writeHead(200, { "Content-Type": mime[path.extname(file)] || "application/octet-stream" }).end(data);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const origin = "http://127.0.0.1:" + server.address().port;
    for (const width of [320, 390, 1280]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
      try {
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", error => errors.push(error.message));
        await page.goto(origin + base);
        await page.locator("#quantity-value").waitFor();
        await page.getByRole("navigation", { name: "Κύρια πλοήγηση" }).getByText("Κατάλογος").waitFor({ state: "visible" });
        await page.keyboard.press("Tab");
        assert.equal(await page.evaluate(() => document.activeElement?.className), "skip-link");
        await page.keyboard.press("Enter");
        const quantity = page.locator("#quantity-value");
        const from = page.locator("#from-unit");
        const to = page.locator("#to-unit");
        const result = page.locator(".result-value strong");
        await quantity.fill("0x10");
        await page.locator("#value-error").waitFor();
        assert.equal(await page.getByRole("button", { name: "Αντιγραφή αποτελέσματος" }).isDisabled(), true);
        await page.getByRole("button", { name: "Επαναφορά μετατροπέα" }).click();
        assert.equal(await quantity.inputValue(), "1");
        assert.equal(await from.inputValue(), "stadion-attic");
        assert.equal(await result.textContent(), "177,6");
        await page.getByRole("button", { name: "Αντιμετάθεση μονάδων" }).click();
        assert.equal(await from.inputValue(), "m");
        assert.equal(await to.inputValue(), "stadion-attic");
        const dossier = page.locator(".unit-card").filter({ has: page.getByRole("heading", { name: "Πούς αρχιτεκτονικός", exact: true }) }).locator(".unit-evidence");
        await dossier.locator("summary").click();
        assert.equal(await dossier.getAttribute("open"), "");
        await dossier.getByRole("link", { name: /Wilson Jones/ }).waitFor({ state: "visible" });
        await dossier.locator("summary").click();
        const comparison = page.locator("#comparison");
        const values = comparison.locator(".comparison-number strong");
        assert.deepEqual(await values.allTextContents(), ["144","144","192"]);
        await comparison.locator("#comparison-quantity").fill("2");
        assert.deepEqual(await values.allTextContents(), ["288","288","384"]);
        await comparison.locator("#comparison-quantity").fill("-1");
        await comparison.locator("#comparison-error").waitFor();
        assert.deepEqual(await values.allTextContents(), ["—","—","—"]);
        await comparison.locator("#comparison-case").selectOption("foot");
        assert.deepEqual(await values.allTextContents(), ["0,296","0,327"]);
        assert.equal(await quantity.inputValue(),"1");
        const lab = page.locator("#architecture");
        const short = lab.locator('[data-standard="short"]');
        assert.equal(await short.locator("tbody tr").count(),3);
        assert.equal(await short.locator(".architecture-summary strong").textContent(),"3/3");
        await lab.locator("#architecture-dimensions").fill("111");
        await lab.locator("#architecture-unit").selectOption("cm");
        await lab.locator("#architecture-step").selectOption("4");
        assert.equal(await short.locator("tbody tr td").nth(2).textContent(),"3,75");
        await lab.locator("#architecture-dimensions").fill("-1");
        await lab.locator("#architecture-error").waitFor();
        await lab.getByRole("button",{name:"Επαναφορά παραδείγματος"}).click();
        assert.equal(await short.locator("tbody tr").count(),3);
        assert.equal(await quantity.inputValue(),"1");
        await page.locator("#catalog-kind").selectOption("historical");
        await page.locator("#catalog-query").fill("ΠΗΧΥΣ");
        await page.getByRole("button", { name: "Χρήση Πῆχυς ως μονάδας προέλευσης", exact: true }).click();
        assert.equal(await from.inputValue(), "pechys-attic");
        assert.equal(await page.evaluate(() => document.activeElement?.id), "converter-title");
        await page.getByRole("button", { name: "Καθαρισμός φίλτρων" }).click();
        assert.equal(await page.locator("#catalog-query").inputValue(), "");
        assert.equal(await page.locator("#catalog-kind").inputValue(), "all");
        await page.getByRole("button", { name: /Μάζα/ }).click();
        assert.equal(await from.inputValue(), "talent-attic");
        assert.equal(await to.inputValue(), "kg");
        assert.equal(await result.textContent(), "26,16");
        await quantity.fill("1e100");
        assert.match(await result.textContent(), /e\+/);
        assert.ok(await result.evaluate(el => el.scrollWidth <= el.clientWidth + 1), "result must not clip at " + width);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "page must not overflow at " + width);
        await page.getByRole("button",{name:"EN",exact:true}).click();
        await page.getByRole("navigation",{name:"Main navigation"}).waitFor();
        assert.equal(await page.locator("html").getAttribute("lang"),"en");
        assert.equal(await from.inputValue(),"talent-attic");
        await quantity.fill("1");
        assert.equal(await result.textContent(),"26.16");
        await page.locator("#catalog-query").fill("talent");
        await page.locator(".unit-card").filter({has:page.getByRole("heading",{name:/Talent/})}).first().waitFor();
        const downloadPromise=page.waitForEvent("download");
        await page.locator("#catalog").getByRole("button",{name:"Export JSON",exact:true}).click();
        const download=await downloadPromise;
        assert.equal(download.suggestedFilename(),"metron-catalog.json");
        const exported=JSON.parse(await readFile(await download.path(),"utf8"));
        assert.equal(exported.data.units.length,95);
        assert.equal(exported.data.units.find(u=>u.id==="pous-attic").factor,.296);
        assert.equal(exported.data.units.find(u=>u.id==="pous-attic").name_en,"Pous (foot)");
        const archPromise=page.waitForEvent("download");
        await lab.getByRole("button",{name:"Export CSV",exact:true}).click();
        const archDownload=await archPromise;
        assert.equal(archDownload.suggestedFilename(),"metron-architecture.csv");
        assert.match(await readFile(await archDownload.path(),"utf8"),/rms_m/);
        await page.getByRole("button",{name:"EL",exact:true}).click();
        await page.getByRole("navigation",{name:"Κύρια πλοήγηση"}).waitFor();
        assert.deepEqual(errors, [], "browser errors at width " + width);
      } finally { await context.close(); }
    }
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
});
