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
brand:{title:['讓品牌故事，','有一個好玩的入口。'],description:'答對新品問題，領券到門市試用。',image:'cocreation.webp'},
corporate:{title:['一起投入，','就是最好的開場。'],description:'用團隊問答暖場，完成挑戰後一起領獎。',image:'multiplayer.webp'},
expo:{title:['展區裡的好奇，','有下一段對話。'],description:'用展區任務帶觀眾認識產品，再邀請預約示範。',image:'cocreation.webp'},
retail:{title:['從一份驚喜，','開始探索商場。'],description:'在指定時段發券，讓顧客找到可用優惠的櫃位。',image:'multiplayer.webp'}
};
wireTabs('.scene-tabs [role=tab]',tab=>{const s=sceneData[tab.dataset.scene];$('#scene-panel').setAttribute('aria-labelledby',tab.id);$('#scene-title').replaceChildren(document.createTextNode(s.title[0]),document.createElement('br'),document.createTextNode(s.title[1]));$('#scene-description').textContent=s.description;$('#scene-image').src='assets/'+s.image;$('#scene-image').alt=tab.textContent+'數位互動情境示意'});
const destinationData={store:['門市體驗券','點券查看可使用的門市和兌換方式。'],buy:['購票優惠券','點券前往售票頁，查看場次並購票。'],reserve:['產品試用邀請','點券選時段，預約產品試用或服務諮詢。']};
wireTabs('.destination-tabs [role=tab]',tab=>{const p=$('#destination-panel'), d=destinationData[tab.dataset.destination];p.setAttribute('aria-labelledby',tab.id);$('h3',p).textContent=d[0];$('p',p).textContent=d[1]});
$$('[data-filter]').forEach(button=>button.addEventListener('click',()=>{$$('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===button)));$$('.game-list article').forEach(x=>x.hidden=button.dataset.filter!=='all'&&x.dataset.category!==button.dataset.filter)}));
const journeyDialog=$('#journey-dialog');let journeyStep=0;
const journeyData=[
 {eyebrow:'01 / OPEN YOUR DROP',title:'一份專屬驚喜，等你開啟。',text:'想像剛完成品牌任務，活動入口出現一份限定體驗好禮。',image:'airdrop-product.webp',detail:['品牌任務完成禮','示範內容：品牌體驗資格','領取條件：完成本次互動示範'],action:'開啟數位空投'},
 {eyebrow:'02 / CLAIM YOUR PASS',title:'這份體驗，為你的參與而來。',text:'領取前，先看清楚能獲得什麼，以及使用時需要注意的條件。',image:'ticket-product.webp',detail:['PLAY PASS｜品牌體驗券','內容：品牌體驗預約資格（示意）','使用說明：本券僅供展示，無兌換效力'],action:'領取示範票券'},
 {eyebrow:'03 / YOUR NEXT DESTINATION',title:'已領取示範票券。下一站呢？',text:'在正式活動中，這裡可以連到品牌指定的門市、購票或預約入口。',image:'ticket-product.webp',detail:['下一步：預約品牌體驗','查看服務內容與適用條件','此處將前往預約情境說明，不建立真實預約'],action:'查看預約情境'},
 {eyebrow:'04 / CONNECT TO YOUR BRAND',title:'把活動的相遇，接到下一次體驗。',text:'這是預約入口的情境示範。正式合作時，可依需求規劃連結品牌的預約頁或其他指定入口。',image:'ticket-product.webp',detail:['一起規劃你的下一站','門市體驗 / 活動購票 / 品牌洽談','串接方式、票券核銷及資料需求需另行確認'],action:'討論我的票券導流'}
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
