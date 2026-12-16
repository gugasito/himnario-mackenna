import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const catalog = JSON.parse(readFileSync(new URL('../../public/data/hymns.json', import.meta.url), 'utf8'));
const first = catalog.hymns.find(hymn => hymn.id === '1');
const heading = page => page.locator('#main-content h1');
const search = page => page.getByRole('searchbox');

async function shot(page, info, name) {
  const path = info.outputPath(`${name}.png`);
  await page.screenshot({ path });
  await info.attach(name, { path, contentType: 'image/png' });
}
async function freeze(page, enabled) {
  await page.evaluate(value => {
    window.__freezeMotion = value;
    for (const animation of document.getAnimations()) {
      if (value) { animation.pause(); animation.currentTime = 80; }
      else animation.finish();
    }
  }, enabled);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.__motionEvents = [];
    window.__freezeMotion = false;
    document.addEventListener('animationstart', event => {
      const style = getComputedStyle(event.target);
      window.__motionEvents.push({
        name: event.animationName,
        target: event.target.className,
        duration: style.animationDuration,
        keyframes: event.target.getAnimations().flatMap(animation => animation.effect.getKeyframes())
      });
      if (window.__freezeMotion) for (const animation of event.target.getAnimations()) {
        animation.pause(); animation.currentTime = 80;
      }
    }, true);
  });
});

test('smoke: navegación, catálogo y lectura sin espera', async ({ page }, info) => {
  await page.goto('/');
  await expect(heading(page)).toContainText('La fe también');
  await page.locator('.tabbar').getByRole('link', { name: 'Himnos', exact: true }).click();
  await expect(page.locator('.hymn-card')).toHaveCount(385);
  await search(page).fill('1');
  await page.locator('.hymn-card').first().click();
  await expect(heading(page)).toHaveText(first.title);
  await expect(heading(page)).toBeFocused();
  await shot(page, info, 'lectura');
});

test('motion: página, cambio de himno y regreso con dirección', async ({ page }, info) => {
  await page.goto('/himno/1');
  await expect(heading(page)).toHaveText(first.title);
  await freeze(page, true);
  await page.getByRole('button', { name: /Siguiente/ }).click();
  await expect(page.locator('.reader-number')).toHaveText('HIMNO 2');
  await expect(heading(page)).toBeFocused();
  await expect(page.locator('.reader-content')).toHaveCSS('animation-name', 'paper-arrive');
  await shot(page, info, 'siguiente-en-movimiento');
  await freeze(page, false);
  // No lock or timer prevents rapid navigation, even with a paused animation.
  await freeze(page, true);
  await page.getByRole('button', { name: /Anterior/ }).click();
  await expect(page.locator('.reader-number')).toHaveText('HIMNO 1');
  await expect(page.locator('.reader-content')).toHaveCSS('animation-name', 'paper-return');
  await shot(page, info, 'anterior-en-movimiento');
  await freeze(page, false);
  await expect.poll(() => page.evaluate(() => window.__motionEvents.length)).toBeGreaterThan(0);
  const events = await page.evaluate(() => window.__motionEvents);
  await info.attach('animaciones-observadas', { body: JSON.stringify(events, null, 2), contentType: 'application/json' });
  expect(events.some(event => event.name === 'paper-return')).toBe(true);
  expect(events.filter(event => event.name !== 'spin').every(event => parseFloat(event.duration) <= .24)).toBe(true);
  expect(events.every(event => event.keyframes.every(frame => !frame.filter && !frame.height && !frame.width))).toBe(true);
  await page.goBack();
  await expect(page.locator('.reader-number')).toHaveText('HIMNO 2');
  await expect(page.locator('.reader-content')).toHaveCSS('animation-name', 'paper-arrive');
});

