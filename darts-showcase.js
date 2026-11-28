(() => {
  'use strict';
  const guide = document.querySelector('#darts-guide');
  const dialog = document.querySelector('#game-preview');
  const pad = guide.querySelector('.darts-pad');
  const trigger = guide.querySelector('.darts-throw');
  const hit = guide.querySelector('.darts-hit');
  const count = guide.querySelector('.darts-count');
  const points = guide.querySelector('.darts-points');
  const total = guide.querySelector('.darts-total b');
  const result = guide.querySelector('.darts-ring');
  const bonusLabel = guide.querySelector('.darts-bonus');
  const aimLabel = guide.querySelector('#darts-aim-ring');
  const format = new Intl.NumberFormat(document.documentElement.lang);
  const maxThrows = 6;
  // GM0001 uses concentric scoring zones. Drawing and hit testing share these boundaries.
  const boardRadius = 80; // in a 200-by-200 view
  const rings = [
    {name:'bull',   radius:.10, value:100, color:'#ff8c9f'},
    {name:'inner',  radius:.27, value:50,  color:'#dfeca2'},
    {name:'middle', radius:.50, value:30,  color:'#7accc3'},
    {name:'outerMiddle', radius:.75, value:20, color:'#84779f'},
    {name:'outer',  radius:1,   value:10,  color:'#c6bcdb'}
  ];
  const miss = {name:'miss', value:0, color:'#c4b6c5'};
  let aimX, aimY, shots, sum, streak;
  let pointer = null;
  let flight = null;
  let unlockTimer = null;

  function paintBoard(canvas, detailed) {
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(canvas.width / 200, canvas.height / 200);
    ctx.translate(100,100);
    function circle(radius, fill) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(0,0,radius,0,2*Math.PI);
      ctx.fill();
    }
    circle(86,'#a29cae');
    circle(85,'#262937');
    for (let i = rings.length - 1; i >= 0; i--) {
      const ring = rings[i];
      const radius = ring.radius * boardRadius;
      circle(radius,ring.color);
      if (i >= 2) {
        for (let sector = 0; sector < 16; sector += 2) {
          const a = sector * Math.PI / 8 - Math.PI / 2;
          ctx.beginPath();
          ctx.moveTo(0,0);
          ctx.arc(0,0,radius,a,a+Math.PI/8);
          ctx.fillStyle = 'rgba(28,29,49,.10)';
          ctx.fill();
        }
      }
      ctx.beginPath();
      ctx.arc(0,0,radius,0,2*Math.PI);
      ctx.strokeStyle = '#484154';
      ctx.lineWidth = .75;
      ctx.stroke();
    }
    for (let i=0; i<32; i++) {
      ctx.save();
      ctx.rotate(i*Math.PI/16);
      ctx.fillStyle = i%4 === 0 ? '#fff0d8' : '#857e96';
      ctx.fillRect(-.55,-84,1.1,i%4 === 0 ? 3 : 1.4);
      ctx.restore();
    }
    if (detailed) {
      const angles = [0,Math.PI,-Math.PI/2,0,Math.PI/2];
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 6.8px system-ui, sans-serif';
      rings.forEach((ring,i) => {
        const middle = i === 0 ? 0 : boardRadius * (ring.radius+rings[i-1].radius)/2;
        ctx.fillStyle = i===3 ? '#fff4ff' : '#322b3a';
        ctx.fillText(format.format(ring.value),middle*Math.cos(angles[i]),middle*Math.sin(angles[i]),i===0 ? 13 : 18);
      });
    }
    ctx.restore();
  }
  function ringAt(x,y) {
    const radius = Math.hypot(x,y);
    return rings.find(r => radius <= r.radius + 1e-9) || miss;
  }
  function percent(value) { return (50 + value * boardRadius / 2) + '%'; }
  function aim(x,y) {
    const limit = 100 / boardRadius;
    aimX = Math.max(-limit,Math.min(limit,x));
    aimY = Math.max(-limit,Math.min(limit,y));
    guide.style.setProperty('--dart-x',percent(aimX));
    guide.style.setProperty('--dart-y',percent(aimY));
    const ring = result.dataset[ringAt(aimX,aimY).name];
    if (aimLabel.textContent !== ring) aimLabel.textContent = ring;
  }
  function aimAtEvent(event) {
    const bounds = pad.getBoundingClientRect();
    aim((event.clientX - bounds.left - bounds.width/2) / (bounds.width * boardRadius/200),
        (event.clientY - bounds.top - bounds.height/2) / (bounds.height * boardRadius/200));
  }
  function releasePointer() {
    if (pointer !== null && pad.hasPointerCapture(pointer)) pad.releasePointerCapture(pointer);
    pointer = null;
  }
  const round = guide.querySelector('.darts-round');
  const goalLabel = round.querySelector('span');
  const attempts = Array.from({length:maxThrows}, () => {
    const cell=document.createElement('li');
    round.querySelector('ol').append(cell);
    return cell;
  });
  function reset() {
    for(const cell of attempts) { cell.textContent='·'; cell.classList.remove('scored'); }
    goalLabel.textContent=goalLabel.dataset.goal;
    round.dataset.won='false';
    clearTimeout(unlockTimer);
    if (flight) flight.cancel();
    flight = null;
    releasePointer();
    shots = sum = streak = 0;
    guide.dataset.state = 'ready';
    guide.style.removeProperty('--hit-accent');
    count.textContent = format.format(0) + ' / ' + format.format(maxThrows);
    points.textContent = '—';
    total.textContent = format.format(0);
    result.textContent = result.dataset.ready;
    bonusLabel.hidden = hit.hidden = true;
    trigger.disabled = false;
    trigger.textContent = trigger.dataset.throw;
    aim(-.36,.17);
  }

  pad.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || shots === maxThrows || flight) return;
    pointer = event.pointerId;
    pad.setPointerCapture(pointer);
    aimAtEvent(event);
  });
  pad.addEventListener('pointermove', event => { if (event.pointerId === pointer) aimAtEvent(event); });
  pad.addEventListener('pointerup', event => {
    if (event.pointerId === pointer) { aimAtEvent(event); releasePointer(); }
  });
  pad.addEventListener('pointercancel', releasePointer);
  pad.addEventListener('lostpointercapture', () => { pointer = null; });
  pad.addEventListener('keydown', event => {
    if (shots === maxThrows || flight) return;
    const steps = {ArrowLeft:[-.05,0],ArrowRight:[.05,0],ArrowUp:[0,-.05],ArrowDown:[0,.05]};
    if (steps[event.key]) {
      event.preventDefault();
      const [dx,dy] = steps[event.key];
      aim(aimX+dx,aimY+dy);
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (!event.repeat) trigger.click();
    }
  });

  trigger.addEventListener('click', () => {
    if (guide.hidden || !dialog.open || trigger.disabled) return;
    if (shots === maxThrows) { reset(); return; }
    const ring = ringAt(aimX,aimY);
    releasePointer();
    trigger.disabled = true;
    guide.dataset.state = 'throwing';
    hit.style.left = percent(aimX);
    hit.style.top = percent(aimY);
    hit.hidden = false;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const travel = hit.animate(reduced ? [{opacity:0},{opacity:1}] : [
      {transform:'translate(34px,-50px) scale(1.35)',opacity:.15},
      {transform:'translate(0,0) scale(1)',opacity:1}
    ], {duration:reduced ? 1 : 270,easing:'ease-in'});
    flight = travel;
    travel.onfinish = () => {
      if (flight !== travel || !dialog.open || guide.hidden) return;
      flight = null;
      shots++;
      streak = ring.value >= 30 ? streak + 1 : 0;
      const bonus = streak >= 3 ? 10 : 0;
      const score = ring.value + bonus;
      sum += score;
      attempts[shots-1].textContent=format.format(score);
      attempts[shots-1].classList.add('scored');
      round.dataset.won=String(sum>=150);
      if(sum>=150) goalLabel.textContent=goalLabel.dataset.won;
      else if(shots===maxThrows) goalLabel.textContent=goalLabel.dataset.end;
      guide.dataset.state = shots === maxThrows ? 'complete' : 'landed';
      guide.style.setProperty('--hit-accent',ring.color);
      count.textContent = format.format(shots) + ' / ' + format.format(maxThrows);
      result.textContent = result.dataset[ring.name];
      points.textContent = format.format(score);
      bonusLabel.hidden = !bonus;
      total.textContent = format.format(sum);
      if (shots === maxThrows) trigger.textContent = trigger.dataset.again;
      unlockTimer = setTimeout(() => { trigger.disabled = false; }, 750 - (reduced ? 1 : 270));
    };
  });
  paintBoard(guide.querySelector('.darts-field canvas'),true);
  paintBoard(pad.querySelector('canvas'),false);
  dialog.addEventListener('close',reset);
  window.addEventListener('pagehide',reset);
  reset();
})();
