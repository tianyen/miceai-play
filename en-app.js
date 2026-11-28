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
brand:{title:['Give your brand story','a playful beginning.'],description:'Answer a product quiz and claim an in-store trial.',image:'cocreation.webp'},
corporate:{title:['A shared challenge.','The perfect opening.'],description:'Open with a team quiz and reward the group after the challenge.',image:'multiplayer.webp'},
expo:{title:['A spark of curiosity.','A new conversation.'],description:'Guide visitors around the exhibits, then invite them to book a demo.',image:'cocreation.webp'},
retail:{title:['One small surprise.','A whole mall to explore.'],description:'Release timed offers and direct shoppers to participating stores.',image:'multiplayer.webp'}
};
wireTabs('.scene-tabs [role=tab]',tab=>{const s=sceneData[tab.dataset.scene];$('#scene-panel').setAttribute('aria-labelledby',tab.id);$('#scene-title').replaceChildren(document.createTextNode(s.title[0]),document.createElement('br'),document.createTextNode(s.title[1]));$('#scene-description').textContent=s.description;$('#scene-image').src='assets/'+s.image;$('#scene-image').alt=tab.textContent+' digital interaction concept'});
const destinationData={store:['In-store trial pass','Open the pass to find participating stores and redemption details.'],buy:['Event ticket offer','Follow the link to choose a session and buy tickets.'],reserve:['Product trial invitation','Choose a time to try the product or speak with the team.']};
wireTabs('.destination-tabs [role=tab]',tab=>{const p=$('#destination-panel'), d=destinationData[tab.dataset.destination];p.setAttribute('aria-labelledby',tab.id);$('h3',p).textContent=d[0];$('p',p).textContent=d[1]});
$$('[data-filter]').forEach(button=>button.addEventListener('click',()=>{$$('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===button)));$$('.game-list article').forEach(x=>x.hidden=button.dataset.filter!=='all'&&x.dataset.category!==button.dataset.filter)}));
const journeyDialog=$('#journey-dialog');let journeyStep=0;
const journeyData=[
 {eyebrow:'01 / OPEN YOUR DROP',title:'A little surprise awaits.',text:'Imagine finishing a brand challenge and discovering a limited experience reward.',image:'airdrop-product.webp',detail:['Your challenge reward','Demo reward: a brand experience invitation','Eligibility: complete this interactive demo'],action:'Open my digital drop'},
 {eyebrow:'02 / CLAIM YOUR PASS',title:'An experience earned by taking part.',text:'Before you claim, review the benefit and the conditions for using it.',image:'ticket-product.webp',detail:['PLAY PASS | Brand experience','Benefit: an invitation to book a brand experience (concept)','Demo only: this pass cannot be redeemed'],action:'Claim demo pass'},
 {eyebrow:'03 / YOUR NEXT DESTINATION',title:'Pass claimed. Where next?',text:'At a real event, this can lead to your chosen store, ticketing or booking page.',image:'ticket-product.webp',detail:['Next step: book a brand experience','Explore the experience and its conditions','Continue to a booking concept. No real booking is created.'],action:'Explore the booking concept'},
 {eyebrow:'04 / CONNECT TO YOUR BRAND',title:'Connect this moment to the next experience.',text:'This illustrates a booking destination. For a real project, we can plan a link to your booking page or another chosen destination.',image:'ticket-product.webp',detail:['Let’s plan your next destination','Store experiences / Event tickets / Brand consultations','Integrations, redemption and data requirements need a separate scope review'],action:'Plan my pass journey'}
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
