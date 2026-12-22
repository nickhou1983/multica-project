import { expect, test } from '@playwright/test';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const hud = (page, id) => page.locator(`#${id}`);

async function enter(page) {
  // Headless Chromium can emit a spurious relative move back to (0, 0) under lock.
  await page.mouse.move(0, 0);
  await button(page, '进入关卡').press('Enter');
  await expect(hud(page, 'targets')).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.pointerLockElement?.tagName)).toBe('CANVAS');
}

async function sweep(page, count) {
  await page.mouse.down();
  try {
    await expect(hud(page, 'targets')).toHaveText(`${count} / 3`, { timeout: 12_000 });
  } finally {
    await page.mouse.up();
  }
}

async function advance(page, ms) {
  await page.keyboard.down('w');
  await page.waitForTimeout(ms);
  await page.keyboard.up('w');
}

async function clearSector(page) {
  await sweep(page, 1);
  await expect(page.getByRole('heading', { name: '任务完成' })).toBeHidden();
  await advance(page, 2100);
  await sweep(page, 2);
  await advance(page, 2300);
  await sweep(page, 3);
  await expect(page.getByRole('heading', { name: '任务完成' })).toBeVisible();
}

test('clears three patrols, replays from a fresh state, and can return to title', async ({ page }) => {
  await page.goto('/');
  await button(page, '开始游戏').click();
  await enter(page);
  await expect(hud(page, 'targets')).toHaveText('0 / 3');
  await clearSector(page);
  await expect(hud(page, 'hud')).toBeHidden();
  await expect(button(page, '继续游戏')).toHaveCount(0);
  await button(page, '重玩关卡').click();
  await enter(page);
  await expect(hud(page, 'targets')).toHaveText('0 / 3');
  await expect(hud(page, 'health')).toHaveText('100');
  await page.keyboard.press('p');
  await button(page, '返回标题').click();
  await expect(button(page, '开始游戏')).toBeVisible();
});

test('zero health fails and retry restores spawn, health, ammunition and objective', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/');
  await button(page, '开始游戏').click();
  await expect(button(page, '进入关卡')).toBeVisible();
  const before = await page.screenshot();
  await enter(page);
  await sweep(page, 1);
  await advance(page, 3600);
  await expect(hud(page, 'health')).not.toHaveText('100', { timeout: 8_000 });
  await expect(page.getByRole('heading', { name: '任务失败' })).toBeVisible({ timeout: 35_000 });
  await expect(hud(page, 'health')).toHaveText('0');
  await button(page, '重新开始关卡').click();
  await expect(button(page, '进入关卡')).toBeVisible();
  await expect(await page.screenshot()).toEqual(before);
  await enter(page);
  await expect(hud(page, 'health')).toHaveText('100');
  await expect(hud(page, 'ammo')).toHaveText('6 / 6');
  await expect(hud(page, 'targets')).toHaveText('0 / 3');
  await clearSector(page);
  await button(page, '返回标题').click();
  await expect(button(page, '开始游戏')).toBeVisible();
});

test('pointer unlock pauses without simulating and resumes the same session', async ({ page }) => {
  await page.goto('/');
  await button(page, '开始游戏').click();
  await enter(page);
  await advance(page, 500);
  await page.evaluate(() => document.dispatchEvent(new MouseEvent('mousemove', { movementX: 40, movementY: -10 })));
  await page.mouse.click(0, 0);
  await expect(hud(page, 'ammo')).toHaveText('5 / 6');
  await page.evaluate(() => document.exitPointerLock());
  await expect(button(page, '继续游戏')).toBeVisible();
  const values = () => Promise.all(['health', 'ammo', 'targets'].map((id) => hud(page, id).textContent()));
  const before = await values();
  const paused = await page.screenshot();
  await page.keyboard.down('w');
  await page.waitForTimeout(2600);
  await page.keyboard.up('w');
  await expect(await page.screenshot()).toEqual(paused);
  await button(page, '继续游戏').press('Enter');
  await expect(hud(page, 'hud')).toBeVisible();
  await expect(await values()).toEqual(before);
  await page.keyboard.press('r');
  await expect(hud(page, 'ammo')).toHaveText('6 / 6');
});

test('a failed level request shows a recoverable error and retries the actual asset', async ({ page }) => {
  let requests = 0;
  await page.route('**/sector-01.json', (route) => {
    if (++requests === 1) return route.fulfill({ status: 503 });
    return route.continue();
  });
  await page.goto('/');
  await button(page, '开始游戏').click();
  await expect(page.getByRole('heading', { name: '加载失败' })).toBeVisible();
  await expect(page.getByText('关卡配置无法加载（HTTP 503）。')).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await button(page, '重试加载').click();
  await enter(page);
  expect(requests).toBe(2);
  await expect(hud(page, 'ammo')).toHaveText('6 / 6');
  await expect(hud(page, 'targets')).toHaveText('0 / 3');
});
