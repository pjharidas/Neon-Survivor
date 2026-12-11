import { expect, test } from '@playwright/test';

test.describe('Neon Survivor Landscape Mobile E2E', () => {
  test('complete playable loop: 4 arenas, cinema cutscene, clean HUD, pause level-up, boss victory, arena unlock & defeat', async ({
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
    await expect(page.getByTestId('arena-card-sector_9')).toBeEnabled();
    await expect(page.getByTestId('arena-card-foundry_conduits')).toBeDisabled();
    await expect(page.locator('.game-canvas-host canvas')).toBeVisible();
    await expect(page.locator('.combat-overlay-canvas')).toBeVisible();

    await page.waitForTimeout(450);
    await page.screenshot({ path: 'artifacts/screenshots/01-main-menu.png' });

    // How To Play modal
    await page.getByTestId('how-to-play-button').click();
    await expect(page.getByTestId('how-to-play-modal')).toBeVisible();
    await page.getByTestId('how-to-play-close-button').click();
    await expect(page.getByTestId('how-to-play-modal')).toBeHidden();

    // Armory modal
    await page.getByTestId('armory-button').click();
    await expect(page.getByTestId('armory-modal')).toBeVisible();
    await page.getByTestId('armory-close-button').click();
    await expect(page.getByTestId('armory-modal')).toBeHidden();

    // Settings persistence + skip-cutscenes toggle present + clutter toggle removed
    await page.getByTestId('settings-button').click();
    await expect(page.getByTestId('settings-modal')).toBeVisible();
    await expect(page.getByTestId('clutter-toggle')).toHaveCount(0);
    await expect(page.getByTestId('skip-cutscenes-toggle')).toHaveText('OFF');
    await page.getByTestId('haptics-toggle').click();
    await page.getByTestId('quality-toggle').click();
    await page.getByTestId('settings-close-button').click();
    await page.reload();
    await page.getByTestId('settings-button').click();
    await expect(page.getByTestId('haptics-toggle')).toHaveText('OFF');
    await expect(page.getByTestId('quality-toggle')).toHaveText('LOW');
    await page.getByTestId('quality-toggle').click();
    await page.getByTestId('settings-close-button').click();

    // Start Run -> Opening 3D Cinema Letterbox Cutscene (HUD cleanly hidden during full cinema)
    await page.getByTestId('play-button').click();
    await expect(page.getByTestId('story-cutscene')).toBeVisible();
    await expect(page.getByTestId('gameplay-hud')).toHaveCount(0);
    await page.waitForTimeout(450);
    await page.screenshot({ path: 'artifacts/screenshots/01b-opening-cutscene.png' });

    // Skip opening cinema into clean Arena 1 gameplay
    await page.getByTestId('cutscene-skip-button').click();
    await expect(page.getByTestId('story-cutscene')).toBeHidden();
    await expect(page.getByTestId('gameplay-hud')).toBeVisible();
    await expect(page.getByTestId('hud-objective')).toBeVisible();
    await expect(page.getByTestId('gun-rack')).toBeVisible();
    await expect(page.getByTestId('fire-button')).toBeVisible();
    await page.getByTestId('gun-slot-scatter_shotgun').click();
    await expect(page.getByTestId('gun-slot-scatter_shotgun')).toHaveClass(/active/);
    await page.getByTestId('gun-slot-pulse_rifle').click();
    await expect(page.getByTestId('hud-xp-hint')).toHaveCount(0);
    await expect(page.getByTestId('hud-momentum')).toHaveCount(0);

    // Keyboard movement + Dash
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(250);
    await page.keyboard.press('Space');
    await page.waitForTimeout(180);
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
      await page.waitForTimeout(200);
      await page.mouse.up();
    }

    await page.evaluate(() => {
      window.__NEON_SURVIVOR_TEST__?.advanceSimulation(2.2, 0.04);
    });
    await page.waitForTimeout(150);
    if (await page.getByTestId('level-up-modal').isVisible()) {
      await page.getByTestId('upgrade-card-0').click();
    }
    await page.screenshot({ path: 'artifacts/screenshots/02-gameplay-combat.png' });

    // Campaign Runner: open Gate 1 & capture Corridor B Run view
    await page.evaluate(() => {
      window.__NEON_SURVIVOR_TEST__?.openCorridor();
      window.__NEON_SURVIVOR_TEST__?.advanceSimulation(1.4, 0.04);
    });
    await expect(page.getByTestId('hud-objective')).toContainText('RUN NORTH');
    await page.waitForTimeout(150);
    await page.screenshot({ path: 'artifacts/screenshots/02b-corridor-run.png' });

    // 3s Bird's-Eye Sky Flyover + 500-Kill Earthquake Superpower
    await page.evaluate(() => {
      window.__NEON_SURVIVOR_TEST__?.triggerBirdEye();
      window.__NEON_SURVIVOR_TEST__?.advanceSimulation(0.85, 0.04);
    });
    await expect(page.getByTestId('bird-eye-button')).toBeVisible();
    await page.waitForTimeout(150);
    await page.screenshot({ path: 'artifacts/screenshots/02c-bird-eye-sky.png' });

    await page.evaluate(() => {
      window.__NEON_SURVIVOR_TEST__?.advanceSimulation(2.3, 0.04);
      window.__NEON_SURVIVOR_TEST__?.chargeEarthquake(500);
    });
    await expect(page.getByTestId('earthquake-button')).toContainText('READY');
    await page.getByTestId('earthquake-button').click();
    await page.evaluate(() => {
      window.__NEON_SURVIVOR_TEST__?.advanceSimulation(0.08, 0.04);
    });
    await page.waitForTimeout(120);
    await page.screenshot({ path: 'artifacts/screenshots/02d-earthquake.png' });

    // Pause & Resume freeze check
    await page.getByTestId('pause-button').click();
    await expect(page.getByTestId('pause-modal')).toBeVisible();
    const pausedTime = await page.getByTestId('hud-timer').textContent();
    await page.waitForTimeout(1100);
    await expect(page.getByTestId('hud-timer')).toHaveText(pausedTime ?? '');
    await page.getByTestId('resume-button').click();
    await expect(page.getByTestId('pause-modal')).toBeHidden();

    // Grant XP -> Pause-mode Level-Up modal with clear Buff & Trade-off cards
    await page.evaluate(() => {
      window.__NEON_SURVIVOR_TEST__?.grantXp(45);
    });
    await expect(page.getByTestId('level-up-modal')).toBeVisible();
    await page.waitForTimeout(150);
    await page.screenshot({ path: 'artifacts/screenshots/03-level-up.png' });
    await page.getByTestId('upgrade-card-0').click();
    await expect(page.getByTestId('level-up-modal')).toBeHidden();

    // Skip evolution cutscene if triggered
    const skipBtn = page.getByTestId('cutscene-skip-button');
    if (await skipBtn.count() > 0) {
      await skipBtn.click();
    }

    // Trigger Boss Encounter -> Skip Boss Cinema -> Boss Combat
    await page.evaluate(() => {
      window.__NEON_SURVIVOR_TEST__?.triggerBoss();
    });
    await expect(page.getByTestId('story-cutscene')).toBeVisible();
    await page.getByTestId('cutscene-skip-button').click();
    await expect(page.getByTestId('story-cutscene')).toBeHidden();
    await page.evaluate(() => {
      window.__NEON_SURVIVOR_TEST__?.advanceSimulation(2.4, 0.04);
    });
    await expect(page.getByTestId('boss-health-bar')).toBeVisible();
    await page.waitForTimeout(150);
    await page.screenshot({ path: 'artifacts/screenshots/04-boss-fight.png' });

    // Defeat Boss -> Victory Results + Arena 2 Unlock
    await page.evaluate(() => {
      window.__NEON_SURVIVOR_TEST__?.damageBoss(99999);
    });
    await expect(page.getByTestId('results-modal')).toBeVisible();
    await expect(page.getByTestId('results-outcome')).toHaveText('VICTORY');
    await expect(page.getByTestId('next-arena-button')).toBeVisible();
    await page.screenshot({ path: 'artifacts/screenshots/05-results.png' });

    // Advance into Newly Unlocked Arena 2 (Power Tunnels) -> Verify clean reset & Defeat flow
    await page.getByTestId('next-arena-button').click();
    await expect(page.getByTestId('results-modal')).toBeHidden();
    if (await page.getByTestId('cutscene-skip-button').isVisible()) {
      await page.getByTestId('cutscene-skip-button').click();
    }
    await expect(page.getByTestId('hud-arena-phase')).toContainText('ARENA 2');
    await page.evaluate(() => {
      window.__NEON_SURVIVOR_TEST__?.advanceSimulation(1.0, 0.04);
    });
    await page.waitForTimeout(150);
    await page.screenshot({ path: 'artifacts/screenshots/05b-arena2-forge.png' });

    await page.evaluate(() => {
      window.__NEON_SURVIVOR_TEST__?.damagePlayer(500);
    });
    await expect(page.getByTestId('results-modal')).toBeVisible();
    await expect(page.getByTestId('results-outcome')).toHaveText('DEFEAT');

    // Return to Main Menu -> Arena 2 unlocked + Best Score > 0
    await page.getByTestId('results-menu-button').click();
    await expect(page.getByTestId('arena-card-foundry_conduits')).toBeEnabled();
    const bestScoreText = await page.getByTestId('menu-best-score').textContent();
    expect(Number((bestScoreText ?? '0').replace(/,/g, ''))).toBeGreaterThan(0);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
