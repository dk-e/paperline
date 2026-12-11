// Generates Chrome Web Store images from the built extension (run `npm run build` first):
// five 1280×800 screenshots, the 440×280 small promo tile and the 1400×560 marquee.
import { chromium } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const out = path.resolve('store/assets');
await mkdir(out, { recursive: true });
const extension = path.resolve('dist');
const icon = `data:image/png;base64,${(await readFile('public/icons/icon-128.png')).toString('base64')}`;

async function launch(colorScheme) {
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium', headless: true, colorScheme, viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2,
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
  });
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
  return { context, base: worker.url().replace('background.js', '') };
}
async function openSample(page, base) {
  await page.goto(base + 'index.html');
  await page.getByRole('button', { name: /Try a sample PDF/ }).click();
  await page.locator('.pdf-page').first().waitFor();
  await page.waitForTimeout(800);
}
async function pageScale(page) {
  const canvas = page.locator('.pdf-page').first();
  const box = await canvas.boundingBox();
  return { canvas, scale: box.width / await canvas.locator('.annotation-layer').evaluate(el => parseFloat(el.style.width)) };
}

const raw = {};
{
  const { context, base } = await launch('light');
  const page = await context.newPage();
  await openSample(page, base);
  raw.viewer = await page.screenshot();

  // Editing: a highlight, a pen mark and a selected, formatted text note.
  let { canvas, scale } = await pageScale(page);
  const box = await canvas.boundingBox();
  await page.getByRole('button', { name: 'Highlight tool', exact: true }).click();
  // Start drags in the blank margin: over existing PDF text, a drag selects text instead.
  await page.mouse.move(box.x + 52 * scale, box.y + 238 * scale); await page.mouse.down();
  await page.mouse.move(box.x + 420 * scale, box.y + 262 * scale, { steps: 10 }); await page.mouse.up();
  await page.getByRole('button', { name: 'Draw tool', exact: true }).click();
  const center = { x: box.x + 488 * scale, y: box.y + 50 * scale };
  await page.mouse.move(center.x + 92 * scale, center.y); await page.mouse.down();
  for (let i = 1; i <= 40; i++) {
    const angle = (i / 40) * Math.PI * 2.1;
    await page.mouse.move(center.x + Math.cos(angle) * 92 * scale, center.y + Math.sin(angle) * 22 * scale);
  }
  await page.mouse.up();
  await page.getByRole('button', { name: 'Text tool', exact: true }).click();
  await canvas.click({ position: { x: 360 * scale, y: 300 * scale } });
  await page.getByRole('textbox', { name: 'Edit text box' }).fill('Love this. Use it for the kickoff deck →');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Bold', exact: true }).click().catch(() => {});
  await page.waitForTimeout(400);
  raw.editing = await page.screenshot();

  await page.keyboard.press('Escape');
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+F' : 'Control+F');
  await page.locator('.search-bar input').fill('work');
  await page.waitForTimeout(900);
  raw.search = await page.screenshot();

  await page.goto(base + 'options.html');
  await page.waitForTimeout(500);
  raw.settings = await page.screenshot();
  await context.close();
}
{
  const { context, base } = await launch('dark');
  const page = await context.newPage();
  await openSample(page, base);
  await page.getByRole('button', { name: 'Toggle page navigator' }).click();
  await page.waitForTimeout(900);
  raw.dark = await page.screenshot();
  await context.close();
}

const frames = [
  ['1-viewer', 'viewer', 'Every PDF, beautifully quiet.', 'PDF links open in a focused viewer with a toolbar that stays out of the way.'],
  ['2-editing', 'editing', 'Add text, highlight, and draw.', 'Save an edited copy in one click. Your notes stay editable when you reopen it.'],
  ['3-search', 'search', 'Find anything, fast.', 'Search the document and step through every match with Enter.'],
  ['4-privacy', 'settings', 'Private by design.', 'No account, no tracking, no servers. Drafts stay on your device and expire after 7 days.'],
  ['5-dark', 'dark', 'Easy on the eyes, day or night.', 'Follows your system appearance, with page thumbnails one click away.'],
];
const style = `
  * { box-sizing: border-box; margin: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif; -webkit-font-smoothing: antialiased; color: #0f1b2d; }
  .frame { position: relative; overflow: hidden; background: radial-gradient(ellipse 900px 420px at 50% -60px, #cfe3ff, transparent), linear-gradient(180deg, #f5f8fc, #e8eef6); }
  h1 { font-size: 44px; letter-spacing: -0.04em; font-weight: 750; }
  p { color: #4a5668; font-size: 19px; line-height: 1.4; }
  .shot { border-radius: 14px; box-shadow: 0 0 0 1px #13284514, 0 24px 60px -18px #1a335a55, 0 6px 16px #1a335a14; display: block; }
`;

const browser = await chromium.launch({ channel: 'chromium', headless: true });
async function render(file, width, height, body) {
  const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width, height } });
  await page.setContent(`<!doctype html><style>${style}</style><body>${body}</body>`);
  await page.evaluate(() => Promise.all([...document.images].map(image => image.decode())));
  await page.screenshot({ path: path.join(out, file) });
  await page.close();
}
for (const [file, key, title, subtitle] of frames) {
  const shot = `data:image/png;base64,${raw[key].toString('base64')}`;
  await render(`screenshot-${file}.png`, 1280, 800, `<div class="frame" style="width:1280px;height:800px;text-align:center;padding-top:52px">
    <h1>${title}</h1><p style="margin-top:10px">${subtitle}</p>
    <img class="shot" src="${shot}" style="width:1080px;margin:38px auto 0">
  </div>`);
}
const brand = size => `<div style="display:flex;align-items:center;gap:${size * .28}px"><img src="${icon}" style="width:${size}px;height:${size}px"><span style="font-size:${size * .62}px;font-weight:750;letter-spacing:-0.045em">paperline</span></div>`;
await render('promo-small-440x280.png', 440, 280, `<div class="frame" style="width:440px;height:280px;display:flex;flex-direction:column;justify-content:center;padding:0 40px;gap:16px">
  ${brand(58)}<p style="font-size:18px;color:#33425a">Read, mark up, and save PDFs.<br>Private by design.</p>
</div>`);
await render('promo-marquee-1400x560.png', 1400, 560, `<div class="frame" style="width:1400px;height:560px;display:flex;align-items:center;padding-left:90px;gap:60px">
  <div style="flex:none;width:470px;display:flex;flex-direction:column;gap:20px">${brand(76)}
    <p style="font-size:24px;color:#33425a">A calm PDF viewer and editor for Chrome. Everything stays on your device.</p></div>
  <img class="shot" src="data:image/png;base64,${raw.editing.toString('base64')}" style="width:900px;margin-top:150px">
</div>`);
await browser.close();
console.log(`Store images written to ${path.relative(process.cwd(), out)}/`);
