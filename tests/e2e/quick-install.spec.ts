import { createHash } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { AGENT_INSTALL_PROMPT } from '../../lib/agent-install-prompt';

// Do not use the host clipboard or contact analytics in a browser test.
test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', (route) => route.abort());
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text: string) => { document.body.dataset.copied = text; } },
    });
  });
});

test('the shared install script URL includes the hash of its response bytes', async ({ page }) => {
  const loading = page.waitForResponse(response => new URL(response.url()).pathname === '/quick-install.js');
  await page.goto('/');
  const script = await loading;
  expect(script.status()).toBe(200);
  const digest = createHash('sha256').update(await script.body()).digest('hex');
  expect(new URL(script.url()).searchParams.get('v')).toBe(digest);
  await expect(page.getByRole('radio', { name: 'Agent prompt' })).toBeVisible();
});

for (const path of ['/', '/ru']) {
  for (const result of ['success', 'denial'] as const) {
    test('delayed prompt copy ' + result + ' keeps View clear of the fixed header at ' + path, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 780 });
      await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => {
        navigator.clipboard.writeText = () => new Promise<void>((resolve, reject) => {
          document.addEventListener('test-settle-prompt-copy', event => {
            if ((event as CustomEvent<boolean>).detail) resolve();
            else reject(new Error('denied'));
          }, { once: true });
        });
      });

      const install = page.locator('#quick-install');
      const copy = install.locator('.quick-copy');
      const view = install.locator('.quick-view');
      await expect(copy).toBeVisible();
      await copy.focus();
      await page.keyboard.press('Space');
      await page.keyboard.press('Shift+Tab');
      await expect(view).toBeFocused();
      await view.evaluate(button => {
        const header = document.querySelector('body > header')!;
        const top = button.getBoundingClientRect().top - header.getBoundingClientRect().bottom - 7;
        window.scrollBy({ top, behavior: 'instant' });
      });

      const visibleBelowHeader = () => view.evaluate(button => {
        const header = document.querySelector('body > header')!;
        const { top, bottom, left, right } = button.getBoundingClientRect();
        const hits = [
          [left + 6, top + 6], [right - 6, top + 6],
          [left + 6, bottom - 6], [right - 6, bottom - 6],
        ];
        return top >= header.getBoundingClientRect().bottom
          && hits.every(([x, y]) => button.contains(document.elementFromPoint(x, y)));
      });
      expect(await visibleBelowHeader()).toBe(true);
      await page.evaluate(success => document.dispatchEvent(new CustomEvent('test-settle-prompt-copy', {
        detail: success,
      })), result === 'success');
      await expect(install.locator('.quick-status')).not.toBeEmpty();
      await page.evaluate(() => new Promise<void>(resolve => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }));
      await expect(view).toBeFocused();
      expect(await visibleBelowHeader()).toBe(true);
      await expect(install.locator('[data-quick-text]')).toBeHidden();
    });
  }
}

test('mobile command feedback leaves the init button clear and the return link usable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.goto('/ru');
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => {
    let attempts = 0;
    navigator.clipboard.writeText = text => {
      document.body.dataset.copyAttempt = text;
      if (attempts++ > 0) return Promise.resolve();
      return new Promise<void>((_, reject) => {
        document.addEventListener('test-deny-pipx-copy', () => reject(new Error('denied')), { once: true });
      });
    };
  });

  const install = page.locator('#quick-install');
  await install.getByRole('radio', { name: 'pipx', exact: true }).click();
  const init = install.locator('.install-init button');
  await install.locator('#install-body-pipx button').focus();
  await page.keyboard.press('Space');
  await expect(page.locator('body')).toHaveAttribute('data-copy-attempt', 'pipx install bernstein');
  await page.keyboard.press('Tab');
  await expect(init).toBeFocused();
  await init.evaluate(button => {
    window.scrollBy({ top: button.getBoundingClientRect().bottom - innerHeight + 1, behavior: 'instant' });
  });
  await expect(init).toBeInViewport({ ratio: 0.99 });

  await page.evaluate(() => document.dispatchEvent(new Event('test-deny-pipx-copy')));
  await expect(install.locator('.quick-status')).not.toBeEmpty();
  await page.evaluate(() => new Promise<void>(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  }));
  await expect(init).toBeFocused();
  const corner = await init.evaluate(button => {
    const rect = button.getBoundingClientRect();
    const x = rect.right - 6;
    const y = rect.top + 6;
    return { x, y, clear: button.contains(document.elementFromPoint(x, y)) };
  });
  expect(corner.clear).toBe(true);
  await init.blur();
  await page.mouse.click(corner.x, corner.y);
  await expect(page.locator('body')).toHaveAttribute('data-copy-attempt', 'bernstein init');

  const back = page.locator('[data-back-to-top]');
  await back.scrollIntoViewIfNeeded();
  await expect(back).toHaveCSS('position', 'static');
  await expect(back).toHaveCSS('inline-size', '44px');
  await expect(back).toHaveAttribute('aria-hidden', 'false');
  await back.press('Enter');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page.locator('#main')).toBeFocused();
});

