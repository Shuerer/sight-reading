const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(path.join(process.env.TEMP, 'codex-ui-preview/node_modules/playwright'));

const out = path.resolve(__dirname, '../out');
const frames = [6, 15, 30, 44, 60, 76.5, 95, 104];
const player = `<!doctype html><meta charset="utf-8"><style>*{margin:0;background:#142e30}video{width:1920px;height:1080px;object-fit:contain}</style><video src="./music-theory-film.mp4" preload="auto" muted playsinline></video>`;
const htmlPath = path.join(out, 'review.html');
fs.writeFileSync(htmlPath, player);

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: true,
    args: ['--autoplay-policy=no-user-gesture-required'],
  });
  try {
    const page = await browser.newPage({viewport: {width: 1920, height: 1080}, deviceScaleFactor: 0.5});
    page.on('pageerror', (error) => { throw error; });
    await page.goto(pathToFileURL(htmlPath).href);
    await page.waitForFunction(() => document.querySelector('video').readyState >= 1);
    const video = page.locator('video');
    const images = [];
    for (let i = 0; i < frames.length; i++) {
      const time = frames[i];
      await video.evaluate(async (node, at) => {
        const v = node;
        if (Math.abs(v.currentTime - at) > 0.015) {
          await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error(`Seek timed out at ${at}s`)), 25000);
            v.addEventListener('seeked', () => {clearTimeout(timer); resolve();}, {once: true});
            v.currentTime = at;
          });
        }
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }, time);
      const name = `review-${String(i + 1).padStart(2, '0')}.png`;
      await video.screenshot({path: path.join(out, name), type: 'png'});
      images.push({time, file: name});
    }
    fs.rmSync(htmlPath);
    fs.writeFileSync(path.join(out, 'review-frames.json'), JSON.stringify(images, null, 2));
    process.stdout.write(`${JSON.stringify(images)}\n`);
  } finally {
    await browser.close();
  }
})();