test('motion: guardar favorito, separador y persistencia', async ({ page }, info) => {
  await page.goto('/himno/10-a');
  await page.getByRole('button', { name: 'Guardar en favoritos', exact: true }).click();
  const saved = page.getByRole('button', { name: 'Quitar de favoritos', exact: true });
  await expect(saved).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => saved.evaluate(element => getComputedStyle(element, '::before').opacity)).toBe('1');
  await shot(page, info, 'separador-favorito');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Quitar de favoritos', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.tabbar').getByRole('link', { name: 'Favoritos', exact: true }).click();
  await expect(page.locator('.hymn-card')).toHaveCount(1);
  await page.locator('.hymn-card').click();
  await page.getByRole('button', { name: 'Quitar de favoritos', exact: true }).click();
  await page.locator('.tabbar').getByRole('link', { name: 'Favoritos', exact: true }).click();
  await expect(page.getByText('Aún no tienes favoritos')).toBeVisible();
});

test('motion: movimiento reducido y cambio de preferencia en vivo', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/himno/1');
  await expect(heading(page)).toHaveText(first.title);
  await expect(page.locator('.reader-content')).toHaveCSS('animation-name', 'none');
  await page.getByRole('button', { name: 'Guardar en favoritos', exact: true }).click();
  expect(await page.locator('.favorite-toggle').evaluate(element => getComputedStyle(element, '::before').transitionDuration)).toBe('0s');
  await page.getByRole('button', { name: /Siguiente/ }).click();
  await expect(page.locator('.reader-number')).toHaveText('HIMNO 2');
  expect(await page.evaluate(() => window.__motionEvents)).toEqual([]);
  await shot(page, info, 'movimiento-reducido');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await freeze(page, true);
  await page.getByRole('button', { name: /Anterior/ }).click();
  await expect(page.locator('.reader-content')).toHaveCSS('animation-name', 'paper-return');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.reader-content')).toHaveCSS('animation-name', 'none');
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('functional: búsqueda sin tildes, variantes y vacío', async ({ page }, info) => {
  await page.goto('/himnos');
  await search(page).fill('10');
  await expect(page.locator('.hymn-number')).toHaveText(['10-A', '10-B']);
  await search(page).fill('10b');
  await expect(page.locator('.hymn-number')).toHaveText(['10-B']);
  const accented = catalog.hymns.find(hymn => /[áéíóú]/i.test(hymn.title));
  await search(page).fill(accented.title.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
  await expect(page.locator('.hymn-card').filter({ hasText: accented.title }).first()).toBeVisible();
  await search(page).fill('zzzz-no-existe');
  await expect(page.getByText('No encontramos ese himno')).toBeVisible();
  await shot(page, info, 'busqueda-vacia');
  await page.getByRole('button', { name: 'Ver todos los himnos' }).click();
  await expect(page.locator('.hymn-card')).toHaveCount(385);
});

test('functional: ruta inválida y extremos del catálogo', async ({ page }) => {
  await page.goto('/himno/no-existe');
  await expect(heading(page)).toHaveText('Este himno no está disponible');
  await page.getByRole('link', { name: 'Volver al himnario' }).click();
  await expect(page.locator('.hymn-card')).toHaveCount(385);
  await page.goto('/himno/1');
  await expect(page.getByRole('button', { name: /Anterior/ })).toBeDisabled();
  const last = catalog.hymns.at(-1);
  await page.goto(`/himno/${last.id}`);
  await expect(page.getByRole('button', { name: /Siguiente/ })).toBeDisabled();
});

test('functional: tema oscuro, texto grande y ajustes persistentes', async ({ page }, info) => {
  await page.goto('/ajustes');
  await page.getByRole('button', { name: 'Oscuro', exact: true }).click();
  await page.getByRole('button', { name: /Clásica/ }).click();
  await page.getByRole('slider', { name: 'Tamaño de letra' }).fill('34');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Oscuro', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('slider')).toHaveValue('34');
  await page.goto('/himno/10-a');
  await expect(page.locator('.stanza').first()).toHaveCSS('font-size', '34px');
  await expect(page.locator('.stanza').first()).toHaveCSS('font-family', /Georgia/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await shot(page, info, 'lectura-oscura-letra-grande');
});
