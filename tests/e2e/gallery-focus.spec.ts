import { expect, test } from '@playwright/test';

test('a queued gallery close cannot steal the next keyboard selection', async ({ page }) => {
  await page.route('https://**/*', route => route.abort());
  await page.goto('/');
  const gallery = page.locator('#dashboard');
  const choices = gallery.getByRole('radio');
  const visibleShot = gallery.locator('.v2-shot-frame:visible');
  const viewer = page.locator('.v2-shots-dialog');
  await choices.last().check();
  await expect(visibleShot).toHaveCount(1);
  await expect(visibleShot).toHaveAttribute('href', `/screens/webui/${await choices.last().inputValue()}-light-2880.webp`);
  await visibleShot.focus();
  await page.keyboard.press('Enter');
  await expect(viewer).toBeVisible();
  await expect(viewer.getByRole('button', { name: 'Close screenshot' })).toBeFocused();
  // close() hides the dialog synchronously, then queues its close event.
  await viewer.evaluate(el => new Promise<void>(resolve => {
    el.addEventListener('close', () => resolve(), { once: true });
    (el as HTMLDialogElement).close();
    document.querySelector<HTMLInputElement>('#dashboard input[name="dashboard-screen"]')!.focus();
  }));
  // The opener is still visible, so a stale close would really steal focus.
  await expect(choices.last()).toBeChecked();
  await expect(choices.first()).toBeFocused({ timeout: 1000 });
  await page.keyboard.press('Space');
  await expect(choices.first()).toBeChecked();
  await visibleShot.focus();
  await page.keyboard.press('Enter');
  await expect(viewer).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(viewer).toBeHidden();
  await expect(visibleShot).toBeFocused();
});