for (const width of [320, 1280]) {
  test('Back to top returns keyboard focus to the English homepage at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 780 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('#quick-install .quick-copy')).toBeVisible();
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));

    const back = page.getByRole('button', { name: 'Back to top' });
    await expect(back).toBeVisible();
    await back.press('Enter');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    const main = page.locator('#main');
    await expect(main).toBeFocused();
    await page.keyboard.press('Tab');
    const next = page.locator('main :focus');
    await expect(next).toBeFocused();
    await expect(next).toBeInViewport({ ratio: 0.99 });
    expect(await next.evaluate(node => {
      const { left, top, width, height } = node.getBoundingClientRect();
      return node.contains(document.elementFromPoint(left + width / 2, top + height / 2));
    })).toBe(true);
  });
}

for (const width of [320, 390, 1440]) {
  test('agent first, all methods usable at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const install = page.locator('#quick-install');
    const agent = install.getByRole('radio', { name: 'Agent prompt' });
    await expect(agent).toBeChecked();
    const hint = install.locator('[data-hint="setup-prompt"] p');
    await expect(hint).toBeVisible();
    await expect(hint).toContainText('We recommend Claude Code for this prompt.');
    await expect(hint).toContainText('You can also use another coding assistant.');
    await page.evaluate(() => document.fonts.ready);
    const view = install.getByRole('button', { name: 'View prompt' });
    await agent.focus();
    await page.keyboard.press('Tab');
    await expect(view).toBeFocused();
    await view.press('Enter');
    const preview = install.locator('[data-quick-text]');
    await expect(preview).toBeVisible();
    expect(await preview.textContent()).toBe(AGENT_INSTALL_PROMPT.trim());
    expect(await preview.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    const copy = install.getByRole('button', { name: 'Copy prompt' });
    await expect(copy.locator('svg')).toHaveAttribute('aria-hidden', 'true');
    await copy.click();
    await expect(page.locator('body')).toHaveAttribute('data-copied', AGENT_INSTALL_PROMPT.trim());
    await expect(install.getByRole('button', { name: 'Copied' })).toBeVisible();
    await agent.focus();
    for (const [method, command] of [
      ['pipx', 'pipx install bernstein'],
      ['brew', 'brew tap chernistry/tap && brew install bernstein'],
      ['uv', 'uv tool install bernstein'],
      ['docker', 'docker run --rm ghcr.io/sipyourdrink-ltd/bernstein'],
    ]) {
      await page.keyboard.press('ArrowRight');
      const radio = install.getByRole('radio', { name: method, exact: true });
      await expect(radio).toBeFocused();
      await expect(radio).toBeChecked();
      await expect(preview).toBeHidden();
      await expect(hint).toBeHidden();
      const row = install.locator('#install-body-' + method);
      await expect(row.locator('code')).toHaveText(command);
      await row.getByRole('button').click();
      await expect(page.locator('body')).toHaveAttribute('data-copied', command);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await radio.focus();
    }
    const init = install.getByRole('button', { name: 'Copy bernstein init command' });
    await expect(init).toBeHidden();
    await expect(install.locator('.install-note')).toContainText('inside Docker');
    await install.getByRole('radio', { name: 'docker' }).press('ArrowDown');
    await expect(agent).toBeFocused();
    await expect(agent).toBeChecked();
    await expect(install.getByRole('button', { name: 'Copy prompt' })).toBeVisible();
    await expect(init).toBeHidden();
    await agent.press('ArrowRight');
    await init.click();
    await expect(page.locator('body')).toHaveAttribute('data-copied', 'bernstein init');
  });
}

for (const width of [320, 390]) {
  test('installation methods reflow with doubled text at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const panel = page.locator('#quick-install');
    const group = panel.getByRole('radiogroup', { name: 'Installation method' });
    const options = group.getByRole('radio');
    await expect(options).toHaveText(['Agent prompt', 'pipx', 'brew', 'uv', 'docker']);
    await page.evaluate(() => document.fonts.ready);
    await panel.locator('button, header h2, header a, .quick-row p').evaluateAll(controls => {
      const sizes = controls.map(control => parseFloat(getComputedStyle(control).fontSize));
      controls.forEach((control, index) => (control as HTMLElement).style.setProperty('font-size', `${2 * sizes[index]}px`));
    });

    const overflowing = await options.evaluateAll(buttons => buttons.filter(button => {
      const bounds = button.getBoundingClientRect();
      const label = document.createRange();
      label.selectNodeContents(button);
      return Array.from(label.getClientRects()).some(rect =>
        rect.left < bounds.left - 0.5 || rect.right > bounds.right + 0.5 ||
        rect.top < bounds.top - 0.5 || rect.bottom > bounds.bottom + 0.5);
    }).map(button => button.textContent?.trim()));
    expect(overflowing).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

    const agent = group.getByRole('radio', { name: 'Agent prompt' });
    const pipx = group.getByRole('radio', { name: 'pipx' });
    const docker = group.getByRole('radio', { name: 'docker' });
    await agent.focus();
    await agent.press('ArrowLeft');
    await expect(docker).toBeFocused();
    await docker.press('ArrowRight');
    await expect(agent).toBeFocused();
    await agent.press('ArrowRight');
    await expect(pipx).toBeFocused();
    await expect(pipx).toBeChecked();
    await panel.locator('#install-body-pipx button').click();
    await expect(page.locator('body')).toHaveAttribute('data-copied', 'pipx install bernstein');
    await pipx.press('ArrowLeft');
    await page.evaluate(() => {
      navigator.clipboard.writeText = async () => { throw new Error('denied'); };
    });
    await panel.getByRole('button', { name: 'Copy prompt' }).click();
    const preview = panel.locator('[data-quick-text]');
    await expect(preview).toBeFocused();
    expect(await preview.textContent()).toBe(AGENT_INSTALL_PROMPT.trim());
  });
}

