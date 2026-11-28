const { chromium } = require('playwright');
const assert = require('node:assert/strict');

async function testLocale(browser, file, origin) {
  const context = await browser.newContext({reducedMotion: 'reduce'});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(origin + '/' + file + '#games');
  const tile = page.locator('[data-game-preview=photo]');
  const booth = page.locator('#photo-guide');
  const dialog = page.locator('#game-preview');
  const canvas = booth.locator('canvas');
  const looks = booth.locator('.booth-looks label');
  const shutter = booth.locator('.booth-shutter');
  const signature = () => canvas.evaluate(c => c.toDataURL());
  await tile.click();
  await page.waitForFunction(() => !document.querySelector('.booth-shutter').disabled);
  assert(await canvas.isHidden());
  for (const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:880});
    assert(await dialog.evaluate(e => e.scrollWidth <= e.clientWidth + 1), file + ' overflow at ' + width);
    const phone = await booth.locator('.booth-phone').boundingBox();
    const screen = await booth.locator('.booth-display').boundingBox();
    assert(screen.width > phone.width * 1.4);
  }
  let previous;
  for (let i = 0; i < 3; i++) {
    await looks.nth(i).click();
    const label = await looks.nth(i).getAttribute('title');
    assert.equal(await booth.locator('[data-look-label]').innerText(), label);
    if (previous) assert.equal(await signature(), previous, 'Changing the look must preserve the wall photo');
    await shutter.focus();
    await page.keyboard.press('Enter');
    await canvas.waitFor();
    assert((await canvas.getAttribute('aria-label')).includes(label));
    const image = await signature();
    assert(image.length > 80000, 'Expected a composed portrait');
    assert.notEqual(image, previous);
    previous = image;
  }
  await page.keyboard.press('Escape');
  assert(await canvas.isHidden());
  assert.equal(await page.evaluate(() => document.activeElement.dataset.gamePreview),'photo');
  await tile.click();
  assert(await looks.first().locator('input').isChecked());
  assert(await booth.locator('.booth-idle').isVisible());
  const title = await page.locator('#game-preview-title').innerText();
  await page.locator('#game-preview-interest').click();
  assert((await page.locator('[name=note]').inputValue()).includes(title));
  assert.deepEqual(errors, []);
  await context.close();
  console.log(file, 'PASS styles, captures, wall persistence, reset, proposal and four screen sizes');
}

(async () => {
  const browser = await chromium.launch();
  try {
    const origin = process.argv[2] || 'http://127.0.0.1:8766';
    for (const file of ['index.html','en.html','ar.html']) await testLocale(browser, file, origin);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
