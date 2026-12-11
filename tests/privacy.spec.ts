import { test, expect, chromium, type BrowserContext, type Page, type Worker } from '@playwright/test';
import path from 'node:path';

let context: BrowserContext, worker: Worker, editor: string, settings: string;
test.describe.configure({ mode: 'serial' });
test.beforeAll(async () => {
  context = await chromium.launchPersistentContext('', {
    channel: 'chromium', headless: true, viewport: { width: 1280, height: 860 },
    args: [`--disable-extensions-except=${path.resolve('dist')}`, `--load-extension=${path.resolve('dist')}`],
  });
  worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
  editor = worker.url().replace('background.js', 'index.html');
  settings = editor.replace('index.html', 'options.html');
});
test.afterAll(async () => { await context?.close(); });

async function openSampleWithNote(page: Page) {
  await page.goto(editor);
  await page.getByRole('button', { name: /Try a sample PDF/ }).click();
  await expect(page.locator('.pdf-page')).toHaveCount(2);
  await addNote(page, 'Private note', 250);
}
// Coordinates are PDF points on a blank area of the bundled sample.
async function addNote(page: Page, text: string, y: number) {
  await page.getByRole('button', { name: 'Text tool', exact: true }).click();
  const canvas = page.locator('.pdf-page').first();
  const box = (await canvas.boundingBox())!;
  const scale = box.width / await canvas.locator('.annotation-layer').evaluate(el => parseFloat((el as HTMLElement).style.width));
  await canvas.click({ position: { x: 85 * scale, y: y * scale } });
  await page.getByRole('textbox', { name: 'Edit text box' }).fill(text);
  await page.keyboard.press('Escape');
}

test('shows the document name in the tab title', async () => {
  const page = await context.newPage();
  await page.goto(editor);
  await expect(page).toHaveTitle('paperline');
  await page.getByRole('button', { name: /Try a sample PDF/ }).click();
  await expect(page).toHaveTitle('The next chapter.pdf · paperline');
  await page.close();
});

test('erases recovery drafts from settings, including in open editor tabs', async () => {
  const page = await context.newPage();
  await openSampleWithNote(page);
  await expect(page.getByRole('status', { name: 'Draft saved on this device', exact: true })).toBeVisible();
  await page.goto(editor);
  await expect(page.locator('.draft-card')).toBeVisible();
  const options = await context.newPage(); await options.goto(settings);
  const erase = options.getByRole('button', { name: 'Erase now' });
  await erase.click();
  await options.getByRole('button', { name: 'Erase everything?' }).click();
  await expect(options.getByText(/^Erased\./)).toBeVisible();
  await expect(page.locator('.draft-card')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('button', { name: /Try a sample PDF/ })).toBeVisible();
  await expect(page.locator('.draft-card')).toHaveCount(0);
  await options.close(); await page.close();
});

test('turning off recovery drafts deletes the draft and stops saving', async () => {
  const page = await context.newPage();
  await openSampleWithNote(page);
  await expect(page.getByRole('status', { name: 'Draft saved on this device', exact: true })).toBeVisible();
  const options = await context.newPage(); await options.goto(settings);
  await options.getByRole('switch', { name: /^Keep a recovery draft/ }).uncheck();
  await expect(options.getByText(/Recovery drafts are off/)).toBeVisible();
  await expect(page.getByRole('status', { name: 'Recovery drafts are off', exact: true })).toBeVisible();
  await addNote(page, 'Another note', 520);
  await page.waitForTimeout(900);
  page.on('dialog', dialog => void dialog.accept());
  await page.goto(editor);
  await expect(page.getByRole('button', { name: /Try a sample PDF/ })).toBeVisible();
  await expect(page.locator('.draft-card')).toHaveCount(0);
  await options.getByRole('switch', { name: /^Keep a recovery draft/ }).check();
  await options.close(); await page.close();
});

test('deletes recovery drafts older than seven days', async () => {
  const page = await context.newPage();
  await openSampleWithNote(page);
  await expect(page.getByRole('status', { name: 'Draft saved on this device', exact: true })).toBeVisible();
  await page.goto(editor);
  await expect(page.locator('.draft-card')).toBeVisible();
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('keyval-store');
    request.onsuccess = () => {
      const store = request.result.transaction('keyval', 'readwrite').objectStore('keyval');
      const get = store.get('paperline:last-draft:v1');
      get.onsuccess = () => { store.put({ ...get.result, updated: Date.now() - 8 * 24 * 60 * 60 * 1000 }, 'paperline:last-draft:v1').onsuccess = () => resolve(); };
    };
    request.onerror = () => reject(request.error);
  }));
  await page.reload();
  await expect(page.getByRole('button', { name: /Try a sample PDF/ })).toBeVisible();
  await expect(page.locator('.draft-card')).toHaveCount(0);
  await page.close();
});

test('never opens downloads that finished before this moment, such as restored history', async () => {
  const before = context.pages().length;
  await worker.evaluate(() => (globalThis as unknown as { openDownloadedPdf: (item: object) => Promise<void> }).openDownloadedPdf({
    id: 99999, state: 'complete', exists: true, danger: 'safe', mime: 'application/pdf', filename: '/tmp/old-lecture.pdf',
    url: 'https://example.com/old-lecture.pdf', startTime: '2026-01-01T10:00:00.000Z', endTime: '2026-01-01T10:00:05.000Z',
  }));
  await new Promise(resolve => setTimeout(resolve, 600));
  expect(context.pages().length).toBe(before);
});

test('shows a first-run welcome only when asked', async () => {
  const page = await context.newPage();
  await page.goto(settings);
  await expect(page.getByRole('heading', { name: 'paperline is ready.' })).toBeHidden();
  await page.goto(settings + '#welcome'); await page.reload();
  await expect(page.getByRole('heading', { name: 'paperline is ready.' })).toBeVisible();
  await page.close();
});
