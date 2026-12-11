/* Feature verification probe: i18n switch, currency conversion, 2FA setup,
 * KYC flow, candlestick palette, prediction ticket, offline gate. */
import puppeteer from "puppeteer";
import fs from "fs";

const BASE = "http://localhost:3000";
const results = [];
const ok = (name, cond, extra = "") => {
  results.push(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? "  → " + extra : ""}`);
};

const browser = await puppeteer.launch({
  headless: "new",
  args: ["--no-sandbox", "--disable-setuid-sandbox", "--force-color-profile=srgb"],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message));
fs.mkdirSync("/tmp/render", { recursive: true });
const shot = (name) => page.screenshot({ path: `/tmp/render/${name}.png` });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- 1. stock: candles + palette + ticket ---------- */
await page.goto(`${BASE}/stock`, { waitUntil: "networkidle2", timeout: 60000 });
await sleep(2500);
const stock = await page.evaluate(() => {
  const candleRects = document.querySelectorAll(".candle-volt svg rect").length;
  const volt = [...document.querySelectorAll(".candle-volt svg g")].filter((g) =>
    (g.getAttribute("class") || "").includes("fill-emerald-500"),
  ).length;
  const upFill = getComputedStyle(document.querySelector(".candle-volt svg g.fill-emerald-500") || document.body).fill;
  const downFill = getComputedStyle(document.querySelector(".candle-volt svg g.fill-rose-500") || document.body).fill;
  const ticket = [...document.querySelectorAll("div")].find((d) => d.className.includes("rounded-3xl border border-border"));
  const tradeBtn = [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Trade");
  const pills = [...document.querySelectorAll("button")].filter((b) => /Up|Down/.test(b.textContent || "")).length;
  const lineChartGone = !document.querySelector('svg[viewBox="0 0 320 230"]');
  return { candleRects, volt, upFill, downFill, ticket: !!ticket, tradeBtn: !!tradeBtn, pills, lineChartGone };
});
ok("stock: candle rects drawn", stock.candleRects >= 40, String(stock.candleRects));
ok("stock: up candles keep volt colour", stock.upFill === "rgb(201, 245, 58)", stock.upFill);
ok("stock: down candles keep red-loss", stock.downFill === "rgb(229, 88, 88)", stock.downFill);
ok("stock: old line chart removed", stock.lineChartGone);
ok("stock: prediction ticket rendered", stock.ticket && stock.tradeBtn, "Trade button " + stock.tradeBtn);
ok("stock: Up/Down outcome pills", stock.pills >= 2, String(stock.pills));
await shot("stock-candles");

/* ---------- 2. language switch (bn → ar → en) ---------- */
await page.goto(`${BASE}/profile/app-settings`, { waitUntil: "networkidle2", timeout: 60000 });
await sleep(1200);
const clickLang = async (native) => {
  await page.evaluate((label) => {
    const btn = [...document.querySelectorAll("button")].find((b) => b.textContent?.includes(label));
    btn?.click();
  }, native);
  await sleep(900);
};
await clickLang("বাংলা");
const bnState = await page.evaluate(() => ({
  lang: document.documentElement.lang,
  nav: document.querySelector('nav[aria-label="Primary navigation"] a')?.getAttribute("aria-label"),
  bodyFont: getComputedStyle(document.body).fontFamily,
}));
const bnFontLoaded = await page.evaluate(() => document.fonts.check("16px 'Noto Sans Bengali'"));
ok("i18n: html lang=bn after বাংলা", bnState.lang === "bn", bnState.lang);
ok("i18n: nav label translated", (bnState.nav || "").includes("হোম"), bnState.nav || "");
ok("fonts: Noto Sans Bengali loaded", bnFontLoaded);
await shot("lang-bn");

await clickLang("العربية");
const arState = await page.evaluate(() => ({
  lang: document.documentElement.lang,
  dir: document.documentElement.dir,
}));
ok("i18n: Arabic applies dir=rtl", arState.dir === "rtl", `${arState.lang}/${arState.dir}`);
await shot("lang-ar");

await clickLang("English");
const enState = await page.evaluate(() => document.documentElement.dir);
ok("i18n: back to English resets dir", enState === "ltr", enState);

/* ---------- 3. currency conversion ---------- */
await page.evaluate(() => {
  const btn = [...document.querySelectorAll("button")].find((b) => b.textContent?.includes("BDT"));
  btn?.click();
});
await sleep(1200);
const headerBdt = await page.evaluate(() => document.querySelector("header")?.textContent || "");
ok("currency: header shows ৳ after BDT", headerBdt.includes("৳"), headerBdt.match(/৳[\d,.]+/)?.[0] ?? "");
await shot("currency-bdt");
await page.evaluate(() => {
  const btn = [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === "USD");
  btn?.click();
});
await sleep(900);

/* ---------- 4. 2FA setup flow ---------- */
await page.goto(`${BASE}/profile/security`, { waitUntil: "networkidle2", timeout: 60000 });
await sleep(1200);
await page.evaluate(() => {
  const sw = [...document.querySelectorAll("[role='switch'], button")].find((b) => (b.getAttribute("aria-label") || "").includes("Two-Factor"));
  sw?.click();
});
await sleep(800);
/* the Switch is a motion button; fallback: click the visible "Set up 2FA" button */
await page.evaluate(() => {
  const btn = [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Set up 2FA");
  btn?.click();
});
await sleep(1500);
const qrShown = await page.evaluate(() => {
  const canvases = document.querySelectorAll("canvas").length;
  const keyEl = [...document.querySelectorAll("p")].find((p) => (p.className || "").includes("tracking-widest"));
  return { canvases, key: keyEl?.textContent || "" };
});
ok("2FA: secret key displayed", qrShown.key.trim().length >= 16, qrShown.key.slice(0, 19));
await page.evaluate(() => {
  const btn = [...document.querySelectorAll("button")].find((b) => b.textContent?.includes("Autofill demo code"));
  btn?.click();
});
await sleep(800);
await page.evaluate(() => {
  const btn = [...document.querySelectorAll("button")].find((b) => b.textContent?.includes("Verify & enable"));
  btn?.click();
});
await sleep(2200);
const body2fa = await page.evaluate(() => document.body.textContent || "");
ok("2FA: enabled after code verify", body2fa.includes("2FA is now active") || body2fa.includes("2FA is on"), "");
await shot("twofa-enabled");

/* ---------- 5. personal info save ---------- */
await page.goto(`${BASE}/profile/personal`, { waitUntil: "networkidle2", timeout: 60000 });
await sleep(1000);
await page.evaluate(() => {
  const input = [...document.querySelectorAll("input")][0];
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
  setter.call(input, "Tanvir Hasan Test");
  input.dispatchEvent(new Event("input", { bubbles: true }));
});
await page.evaluate(() => {
  const btn = [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Save");
  btn?.click();
});
await sleep(900);
const savedToast = await page.evaluate(() => document.body.textContent || "");
ok("personal: save toast", savedToast.includes("Personal information updated"), "");

/* ---------- 6. KYC flow with file uploads ---------- */
await page.goto(`${BASE}/profile/verify`, { waitUntil: "networkidle2", timeout: 60000 });
await sleep(1000);
/* make tiny PNGs for upload */
for (const f of ["/tmp/front.png", "/tmp/back.png"]) {
  fs.writeFileSync(f, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64"));
}
const fileInputs = await page.$$("input[type='file']");
if (fileInputs.length >= 2) {
  await fileInputs[0].uploadFile("/tmp/front.png");
  await fileInputs[1].uploadFile("/tmp/back.png");
}
await page.evaluate(() => {
  const inputs = [...document.querySelectorAll("input[type='text'], input:not([type])")];
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
  if (inputs[0]) { setter.call(inputs[0], "Tanvir Hasan"); inputs[0].dispatchEvent(new Event("input", { bubbles: true })); }
  if (inputs[1]) { setter.call(inputs[1], "1998031456789"); inputs[1].dispatchEvent(new Event("input", { bubbles: true })); }
});
await page.evaluate(() => {
  const btn = [...document.querySelectorAll("button")].find((b) => b.textContent?.includes("Submit for verification"));
  btn?.click();
});
await sleep(800);
const pending = await page.evaluate(() => document.body.textContent || "");
ok("kyc: pending state after submit", pending.includes("Pending"), "");
await sleep(2400);
const verified = await page.evaluate(() => document.body.textContent || "");
ok("kyc: auto-verified", verified.includes("Verified"), "");

/* ---------- 7. offline gate ---------- */
await page.goto(`${BASE}/`, { waitUntil: "networkidle2", timeout: 60000 });
await sleep(1500);
await page.setOfflineMode(true);
await sleep(1200);
const offlineShown = await page.evaluate(() => document.body.textContent || "");
ok("offline: gate replaces page when offline", offlineShown.includes("No internet connection"), "");
await shot("offline");
await page.setOfflineMode(false);
await sleep(900);
const backOnline = await page.evaluate(() => document.body.textContent || "");
ok("offline: auto-recover on reconnect", !backOnline.includes("No internet connection"), "");

/* ---------- summary ---------- */
console.log(results.join("\n"));
console.log("PAGE ERRORS:", errors.length ? errors.join(" | ") : "none");
await browser.close();
