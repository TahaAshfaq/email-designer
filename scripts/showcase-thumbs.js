/**
 * Regenerates the landing page's email thumbnails (public/showcase/*.webp) from real renders.
 * Run with the dev server up:  node scripts/showcase-thumbs.js [baseUrl]
 * Needs Playwright (npx playwright) and Python with Pillow for WebP conversion.
 */
const { chromium } = require("playwright");
const { execFileSync } = require("child_process");
const path = require("path");

const BASE = process.argv[2] || "http://localhost:3000";
const OUT = path.join(__dirname, "..", "public", "showcase");
const STYLES = ["minimal", "bold", "editorial", "playful", "classic", "elegant", "tech", "personal"];
const SHOTS = [
  ...STYLES.map((s) => ["launch", s, "northwind", false]),
  ["newsletter", "editorial", "bloom", false], ["event", "bold", "fernway", false], ["outreach", "personal", "northwind", false],
  ["newsletter", "elegant", "northwind", false], ["event", "playful", "bloom", false], ["launch", "playful", "fernway", false],
  ["newsletter", "classic", "fernway", false], ["launch", "bold", "bloom", true], ["outreach", "minimal", "fernway", false],
  ["event", "tech", "northwind", true], ["newsletter", "playful", "northwind", false], ["launch", "editorial", "bloom", false],
  ["event", "playful", "northwind", false], ["event", "playful", "fernway", false], ["event", "playful", "northwind", true],
  ["outreach", "classic", "bloom", false],
];

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 640, height: 900 }, deviceScaleFactor: 1.5 });
  for (const [t, s, br, dark] of SHOTS) {
    const name = `${t}-${s}-${br}${dark ? "-dark" : ""}`;
    await p.goto(`${BASE}/api/showcase?t=${t}&s=${s}&b=${br}${dark ? "&d=1" : ""}`, { waitUntil: "networkidle" });
    await p.evaluate(() => document.fonts && document.fonts.ready);
    const png = path.join(OUT, `${name}.png`);
    await p.screenshot({ path: png, clip: { x: 0, y: 0, width: 640, height: 900 } });
    execFileSync("python3", ["-c", `from PIL import Image;import os;i=Image.open("${png}");i.save("${png.replace(".png", ".webp")}","WEBP",quality=80,method=6);os.remove("${png}")`]);
    console.log("✓", name);
  }
  await b.close();
})();
