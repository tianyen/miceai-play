(() => {
  'use strict';
  const guide = document.querySelector('#wheel-guide');
  const disc = guide.querySelector('.wheel-disc');
  const prizes = Array.from(disc.children);
  const trigger = guide.querySelector('.wheel-trigger');
  const phoneState = guide.querySelector('.wheel-phone-state');
  const caption = guide.querySelector('.wheel-caption');
  const icon = guide.querySelector('.wheel-ticket-icon');
  const outcome = guide.querySelector('.wheel-outcome');
  const dialog = document.querySelector('#game-preview');
  const pick = guide.querySelector('.wheel-pick select');
  const verdict = guide.querySelector('.wheel-verdict');
  prizes.forEach((prize,index) => pick.add(new Option(prize.querySelector('.wheel-name').textContent,String(index))));
  const colors = ['#f5cb88', '#acdbcb', '#c4b1e6', '#ffaeb6', '#98cde7', '#edb7db'];
  const slice = 360 / prizes.length;
  const stops = prizes.map((prize, index) => {
    const angle = index * slice;
    const radians = angle * Math.PI / 180;
    prize.style.left = (50 + 33 * Math.sin(radians)) + '%';
    prize.style.top = (50 - 33 * Math.cos(radians)) + '%';
    prize.style.setProperty('--wedge-angle', angle + 'deg');
    return colors[index] + ' ' + angle + 'deg ' + (angle + slice) + 'deg';
  });
  disc.style.backgroundImage = 'conic-gradient(from ' + (-slice / 2) + 'deg, ' + stops.join(', ') + ')';

  let restingAngle = 0;
  let animation = null;

  function reset() {
    if (animation) animation.cancel();
    animation = null;
    pick.value = '';
    pick.disabled = false;
    verdict.hidden = true;
    restingAngle = 0;
    disc.style.transform = 'rotate(0deg)';
    guide.dataset.state = 'idle';
    guide.style.removeProperty('--wheel-accent');
    caption.textContent = caption.dataset.labelIdle;
    outcome.textContent = outcome.dataset.wait;
    icon.textContent = '✦';
    phoneState.textContent = phoneState.dataset.idle;
    trigger.textContent = trigger.dataset.start;
    trigger.disabled = false;
  }

  trigger.addEventListener('click', () => {
    if (animation || guide.hidden || !dialog.open) return;
    const guess = pick.value;
    pick.disabled = true;
    verdict.hidden = true;
    const index = Math.floor(Math.random() * prizes.length);
    // Each wedge is centred on a multiple of slice degrees, with the pointer at twelve.
    const target = (360 - index * slice) % 360;
    const travel = 4 * 360 + (target - restingAngle + 360) % 360;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    trigger.disabled = true;
    guide.dataset.state = 'spinning';
    guide.style.removeProperty('--wheel-accent');
    caption.textContent = caption.dataset.labelIdle;
    icon.textContent = '✦';
    outcome.textContent = outcome.dataset.spin;
    phoneState.textContent = phoneState.dataset.busy;

    const turn = disc.animate(reduced ? [{opacity: .8}, {opacity: 1}] : [
      {transform: 'rotate(' + restingAngle + 'deg)'},
      {transform: 'rotate(' + (restingAngle + travel) + 'deg)'}
    ], {duration: reduced ? 120 : 3000, easing: 'cubic-bezier(.13,.65,.12,1)'});
    animation = turn;
    turn.onfinish = () => {
      if (animation !== turn || !dialog.open || guide.hidden) return;
      restingAngle = target;
      disc.style.transform = 'rotate(' + target + 'deg)';
      animation = null;
      guide.dataset.state = 'won';
      guide.style.setProperty('--wheel-accent', colors[index]);
      caption.textContent = caption.dataset.labelWon;
      icon.textContent = prizes[index].querySelector('.wheel-symbol').textContent;
      outcome.textContent = prizes[index].querySelector('.wheel-name').textContent;
      phoneState.textContent = phoneState.dataset.done;
      if (guess !== '') {
        verdict.textContent = Number(guess)===index ? verdict.dataset.match :
          verdict.dataset.other + ' · ' + pick.selectedOptions[0].textContent;
        verdict.hidden = false;
      }
      pick.disabled = false;
      trigger.textContent = trigger.dataset.again;
      trigger.disabled = false;
    };
  });

  dialog.addEventListener('close', reset);
  window.addEventListener('pagehide', reset);
  reset();
})();
