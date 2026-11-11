// Screenshots preview routes. Usage: node tools/preview/shoot.mjs out-dir path[=name] ...
import { chromium } from "playwright";
const [out, ...routes] = process.argv.slice(2);
const base = process.env.PREVIEW_BASE ?? "http://localhost:3000";
const width = Number(process.env.SHOT_WIDTH ?? 1440);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on(
  "console",
  (m) => m.type() === "error" && errors.push(m.text().slice(0, 300)),
);
for (const spec of routes) {
  const [path, name] = spec.split("=");
  await page.goto(base + path, { waitUntil: "networkidle", timeout: 90000 });
  await page.waitForTimeout(1500);
  await page.screenshot({
    path: `${out}/${name ?? path.replace(/\W+/g, "_")}.png`,
    fullPage: true,
  });
  console.log("shot", path, page.url());
}
if (errors.length) console.log("ERRORS\n" + [...new Set(errors)].join("\n"));
await browser.close();
