(() => {
  'use strict';
  const guide = document.querySelector('#race-guide');
  const dialog = document.querySelector('#game-preview');
  const canvas = guide.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const boost = guide.querySelector('.race-boost');
  const buttonText = boost.querySelector('span');
  const replay = guide.querySelector('.race-replay');
  const meter = guide.querySelector('.race-boost-meter i');
  const standing = guide.querySelector('.race-standing strong');
  const caption = guide.querySelector('.race-standing small');
  const distance = guide.querySelector('.race-distance b');
  const meters = new Intl.NumberFormat(document.documentElement.lang, {style: 'unit', unit: 'meter'});
  const raceNumber = new Intl.NumberFormat(document.documentElement.lang);
  const places = ['first', 'second', 'third', 'fourth'].map(key => standing.dataset[key]);
  const trackLength = 100;
  const gridX = 121;
  const finishX = 711;
  const laneY = lane => 51 + lane * 72;
  const playerLane = 1;
  const cruisingSpeed = 5.6;
  const maxBoost = 10;
  const deceleration = 4.6;
  const drivers = [
    {color:'#c8b1eb', trim:'#715699', speed:8.5},
    {color:'#a3edd0', trim:'#467d70', speed:cruisingSpeed},
    {color:'#ffc38f', trim:'#a5634c', speed:10.1},
    {color:'#9ad4f6', trim:'#4d719a', speed:9.3}
  ];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const track = document.createElement('canvas');
  track.width = canvas.width;
  track.height = canvas.height;
  const scale = canvas.width / 800;
  const backdrop = track.getContext('2d');
  backdrop.scale(scale,scale);
  ctx.scale(scale,scale);
  let racers, phase, elapsed, extraSpeed, taps, rank, frame, lastFrame;

  const turboZones = [36,72];
  const turboWidth = 9;
  const zoneLabel = guide.querySelector('.race-zone');
  let usedZones, turboUntil;
  function currentZone() {
    const p=racers[playerLane].position;
    return turboZones.findIndex(start=>p>=start && p<start+turboWidth);
  }
  function paintTrack(g) {
    g.fillStyle = '#27273a';
    g.fillRect(0,0,800,320);
    for (let lane=0; lane<4; lane++) {
      const y = laneY(lane);
      g.fillStyle = lane === playerLane ? '#3b5054' : ['#454259','','#454154','#413e52'][lane];
      g.fillRect(0,y-35,800,70);
      // A painted grid and rubber streaks keep the stationary track legible as cars move.
      for (let mark=0;mark<12;mark++) {
        const x = 150 + ((mark*117+lane*73)%520);
        const offset = (mark%3-1)*14;
        g.fillStyle = mark%2 ? '#ffffff08' : '#16162520';
        g.fillRect(x,y+offset,16+(mark*13)%42,2);
      }
      g.fillStyle = lane === playerLane ? '#99e2c5' : '#827c96';
      g.fillRect(0,y-35,5,70);
      g.fillStyle = lane === playerLane ? '#b5f3d8' : '#a7a1b8';
      g.font = 'italic bold 27px system-ui,sans-serif';
      g.fillText('0'+(lane+1),13,y+10);
      g.fillStyle = '#ebe5fa61';
      for (let x=64; x<finishX; x+=52) g.fillRect(x,y+34,27,1.5);
      g.strokeStyle = '#d9d2e5a0';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(gridX-24,y-23); g.lineTo(gridX,y-23);
      g.lineTo(gridX,y+23); g.lineTo(gridX-24,y+23); g.stroke();
    }
    for(const start of turboZones) {
      const x=gridX+(finishX-gridX)*start/trackLength;
      const y=laneY(playerLane);
      g.fillStyle='#ffd67f50';
      g.fillRect(x,y-30,(finishX-gridX)*turboWidth/trackLength,60);
      g.fillStyle='#ffe2a6';
      for(let i=0;i<3;i++) {
        const t=x+7+i*13;
        g.beginPath(); g.moveTo(t,y-10); g.lineTo(t+7,y); g.lineTo(t,y+10);
        g.lineTo(t+4,y+10); g.lineTo(t+11,y); g.lineTo(t+4,y-10); g.fill();
      }
    }
    for (const y of [5,303]) {
      g.fillStyle = '#b3a4cd'; g.fillRect(0,y,800,9);
      g.fillStyle = '#716681';
      for (let x=0; x<800; x+=38) g.fillRect(x,y,19,9);
    }
    for (const mark of [25,50,75]) {
      const x = gridX + (finishX-gridX)*mark/trackLength;
      g.fillStyle = '#ede4f2'; g.fillRect(x,5,2,8);
      g.fillStyle = '#292638'; g.fillRect(x-14,0,28,15);
      g.fillStyle = '#f3eaf7'; g.textAlign='center';
      g.font='bold 12px system-ui,sans-serif';
      g.fillText(raceNumber.format(mark),x,11);
    }
    g.fillStyle='#efeadb';
    g.fillRect(finishX,15,16,288);
    g.fillStyle='#2b2838';
    for(let row=0;row<36;row++) g.fillRect(finishX+(row%2)*8,15+row*8,8,8);
  }

  function drawCar(lane) {
    const car = racers[lane];
    const driver = drivers[lane];
    const nose = gridX + (finishX-gridX)*car.position/trackLength;
    ctx.save();
    ctx.translate(nose-28,laneY(lane));
    function part(x,y,w,h,r,fill) {
      ctx.fillStyle=fill; ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fill();
    }
    if (phase==='racing' && !reduced.matches && lane===playerLane && extraSpeed>3) {
      ctx.fillStyle='#a6f3d6a6';
      ctx.fillRect(-29-extraSpeed*2.3,-3,extraSpeed*2.2,2);
      ctx.fillRect(-29-extraSpeed,3,extraSpeed,2);
    }
    ctx.fillStyle='#14132062';
    ctx.beginPath();ctx.ellipse(0,4,30,16,0,0,Math.PI*2);ctx.fill();
    for (const y of [-17,9]) {
      part(-20,y,13,9,3,'#211f2d'); part(11,y,12,9,3,'#211f2d');
      part(-17,y+1,7,2,1,'#757487'); part(14,y+1,6,2,1,'#757487');
    }
    part(-26,-12,8,25,3,driver.trim); part(-27,-13,6,25,2,driver.color);
    part(-20,-9,37,19,8,driver.trim); part(-18,-10,32,17,8,driver.color);
    part(5,-5,23,10,5,driver.color); part(20,-11,6,22,3,driver.color);
    part(-9,-7,15,14,6,'#302e41'); part(-6,-5,9,9,4,'#fff1d7');
    part(-1,-4,4,7,2,'#504963'); part(8,-1,11,2,1,'#f7fbec');
    ctx.restore();
  }

  function render() {
    ctx.drawImage(track,0,0,800,320);
    racers.forEach((_,lane) => drawCar(lane));
    const finishers = racers.map((car,lane)=>({time:car.finishAt,lane}))
      .filter(car=>car.time!==null).sort((a,b)=>a.time-b.time || a.lane-b.lane);
    finishers.forEach((car,index) => {
      const y=laneY(car.lane);
      ctx.fillStyle=index===0 ? '#f5d796' : '#d4cce2';
      ctx.beginPath(); ctx.arc(780,y,13,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#302c3c'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.font='bold 17px system-ui,sans-serif'; ctx.fillText(raceNumber.format(index+1),780,y);
    });
    const shown = phase === 'ready' ? standing.dataset.ready : places[rank-1];
    if (standing.textContent !== shown) standing.textContent = shown;
    const covered = meters.format(Math.min(trackLength,Math.floor(racers[playerLane].position)));
    if (distance.textContent !== covered) distance.textContent = covered;
    const zone=currentZone();
    const key=phase==='racing' && elapsed<turboUntil ? 'hit' :
      phase==='racing' && zone>=0 && !usedZones.has(zone) ? 'open' : 'ready';
    if(zoneLabel.textContent!==zoneLabel.dataset[key]) {
      zoneLabel.textContent=zoneLabel.dataset[key];
      zoneLabel.dataset.active=String(key!=='ready');
    }
    meter.style.transform = 'scaleX(' + extraSpeed/maxBoost + ')';
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = lastFrame = null;
    racers = drivers.map(() => ({position:0, finishAt:null}));
    phase = guide.dataset.phase = 'ready';
    usedZones = new Set(); turboUntil=0;
    elapsed = extraSpeed = taps = 0;
    rank = 1;
    caption.textContent = caption.dataset.live;
    buttonText.textContent = boost.dataset.start;
    boost.disabled = false;
    replay.hidden = true;
    render();
  }

  function advance(dt) {
    const previous = elapsed;
    elapsed += dt;
    const decayTime = Math.min(dt,extraSpeed/deceleration);
    const boostDistance = extraSpeed*decayTime - deceleration*decayTime*decayTime/2;
    extraSpeed = Math.max(0,extraSpeed-deceleration*dt);
    racers.forEach((car,lane) => {
      // Compare crossing times within the frame, including a rival crossing on the same update.
      const step = lane===playerLane ? cruisingSpeed*dt + boostDistance :
        (drivers[lane].speed + .55*Math.sin(previous*1.4+lane*1.9))*dt;
      const next = car.position+step;
      if (car.finishAt===null && next>=trackLength) car.finishAt = previous+dt*(trackLength-car.position)/step;
      car.position = Math.min(trackLength+8,next);
    });
    const player = racers[playerLane];
    rank = 1 + racers.filter((r,lane) => {
      if (lane===playerLane) return false;
      if (r.finishAt!==null && player.finishAt!==null)
        return r.finishAt<player.finishAt || (r.finishAt===player.finishAt && lane<playerLane);
      return r.position>player.position;
    }).length;
    if (phase==='racing' && player.finishAt!==null) {
      phase = guide.dataset.phase = 'finished';
      caption.textContent = caption.dataset.final;
      buttonText.textContent = boost.dataset.done;
      boost.disabled = true;
      replay.hidden = false;
    }
  }

  function running() {
    return dialog.open && !guide.hidden && phase!=='ready' && racers.some(r => r.position<trackLength+8);
  }
  function tick(now) {
    frame = null;
    if (!running() || document.hidden) return;
    if (lastFrame!==null) advance(Math.min((now-lastFrame)/1000,.08));
    lastFrame = now;
    render();
    if (running()) frame=requestAnimationFrame(tick);
  }
  function schedule() {
    if (running() && frame===null && !document.hidden) frame=requestAnimationFrame(tick);
  }
  boost.addEventListener('click', () => {
    if (!dialog.open || guide.hidden || phase==='finished') return;
    if (phase==='ready') {
      phase = guide.dataset.phase = 'racing';
      buttonText.textContent = boost.dataset.boost;
    }
    taps++;
    const zone=currentZone();
    const gained = zone>=0 && !usedZones.has(zone);
    if(gained) { usedZones.add(zone); turboUntil=elapsed+1.1; }
    const limit=elapsed<turboUntil ? maxBoost+3 : maxBoost;
    extraSpeed = Math.min(limit,extraSpeed+1.8+(gained?3:0));
    render();
    schedule();
  });
  // One physical key press counts once. Holding Enter must not generate a stream of boosts.
  boost.addEventListener('keydown', e => { if (e.repeat && (e.key==='Enter'||e.key===' ')) e.preventDefault(); });
  replay.addEventListener('click', () => { reset(); boost.focus({preventScroll:true}); });
  dialog.addEventListener('close',reset);
  window.addEventListener('pagehide',reset);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(frame);
    frame = lastFrame = null;
    schedule();
  });
  window.render_game_to_text = () => JSON.stringify({
    phase, trackMeters:trackLength, axis:'meters from start, increasing toward finish on the right',
    turboZonesHit:usedZones.size, playerLane:playerLane+1, rank:phase==='ready'?null:rank, taps, boost:extraSpeed,
    racers:racers.map((r,i)=>({lane:i+1,meters:Math.min(trackLength,r.position),finishSeconds:r.finishAt}))
  });
  window.advanceTime = ms => {
    if (!running() || !Number.isFinite(ms) || ms<=0) return;
    const steps = Math.ceil(Math.min(ms,60000)/(1000/60));
    for (let i=0;i<steps && running();i++) advance(Math.min(ms,60000)/1000/steps);
    lastFrame = null;
    render();
  };
  paintTrack(backdrop);
  reset();
})();
