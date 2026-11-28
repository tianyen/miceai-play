const assert = require('node:assert/strict');
const {chromium} = require('playwright');

async function check(browser, origin, file) {
  const page = await browser.newPage({reducedMotion: 'reduce'});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(origin + '/' + file + '#games');
  const tile = page.locator('[data-game-preview="lucky"]');
  const guide = page.locator('#wheel-guide');
  const disc = guide.locator('.wheel-disc');
  const trigger = guide.locator('.wheel-trigger');
  const outcome = guide.locator('.wheel-outcome');
  const names = await guide.locator('.wheel-name').allTextContents();
  assert.equal(names.length, 6);
  await tile.click();
  for (const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:880});
    assert(await guide.evaluate(g => g.scrollWidth <= g.clientWidth + 1), file + ' guide overflow at ' + width);
    assert(await page.locator('#game-preview').evaluate(d => d.scrollWidth <= d.clientWidth + 1));
    assert((await guide.locator('.wheel-display').boundingBox()).width > (await guide.locator('.wheel-phone').boundingBox()).width * 1.4);
  }
  for (const [i,name] of names.entries()) {
    await page.evaluate(value => { Math.random = () => value; }, (i + .5) / names.length);
    await trigger.focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('#wheel-guide').dataset.state === 'won');
    assert.equal(await outcome.textContent(), name);
    // Verify the actual visual centre of the winning sector, also on the RTL page.
    const label = await guide.locator('.wheel-disc li').nth(i).boundingBox();
    const wheel = await guide.locator('.wheel-rim').boundingBox();
    assert(Math.abs(label.x + label.width / 2 - (wheel.x + wheel.width / 2)) < 2);
    assert(label.y + label.height / 2 < wheel.y + wheel.height * .25);
    assert.equal(await trigger.textContent(), await trigger.getAttribute('data-again'));
  }

  await page.emulateMedia({reducedMotion:'no-preference'});
  await trigger.click();
  assert(await trigger.isDisabled());
  assert.equal(await guide.getAttribute('data-state'),'spinning');
  assert.equal(await outcome.innerText(), await outcome.getAttribute('data-spin'));
  assert.notEqual(await disc.evaluate(d => getComputedStyle(d).transform), 'none');
  await page.keyboard.press('Escape');
  await tile.click();
  assert.equal(await guide.getAttribute('data-state'),'idle');
  assert(await trigger.isEnabled());
  assert.equal(await disc.evaluate(d => d.getAnimations().length),0);
  await trigger.click();
  await page.waitForFunction(() => document.querySelector('#wheel-guide').dataset.state === 'won');
  assert.equal(await outcome.innerText(), names[5]);
  const title = await page.locator('#game-preview-title').innerText();
  await page.locator('#game-preview-interest').click();
  assert((await page.locator('[name=note]').inputValue()).includes(title));
  await page.locator('[data-game-preview=photo]').click();
  assert(await guide.isHidden());
  assert(await page.locator('#photo-guide').isVisible());
  await page.keyboard.press('Escape');
  await page.locator('#game-more').click();
  await page.locator('[data-game-preview=race]').click();
  assert(await page.locator('#race-guide').isVisible());
  assert(await guide.isHidden());
  assert.deepEqual(errors, []);
  await page.close();
  console.log(file, 'PASS six pointer positions, animated and reduced-motion draws, replay, interrupted spin, four widths and proposal');
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const file of ['index.html','en.html','ar.html']) {
      await check(browser, process.argv[2] || 'http://127.0.0.1:8766', file);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
