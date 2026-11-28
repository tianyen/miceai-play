const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function checkLocale(browser, file, origin) {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.clock.install();
  await page.goto(origin + '/' + file + '#games');
  const guide = page.locator('#basketball-guide');
  const modal = page.locator('#game-preview');
  const open = () => page.locator('[data-game-preview=basketball]').click();
  const shoot = guide.locator('[data-shot]');
  const score = guide.locator('[data-score]');
  const formatted = await page.evaluate(() => Array.from({length: 10}, (_, i) => new Intl.NumberFormat(document.documentElement.lang).format(i)));

  await open();
  for (const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:850});
    const phone = await guide.locator('.hoops-phone').boundingBox();
    const screen = await guide.locator('.hoops-monitor').boundingBox();
    assert(screen.width > phone.width * 1.4, file + ' screen/phone sizes ' + width);
    if (width <= 570) assert(phone.y >= screen.y + screen.height);
    else assert(phone.y < screen.y + screen.height && screen.y < phone.y + phone.height);
    assert(await modal.evaluate(e => e.scrollWidth <= e.clientWidth + 1), file + ' modal overflow at ' + width);
    assert(await guide.locator('.hoops-touchpad').isVisible());
  }

  // Keyboard users can demonstrate a basket. Successive shots award 1, 2, 3, then 3.
  for (const expected of [1,3,6,9]) {
    await shoot.focus();
    await page.keyboard.press('Enter');
    await page.clock.runFor(40);
    assert.equal(await score.innerText(), formatted[expected]);
  }
  await page.clock.fastForward(5200);
  assert.equal(await guide.locator('[data-streak]').innerText(), formatted[0]);
  await guide.locator('[data-restart]').click();

  // A centred drag on the miniature phone scores; pulling to the side misses.
  const pad = await guide.locator('.hoops-touchpad').boundingBox();
  const x = pad.x + pad.width / 2;
  const y = pad.y + pad.height / 4;
  for (const [dx, result] of [[0,'made'],[pad.width * .42,'miss']]) {
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + pad.height * .44, {steps: 5});
    await page.mouse.up();
    await page.clock.runFor(40);
    assert.equal(await guide.getAttribute('data-result'), result);
    assert.equal(await score.innerText(), formatted[1]);
  }
  await page.clock.fastForward(61000);
  assert(await shoot.isDisabled());
  assert.equal(await guide.locator('[role=status]').innerText(),await guide.locator('[role=status]').getAttribute('data-end'));
  await page.keyboard.press('Escape');
  await page.locator('[data-game-preview=pickleball]').click();
  assert(await guide.isHidden());
  assert(await page.locator('#pickleball-guide').isVisible());
  await page.keyboard.press('Escape');
  await open();
  assert.equal(await score.innerText(),formatted[0]);
  assert(await shoot.isEnabled());
  const title = await page.locator('#game-preview-title').innerText();
  await page.locator('#game-preview-interest').click();
  assert((await page.locator('[name=note]').inputValue()).includes(title));
  assert.deepEqual(errors, []);
  await page.close();
  console.log(file + ' passed controller, screen, scoring, countdown, keyboard, responsive layout and proposal tests');
}
(async () => {
  const browser = await chromium.launch();
  try {
    for (const file of ['index.html','en.html','ar.html']) await checkLocale(browser, file, process.argv[2] || 'http://127.0.0.1:8766');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
