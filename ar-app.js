'use strict';
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const menuButton=$('.menu-toggle'), navigation=$('#navigation');
function closeMenu(){navigation.classList.remove('open');menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-label','فتح قائمة التنقل');}
menuButton.addEventListener('click',()=>{const open=navigation.classList.toggle('open');menuButton.setAttribute('aria-expanded',String(open));menuButton.setAttribute('aria-label',open?'إغلاق قائمة التنقل':'فتح قائمة التنقل')});
navigation.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()});
document.addEventListener('click',e=>{if(!e.target.closest('.header'))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&navigation.classList.contains('open')){closeMenu();menuButton.focus()}});
function goTo(id){$(id).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
function wireTabs(selector, callback){const tabs=$$(selector);function select(tab){tabs.forEach(x=>{x.setAttribute('aria-selected',String(x===tab));x.tabIndex=x===tab?0:-1});callback(tab)}tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>select(tab));tab.addEventListener('keydown',e=>{let n;if(e.key==='ArrowLeft')n=(i+1)%tabs.length;if(e.key==='ArrowRight')n=(i-1+tabs.length)%tabs.length;if(e.key==='Home')n=0;if(e.key==='End')n=tabs.length-1;if(n!==undefined){e.preventDefault();select(tabs[n]);tabs[n].focus()}})});return select}
const sceneData={
brand:{title:['امنح قصة علامتك التجارية','بداية ممتعة.'],description:'أجب عن أسئلة المنتج واحصل على قسيمة لتجربته في المتجر.',image:'cocreation.webp'},
corporate:{title:['تحدٍ مشترك،','وبداية مثالية.'],description:'ابدأ بأسئلة جماعية وكافئ الفريق بعد التحدي.',image:'multiplayer.webp'},
expo:{title:['شرارة فضول،','وحوار جديد.'],description:'عرّف الزوّار بالمنتجات عبر مهام في المعرض ثم ادعهم لحجز عرض توضيحي.',image:'cocreation.webp'},
retail:{title:['مفاجأة صغيرة،','ومركز تسوق كامل للاستكشاف.'],description:'قدّم عروضًا محددة الوقت ودلّ المتسوقين على المتاجر المشاركة.',image:'multiplayer.webp'}
};
wireTabs('.scene-tabs [role=tab]',tab=>{const s=sceneData[tab.dataset.scene];$('#scene-panel').setAttribute('aria-labelledby',tab.id);$('#scene-title').replaceChildren(document.createTextNode(s.title[0]),document.createElement('br'),document.createTextNode(s.title[1]));$('#scene-description').textContent=s.description;$('#scene-image').src='assets/'+s.image;$('#scene-image').alt=tab.textContent+' — تصور للتفاعل الرقمي'});
const destinationData={store:['قسيمة لتجربة المنتج في المتجر','افتح القسيمة لمعرفة المتاجر المشاركة وكيفية استخدامها.'],buy:['قسيمة خصم على التذاكر','اتبع الرابط لاختيار موعد وشراء التذاكر.'],reserve:['دعوة لتجربة المنتج','اختر موعدًا لتجربة المنتج أو استشارة الفريق.']};
wireTabs('.destination-tabs [role=tab]',tab=>{const p=$('#destination-panel'), d=destinationData[tab.dataset.destination];p.setAttribute('aria-labelledby',tab.id);$('h3',p).textContent=d[0];$('p',p).textContent=d[1]});
$$('[data-filter]').forEach(button=>button.addEventListener('click',()=>{$$('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===button)));$$('.game-list article').forEach(x=>x.hidden=button.dataset.filter!=='all'&&x.dataset.category!==button.dataset.filter)}));
const journeyDialog=$('#journey-dialog');let journeyStep=0;
const journeyData=[
 {eyebrow:'01 / افتح مكافأتك',title:'مفاجأة صغيرة بانتظارك.',text:'تخيّل إكمال تحدي العلامة التجارية واكتشاف مكافأة لتجربة محدودة.',image:'airdrop-product.webp',detail:['مكافأة إكمال التحدي','مكافأة توضيحية: دعوة لتجربة العلامة التجارية','شرط الاستحقاق: إكمال هذا العرض التفاعلي'],action:'افتح مكافأتي الرقمية'},
 {eyebrow:'02 / استلم قسيمتك',title:'تجربة تستحقها بمشاركتك.',text:'راجع المزايا وشروط الاستخدام قبل الاستلام.',image:'ticket-product.webp',detail:['PLAY PASS | تجربة العلامة التجارية','الميزة: دعوة لحجز تجربة للعلامة التجارية (تصور توضيحي)','للعرض فقط: هذه القسيمة غير قابلة للاسترداد'],action:'استلم القسيمة التجريبية'},
 {eyebrow:'03 / وجهتك التالية',title:'استلمت القسيمة. ما الخطوة التالية؟',text:'في الفعالية الفعلية، يمكن أن يقودك هذا المسار إلى صفحة متجر أو تذاكر أو حجز تختارها.',image:'ticket-product.webp',detail:['الخطوة التالية: حجز تجربة العلامة التجارية','اطّلع على التجربة وشروطها','انتقل إلى تصور لصفحة الحجز. لن يُنشأ حجز حقيقي.'],action:'استكشف تصور الحجز'},
 {eyebrow:'04 / تواصل مع علامتك التجارية',title:'اربط هذه اللحظة بالتجربة التالية.',text:'هذا مثال توضيحي لوجهة الحجز. في المشروع الفعلي يمكننا تخطيط رابط لصفحة الحجز أو وجهة أخرى تختارها.',image:'ticket-product.webp',detail:['لنخطّط لوجهتك التالية','تجارب المتاجر / تذاكر الفعاليات / استشارات العلامة التجارية','تتطلب عمليات الربط والاسترداد ومتطلبات البيانات مراجعة مستقلة للنطاق'],action:'خطّط لمسار قسائمي'}
];
function renderJourney(){const d=journeyData[journeyStep];$('#journey-step').textContent=d.eyebrow;$('#journey-title').textContent=d.title;$('#journey-description').textContent=d.text;$('#journey-image').src='assets/'+d.image;$('#journey-image').alt=journeyStep===0?'تصور لاستلام المكافأة الرقمية':'تصور لمسار قسيمة المكافأة';$('#journey-detail').replaceChildren(...d.detail.map((t,i)=>{const e=document.createElement(i===0?'strong':'p');e.textContent=t;return e}));$('#journey-next').textContent=d.action;}
function openJourney(n){journeyStep=n;renderJourney();journeyDialog.showModal();document.body.classList.add('dialog-open');}
document.addEventListener('click',e=>{const b=e.target.closest('[data-journey]');if(b)openJourney(Number(b.dataset.journey))});
$('.dialog-close').onclick=()=>journeyDialog.close();journeyDialog.addEventListener('close',()=>document.body.classList.remove('dialog-open'));journeyDialog.addEventListener('click',e=>{if(e.target===journeyDialog){const r=journeyDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)journeyDialog.close()}});
$('#journey-reset').onclick=()=>{journeyStep=0;renderJourney()};$('#journey-next').onclick=()=>{if(journeyStep<3){journeyStep++;renderJourney();$('#journey-next').focus({preventScroll:true})}else{journeyDialog.close();document.dispatchEvent(new CustomEvent('proposal-interest',{detail:{module:'tickets',note:'نرغب في ربط إكمال الأنشطة التفاعلية بقسائم المكافآت وحجوزات تجارب العلامة التجارية.'}}));goTo('#contact')}};
$$('[data-interest]').forEach(b=>b.onclick=()=>{document.dispatchEvent(new CustomEvent('proposal-interest',{detail:{note:b.dataset.interest}}));goTo('#contact')});
const navLinks=$$('#navigation a');const navObserver=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){navLinks.forEach(a=>{const active=a.hash==='#'+entry.target.id;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})}}},{rootMargin:'-15% 0px -60% 0px',threshold:0});navLinks.forEach(a=>{const section=$(a.hash);if(section)navObserver.observe(section)});

// Previously shared demo links now open the game gallery.
if (location.hash === '#playground') {
  history.replaceState(history.state, '', '#games');
  document.getElementById('games').scrollIntoView();
}

$$('.language-switch a').forEach(link=>{link.addEventListener('click',()=>{link.href=link.getAttribute('href').split('#')[0]+location.hash})});
