const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function check(browser, origin, file) {
  const page = await browser.newPage({reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(origin + '/' + file + '#games');
  await page.locator('#game-more').click();
  const tile = page.locator('[data-game-preview=darts]');
  const guide = page.locator('#darts-guide');
  const trigger = guide.locator('.darts-throw');
  const pad = guide.locator('.darts-pad');
  const hit = guide.locator('.darts-hit');
  const ring = guide.locator('.darts-ring');
  const result = guide.locator('.darts-points');
  const formatted = n => new Intl.NumberFormat(file === 'ar.html' ? 'ar' : file === 'en.html' ? 'en' : 'zh-Hant').format(n);
  await tile.click();
  for (const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:900});
    assert(await page.locator('#game-preview').evaluate(e => e.scrollWidth <= e.clientWidth+1), file + ' overflow ' + width);
    const phone = await guide.locator('.darts-phone').boundingBox();
    const monitor = await guide.locator('.darts-display').boundingBox();
    assert(monitor.width > phone.width * 1.4);
  }
  const sample = [
    [.89,0,'outer',10], [0,-.64,'outer-middle',20], [.38,0,'middle',30],
    [-.20,0,'inner',50], [0,0,'bull',110], [1.12,.1,'miss',0]
  ];
  let sum = 0;
  for (const [i,[x,y,key,score]] of sample.entries()) {
    const box = await pad.boundingBox();
    await pad.click({position:{x:box.width*(.5+x*.4),y:box.height*(.5+y*.4)}});
    const name = await ring.getAttribute('data-'+key);
    assert.equal(await guide.locator('#darts-aim-ring').textContent(),name);
    const aim = await guide.locator('.darts-field .darts-reticle').boundingBox();
    await trigger.click();
    assert(await trigger.isDisabled());
    assert.equal(await trigger.evaluate(el => {el.click();return el.disabled;}),true);
    await page.waitForFunction(n => document.querySelector('.darts-count').textContent.startsWith(n+' /'), formatted(i+1));
    const mark = await hit.boundingBox();
    assert(Math.abs(mark.x - (aim.x+aim.width/2)) < 2 && Math.abs(mark.y - (aim.y+aim.height/2)) < 2, 'Impact must match the reticle');
    assert.equal(await ring.textContent(),name);
    assert.equal(await result.textContent(),formatted(score));
    assert.equal(await guide.locator('.darts-bonus').isVisible(),i===4);
    sum += score;
    assert.equal(await guide.locator('.darts-total b').textContent(),formatted(sum));
  }
  assert.equal(await trigger.textContent(),await trigger.getAttribute('data-again'));
  await trigger.click();
  assert.equal(await result.textContent(),'—');
  assert(await hit.isHidden());
  await pad.focus();
  const originX = await guide.locator('.darts-field .darts-reticle').evaluate(e => e.getBoundingClientRect().x);
  await page.keyboard.press('ArrowRight');
  assert(await guide.locator('.darts-field .darts-reticle').evaluate((e,x) => e.getBoundingClientRect().x > x,originX));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.keyboard.press('Space');
  await hit.waitFor({state:'visible'});
  await page.keyboard.press('Escape');
  await tile.click();
  assert(await hit.isHidden());
  assert.equal(await guide.getAttribute('data-state'),'ready');
  await trigger.click();
  await page.waitForFunction(() => document.querySelector('#darts-guide').dataset.state==='landed');
  const title = await page.locator('#game-preview-title').innerText();
  await page.locator('#game-preview-interest').click();
  assert((await page.locator('[name=note]').inputValue()).includes(title));
  assert.deepEqual(errors, []);
  await page.close();
  const mobile = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  try {
    await mobile.goto(origin + '/' + file + '#games');
    await mobile.locator('#game-more').tap();
    await mobile.locator('[data-game-preview=darts]').tap();
    const mobilePad = mobile.locator('.darts-pad');
    await mobilePad.scrollIntoViewIfNeeded();
    const box = await mobilePad.boundingBox();
    const y = box.y + box.height / 2;
    const touch = await mobile.context().newCDPSession(mobile);
    for (const [type,x] of [['touchStart',.50],['touchMove',.85],['touchEnd',null]]) {
      await touch.send('Input.dispatchTouchEvent', {type, touchPoints:x===null ? [] : [{x:box.x+box.width*x,y}]});
    }
    await mobile.locator('.darts-throw').tap();
    await mobile.waitForFunction(() => document.querySelector('#darts-guide').dataset.state === 'landed');
    const mobileRing = mobile.locator('.darts-ring');
    assert.equal(await mobileRing.textContent(), await mobileRing.getAttribute('data-outer'));
    assert.equal(await mobile.locator('.darts-points').textContent(), formatted(10));
  } finally { await mobile.close(); }
  console.log(file,'PASS all rings and miss, impact coordinates, per-dart score, streak, replay, keyboard, touch drag and four viewports');
}

(async () => {
  const browser = await chromium.launch();
  try {
    await Promise.all(['index.html','en.html','ar.html'].map(file=>check(browser,process.argv[2] || 'http://127.0.0.1:8766',file)));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
