/* Probe: which element is under the volt band on /stock? */
import puppeteer from "puppeteer";

const browser = await puppeteer.launch({ headless: "new", args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844 });
await page.goto("http://localhost:3000/stock", { waitUntil: "networkidle2", timeout: 60000 });
await new Promise((r) => setTimeout(r, 2500));

const info = await page.evaluate(() => {
  const el = document.elementFromPoint(330, 300);
  const chain = [];
  let cur = el;
  while (cur && chain.length < 6) {
    chain.push(`${cur.tagName}.${(cur.className && cur.className.baseVal !== undefined ? cur.className.baseVal : cur.className || "").toString().slice(0, 80)}`);
    cur = cur.parentElement;
  }
  // also inspect the chart svg's paths
  const chartSvg = Array.from(document.querySelectorAll("svg")).find((n) => n.getAttribute("viewBox") === "0 0 320 230");
  const kids = chartSvg ? Array.from(chartSvg.querySelectorAll("path,line,rect,g")).map((n) => `${n.tagName} fill=${n.getAttribute("fill")} stroke=${n.getAttribute("stroke")} d=${(n.getAttribute("d") || "").slice(0, 140)}`).slice(0, 40) : [];
  return { chain, kids };
});
console.log(JSON.stringify(info, null, 1));
await browser.close();
