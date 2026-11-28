const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const sizes = [[320,568],[360,640],[390,667],[414,896],[568,320],[667,375],[844,390],[768,1024],[1440,900]];
const games = ['pickleball','basketball','photo','lucky','darts','race'];

async function check(page,origin,file) {
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin+'/'+file+'#games');
  await page.locator('#game-more').click();
  const dialog=page.locator('#game-preview');
  const tile=game=>page.locator('[data-game-preview='+game+']');
  const close=()=>page.locator('#game-preview-close').click();
  const guide=dialog.locator('section:visible');
  async function devices(label) {
    const result=await guide.evaluate(g=>{
      const d=g.closest('dialog'), v=window.visualViewport;
      const top=Math.max(d.getBoundingClientRect().top,v.offsetTop);
      const bottom=Math.min(d.getBoundingClientRect().bottom,v.offsetTop+v.height);
      const boxes=[...g.querySelectorAll('.booth-display,.booth-phone')].map(e=>e.getBoundingClientRect());
      return {fit:boxes.length===2 && boxes.every(r=>r.width>0 && r.top>=top-1 && r.bottom<=bottom+1 &&
        r.left>=v.offsetLeft-1 && r.right<=v.offsetLeft+v.width+1),scroll:d.scrollTop,
        overflow:d.scrollWidth-d.clientWidth,edges:boxes.map(r=>[r.top,r.bottom].map(Math.round))};
    });
    assert(result.fit && result.scroll<=1 && result.overflow<=1,file+' '+label+' '+JSON.stringify(result));
  }
  for(const [w,h] of sizes) {
    await page.setViewportSize({width:w,height:h});
    for(const game of games) {
      await tile(game).click(); await devices(game+' '+w+'x'+h); await close();
    }
  }
  await page.setViewportSize({width:320,height:568});
  async function swipe(pad,dx,dy,startY=.58) {
    const rect=await pad.boundingBox(),x=rect.x+rect.width*.5,y=rect.y+rect.height*startY;
    const client=await page.context().newCDPSession(page);
    try {
      await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx,y:y+dy}]});
      await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    } finally { await client.detach(); }
  }
  await tile('pickleball').tap();
  await swipe(guide.locator('.pb-pad'),-50,-33);
  assert.equal(await page.evaluate(()=>JSON.parse(window.render_game_to_text()).targetHits),1);
  await devices('target hit'); await close();

  await tile('basketball').tap();
  const pad=guide.locator('.hoops-touchpad');
  await swipe(pad,0,(await pad.boundingBox()).height*.40,.2);
  const feedback=guide.locator('.hoops-feedback');
  await page.waitForFunction(()=>document.querySelector('#basketball-guide').dataset.result==='made');
  assert((await feedback.innerText()).includes(await feedback.getAttribute('data-swish')));
  await devices('swish'); await close();

  await tile('photo').tap();
  const looks=guide.locator('.booth-looks label'),slots=guide.locator('.booth-album button');
  for(let i=0;i<3;i++) {
    await looks.nth(i).tap(); await guide.locator('.booth-shutter').tap();
    assert.equal(await slots.locator('img').count(),i+1); await devices('photo '+i);
  }
  await slots.first().tap();
  assert((await guide.locator('.booth-print').getAttribute('aria-label')).includes(await looks.first().getAttribute('title')));
  await close(); await tile('photo').tap(); assert.equal(await slots.locator('img').count(),0); await close();

  await tile('lucky').tap();
  await page.evaluate(()=>{Math.random=()=>.2});
  const guess=guide.locator('select'),verdict=guide.locator('.wheel-verdict');
  for(const choice of ['1','5']) {
    await guess.selectOption(choice); await guide.locator('.wheel-trigger').tap();
    await page.waitForFunction(()=>document.querySelector('#wheel-guide').dataset.state==='won');
    const expected=choice==='1'?await verdict.getAttribute('data-match'):await guess.locator('option:checked').innerText();
    assert((await verdict.innerText()).includes(expected)); await devices('wheel result '+choice);
  }
  await close();

  await tile('darts').tap();
  const target=await guide.locator('.darts-pad').boundingBox();
  await page.touchscreen.tap(target.x+target.width/2,target.y+target.height/2);
  for(let i=0;i<6;i++) {
    await guide.locator('.darts-throw').tap(); await guide.locator('.darts-round li.scored').nth(i).waitFor();
  }
  assert.equal(await guide.locator('.darts-round').getAttribute('data-won'),'true');
  await devices('six darts'); await close();

  await tile('race').tap(); await guide.locator('.race-boost').tap();
  for(const mark of [38,74]){
    await page.evaluate(meters=>{
      for(let i=0;i<600 && JSON.parse(window.render_game_to_text()).racers[1].meters<meters;i++)window.advanceTime(50);
    },mark);
    await guide.locator('.race-boost').tap();
  }
  assert.equal(await page.evaluate(()=>JSON.parse(window.render_game_to_text()).turboZonesHit),2);
  await page.evaluate(()=>window.advanceTime(20000)); await devices('race finish');
  await guide.locator('.race-replay').tap(); await devices('race replay');
  const details=dialog.locator('details');
  await details.locator('summary').tap(); assert(await dialog.locator('#game-preview-description').isVisible());
  await close(); await tile('pickleball').tap(); assert.equal(await details.getAttribute('open'),null);
  await devices('reopen after scrolling'); assert.deepEqual(errors,[]);
  console.log(file,'PASS six games, touch actions and results, both devices fully visible across nine sizes');
}
(async()=>{
 const browser=await chromium.launch();
 try {
   for(const file of ['index.html','en.html','ar.html']){
     const page=await browser.newPage({isMobile:true,hasTouch:true,reducedMotion:'reduce'});
     try{await check(page,process.argv[2]||'http://127.0.0.1:8766',file);}finally{await page.close();}
   }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
