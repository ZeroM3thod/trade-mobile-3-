const puppeteer = require("puppeteer");
const path = require("path");
const fs = require("fs");

async function shoot(url, out) {
  const browser = await puppeteer.launch({
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 1000, deviceScaleFactor: 2 });
  await page.goto(url, { waitUntil: "networkidle0", timeout: 30000 });
  await new Promise((r) => setTimeout(r, 800));
  await page.screenshot({ path: out, fullPage: false });
  await browser.close();
  console.log("saved", out);
}

(async () => {
  const out = "/tmp/render";
  fs.mkdirSync(out, { recursive: true });
  await shoot("http://localhost:3000/", path.join(out, "home.png"));
  await shoot("http://localhost:3000/stock", path.join(out, "stock.png"));
  await shoot("http://localhost:3000/assets", path.join(out, "assets.png"));
})();
