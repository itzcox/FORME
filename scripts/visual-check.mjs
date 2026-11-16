import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
await mkdir("shots", { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const width of [1440, 1024, 768, 390, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 1440 ? 900 : 844 },
    });
    await page.goto("http://127.0.0.1:3000/", { waitUntil: "networkidle" });
    await page.evaluate(async () => {
      for (const image of document.images) {
        image.loading = "eager";
      }
      await Promise.all(
        [...document.images].map((i) => i.decode().catch(() => {})),
      );
    });
    await page.screenshot({ path: `shots/home-${width}.png`, fullPage: true });
    const result = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > innerWidth, offenders: [...document.querySelectorAll("main *")].filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>e.tagName+"."+e.className+":"+e.getBoundingClientRect().right),
      images: [...document.images]
        .filter((i) => !i.complete || !i.naturalWidth)
        .map((i) => i.src),
    }));
    console.log(JSON.stringify({ width, ...result }));
    await page.close();
  }
} finally {
  await browser.close();
}
