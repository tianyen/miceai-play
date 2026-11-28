(() => {
  'use strict';
  const booth = document.querySelector('#photo-guide');
  const dialog = document.querySelector('#game-preview');
  const phone = booth.querySelector('.booth-phone');
  const video = phone.querySelector('video');
  const looks = [...phone.querySelectorAll('[name="booth-look"]')];
  const label = phone.querySelector('[data-look-label]');
  const shutter = phone.querySelector('.booth-shutter');
  const print = booth.querySelector('.booth-print');
  const idle = booth.querySelector('.booth-idle');
  const wallState = booth.querySelector('[data-wall-state]');
  const camera = booth.querySelector('.booth-camera');
  const note = booth.querySelector('.booth-source-note');
  const message = booth.querySelector('.booth-message');
  const themes = [
    {paper: '#231634', ink: '#fff3fa', accent: '#ff77c8', filter: 'contrast(1.12) saturate(1.35)'},
    {paper: '#f6e6c8', ink: '#503020', accent: '#a9412d', filter: 'sepia(.48) saturate(.84) contrast(1.07)'},
    {paper: '#26234d', ink: '#f6f1ff', accent: '#b0a9ff', filter: 'hue-rotate(-12deg) saturate(.84) contrast(1.12)'}
  ];
  let portraits = null;
  let stream = null;
  let opening = false;
  let cameraVersion = 0;
  let look = 0;
  let serial = 0;

  function announce(text, alreadyOnDisplay = false) {
    message.classList.toggle('booth-announcement', alreadyOnDisplay);
    message.textContent = text;
  }

  function selectLook(index) {
    look = index;
    phone.style.setProperty('--look-position', (index * 50) + '%');
    phone.style.setProperty('--look-accent', themes[index].accent);
    video.style.filter = themes[index].filter;
    label.textContent = looks[index].getAttribute('aria-label');
  }
  looks.forEach((input, index) => input.addEventListener('change', () => selectLook(index)));

  function refreshControls() {
    const live = !!stream && !opening && video.readyState >= 2 && video.videoWidth > 0;
    video.hidden = !live;
    shutter.disabled = !live && !portraits?.naturalWidth;
    camera.setAttribute('aria-pressed', String(live));
    camera.textContent = opening ? camera.dataset.busy : live ? camera.dataset.sample : camera.dataset.start;
    note.textContent = live ? note.dataset.private : note.dataset.sampleNote;
  }

  function stopCamera() {
    cameraVersion++;
    opening = false;
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
    video.srcObject = null;
    refreshControls();
  }

  camera.addEventListener('click', async () => {
    announce('');
    if (opening || stream) { stopCamera(); return; }
    const version = ++cameraVersion;
    opening = true;
    refreshControls();
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        audio: false, video: {facingMode: 'user', width: {ideal: 720}, height: {ideal: 720}}
      });
      if (version !== cameraVersion) { media.getTracks().forEach(track => track.stop()); return; }
      stream = media;
      stream.getVideoTracks()[0].addEventListener('ended', () => {
        if (version === cameraVersion) { stopCamera(); announce(message.dataset.denied); }
      }, {once: true});
      video.srcObject = media;
      await video.play();
      if (version !== cameraVersion) return;
      opening = false;
      refreshControls();
    } catch {
      if (version !== cameraVersion) return;
      stopCamera();
      announce(message.dataset.denied);
    }
  });
  video.addEventListener('loadeddata', refreshControls);

  function drawPortrait(ctx, x, y, size) {
    if (!video.hidden && video.videoWidth && video.videoHeight) {
      const crop = Math.min(video.videoWidth, video.videoHeight);
      ctx.save();
      ctx.translate(x + size, y);
      ctx.scale(-1, 1);
      ctx.filter = themes[look].filter;
      ctx.drawImage(video, (video.videoWidth - crop) / 2, (video.videoHeight - crop) / 2, crop, crop, 0, 0, size, size);
      ctx.restore();
    } else {
      const panelWidth = portraits.naturalWidth / 3;
      ctx.drawImage(portraits, look * panelWidth, 0, panelWidth, portraits.naturalHeight, x, y, size, size);
    }
  }

  function composePhoto(number) {
    // Compose off-screen so the wall always shows a complete, shuttered frame.
    const sheet = document.createElement('canvas');
    sheet.width = print.width;
    sheet.height = print.height;
    const ctx = sheet.getContext('2d');
    const {paper, ink, accent} = themes[look];
    const rtl = document.documentElement.dir === 'rtl';
    const portraitX = rtl ? 24 : 456;
    const typeX = rtl ? 1036 : 44;
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(rtl ? 648 : 0, 0, 432, sheet.height);
    ctx.clip();
    ctx.strokeStyle = accent;
    ctx.globalAlpha = .45;
    ctx.lineWidth = 2;
    for (const radius of [140, 165, 190]) {
      ctx.beginPath();
      ctx.arc(rtl ? 750 : 330, 140, radius, 0, 2 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();
    drawPortrait(ctx, portraitX, 24, 600);
    ctx.textAlign = rtl ? 'right' : 'left';
    ctx.direction = 'ltr';
    ctx.fillStyle = ink;
    ctx.font = 'bold 31px Arial, sans-serif';
    ctx.fillText('miceAI PLAY', typeX, 72);
    ctx.fillStyle = accent;
    ctx.fillRect(rtl ? typeX - 56 : typeX, 370, 56, 5);
    ctx.direction = rtl ? 'rtl' : 'ltr';
    ctx.fillStyle = ink;
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText(label.textContent, typeX, 446, 366);
    ctx.font = '26px ui-monospace, monospace';
    ctx.direction = 'ltr';
    ctx.fillText('#' + String(number).padStart(2, '0'), typeX, 586);
    return sheet;
  }

  const collection = booth.querySelector('.booth-collection b');
  const album = booth.querySelector('.booth-album');
  const saved = new Map();
  const numberFormat = new Intl.NumberFormat(document.documentElement.lang);
  const slots = looks.map((input,index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label',input.getAttribute('aria-label'));
    button.addEventListener('click', () => showCapture(index));
    album.append(button);
    return button;
  });
  function refreshAlbum() {
    collection.textContent = numberFormat.format(saved.size) + ' / ' + numberFormat.format(looks.length);
    slots.forEach((slot,index) => {
      slot.disabled = !saved.has(index);
      if(slot.disabled) {
        slot.textContent = numberFormat.format(index+1);
        slot.setAttribute('aria-pressed','false');
      }
    });
  }
  function showCapture(index) {
    const sheet = saved.get(index);
    if(!sheet) return;
    print.getContext('2d').drawImage(sheet,0,0);
    slots.forEach((slot,i) => slot.setAttribute('aria-pressed',String(i===index)));
    const title=looks[index].getAttribute('aria-label');
    print.setAttribute('aria-label',title + ' · ' + wallState.dataset.posted);
    idle.hidden = true;
    print.hidden = false;
    wallState.textContent = wallState.dataset.posted;
    announce(wallState.dataset.posted + ' · ' + title + ' · ' + collection.textContent,true);
  }
  refreshAlbum();

  shutter.addEventListener('click', () => {
    if (shutter.disabled) return;
    try {
      const sheet = composePhoto(serial + 1);
      const thumb=document.createElement('canvas');
      thumb.width=thumb.height=80;
      const x=document.documentElement.dir==='rtl'?24:456;
      thumb.getContext('2d').drawImage(sheet,x,24,600,600,0,0,80,80);
      const image=new Image();
      image.alt='';
      image.src=thumb.toDataURL('image/png');
      saved.set(look,sheet);
      slots[look].replaceChildren(image);
      serial++;
      refreshAlbum();
      showCapture(look);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        print.animate([{opacity: .5}, {opacity: 1}], {duration: 220});
      }
    } catch {
      announce(message.dataset.shotError);
    }
  });

  function clearBooth() {
    stopCamera();
    serial = 0;
    saved.clear();
    refreshAlbum();
    print.getContext('2d').clearRect(0, 0, print.width, print.height);
    print.hidden = true;
    print.removeAttribute('aria-label');
    idle.hidden = false;
    wallState.textContent = wallState.dataset.idle;
    announce('');
    looks[0].checked = true;
    selectLook(0);
  }

  document.querySelector('[data-game-preview="photo"]').addEventListener('click', () => {
    if (!portraits || (portraits.complete && !portraits.naturalWidth)) {
      portraits = new Image();
      portraits.addEventListener('load', refreshControls, {once: true});
      portraits.addEventListener('error', () => {
        if (dialog.open && !booth.hidden) announce(message.dataset.loadError);
        refreshControls();
      }, {once: true});
      portraits.src = 'assets/photo-booth-looks.webp';
    }
    refreshControls();
  });
  dialog.addEventListener('close', clearBooth);
  window.addEventListener('pagehide', clearBooth);
})();
