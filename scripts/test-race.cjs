const assert = require('node:assert/strict');
const {chromium} = require('playwright');

async function check(browser, base, file) {
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.goto(base+'/'+file+'#games');
    const tile = page.locator('[data-game-preview=race]');
    const guide = page.locator('#race-guide');
    const boost = guide.locator('.race-boost');
    const replay = guide.locator('.race-replay');
    const standing = guide.locator('.race-standing strong');
    const state = () => page.evaluate(() => JSON.parse(window.render_game_to_text()));
    assert(await tile.isHidden());
    await page.locator('#game-more').click();
    await tile.click();
    assert(await guide.isVisible());
    assert(await page.locator('#game-preview-image').isHidden());
    for (const width of [320,390,768,1440]) {
      await page.setViewportSize({width,height:900});
      const monitor = await guide.locator('.race-display').boundingBox();
      const phone = await guide.locator('.race-phone').boundingBox();
      assert(monitor.width > phone.width*1.4);
      assert(await page.locator('#game-preview').evaluate(e => e.scrollWidth <= e.clientWidth+1));
      const next = await boost.boundingBox();
      assert(next.height>=44 && next.width>=44);
    }
    await boost.click();
    await page.waitForFunction(() => JSON.parse(window.render_game_to_text()).racers.every(r=>r.meters>.5));
    await boost.focus();
    await page.keyboard.press('Space');
    assert.equal((await state()).taps,2);
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    assert.equal((await state()).taps,3);
    await page.keyboard.press('Escape');
    await tile.click();
    assert.equal((await state()).phase,'ready');
    // Advance each race in one evaluation so frame scheduling cannot change its finishing order.
    for (const [numberOfTaps,place] of [[1,4],[19,3],[22,2],[36,1]]) {
      const initial = await state();
      assert.equal(initial.taps,0);
      assert(initial.racers.every(r=>r.meters===0 && r.finishSeconds===null));
      const atFinish = await boost.evaluate((button,taps) => {
        for(let i=0;i<taps;i++) {
          button.click();
          window.advanceTime(200);
        }
        for(let i=0;i<1000;i++) {
          const state=JSON.parse(window.render_game_to_text());
          if(state.phase==='finished') return state;
          window.advanceTime(20);
        }
        throw Error('Race did not finish');
      },numberOfTaps);
      assert.equal(atFinish.rank,place);
      assert.equal(atFinish.racers[1].meters,100);
      assert.equal(await standing.innerText(),await standing.getAttribute('data-'+['first','second','third','fourth'][place-1]));
      assert(await boost.isDisabled());
      await page.evaluate(() => window.advanceTime(30000));
      const all = await state();
      assert.equal(all.rank,place);
      assert(all.racers.every(r=>r.finishSeconds>0));
      const sorted=all.racers.toSorted((a,b)=>a.finishSeconds-b.finishSeconds);
      assert.equal(sorted[place-1].lane,2);
      await replay.click();
    }
    await boost.click();
    const title = await page.locator('#game-preview-title').innerText();
    await page.locator('#game-preview-interest').click();
    assert((await page.locator('[name=note]').inputValue()).includes(title));
    await tile.click();
    assert.equal((await state()).phase,'ready');
    if(file==='ar.html') assert.equal(await page.locator('html').getAttribute('dir'),'rtl');
    assert.deepEqual(errors,[]);
  } finally { await page.close(); }

  const mobile = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  try {
    await mobile.goto(base+'/'+file+'#games');
    await mobile.locator('#game-more').tap();
    await mobile.locator('[data-game-preview=race]').tap();
    const boost = mobile.locator('.race-boost');
    await boost.tap();
    const baseline = await mobile.evaluate(() => JSON.parse(window.render_game_to_text()));
    for(let i=0;i<4;i++) await boost.tap();
    const boosted = await mobile.evaluate(() => JSON.parse(window.render_game_to_text()));
    assert.equal(boosted.taps,5);
    assert(boosted.boost>baseline.boost+1);
    assert(boosted.racers.every((r,i)=>r.meters>baseline.racers[i].meters));
  } finally { await mobile.close(); }
  console.log(file,'PASS gallery, touch and keyboard boosts, coasting, four finishing orders, replay, four widths and proposal handoff');
}

(async () => {
  const browser=await chromium.launch();
  try {
    await Promise.all(['index.html','en.html','ar.html'].map(file=>check(browser,process.argv[2]||'http://127.0.0.1:8766',file)));
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
