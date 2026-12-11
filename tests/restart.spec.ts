import { test, expect, chromium, type BrowserContext } from '@playwright/test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

// "Continue where you left off" reloads every tab. Editor tabs must not pile up
// as blank start screens after each restart.
const launch = (directory: string) => chromium.launchPersistentContext(directory, {
  channel: 'chromium', headless: true,
  args: [`--disable-extensions-except=${path.resolve('dist')}`, `--load-extension=${path.resolve('dist')}`, '--restore-last-session'],
});
const editorTabs = (context: BrowserContext, editor: string) => context.pages().filter(page => page.url().startsWith(editor));
let profile: string;
test.afterAll(async () => { if (profile) await rm(profile, { recursive: true, force: true }); });

test.use({ trace: 'off' });
test('closes restored editor tabs after a browser restart, but keeps fresh and reloaded ones', async () => {
  profile = await mkdtemp(path.join(tmpdir(), 'paperline-restart-'));
  let context = await launch(profile);
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
  const editor = worker.url().replace('background.js', 'index.html');
  const site = await context.newPage(); await site.goto('about:blank');
  for (let i = 0; i < 4; i++) {
    const page = await context.newPage(); await page.goto(editor);
    await expect(page.getByRole('button', { name: /Try a sample PDF/ })).toBeVisible();
  }
  // A reload within the same session must keep the tab.
  const reloaded = editorTabs(context, editor)[0];
  await reloaded.reload();
  await expect(reloaded.getByRole('button', { name: /Try a sample PDF/ })).toBeVisible();
  expect(editorTabs(context, editor).length).toBeGreaterThanOrEqual(4);
  await new Promise(resolve => setTimeout(resolve, 1200)); // Let Chrome persist the session.
  await context.close();

  // Playwright can lose a target that closes while it attaches during launch.
  // The closing already happened in the browser, so a second launch still sees it.
  context = await launch(profile).catch(() => launch(profile));
  await expect.poll(() => editorTabs(context, editor).length, { timeout: 15000 }).toBe(0);
  // A newly opened editor tab is unaffected.
  const fresh = await context.newPage(); await fresh.goto(editor);
  await expect(fresh.getByRole('button', { name: /Try a sample PDF/ })).toBeVisible();
  await fresh.waitForTimeout(500);
  expect(fresh.isClosed()).toBe(false);
  await context.close();
});
