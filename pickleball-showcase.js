(() => {
  'use strict';
  const guide = document.querySelector('#pickleball-guide');
  const dialog = document.querySelector('#game-preview');
  const court = guide.querySelector('canvas');
  const pad = guide.querySelector('.pb-pad');
  const status = guide.querySelector('.pb-state');
  const direction = guide.querySelector('.pb-direction');
  const streakLabel = guide.querySelector('.pb-streak');
  const padLabel = pad.querySelector('b');
  const padPrompt = padLabel.textContent;
  const format = new Intl.NumberFormat(document.documentElement.lang);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ctx = court.getContext('2d');
  const width = 720, height = 360;
  const background = document.createElement('canvas');
  background.width = court.width; background.height = court.height;
  const ground = background.getContext('2d');
  for (const pen of [ctx,ground]) pen.scale(court.width/width,court.height/height);

  const lanes = {left: -.77, center: 0, right: .77};
  const arrows = {left:'↖',center:'↑',right:'↗'};
  const targets = ['left','right','center','right','left','center'];
  const targetScore = guide.querySelector('.pb-mission b');
  let targetHits, onTarget;
  const nearY = .86, farY = .13;
  const phases = {out: .74, in: .9, window: 3.6};
  let phase, elapsed, streak, lastShot, sourceX, receiveX, frame, previous, pointer;

  function project(x,y) {
    return {x:width/2+x*(192+116*y),y:38+266*y};
  }
  function path(pen,points,fill,stroke,lineWidth=2) {
    pen.beginPath(); pen.moveTo(points[0].x,points[0].y);
    for (const point of points.slice(1)) pen.lineTo(point.x,point.y);
    if (fill) { pen.closePath(); pen.fillStyle=fill; pen.fill(); }
    if (stroke) { pen.strokeStyle=stroke; pen.lineWidth=lineWidth; pen.stroke(); }
  }
  function zone(x0,y0,x1,y1,color) {
    path(ground,[project(x0,y0),project(x1,y0),project(x1,y1),project(x0,y1)],color);
  }
  function line(pen,x0,y0,x1,y1,color,thickness) {
    path(pen,[project(x0,y0),project(x1,y1)],null,color,thickness);
  }
  function ellipse(pen,x,y,rx,ry,color) {
    pen.fillStyle=color; pen.beginPath(); pen.ellipse(x,y,rx,ry,0,0,Math.PI*2); pen.fill();
  }
  function paintCourt() {
    const wash=ground.createLinearGradient(0,0,0,height);
    wash.addColorStop(0,'#25443f'); wash.addColorStop(1,'#547a66');
    ground.fillStyle=wash; ground.fillRect(0,0,width,height);
    for(let i=-height;i<width;i+=18) path(ground,[{x:i,y:height},{x:i+height,y:0}],null,'#dbefcf0b',1);
    zone(-1.03,-.02,1.03,1.025,'#294d48');
    zone(-1,0,1,1,'#367d71');
    zone(-1,.343,1,.657,'#68a592');
    for (const edge of [0,.343,.657,1]) line(ground,-1,edge,1,edge,'#e4f0d8',edge===0?2.2:3);
    for (const edge of [-1,1]) line(ground,edge,0,edge,1,'#e4f0d8',3);
    line(ground,0,0,0,.343,'#e4f0d8',2);
    line(ground,0,.657,0,1,'#e4f0d8',2.5);
    const a=project(-1.06,.5), b=project(1.06,.5);
    path(ground,[a,b,{x:b.x,y:b.y-21},{x:a.x,y:a.y-21}],'#234947b0');
    for(let x=a.x+4;x<b.x;x+=9) path(ground,[{x,y:a.y-20},{x:x+1,y:a.y}],null,'#b6cabc9c',1);
    for(let y=a.y-14;y<=a.y;y+=7) path(ground,[{x:a.x,y},{x:b.x,y}],null,'#b6cabc8f',1);
    for(const end of [a,b]) {
      ellipse(ground,end.x+2,end.y+1,9,3,'#254c43');
      ground.fillStyle='#303b41'; ground.fillRect(end.x-3,end.y-25,6,26);
      ground.fillStyle='#f1d7a2'; ground.fillRect(end.x-3,end.y-25,6,4);
    }
    path(ground,[{x:a.x,y:a.y-22},{x:(a.x+b.x)/2,y:a.y-20},{x:b.x,y:b.y-22}],null,'#fbf1d8',3);
  }
  function paddle(x,y,angle,color,size) {
    ctx.save(); ctx.translate(x,y); ctx.scale(size,size); ctx.rotate(angle);
    ctx.fillStyle='#29423e4d'; ctx.beginPath(); ctx.ellipse(3,5,19,23,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#493e48'; ctx.fillRect(-4,13,8,22);
    for(let i=18;i<=32;i+=4){ctx.fillStyle='#b7a795';ctx.fillRect(-4,i,8,1);}
    ctx.beginPath();ctx.roundRect(-16,-19,32,38,[13,13,11,11]);ctx.fillStyle=color;ctx.fill();
    ctx.lineWidth=2;ctx.strokeStyle='#f0dfd0';ctx.stroke();
    path(ctx,[{x:-12,y:6},{x:7,y:-13}],null,'#f9e7cfb0',3);
    path(ctx,[{x:-7,y:9},{x:12,y:-10}],null,'#f9e7cf99',2);
    ctx.restore();
  }
  function onArc(fromX,fromY,toX,toY,t) {
    const p=project(fromX+(toX-fromX)*t,fromY+(toY-fromY)*t);
    return {x:p.x,y:p.y-7-51*Math.sin(Math.PI*t),floor:p.y};
  }
  function drawRoute() {
    if (!lastShot) return;
    const lane=lanes[lastShot], end=project(lane,farY);
    ellipse(ctx,end.x,end.y,17,7,'#dded8c40');
    ctx.beginPath();ctx.ellipse(end.x,end.y,17,7,0,0,Math.PI*2);
    ctx.strokeStyle='#dee99d';ctx.lineWidth=2;ctx.stroke();
    const points=Array.from({length:25},(_,i)=>onArc(sourceX,nearY,lane,farY,i/24));
    ctx.save();ctx.setLineDash([7,6]);path(ctx,points,null,phase==='out'?'#f2ff9e':'#e1efa9b0',2.7);ctx.restore();
    const tip=points[15], tail=points[13], a=Math.atan2(tip.y-tail.y,tip.x-tail.x);
    ctx.save();ctx.translate(tip.x,tip.y);ctx.rotate(a);
    path(ctx,[{x:0,y:0},{x:-12,y:-5},{x:-11,y:5}],'#f0fc9d');ctx.restore();
  }
  function render() {
    ctx.drawImage(background,0,0,width,height);
    const near=project(receiveX,nearY);
    const edge=lastShot?lanes[lastShot]:.16;
    const far=project(edge,farY);
    const target=project(lanes[targets[targetHits % targets.length]],farY);
    path(ctx,[{x:target.x,y:target.y-13},{x:target.x+24,y:target.y},{x:target.x,y:target.y+13},{x:target.x-24,y:target.y},{x:target.x,y:target.y-13}],'#ffbd784d','#ffd8a1',3);
    if(onTarget && phase==='out') {
      const landed=project(lanes[lastShot],farY);
      ellipse(ctx,landed.x,landed.y,24,12,'#ffe58e88');
    }
    drawRoute();
    const glow=phase==='ready'||phase==='window'||phase==='miss';
    if(glow) {
      ellipse(ctx,near.x,near.y,24,9,'#eefc9830');
      ctx.beginPath();ctx.ellipse(near.x,near.y,24,9,0,0,Math.PI*2);ctx.lineWidth=2;ctx.strokeStyle='#eef8a4';ctx.stroke();
    }
    paddle(far.x+12,far.y-9,2.65,'#a899ca',.76);
    const swing=phase==='out' && !reduced.matches ? Math.sin(Math.PI*Math.min(1,elapsed/.34))*.67:0;
    paddle(near.x-20,near.y+4,-.45+swing,'#f2a899',1.17);
    let ball={x:near.x,y:near.y-9,floor:near.y};
    if (phase==='out') ball=onArc(sourceX,nearY,edge,farY,reduced.matches?1:elapsed/phases.out);
    if (phase==='in') ball=onArc(edge,farY,receiveX,nearY,reduced.matches?0:elapsed/phases.in);
    ellipse(ctx,ball.x+2,ball.floor+1,10,3.5,'#213e405c');
    ellipse(ctx,ball.x,ball.y,9.5,9.5,'#f3fa83');
    for (const [x,y,r] of [[-3,-3,2.1],[3,1,2.3],[-2,5,1.5]]) ellipse(ctx,ball.x+x,ball.y+y,r,r,'#83973c');
  }
  function showState() {
    guide.dataset.phase=phase;
    status.textContent=status.dataset[phase];
    padLabel.textContent=phase==='ready' ? padPrompt : status.dataset[phase==='miss'?'ready':phase];
    streakLabel.textContent=format.format(streak);
    const target=targets[targetHits % targets.length];
    targetScore.textContent=format.format(targetHits)+' · '+arrows[target];
    targetScore.setAttribute('aria-label',format.format(targetHits)+' · '+direction.dataset[target]);
    direction.querySelector('i').textContent=arrows[lastShot]||'';
    direction.querySelector('span').textContent=direction.dataset[lastShot || 'none'];
  }
  function clearPointer() {
    if(pointer && pad.hasPointerCapture(pointer.id)) pad.releasePointerCapture(pointer.id);
    pointer=null;
    delete pad.dataset.aim;
  }
  function reset() {
    cancelAnimationFrame(frame);frame=previous=null;
    clearPointer();
    targetHits=0;onTarget=false;
    phase='ready';elapsed=streak=sourceX=receiveX=0;lastShot=null;
    showState();render();
  }
  const visible = () => dialog.open && !guide.hidden;
  function advance(dt) {
    while(phases[phase] && dt>=phases[phase]-elapsed) {
      dt-=phases[phase]-elapsed;
      elapsed=0;
      if(phase==='out') {
        phase='in';
        receiveX=[-.34,.23,-.12,.38,0][(streak-1)%5];
      } else if(phase==='in') phase='window';
      else {phase='miss';streak=0;lastShot=null;}
      showState();
    }
    if(phases[phase]) elapsed+=dt;
  }
  function tick(now) {
    frame=null;
    if(!visible()||document.hidden||!phases[phase])return;
    if(previous!==null)advance(Math.min((now-previous)/1000,.12));
    previous=now;render();schedule();
  }
  function schedule() {
    if(frame===null && visible() && !document.hidden && phases[phase])frame=requestAnimationFrame(tick);
  }
  function swing(shot) {
    if(!visible() || !['ready','window','miss'].includes(phase))return;
    onTarget=shot===targets[targetHits % targets.length];
    if(onTarget)targetHits++;
    sourceX=receiveX;lastShot=shot;streak++;phase='out';elapsed=0;previous=null;
    showState();render();schedule();
  }
  function classify(dx,dy) {
    if(Math.hypot(dx,dy)<14 || dy>Math.abs(dx)*.65)return null;
    if(Math.abs(dx)>.43*Math.abs(dy))return dx<0?'left':'right';
    return 'center';
  }
  pad.addEventListener('pointerdown', e=>{
    if(!e.isPrimary || e.button!==0 || pointer)return;
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
    pad.setPointerCapture(e.pointerId);
  });
  pad.addEventListener('pointermove', e=>{
    if(pointer?.id===e.pointerId)pad.dataset.aim=classify(e.clientX-pointer.x,e.clientY-pointer.y)||'';
  });
  pad.addEventListener('pointerup', e=>{
    if(pointer?.id!==e.pointerId)return;
    const shot=classify(e.clientX-pointer.x,e.clientY-pointer.y);
    clearPointer();
    if(shot)swing(shot);
  });
  pad.addEventListener('pointercancel',clearPointer);
  pad.addEventListener('lostpointercapture',e=>{if(pointer?.id===e.pointerId)clearPointer();});
  guide.querySelectorAll('[data-shot-dir]').forEach(button=>button.addEventListener('click',()=>swing(button.dataset.shotDir)));
  pad.addEventListener('keydown',e=>{
    const shot={ArrowLeft:'left',ArrowUp:'center',ArrowRight:'right'}[e.key];
    if(shot){e.preventDefault();if(!e.repeat)swing(shot);}
  });
  dialog.addEventListener('close',reset);
  window.addEventListener('pagehide',reset);
  document.addEventListener('visibilitychange',()=>{
    cancelAnimationFrame(frame);frame=previous=null;clearPointer();schedule();
  });

  // Keep the existing race test hooks available when its gallery card is selected.
  const raceText=window.render_game_to_text, raceAdvance=window.advanceTime;
  window.render_game_to_text=()=>visible()?JSON.stringify({
    phase,streak,targetHits,target:targets[targetHits % targets.length],direction:lastShot,axis:'left to right, near court at bottom',nearX:receiveX,
    landingX:lastShot?lanes[lastShot]:null,secondsLeft:Math.max(0,(phases[phase]||0)-elapsed)
  }):raceText?.();
  window.advanceTime=ms=>{
    if(!visible())return raceAdvance?.(ms);
    if(Number.isFinite(ms)&&ms>0){advance(ms/1000);previous=null;render();}
  };
  paintCourt();reset();
})();
