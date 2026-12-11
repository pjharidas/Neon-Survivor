import { expect, test } from '@playwright/test';

test.describe('Neon Survivor Portrait Mobile E2E', () => {
  test('complete playable loop: menu, settings, movement, combat, level-up, pause, accelerated boss victory, restart & defeat', async ({
    page
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    await page.goto('/');
    await expect(page.getByTestId('play-button')).toBeVisible();
    await expect(page.locator('.game-canvas-host canvas')).toBeVisible();
    await expect(page.locator('.combat-overlay-canvas')).toBeVisible();

    // Wait briefly for 3D scene frames to render cleanly
    await page.waitForTimeout(450);
    await page.screenshot({ path: 'artifacts/screenshots/01-main-menu.png' });

    // How To Play modal
    await page.getByTestId('how-to-play-button').click();
    await expect(page.getByTestId('how-to-play-modal')).toBeVisible();
    await page.getByTestId('how-to-play-close-button').click();
    await expect(page.getByTestId('how-to-play-modal')).toBeHidden();

    // Armory modal (Grid Fragments, Cosmetics, Perks, Challenges)
    await page.getByTestId('armory-button').click();
    await expect(page.getByTestId('armory-modal')).toBeVisible();
    await expect(page.getByTestId('armory-fragments')).toBeVisible();
    await page.getByTestId('armory-close-button').click();
    await expect(page.getByTestId('armory-modal')).toBeHidden();

    // Settings persistence across reload
    await page.getByTestId('settings-button').click();
    await expect(page.getByTestId('settings-modal')).toBeVisible();
    await page.getByTestId('haptics-toggle').click();
    await page.getByTestId('quality-toggle').click();
    await page.getByTestId('settings-close-button').click();
    await page.reload();
    await page.getByTestId('settings-button').click();
    await expect(page.getByTestId('haptics-toggle')).toHaveText('OFF');
    await expect(page.getByTestId('quality-toggle')).toHaveText('LOW');
    // Restore HIGH quality so visual screenshots reflect full lighting/shadows
    await page.getByTestId('quality-toggle').click();
    await page.getByTestId('settings-close-button').click();

    // Start Run
    await page.getByTestId('play-button').click();
    await expect(page.getByTestId('gameplay-hud')).toBeVisible();
    await expect(page.getByTestId('hud-xp-text')).toBeVisible();
    await expect(page.getByTestId('hud-shield')).toBeVisible();
    await expect(page.getByTestId('hud-arena-phase')).toBeVisible();

    // Keyboard movement + Dash
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(300);
    await page.keyboard.press('Space');
    await page.waitForTimeout(200);
    await page.keyboard.up('KeyD');

    // Touch virtual joystick movement
    const joy = page.getByTestId('virtual-joystick');
    const box = await joy.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      await page.mouse.move(cx + 32, cy - 22, { steps: 6 });
      await page.waitForTimeout(250);
      await page.mouse.up();
    }

    // Advance simulation slightly so enemies, combat, and floating damage numbers appear
    await page.evaluate(() => {
      window.__NEON_SURVIVOR_TEST__?.advanceSimulation(2.2, 0.04);
    });
    await page.waitForTimeout(150);
    if (await page.getByTestId('level-up-modal').isVisible()) {
      await page.getByTestId('upgrade-card-0').tap();
    }
    await page.screenshot({ path: 'artifacts/screenshots/02-gameplay-combat.png' });

    // Pause & Resume freeze check
    await page.getByTestId('pause-button').click();
    await expect(page.getByTestId('pause-modal')).toBeVisible();
    const pausedTime = await page.getByTestId('hud-timer').textContent();
    await page.waitForTimeout(1100);
    await expect(page.getByTestId('hud-timer')).toHaveText(pausedTime ?? '');
    await page.getByTestId('resume-button').click();
    await expect(page.getByTestId('pause-modal')).toBeHidden();

    // Grant XP via test bridge: mini-cutscene + live upgrade dock appear, mouse click is ignored, hold 'Digit1' selects
    await page.evaluate(() => {
      window.__NEON_SURVIVOR_TEST__?.grantXp(35);
    });
    await expect(page.getByTestId('level-up-modal')).toBeVisible();
    await expect(page.getByTestId('story-cutscene')).toBeVisible();
    await expect(page.getByTestId('upgrade-timer-bar')).toBeVisible();
    await expect(page.getByTestId('hud-combo-pill')).toHaveCount(0);
    await page.getByTestId('upgrade-card-0').click();
    await expect(page.getByTestId('level-up-modal')).toBeVisible();
    const liveBefore = await page.evaluate(
      () => window.__NEON_SURVIVOR_TEST__?.getSnapshot().elapsedSeconds ?? 0
    );
    await page.waitForTimeout(750);
    const liveAfter = await page.evaluate(
      () => window.__NEON_SURVIVOR_TEST__?.getSnapshot()
    );
    expect(liveAfter?.state).toBe('PLAYING');
    expect(liveAfter?.elapsedSeconds ?? 0).toBeGreaterThan(liveBefore);
    await page.screenshot({ path: 'artifacts/screenshots/03-level-up.png' });
    await page.keyboard.down('Digit1');
    await page.waitForTimeout(700);
    await page.keyboard.up('Digit1');
    await expect(page.getByTestId('level-up-modal')).toBeHidden();

    // Unpicked live upgrades expire after 5 seconds once the cutscene finishes
    await page.evaluate(() => {
      window.__NEON_SURVIVOR_TEST__?.grantXp(80);
    });
    await expect(page.getByTestId('level-up-modal')).toBeVisible();
    await page.evaluate(() => {
      window.__NEON_SURVIVOR_TEST__?.advanceSimulation(8.2, 0.05);
    });
    await expect(page.getByTestId('level-up-modal')).toBeHidden();

    // Mini-boss fixture (Foundry Breaker) -> then Final Reactor Warden
    await page.evaluate(() => {
      window.__NEON_SURVIVOR_TEST__?.triggerMiniBoss('foundry_breaker');
      window.__NEON_SURVIVOR_TEST__?.advanceSimulation(1.0, 0.04);
    });
    await expect(page.getByTestId('boss-health-bar')).toContainText('FOUNDRY BREAKER');

    // Accelerated Boss Encounter fixture (clearly labeled as accelerated test fixture)
    await page.evaluate(() => {
      window.__NEON_SURVIVOR_TEST__?.triggerBoss();
      window.__NEON_SURVIVOR_TEST__?.advanceSimulation(3.0, 0.04);
    });
    await expect(page.getByTestId('boss-health-bar')).toBeVisible();
    await page.waitForTimeout(150);
    await page.screenshot({ path: 'artifacts/screenshots/04-boss-fight.png' });

    // Defeat Boss -> Victory Results & Score persistence
    await page.evaluate(() => {
      window.__NEON_SURVIVOR_TEST__?.damageBoss(5000);
    });
    await expect(page.getByTestId('results-modal')).toBeVisible();
    await expect(page.getByTestId('results-outcome')).toHaveText('VICTORY');
    await page.screenshot({ path: 'artifacts/screenshots/05-results.png' });

    // Play Again clean reset
    await page.getByTestId('play-again-button').click();
    await expect(page.getByTestId('results-modal')).toBeHidden();
    await expect(page.getByTestId('hud-timer')).toHaveText('00:00');
    await expect(page.getByTestId('boss-health-bar')).toBeHidden();

    // Defeat flow verification
    await page.evaluate(() => {
      window.__NEON_SURVIVOR_TEST__?.damagePlayer(500);
    });
    await expect(page.getByTestId('results-modal')).toBeVisible();
    await expect(page.getByTestId('results-outcome')).toHaveText('DEFEAT');

    // Return to Main Menu and verify persisted Best Score > 0
    await page.getByTestId('results-menu-button').click();
    const bestScoreText = await page.getByTestId('menu-best-score').textContent();
    expect(Number((bestScoreText ?? '0').replace(/,/g, ''))).toBeGreaterThan(0);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
