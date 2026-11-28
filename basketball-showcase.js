// A local preview of the phone controller and venue display in the RD0012 game.
(() => {
  'use strict';
  const guide = document.querySelector('#basketball-guide');
  const find = selector => guide.querySelector(selector);
  const clock = find('[data-clock]');
  const score = find('[data-score]');
  const streak = find('[data-streak]');
  const feedback = find('.hoops-feedback');
  const pad = find('.hoops-touchpad');
  const crosshair = find('.hoops-aim');
  const thumb = find('.hoops-thumb-ball');
  const powerMeter = find('.hoops-power b');
  const ball = find('.hoops-flight-ball');
  const shotButton = find('[data-shot]');
  const formatter = new Intl.NumberFormat(document.documentElement.lang);
  const seconds = new Intl.NumberFormat(document.documentElement.lang, {minimumIntegerDigits: 2});
  const roundMs = 60000;
  const comboMs = 5000;
  let total = 0;
  let consecutive = 0;
  let lastBasket = -Infinity;
  let deadline = 0;
  let tick = 0;
  let frame = 0;
  let drag = null;

  function resetDrag() {
    if (drag && pad.hasPointerCapture(drag.id)) pad.releasePointerCapture(drag.id);
    drag = null;
    crosshair.hidden = true;
    thumb.style.removeProperty('transform');
    powerMeter.style.removeProperty('transform');
  }

  function stopFlight() {
    cancelAnimationFrame(frame);
    frame = 0;
    ball.style.visibility = 'hidden';
    shotButton.disabled = false;
    powerMeter.style.removeProperty('transform');
  }

  function displayClock(now) {
    const remaining = Math.max(0, Math.ceil((deadline - now) / 1000));
    clock.textContent = formatter.format(Math.floor(remaining / 60)) + ':' + seconds.format(remaining % 60);
    if (now - lastBasket >= comboMs && consecutive) {
      consecutive = 0;
      streak.textContent = formatter.format(0);
    }
    if (remaining === 0) {
      clearInterval(tick);
      resetDrag();
      stopFlight();
      shotButton.disabled = true;
      feedback.textContent = feedback.dataset.end;
    }
  }

  function restart() {
    clearInterval(tick);
    stopFlight();
    resetDrag();
    total = consecutive = deadline = 0;
    lastBasket = -Infinity;
    score.textContent = streak.textContent = formatter.format(0);
    clock.textContent = formatter.format(1) + ':' + seconds.format(0);
    feedback.textContent = feedback.dataset.ready;
    guide.removeAttribute('data-result');
  }

  function settle(made, quality, at) {
    let points = 0;
    if (made) {
      consecutive = at - lastBasket < comboMs ? consecutive + 1 : 1;
      points = Math.min(consecutive, 3);
      lastBasket = at;
      total += points;
    }
    score.textContent = formatter.format(total);
    streak.textContent = formatter.format(consecutive);
    guide.dataset.result = made ? 'made' : 'miss';
    if(made && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      find('.hoops-net').animate([{scale:'1 1'},{scale:quality==='swish'?'1.15 1.38':'1.06 1.18'},{scale:'1 1'}],{duration:330});
    }
    feedback.replaceChildren(document.createTextNode(feedback.dataset[quality] + ' '));
    const award = document.createElement('bdi');
    award.dir = 'ltr';
    award.textContent = '+' + formatter.format(points);
    feedback.append(award);
  }

  function shoot(aim, power) {
    const start = performance.now();
    if (guide.hidden || frame || (deadline && start >= deadline)) return;
    if (!deadline) {
      deadline = start + roundMs;
      tick = setInterval(() => displayClock(performance.now()), 150);
    }
    guide.removeAttribute('data-result');
    feedback.textContent = feedback.dataset.release;
    powerMeter.style.transform = 'scaleX(' + power + ')';
    const made = Math.abs(aim) <= 0.14 && power >= 0.32;
    const swish = made && Math.abs(aim) <= .055 && power >= .58 && power <= .86;
    const quality = swish ? 'swish' : made ? 'made' : power < .32 ? 'short' : 'miss';
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 760;
    const targetX = 53 + aim * 35;
    const targetY = power < 0.32 ? 66 : 43;
    let recorded = false;
    shotButton.disabled = true;
    ball.style.visibility = duration ? 'visible' : 'hidden';

    function draw(now) {
      if (now >= deadline) { displayClock(now); return; }
      const progress = duration ? Math.max(0, Math.min((now - start) / duration, 1)) : 1;
      // The descending ball reaches the rim three quarters of the way through its arc.
      const t = progress / 0.75;
      ball.style.left = (50 + (targetX - 50) * t) + '%';
      ball.style.top = (88 + (targetY - 88) * t - 138 * t * (1 - t)) + '%';
      ball.style.transform = 'translate(-50%,-50%) scale(' + (1 - progress * 0.48) + ') rotate(' + (progress * 190) + 'deg)';
      if (!recorded && t >= 1) {
        settle(made, quality, now);
        recorded = true;
      }
      if (progress < 1) frame = requestAnimationFrame(draw);
      else stopFlight();
    }
    frame = requestAnimationFrame(draw);
  }

  pad.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || shotButton.disabled) return;
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY};
    crosshair.style.left = '53%';
    crosshair.hidden = false;
    pad.setPointerCapture(event.pointerId);
  });
  pad.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const dx = Math.max(-pad.clientWidth / 3, Math.min(pad.clientWidth / 3, event.clientX - drag.x));
    const aim = Math.max(-1,Math.min(1,(drag.x-event.clientX)/(pad.clientWidth*.48)));
    crosshair.style.left = (53 + aim*35) + '%';
    const dy = Math.min(pad.clientHeight * 0.43, Math.max(0, event.clientY - drag.y));
    powerMeter.style.transform = 'scaleX(' + Math.min(1, Math.max(0, event.clientY - drag.y) / (pad.clientHeight * 0.55)) + ')';
    thumb.style.transform = 'translate(calc(-50% + ' + dx + 'px), ' + dy + 'px)';
  });
  pad.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId) return;
    const pull = event.clientY - drag.y;
    const aim = Math.max(-1, Math.min(1, (drag.x - event.clientX) / (pad.clientWidth * 0.48)));
    resetDrag();
    if (pull >= 8) shoot(aim, Math.min(1, pull / (pad.clientHeight * 0.55)));
  });
  pad.addEventListener('lostpointercapture', event => { if (drag?.id === event.pointerId) resetDrag(); });
  pad.addEventListener('pointercancel', resetDrag);
  shotButton.addEventListener('click', () => shoot(0, 0.8));
  find('[data-restart]').addEventListener('click', restart);
  document.querySelector('#game-preview').addEventListener('close', restart);
  restart();
})();
