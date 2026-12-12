'use strict';
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const menuButton=$('.menu-toggle'), navigation=$('#navigation');
function closeMenu(){navigation.classList.remove('open');menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-label','開啟導覽選單');}
menuButton.addEventListener('click',()=>{const open=navigation.classList.toggle('open');menuButton.setAttribute('aria-expanded',String(open));menuButton.setAttribute('aria-label',open?'關閉導覽選單':'開啟導覽選單')});
navigation.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()});
document.addEventListener('click',e=>{if(!e.target.closest('.header'))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&navigation.classList.contains('open')){closeMenu();menuButton.focus()}});
function goTo(id){$(id).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
function wireTabs(selector, callback){const tabs=$$(selector);function select(tab){tabs.forEach(x=>{x.setAttribute('aria-selected',String(x===tab));x.tabIndex=x===tab?0:-1});callback(tab)}tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>select(tab));tab.addEventListener('keydown',e=>{let n;if(e.key==='ArrowRight')n=(i+1)%tabs.length;if(e.key==='ArrowLeft')n=(i-1+tabs.length)%tabs.length;if(e.key==='Home')n=0;if(e.key==='End')n=tabs.length-1;if(n!==undefined){e.preventDefault();select(tabs[n]);tabs[n].focus()}})});return select}
const sceneData={
brand:{title:'從品牌問答到櫃位試飲',description:'設計一道關於口味的問答，答完就能領試飲券。券上標明兌換櫃位，讓品牌人員接著介紹同款商品。',image:'cocreation.webp'},
corporate:{title:'把經銷商的興趣接到業務洽談',description:'在經銷商大會用團隊問答介紹新品系列。散場前讓夥伴選擇想代理的品項，預約和業務一對一洽談。',image:'multiplayer.webp'},
expo:{title:'讓展位訪客預約產品示範',description:'讓買家在展位挑戰中選出最想解決的問題。完成後，用體驗券把他帶到對應產品的示範預約頁。',image:'cocreation.webp'},
retail:{title:'從中庭遊戲帶客進店',description:'在中庭玩轉盤，抽到哪家店的優惠，就看得到樓層與使用條件。讓中庭的人潮有理由走進參與店家。',image:'multiplayer.webp'}
};
wireTabs('.scene-tabs [role=tab]',tab=>{const s=sceneData[tab.dataset.scene];$('#scene-panel').setAttribute('aria-labelledby',tab.id);$('#scene-title').textContent=s.title;$('#scene-description').textContent=s.description;$('#scene-image').src='assets/'+s.image;$('#scene-image').alt=tab.textContent+'數位互動情境示意'});
$('#scene-proposal').addEventListener('click', () => {
  const scenario = $('.scene-tabs [aria-selected="true"]').textContent;
  const outcome = $('#scene-title').textContent;
  document.dispatchEvent(new CustomEvent('proposal-interest', {detail: {note: scenario + ' — ' + outcome}}));
});
const destinationData={store:['門市體驗券','把適用櫃位和兌換方式放在券上，讓店員接得住從活動來的客人。'],buy:['購票優惠券','從優惠券直接開啟指定場次的售票頁，讓想參加的人選票結帳。'],reserve:['產品試用邀請','把有興趣的買家帶到預約頁，讓他選擇試用或洽談時段，交給業務接手。']};
wireTabs('.destination-tabs [role=tab]',tab=>{const p=$('#destination-panel'), d=destinationData[tab.dataset.destination];p.setAttribute('aria-labelledby',tab.id);$('h3',p).textContent=d[0];$('p',p).textContent=d[1]});
$$('[data-filter]').forEach(button=>button.addEventListener('click',()=>{$$('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===button)));$$('.game-list article').forEach(x=>x.hidden=button.dataset.filter!=='all'&&x.dataset.category!==button.dataset.filter)}));
const journeyDialog=$('#journey-dialog');let journeyStep=0;
const journeyData=[
 {eyebrow:'01 / OPEN YOUR DROP',title:'完成品牌問答，解鎖試用券',text:'假設你剛在展位答完產品問題。現在打開手機上的空投，看看這款產品可以怎麼試用。',image:'airdrop-product.webp',detail:['品牌任務完成禮','示範內容：品牌體驗資格','領取條件：完成本次互動示範'],action:'開啟數位空投'},
 {eyebrow:'02 / CLAIM YOUR PASS',title:'領取產品試用券',text:'這張券提供一次產品試用的預約資格。先看使用條件，再把券領到手機。',image:'ticket-product.webp',detail:['PLAY PASS｜品牌體驗券','內容：品牌體驗預約資格（示意）','使用說明：本券僅供展示，無兌換效力'],action:'領取示範票券'},
 {eyebrow:'03 / YOUR NEXT DESTINATION',title:'從券面進入預約頁',text:'本例把試用券接到預約入口。玩家從同一張券就能找到下一步。',image:'ticket-product.webp',detail:['下一步：預約品牌體驗','查看服務內容與適用條件','此處將前往預約情境說明，不建立真實預約'],action:'查看預約情境'},
 {eyebrow:'04 / CONNECT TO YOUR BRAND',title:'把試用預約交給品牌團隊',text:'正式活動可連到品牌的預約系統，由團隊確認時段並接待顧客。若要評估成效，規劃時就約定如何對照票券與完成預約的紀錄。',image:'ticket-product.webp',detail:['規劃你的票券去向','門市體驗 / 活動購票 / 品牌洽談','串接方式、票券核銷及資料需求需另行確認'],action:'討論我的票券導流'}
];
function renderJourney(){const d=journeyData[journeyStep];$('#journey-step').textContent=d.eyebrow;$('#journey-title').textContent=d.title;$('#journey-description').textContent=d.text;$('#journey-image').src='assets/'+d.image;$('#journey-image').alt=journeyStep===0?'數位空投領取產品示意':'數位票券導流產品示意';$('#journey-detail').replaceChildren(...d.detail.map((t,i)=>{const e=document.createElement(i===0?'strong':'p');e.textContent=t;return e}));$('#journey-next').textContent=d.action;}
function openJourney(n){journeyStep=n;renderJourney();journeyDialog.showModal();document.body.classList.add('dialog-open');}
document.addEventListener('click',e=>{const b=e.target.closest('[data-journey]');if(b)openJourney(Number(b.dataset.journey))});
$('.dialog-close').onclick=()=>journeyDialog.close();journeyDialog.addEventListener('close',()=>document.body.classList.remove('dialog-open'));journeyDialog.addEventListener('click',e=>{if(e.target===journeyDialog){const r=journeyDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)journeyDialog.close()}});
$('#journey-reset').onclick=()=>{journeyStep=0;renderJourney()};$('#journey-next').onclick=()=>{if(journeyStep<3){journeyStep++;renderJourney();$('#journey-next').focus({preventScroll:true})}else{journeyDialog.close();document.dispatchEvent(new CustomEvent('proposal-interest',{detail:{module:'tickets',note:'希望規劃互動完成後領券，並導向品牌體驗預約。'}}));goTo('#contact')}};
$$('[data-interest]').forEach(b=>b.onclick=()=>{document.dispatchEvent(new CustomEvent('proposal-interest',{detail:{note:b.dataset.interest}}));goTo('#contact')});
const navLinks=$$('#navigation a');const navObserver=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){navLinks.forEach(a=>{const active=a.hash==='#'+entry.target.id;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})}}},{rootMargin:'-15% 0px -60% 0px',threshold:0});navLinks.forEach(a=>{const section=$(a.hash);if(section)navObserver.observe(section)});

// Previously shared demo links now open the game gallery.
if (location.hash === '#playground') {
  history.replaceState(history.state, '', '#games');
  document.getElementById('games').scrollIntoView();
}

$$('.language-switch a').forEach(link=>{link.addEventListener('click',()=>{link.href=link.getAttribute('href').split('#')[0]+location.hash})});

// A map label opens the same measurement detail as its numbered summary.
for (const label of $$('.station-label')) {
  label.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const detail = document.getElementById(label.hash.slice(1));
    if (!detail) return;
    event.preventDefault();
    detail.open = true;
    detail.querySelector('summary').focus({preventScroll: true});
    detail.scrollIntoView({block: 'nearest', inline: 'nearest'});
  });
}
