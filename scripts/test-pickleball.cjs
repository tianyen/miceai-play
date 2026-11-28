const assert = require('node:assert/strict');
const {chromium} = require('playwright');

async function check(browser,base,file) {
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const tile=page.locator('[data-game-preview=pickleball]');
  const guide=page.locator('#pickleball-guide');
  const pad=guide.locator('.pb-pad');
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const until=phase=>page.waitForFunction(p=>document.querySelector('#pickleball-guide').dataset.phase===p,phase);
  async function swipe(dx,dy) {
    await pad.scrollIntoViewIfNeeded();
    const box=await pad.boundingBox();
    const x=box.x+box.width*.5, y=box.y+box.height*.62;
    await page.mouse.move(x,y); await page.mouse.down();
    await page.mouse.move(x+dx,y+dy,{steps:4}); await page.mouse.up();
  }
  async function assertReturn(streak,dir) {
    const current=await state();
    assert.equal(current.direction,dir); assert.equal(current.streak,streak);
    assert.equal(Math.sign(current.landingX),{left:-1,center:0,right:1}[dir]);
    const label=guide.locator('.pb-direction');
    assert.equal(await label.locator('span').innerText(),await label.getAttribute('data-'+dir));
    assert.equal(await guide.locator('.pb-streak').innerText(),await page.evaluate(n=>new Intl.NumberFormat(document.documentElement.lang).format(n),streak));
  }
  try {
    await page.goto(base+'/'+file+'#games');
    assert(await tile.isVisible());
    await tile.click();
    assert(await guide.isVisible());
    for(const width of [320,390,768,1440]) {
      await page.setViewportSize({width,height:900});
      assert(await page.locator('#game-preview').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
      const screen=await guide.locator('.booth-display').boundingBox(), phone=await guide.locator('.booth-phone').boundingBox();
      assert(screen.width>phone.width*1.4);
    }
    await swipe(0,4); await swipe(3,28);
    assert.equal((await state()).streak,0);
    await swipe(-45,-28); await assertReturn(1,'left');
    await swipe(40,-20); await assertReturn(1,'left');
    await until('window');
    await swipe(0,-37); await assertReturn(2,'center');
    await until('window');
    await swipe(45,-26); await assertReturn(3,'right');
    await page.evaluate(()=>window.advanceTime(6000));
    assert.equal((await state()).phase,'miss'); assert.equal((await state()).streak,0);
    await pad.focus(); await page.keyboard.press('ArrowLeft'); await assertReturn(1,'left');
    await page.keyboard.press('Escape'); assert(await guide.isHidden());
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.gamePreview),'pickleball');
    await tile.click(); assert.equal((await state()).phase,'ready');
    await guide.locator('[data-shot-dir=right]').click(); await assertReturn(1,'right');
    const title=await page.locator('#game-preview-title').innerText();
    await page.locator('#game-preview-interest').click();
    assert((await page.locator('[name=note]').inputValue()).includes(title));
    await page.locator('#game-more').click();
    await page.locator('[data-game-preview=race]').click();
    assert.equal((await state()).playerLane,2);
    assert.deepEqual(errors,[]);
  } finally { await page.close(); }

  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  try {
    await mobile.goto(base+'/'+file+'#games');
    await mobile.locator('[data-game-preview=pickleball]').tap();
    const input=mobile.locator('.pb-pad');
    await input.scrollIntoViewIfNeeded();
    const box=await input.boundingBox(), x=box.x+box.width*.5, y=box.y+box.height*.65;
    const touch=await mobile.context().newCDPSession(mobile);
    for(const [i,dir] of ['right','left','center'].entries()) {
      const offset={left:-42,right:42,center:0}[dir];
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+offset,y:y-35}]});
      await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      const result=await mobile.evaluate(()=>JSON.parse(window.render_game_to_text()));
      assert.equal(result.direction,dir);
      assert.equal(result.streak,i+1);
      await mobile.waitForFunction(()=>document.querySelector('#pickleball-guide').dataset.phase==='window');
    }
  } finally { await mobile.close(); }
  console.log(file,'PASS touch/mouse direction, rally, missed ball, early swing, keyboard, replay, race handoff and four widths');
}

(async()=>{
  const browser=await chromium.launch();
  try { await Promise.all(['index.html','en.html','ar.html'].map(f=>check(browser,process.argv[2]||'http://127.0.0.1:8766',f))); }
  finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
