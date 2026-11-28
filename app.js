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
const questions=[{q:'要讓觀眾認識新品，哪個互動起點更合適？',options:['把產品亮點變成小挑戰','一次呈現所有產品規格','只展示活動倒數時間'],answer:0,note:'從簡單、有意義的參與開始，讓品牌訊息自然進入體驗。'},{q:'什麼時機適合安排一份數位好禮？',options:['觀眾還不知道活動內容時','完成品牌任務後','把領取條件全部隱藏時'],answer:1,note:'讓獎勵回應剛完成的行動，參與流程會更有連貫性。'},{q:'一張體驗券，應該清楚告訴觀眾什麼？',options:['只有漂亮的圖片','盡可能多的技術名稱','能獲得什麼，以及下一步去哪裡'],answer:2,note:'清楚的內容、條件與入口，讓領券之後的行動更容易。'}];
let quizStep=0,quizScore=0,quizPicked=null,activeDemo='quiz',votePicked=null,wallWords=['一起創造驚喜','每個人都是主角','讓好奇心帶路'];
const demoPanel=$('#demo-panel');
function renderQuiz(){
 if(quizStep===questions.length){demoPanel.innerHTML=`<div class="demo-result"><p class="demo-meta">CHALLENGE COMPLETE</p><h3>挑戰完成！</h3><div class="demo-score">${quizScore} / 3</div><p>接下來，看看如何把完成任務接上獎勵與票券。</p><button class="button" data-journey="0">開啟我的示範好禮 <span aria-hidden="true">↗</span></button><button class="plain-button" id="quiz-reset">再玩一次</button></div>`;$('#quiz-reset').onclick=()=>{quizStep=0;quizScore=0;quizPicked=null;renderQuiz()};return;}
 const q=questions[quizStep];demoPanel.innerHTML=`<div class="demo-meta"><span>品牌知識挑戰</span><span>第 ${quizStep+1} / 3 題</span></div><h3>${q.q}</h3><div class="answers"></div><div class="demo-feedback" role="status"></div>`;
 q.options.forEach((t,i)=>{const b=document.createElement('button');b.className='answer';b.innerHTML=`<span>${String.fromCharCode(65+i)}</span>`;b.append(document.createTextNode(t));b.disabled=quizPicked!==null;if(quizPicked!==null&&i===q.answer)b.classList.add('correct');if(quizPicked===i&&i!==q.answer)b.classList.add('wrong');b.onclick=()=>{quizPicked=i;if(i===q.answer)quizScore++;renderQuiz()};$('.answers',demoPanel).append(b)});
 if(quizPicked!==null){const feedback=$('.demo-feedback',demoPanel);const p=document.createElement('p');p.textContent=(quizPicked===q.answer?'答對了！':'再想一步。')+q.note;const next=document.createElement('button');next.className='text-link';next.textContent=quizStep===2?'查看結果 ↗':'下一題 ↗';next.onclick=()=>{quizStep++;quizPicked=null;renderQuiz();demoPanel.focus({preventScroll:true})};feedback.append(p,next)}
}
function renderVote(){const options=['品牌互動遊戲','限時數位好禮','體驗票券'],base=[18,24,12];demoPanel.innerHTML='<div class="demo-meta"><span>現場靈感投票</span><span>單選示範</span></div><h3>一場活動，你最期待哪種驚喜？</h3><div class="vote-options"></div><p class="demo-note" role="status"></p>';
 options.forEach((t,i)=>{const b=document.createElement('button');b.className='vote-option'+(votePicked===i?' selected':'');b.disabled=votePicked!==null;b.textContent=t;if(votePicked!==null){const n=base[i]+(votePicked===i?1:0),percent=document.createElement('b'),progress=document.createElement('progress');percent.textContent=Math.round(n/55*100)+'%';progress.max=55;progress.value=n;progress.setAttribute('aria-label',t);b.append(percent,progress)}b.onclick=()=>{votePicked=i;renderVote()};$('.vote-options',demoPanel).append(b)});
 $('.demo-note',demoPanel).textContent=votePicked===null?'選一個答案。其他票數使用模擬資料，不會連線到正式活動。':'已加入你的選擇。其他票數為模擬資料。';if(votePicked!==null){const reset=document.createElement('button');reset.className='plain-button';reset.textContent='重新投票';reset.onclick=()=>{votePicked=null;renderVote()};demoPanel.append(reset)}
}
function renderWall(){demoPanel.innerHTML='<div class="demo-meta"><span>創意留言牆</span><span>CO-CREATE</span></div><h3>用一句話，想像你的理想活動。</h3><div class="word-wall" aria-label="展示留言"></div><form class="wall-form"><input aria-label="你的創意留言" maxlength="24" placeholder="寫下你的靈感（24 字內）" required><button type="submit">加入</button></form><p class="demo-note" role="status">留言只在本次展示中呈現，不會上傳。</p>';
 function paint(){const wall=$('.word-wall',demoPanel);wall.replaceChildren(...wallWords.map(t=>{const p=document.createElement('p');p.textContent=t;return p}))}paint();$('.wall-form',demoPanel).onsubmit=e=>{e.preventDefault();const input=$('input',e.currentTarget),t=input.value.trim();if(!t){$('.demo-note',demoPanel).textContent='請輸入一句想法，再加入展示牆。';return}wallWords.push(t);wallWords=wallWords.slice(-6);paint();input.value='';$('.demo-note',demoPanel).textContent='你的想法已加入展示牆。';input.focus()};
}
function renderDemo(){demoPanel.setAttribute('aria-labelledby','demo-'+activeDemo);({quiz:renderQuiz,vote:renderVote,wall:renderWall})[activeDemo]()}
const selectDemo=wireTabs('.demo-tabs [role=tab]',tab=>{activeDemo=tab.dataset.demoTab;renderDemo()});renderDemo();
$$('[data-demo]').forEach(b=>b.onclick=()=>{selectDemo($('#demo-'+b.dataset.demo));goTo('#playground')});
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

$$('.language-switch a').forEach(link=>{link.addEventListener('click',()=>{link.href=link.getAttribute('href').split('#')[0]+location.hash})});
