/* DOM-level verification of the new GlobalHeader + BottomNav */
import puppeteer from "puppeteer";

(async () => {
  const browser = await puppeteer.launch({
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message));

  await page.goto("http://localhost:3000/", { waitUntil: "networkidle2", timeout: 60000 });
  await new Promise((r) => setTimeout(r, 2500));

  const before = await page.evaluate(() => {
    const header = document.querySelector("header");
    const pillButtons = header ? [...header.querySelectorAll("button")] : [];
    const demoBtn = pillButtons.find((b) => b.textContent?.includes("Demo"));
    const realBtn = pillButtons.find((b) => b.textContent?.includes("Real"));
    const bell = header?.querySelector('button[aria-label="নোটিফিকেশন"]');
    const nav = document.querySelector('nav[aria-label="Primary navigation"]');
    const navLinks = nav ? [...nav.querySelectorAll("a")] : [];
    const pill = nav?.querySelector("div");
    return {
      headerExists: !!header,
      headerClasses: header?.className || "",
      demoText: demoBtn?.textContent || "",
      realText: realBtn?.textContent || "",
      demoActiveClasses: demoBtn?.className || "",
      realActiveClasses: realBtn?.className || "",
      bellExists: !!bell,
      badgeText: bell?.querySelector("span")?.textContent || "",
      navExists: !!nav,
      navClasses: nav?.className || "",
      pillClasses: pill?.className || "",
      linkCount: navLinks.length,
      linkLabels: navLinks.map((a) => a.getAttribute("aria-label")),
      activeLinkClasses: navLinks.map((a) => a.className.includes("text-[#EDF1E6]") ? "ACTIVE" : "inactive"),
      linkHrefs: navLinks.map((a) => a.getAttribute("href")),
    };
  });
  console.log("=== BEFORE (Demo active) ===");
  console.log(JSON.stringify(before, null, 1));

  // Click the Real pill -> account must switch app-wide
  await page.evaluate(() => {
    const header = document.querySelector("header");
    const realBtn = [...header.querySelectorAll("button")].find((b) => b.textContent?.includes("Real"));
    realBtn.click();
  });
  await new Promise((r) => setTimeout(r, 1200));

  const after = await page.evaluate(() => {
    const header = document.querySelector("header");
    const pillButtons = header ? [...header.querySelectorAll("button")] : [];
    const demoBtn = pillButtons.find((b) => b.textContent?.includes("Demo"));
    const realBtn = pillButtons.find((b) => b.textContent?.includes("Real"));
    // balance card on home page should reflect the REAL account now
    const bodyText = document.body.textContent || "";
    return {
      realText: realBtn?.textContent || "",
      realActiveClasses: realBtn?.className || "",
      demoActiveClasses: demoBtn?.className || "",
      bodyHasDollarBalance: /\$[\d,]+\.\d{2}/.test(bodyText),
    };
  });
  console.log("=== AFTER clicking Real ===");
  console.log(JSON.stringify(after, null, 1));

  // Open the notification sheet
  await page.evaluate(() => document.querySelector('button[aria-label="নোটিফিকেশন"]').click());
  await new Promise((r) => setTimeout(r, 900));
  const sheet = await page.evaluate(() => {
    const sheetEl = document.querySelector(".fixed.inset-0.z-50");
    const h3 = [...document.querySelectorAll("h3")].find((h) => h.textContent?.includes("নোটিফিকেশন"));
    const cards = [];
    return {
      sheetOpen: !!sheetEl,
      titleFound: !!h3,
      notifCards: document.querySelectorAll("div[class*='bg-[#3A442F]/80']").length,
    };
  });
  console.log("=== Notification sheet ===");
  console.log(JSON.stringify(sheet, null, 1));
  await page.screenshot({ path: "/tmp/render/notif-sheet.png" });

  // Check bottom nav active state on the trade page
  await page.goto("http://localhost:3000/stock", { waitUntil: "networkidle2", timeout: 60000 });
  await new Promise((r) => setTimeout(r, 1500));
  const stockNav = await page.evaluate(() => {
    const links = [...document.querySelectorAll('nav[aria-label="Primary navigation"] a')];
    return links.map((a, i) => `${i}: ${a.className.includes("text-[#EDF1E6]") ? "ACTIVE" : "inactive"}`);
  });
  console.log("=== Trade page nav state ===");
  console.log(stockNav.join(" | "));

  console.log("ERRORS:", errors.length ? errors : "none");
  await browser.close();
})();
