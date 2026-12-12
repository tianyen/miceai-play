'use strict';
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const menuButton=$('.menu-toggle'), navigation=$('#navigation');
function closeMenu(){navigation.classList.remove('open');menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-label','Open navigation');}
menuButton.addEventListener('click',()=>{const open=navigation.classList.toggle('open');menuButton.setAttribute('aria-expanded',String(open));menuButton.setAttribute('aria-label',open?'Close navigation':'Open navigation')});
navigation.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()});
document.addEventListener('click',e=>{if(!e.target.closest('.header'))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&navigation.classList.contains('open')){closeMenu();menuButton.focus()}});
function goTo(id){$(id).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
function wireTabs(selector, callback){const tabs=$$(selector);function select(tab){tabs.forEach(x=>{x.setAttribute('aria-selected',String(x===tab));x.tabIndex=x===tab?0:-1});callback(tab)}tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>select(tab));tab.addEventListener('keydown',e=>{let n;if(e.key==='ArrowRight')n=(i+1)%tabs.length;if(e.key==='ArrowLeft')n=(i-1+tabs.length)%tabs.length;if(e.key==='Home')n=0;if(e.key==='End')n=tabs.length-1;if(n!==undefined){e.preventDefault();select(tabs[n]);tabs[n].focus()}})});return select}
const sceneData={
brand:{title:'From a brand quiz to a product tasting',description:'Ask visitors about their taste preferences, then offer a tasting voucher. Print the counter location on it so staff can introduce the product they just sampled.',image:'cocreation.webp'},
corporate:{title:'Turn distributor interest into sales meetings',description:'Introduce a new range through a team quiz at a distributor meeting. Before partners leave, invite them to pick a product line and book a sales meeting.',image:'multiplayer.webp'},
expo:{title:'Help booth visitors book a product demo',description:'Let buyers choose the problem they want to solve in a booth challenge. Follow up with a pass to book a demo of the relevant product.',image:'cocreation.webp'},
retail:{title:'Bring players from the atrium into stores',description:'Run a prize wheel in the atrium. Each store offer includes the floor and terms of use, giving shoppers a reason to visit that retailer.',image:'multiplayer.webp'}
};
wireTabs('.scene-tabs [role=tab]',tab=>{const s=sceneData[tab.dataset.scene];$('#scene-panel').setAttribute('aria-labelledby',tab.id);$('#scene-title').textContent=s.title;$('#scene-description').textContent=s.description;$('#scene-image').src='assets/'+s.image;$('#scene-image').alt=tab.textContent+' digital interaction concept'});
$('#scene-proposal').addEventListener('click', () => {
  const scenario = $('.scene-tabs [aria-selected="true"]').textContent;
  const outcome = $('#scene-title').textContent;
  document.dispatchEvent(new CustomEvent('proposal-interest', {detail: {note: scenario + ' — ' + outcome}}));
});
const destinationData={store:['In-store trial pass','Show the participating counter and redemption instructions so store staff can welcome visitors from the event.'],buy:['Event ticket offer','Link the offer to the ticket page for a specific session so visitors can choose their tickets and pay.'],reserve:['Product trial invitation','Take interested buyers to a booking page where they can choose a trial or a meeting with your sales team.']};
wireTabs('.destination-tabs [role=tab]',tab=>{const p=$('#destination-panel'), d=destinationData[tab.dataset.destination];p.setAttribute('aria-labelledby',tab.id);$('h3',p).textContent=d[0];$('p',p).textContent=d[1]});
$$('[data-filter]').forEach(button=>button.addEventListener('click',()=>{$$('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===button)));$$('.game-list article').forEach(x=>x.hidden=button.dataset.filter!=='all'&&x.dataset.category!==button.dataset.filter)}));
const journeyDialog=$('#journey-dialog');let journeyStep=0;
const journeyData=[
 {eyebrow:'01 / OPEN YOUR DROP',title:'Finish the brand quiz to unlock a trial pass',text:'Imagine you have just answered a product question at the booth. Open the drop on your phone to see how to try the product.',image:'airdrop-product.webp',detail:['Your challenge reward','Demo reward: a brand experience invitation','Eligibility: complete this interactive demo'],action:'Open my digital drop'},
 {eyebrow:'02 / CLAIM YOUR PASS',title:'Claim your product trial pass',text:'This pass lets you book a product trial. Check its terms, then claim it on your phone.',image:'ticket-product.webp',detail:['PLAY PASS | Brand experience','Benefit: an invitation to book a brand experience (concept)','Demo only: this pass cannot be redeemed'],action:'Claim demo pass'},
 {eyebrow:'03 / YOUR NEXT DESTINATION',title:'Open the booking page from your pass',text:'In this example the trial pass links to a booking page, so players can find the next step on the pass itself.',image:'ticket-product.webp',detail:['Next step: book a brand experience','Explore the experience and its conditions','Continue to a booking concept. No real booking is created.'],action:'Explore the booking concept'},
 {eyebrow:'04 / CONNECT TO YOUR BRAND',title:'Hand the trial booking to your team',text:'At a live event, your booking system can pass the chosen time to the team hosting the trial. Agree in advance on how to match vouchers to confirmed bookings.',image:'ticket-product.webp',detail:['Choose where your vouchers lead','Store experiences / Event tickets / Brand consultations','Integrations, redemption and data requirements need a separate scope review'],action:'Plan my pass journey'}
];
function renderJourney(){const d=journeyData[journeyStep];$('#journey-step').textContent=d.eyebrow;$('#journey-title').textContent=d.title;$('#journey-description').textContent=d.text;$('#journey-image').src='assets/'+d.image;$('#journey-image').alt=journeyStep===0?'Digital drop claim concept':'Reward pass journey concept';$('#journey-detail').replaceChildren(...d.detail.map((t,i)=>{const e=document.createElement(i===0?'strong':'p');e.textContent=t;return e}));$('#journey-next').textContent=d.action;}
function openJourney(n){journeyStep=n;renderJourney();journeyDialog.showModal();document.body.classList.add('dialog-open');}
document.addEventListener('click',e=>{const b=e.target.closest('[data-journey]');if(b)openJourney(Number(b.dataset.journey))});
$('.dialog-close').onclick=()=>journeyDialog.close();journeyDialog.addEventListener('close',()=>document.body.classList.remove('dialog-open'));journeyDialog.addEventListener('click',e=>{if(e.target===journeyDialog){const r=journeyDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)journeyDialog.close()}});
$('#journey-reset').onclick=()=>{journeyStep=0;renderJourney()};$('#journey-next').onclick=()=>{if(journeyStep<3){journeyStep++;renderJourney();$('#journey-next').focus({preventScroll:true})}else{journeyDialog.close();document.dispatchEvent(new CustomEvent('proposal-interest',{detail:{module:'tickets',note:'We would like to connect completed interactions to reward passes and brand experience bookings.'}}));goTo('#contact')}};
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
