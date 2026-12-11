/* Screenshot all 5 routes at mobile viewport for visual check. */
import puppeteer from "puppeteer";
import fs from "fs";

(async () => {
  fs.mkdirSync("/tmp/render", { recursive: true });
  const browser = await puppeteer.launch({
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--force-color-profile=srgb"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => console.log("PAGEERROR:", e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.log("CONSOLE:", m.text().slice(0, 200));
  });

  const routes = [
    ["/", "home"],
    ["/assets", "wallet"],
    ["/stock", "trade"],
    ["/refer", "refer"],
    ["/profile", "profile"],
  ];
  for (const [route, name] of routes) {
    await page.goto(`http://localhost:3000${route}`, { waitUntil: "networkidle2", timeout: 60000 });
    await new Promise((r) => setTimeout(r, 2500)); // let animations/tickers settle
    await page.screenshot({ path: `/tmp/render/${name}.png` });
    // scroll the inner scroll container (window itself is fixed)
    await page.evaluate(() => document.querySelector(".flex-1.overflow-y-auto")?.scrollBy(0, 700));
    await new Promise((r) => setTimeout(r, 900));
    await page.screenshot({ path: `/tmp/render/${name}-2.png` });
    await page.evaluate(() => document.querySelector(".flex-1.overflow-y-auto")?.scrollBy(0, 1400));
    await new Promise((r) => setTimeout(r, 900));
    await page.screenshot({ path: `/tmp/render/${name}-3.png` });
    console.log(`done ${name}`);
  }
  await browser.close();
})();