test('a rejected write exposes the same selectable text and focuses it', async ({ page }) => {
  await page.goto('/');
  const panel = page.locator('#quick-install');
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => { throw new Error('denied'); };
  });
  await panel.getByRole('button', { name: 'Copy prompt' }).click();
  const preview = panel.locator('[data-quick-text]');
  await expect(preview).toBeFocused();
  expect(await preview.textContent()).toBe(AGENT_INSTALL_PROMPT.trim());
  await expect(panel.getByRole('status')).toContainText('copy it manually');
  await panel.getByRole('radio', { name: 'pipx' }).click();
  await panel.locator('#install-body-pipx button').click();
  await expect(panel.locator('#install-body-pipx code')).toBeFocused();
  expect(await page.evaluate(() => window.getSelection()?.toString())).toBe('pipx install bernstein');
});

test('a late command copy failure keeps the next keyboard control focused', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => new Promise((_, reject) => {
      document.addEventListener('test-reject-copy', () => reject(new Error('denied')), { once: true });
    });
  });
  const panel = page.locator('#quick-install');
  await panel.getByRole('radio', { name: 'pipx' }).click();
  const command = panel.locator('#install-body-pipx');
  const init = panel.getByRole('button', { name: 'Copy bernstein init command' });
  await command.getByRole('button').focus();
  await init.evaluate(node => {
    window.scrollBy({ top: node.getBoundingClientRect().bottom - innerHeight + 1, behavior: 'instant' });
  });
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await expect(init).toBeFocused();
  await expect(init).toBeInViewport({ ratio: 0.99 });
  await page.evaluate(() => document.dispatchEvent(new Event('test-reject-copy')));
  await expect(command.getByRole('status')).toContainText('Copy unavailable');
  await expect(init).toBeFocused();
  await expect(init).toBeInViewport({ ratio: 0.99 });
});

test('an earlier failed copy cannot overwrite the latest command result', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    let attempts = 0;
    navigator.clipboard.writeText = () => {
      if (attempts++ > 0) return Promise.resolve();
      return new Promise((_, reject) => {
        document.addEventListener('test-reject-copy', () => reject(new Error('denied')), { once: true });
      });
    };
  });
  const panel = page.locator('#quick-install');
  await panel.getByRole('radio', { name: 'pipx' }).click();
  const command = panel.locator('#install-body-pipx');
  const button = command.getByRole('button');
  await button.click();
  await button.click();
  await expect(button).toHaveAccessibleName('Copied');
  await page.evaluate(() => document.dispatchEvent(new Event('test-reject-copy')));
  await expect(button).toHaveAccessibleName('Copied');
  await expect(command.getByRole('status')).toHaveCount(0);
  await expect(button).toBeFocused();
});

test('a blocked design script leaves the complete manual guide', async ({ page }) => {
  await page.route(url => url.pathname === '/quick-install.js', route => route.abort());
  await page.goto('/');
  const guide = page.locator('#quick-install .install-guide');
  await expect(guide.locator('details')).toHaveCount(6);
  await guide.getByText('Agent prompt', { exact: true }).click();
  await expect(guide.getByText('We recommend Claude Code for this prompt.')).toContainText(
    'You can also use another coding assistant.',
  );
  await expect(guide.locator('#setup-prompt')).toBeVisible();
  expect(await guide.locator('#setup-prompt').textContent()).toBe(AGENT_INSTALL_PROMPT);
});

test('CLI quickstart recommends Claude Code while keeping other clients available', async ({ page }) => {
  await page.goto('/cli-quickstart');
  await expect(page.getByText('We recommend Claude Code for a first run.')).toContainText(
    'You can also use another supported coding assistant.',
  );
  await expect(page.getByText('We recommend Claude Code for setup.')).toContainText(
    'You can also connect another client that supports Streamable HTTP.',
  );
});
