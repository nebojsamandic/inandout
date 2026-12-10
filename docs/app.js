import { isPagesPreview, currentRoute, routeUrl, assetUrl, contentUrl, adaptMarkup } from './site-runtime.js?v=1.2.0';
export let content = null;
export let csrf = '';
export function setCsrf(value) { csrf = value; }
export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const icon = (name, cls = '') => {
  const paths = {
    home:'<path d="m3 10 9-7 9 7M5 9v12h14V9M9 21v-8h6v8"/>',
    kitchen:'<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 10h18M10 10v10M7 14v2m7-2v2M6 7h2m8 0h2"/>',
    bath:'<path d="M3 12h18v3a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5v-3ZM5 12V5a2 2 0 0 1 4 0v1M6 20v2m12-2v2"/>',
    sofa:'<path d="M5 11V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4M5 17v3m14-3v3M3 11h3v4h12v-4h3v7H3z"/>',
    tile:'<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
    leaf:'<path d="M20 3C9 2 2 8 5 15s17 5 15-12ZM4 21 17 7M9 16v-5m5 0h4"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    paint:'<rect x="3" y="3" width="15" height="6" rx="1"/><path d="M18 6h3v6h-9v4m-2 0h4v6h-4z"/>',
    wrench:'<path d="m14 7 3 3 4-4a7 7 0 0 1-9 9l-7 7-3-3 7-7A7 7 0 0 1 18 3z"/>',
    hammer:'<path d="m14 4 6 6-3 3-6-6M11 7 3 19l3 2 8-10M14 4l3-2 5 5-2 3"/>',
    building:'<rect x="4" y="3" width="16" height="18"/><path d="M9 21v-5h6v5M8 7h2m4 0h2M8 11h2m4 0h2"/>',
    droplet:'<path d="M12 2S4 11 4 15a8 8 0 0 0 16 0c0-4-8-13-8-13Z"/>',
    bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>',
    layers:'<path d="m2 8 10-6 10 6-10 6zM2 13l10 6 10-6M2 18l10 6 10-6"/>',
    door:'<path d="M4 21h16M6 21V3h12v18M14 12h1"/>',
    roof:'<path d="m2 12 10-9 10 9M5 10v11h14V10M8 7V3h3"/>',
    brick:'<path d="M3 5h18v15H3zM3 10h18M3 15h18M9 5v5m6 0v5M9 15v5"/>',
    ruler:'<path d="m3 16 13-13 5 5L8 21zM7 12l2 2m2-6 2 2m2-6 2 2"/>',
    fan:'<circle cx="12" cy="12" r="2"/><path d="M12 10c-8-10 8-10 3 1M14 13c12-1 4 12-2 2M10 13c-4 11-11-3 0-2"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',check:'<path d="m5 12 4 4L19 6"/>',
    search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
    photo:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1"/><path d="m3 17 6-6 4 4 3-3 5 5"/>',
    folder:'<path d="M3 7V4h7l2 3h9v14H3z"/>',edit:'<path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14z"/>',
    trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
    mail:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 5 10 8L22 5"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4M12 14v3"/>',
    settings:'<path d="M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6M9 15v6"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',pin:'<path d="M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  };
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.home}</svg>`;
};
export async function api(url, options = {}) {
  if(isPagesPreview){
    if(url!=='/api/content' || (options.method && options.method!=='GET'))throw new Error('This shared preview does not send requests or provide a live admin session.');
    const response=await fetch(contentUrl,{credentials:'omit',cache:'no-cache'});
    if(!response.ok)throw new Error('The preview content could not be loaded. Please reload the page.');
    const snapshot=await response.json();
    if(!Array.isArray(snapshot.categories) || !Array.isArray(snapshot.posts) || !snapshot.settings)throw new Error('The preview content is incomplete. Please try again later.');
    return {categories:snapshot.categories,posts:snapshot.posts.filter(post=>post.status==='published'),settings:snapshot.settings,preview:true};
  }
  const response = await fetch(url, { credentials:'same-origin', ...options, headers: { ...(options.body ? {'Content-Type':'application/json'} : {}), ...(csrf ? {'X-CSRF-Token':csrf} : {}), ...options.headers }, ...(options.body && typeof options.body !== 'string' ? {body:JSON.stringify(options.body)} : {}) });
  const result = await response.json();
  if (!response.ok) { const error = new Error(result.error || 'Please try again.'); error.status = response.status; throw error; }
  return result;
}
export async function refreshContent() { content = await api('/api/content'); return content; }
let toastTimer;
export function toast(message) { const el=document.querySelector('#toast'); el.textContent=message; el.classList.add('visible'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove('visible'),4500); }
export function confirmAction(title, description, label = 'Delete') {
  return new Promise(resolve => {
    const dialog=document.querySelector('#confirm-dialog');
    dialog.innerHTML=`<form method="dialog"><span class="eyebrow">Please confirm</span><h2>${esc(title)}</h2><p>${esc(description)}</p><div class="button-row"><button class="button button-secondary" value="cancel" autofocus>Cancel</button><button class="button button-danger" value="yes">${esc(label)}</button></div></form>`;
    dialog.returnValue=''; dialog.oncancel=()=>{dialog.returnValue='cancel';}; dialog.onclose=()=>resolve(dialog.returnValue === 'yes'); dialog.showModal();
  });
}
export let navigationGuard = null;
let historyIndex=Number(history.state?.inoutIndex || 0), currentUrl=currentRoute(), revertingHistory=false;
let pendingNavigation=null, navigating=false, navigationSequence=0, activeTransition=null;
const scrollPositions=new Map();
let lastHistorySignature='';
const reducedMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
history.replaceState({...history.state,inoutIndex:historyIndex},'',location.href);
history.scrollRestoration='manual';
export function setNavigationGuard(fn) { navigationGuard=fn; }
export function navigate(url, options={}) {
  const target=new URL(url,location.href);
  if(target.origin!==location.origin)return Promise.resolve(false);
  return queueNavigation({kind:'link',url:currentRoute(target),options});
}
function queueNavigation(intent) {
  return new Promise(resolve=>{
    // Keep the latest click while a route or a discard dialog is settling.
    if(pendingNavigation)pendingNavigation.resolve(false);
    pendingNavigation={...intent,id:++navigationSequence,resolve};
    activeTransition?.skipTransition();
    void drainNavigation();
  });
}
function restoreCurrentHistory() {
  const liveIndex=history.state?.inoutIndex;
  if(currentRoute()===currentUrl && liveIndex===historyIndex)return;
  if(typeof liveIndex==='number' && liveIndex!==historyIndex){revertingHistory=true;history.go(historyIndex-liveIndex);}
  else history.pushState({inoutIndex:historyIndex},'',routeUrl(currentUrl));
}
async function drainNavigation() {
  if(navigating || revertingHistory)return;
  navigating=true;
  try {
    while(pendingNavigation && !revertingHistory){
      const intent=pendingNavigation;pendingNavigation=null;
      try {
        const sameLocation=intent.kind==='link' && intent.url===currentUrl && currentRoute()===currentUrl;
        if(sameLocation && !intent.options.refresh && !/^\/admin(?:[/?]|$)/.test(intent.url)){intent.resolve(true);continue;}
        if(sameLocation)intent.options={...intent.options,replace:true};
        const guard=navigationGuard;
        if(guard && !await guard()){
          if(pendingNavigation)pendingNavigation.resolve(false);
          pendingNavigation=null;restoreCurrentHistory();intent.resolve(false);continue;
        }
        if(guard && navigationGuard===guard)navigationGuard=null;
        if(intent.id!==navigationSequence){intent.resolve(false);continue;}
        const previousUrl=new URL(currentUrl,location.origin),nextUrl=new URL(intent.url,location.origin);
        const position={left:window.scrollX,top:window.scrollY};
        scrollPositions.set(historyIndex,position);
        const samePage=previousUrl.pathname===nextUrl.pathname;
        const targetPosition=intent.kind==='pop'?(scrollPositions.get(intent.index)||{left:0,top:0}):intent.options.keepScroll?position:{left:0,top:0};
        const partial=samePage && /^\/services\/[^/]+\/?$/.test(nextUrl.pathname);
        const changed=await transitionRoute(intent,targetPosition,partial);
        intent.resolve(changed);
      }catch(error){toast(error.message || 'This page could not be opened. Please try again.');intent.resolve(false);}
    }
  }finally{navigating=false;if(pendingNavigation && !revertingHistory)void drainNavigation();}
}
async function transitionRoute(intent,position,partial) {
  const root=document.documentElement,app=document.querySelector('#app');
  const selector=partial?'.related-work':'#main';
  const outgoing=document.querySelector(selector);
  const isCurrent=()=>intent.id===navigationSequence;
  let incoming=null,changed=false;
  const commit=async()=>{
    if(!isCurrent())return;
    if(intent.kind==='link'){
      // A superseded Back/Forward may already have moved the browser history.
      const liveIndex=history.state?.inoutIndex;
      if(typeof liveIndex==='number')historyIndex=liveIndex;
      if(intent.options.replace)history.replaceState({inoutIndex:historyIndex},'',routeUrl(intent.url));
      else history.pushState({inoutIndex:++historyIndex},'',routeUrl(intent.url));
    }else if(typeof intent.index==='number')historyIndex=intent.index;
    currentUrl=intent.url;lastHistorySignature='';
    await render({url:intent.url,isCurrent});
    if(!isCurrent())return;
    incoming=document.querySelector(selector);
    // Set the destination position inside the visual swap, never after it.
    window.scrollTo({...position,behavior:'instant'});
    if(partial){
      const task=new URL(intent.url,location.origin).searchParams.get('task')||'';
      document.querySelector(`[data-task="${CSS.escape(task)}"]`)?.focus({preventScroll:true});
    }else{
      const main=document.querySelector('#main');
      if(main){main.setAttribute('tabindex','-1');main.focus({preventScroll:true});}
    }
    changed=true;
  };
  if(!outgoing || reducedMotion()){await commit();return changed;}
  root.dataset.routeMotion=partial?'filter':'page';app.setAttribute('aria-busy','true');
  try {
    // A short dissolve works at the top of a page. For a long scroll reset,
    // stage the reset while the content is transparent, keeping the header still.
    if(document.startViewTransition && (partial || window.scrollY<2)){
      outgoing.style.viewTransitionName='route-content';
      activeTransition=document.startViewTransition(async()=>{
        await commit();
        if(incoming)incoming.style.viewTransitionName='route-content';
      });
      activeTransition.ready.catch(()=>{});
      await activeTransition.updateCallbackDone;
      await activeTransition.finished.catch(()=>{});
    }else if(outgoing.animate){
      const fadeOut=outgoing.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:partial?'translateY(0)':'translateY(-4px)'}],{duration:partial?65:85,easing:'ease-out',fill:'forwards'});
      try{await fadeOut.finished;await commit();}finally{fadeOut.cancel();}
      if(changed && incoming && isCurrent()){
        const fadeIn=incoming.animate([{opacity:0,transform:partial?'translateY(0)':'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:partial?135:165,easing:'cubic-bezier(.2,.7,.2,1)',fill:'both'});
        try{await fadeIn.finished;}finally{fadeIn.cancel();}
      }
    }else await commit();
  }finally{
    outgoing.style.removeProperty('view-transition-name');incoming?.style.removeProperty('view-transition-name');
    activeTransition=null;delete root.dataset.routeMotion;app.removeAttribute('aria-busy');
  }
  return changed;
}
const cover = p => p.gallery.find(g=>g.id===p.coverId) || p.gallery[0];
const catName = id => content.categories.find(c=>c.id===id)?.shortTitle || '';
const paragraphs = text => esc(text).split(/\n\s*\n/).filter(Boolean).map(p=>`<p>${p.replace(/\n/g,'<br>')}</p>`).join('');
export function setTitle(title) { document.title = `${title ? title+' — ' : ''}In & Out | Services and Solutions`; }
function header(active='') {
  return `<header class="site-header"><div class="header-inner"><a href="/" data-link class="brand" aria-label="In and Out home"><img src="/assets/logo-horizontal.png" alt="In & Out Services and Solutions" width="260" height="88"></a><nav id="main-nav" class="main-nav" aria-label="Main navigation">${[['services','/services','Services'],['work','/work','Our work'],['blog','/blog','Journal'],['about','/about','About us']].map(([id,href,label])=>`<a href="${href}" data-link ${active===id?'aria-current="page"':''}>${label}</a>`).join('')}</nav><a class="button header-cta" data-link href="/request" aria-label="Start your project"><span class="cta-full">Start your project</span><span class="cta-short">Let’s talk</span></a><button class="menu-toggle icon-button" aria-label="Open menu" aria-controls="main-nav" aria-expanded="false">${icon('menu')}</button></div></header>`;
}
function footer() {
  const s=content.settings;
  return `<footer class="site-footer"><div class="container footer-main"><div class="footer-brand"><a href="/" data-link><img src="/assets/logo-horizontal.png" alt="In & Out Services and Solutions" width="250" height="84"></a><p>Good spaces. Better living.<br>Inside and out.</p></div><div><h3>Explore</h3><a href="/services" data-link>Our services</a><a href="/work" data-link>Our work</a><a href="/blog" data-link>Project journal</a><a href="/about" data-link>About us</a></div><div><h3>Make it happen</h3><a href="/request" data-link>Request an estimate</a>${content.categories.filter(c=>['kitchen','bathroom','decks-outdoor'].includes(c.id)).map(c=>`<a href="/services/${esc(c.id)}" data-link>${esc(c.shortTitle)}</a>`).join('')}</div><div><h3>Let's talk about your space.</h3><p>Big ideas or a small to-do list.<br>We’d love to hear what’s next.</p>${s.phone?`<a href="tel:${esc(s.phone.replace(/[^+\d]/g,''))}">${esc(s.phone)}</a>`:''}${s.email?`<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>`:''}${s.serviceArea?`<p>${esc(s.serviceArea)}</p>`:''}<a class="text-link" href="/request" data-link>Tell us about your project</a></div></div><div class="container footer-bottom"><p>© ${new Date().getFullYear()} In & Out Services and Solutions.</p><div><a href="/privacy" data-link>Privacy</a><a href="/admin" data-link class="admin-link">${isPagesPreview?'Admin preview':'Admin login'}</a></div></div></footer>`;
}
const cta = (title='Your next chapter starts at home.') => `<section class="cta-band"><div class="container cta-inner"><div><span class="eyebrow light">Let’s build something good</span><h2>${title}</h2></div><a class="button button-white" href="/request" data-link>Tell us what you have in mind</a></div></section>`;
const projectCard=(p,large=false)=>`<article class="project-card ${large?'project-large':''}"><a href="/blog/${esc(p.slug)}" data-link class="project-photo"><img src="${esc(cover(p)?.src || '/assets/detail.jpg')}" alt="${esc(cover(p)?.alt || p.title)}" loading="lazy"><span class="photo-count">${icon('photo')}${p.gallery.length} photos</span>${p.isDemo?'<span class="study-badge">Design study</span>':''}</a><div class="project-tags">${p.categoryIds.slice(0,2).map(id=>`<a data-link href="/services/${esc(id)}">${esc(catName(id))}</a>`).join('<span>/</span>')}</div><h3><a href="/blog/${esc(p.slug)}" data-link>${esc(p.title)}</a></h3>${large?`<p>${esc(p.excerpt)}</p>`:''}</article>`;
const serviceCard=(c)=>`<a class="service-card" data-link href="/services/${esc(c.id)}"><span class="service-icon">${icon(c.icon)}</span><div><h3>${esc(c.shortTitle)}</h3><p>${esc(c.tasks.slice(0,3).map(t=>t.title).join(' · '))}</p><span class="service-count">Explore ${c.tasks.length} services</span></div><span class="round-plus">${icon('plus')}</span></a>`;
function home() {
  setTitle('Construction, renovations & everyday improvements');
  const featured=content.posts.filter(p=>p.featured).slice(0,3);
  const ids=['kitchen','bathroom','living-spaces','decks-outdoor','flooring-tile','maintenance'];
  const homeCategories=[...ids.map(id=>content.categories.find(c=>c.id===id)).filter(Boolean),...content.categories.filter(c=>!ids.includes(c.id))].slice(0,6);
  return `${header()}<main id="main"><section class="hero"><div class="container hero-grid"><div class="hero-copy"><div class="eyebrow hero-eyebrow"><span class="small-line"></span> In & Out Services and Solutions</div><h1>Make room<br>for <em>better.</em></h1><p class="hero-intro">Thoughtful renovations. The everyday fixes.<br>A home that feels more like you.</p><div class="button-row"><a class="button" href="/request" data-link>Let’s talk about your project</a><a class="text-link" href="/work" data-link>Explore our work</a></div><div class="hero-note">From the first idea to the finishing touch.<br><strong>Inside and out, we’re here for it.</strong></div></div><div class="hero-visual"><img class="hero-photo" src="/assets/kitchen.jpg" alt="A bright kitchen with warm walnut cabinetry and a generous white island" fetchpriority="high" width="2000" height="1334"><div class="hero-photo-label"><span>Spaces worth coming home to.</span><small>Renovate · Refresh · Reimagine</small></div><span class="vertical-caption">${esc(content.settings.tagline || 'Consider it taken care of.')}</span></div></div></section><div class="promise-strip"><div class="container"><span>${icon('home')} Every room. Every possibility.</span><span>${icon('ruler')} From small fixes to big plans.</span><span>${icon('leaf')} A fresh start, inside & out.</span></div></div><section class="section services-home"><div class="container"><div class="section-heading"><div><span class="eyebrow">What can we help you with?</span><h2>One place to start.<br>A whole home of possibilities.</h2></div><div><p>A kitchen refresh, a better backyard, or the repairs you’ve been meaning to make. Find your starting point.</p><a class="text-link" href="/services" data-link>View all services</a></div></div><div class="services-grid">${homeCategories.map(serviceCard).join('')}</div><p class="section-footnote">Something else on your list? <a href="/request" data-link>Just ask us.</a></p></div></section><section class="section work-home"><div class="container"><div class="section-heading"><div><span class="eyebrow">The project journal</span><h2>It’s all in the details.</h2></div><a class="text-link" href="/work" data-link>Explore the gallery</a></div><p class="preview-note">A little inspiration for what’s possible. These design studies use sample photography.</p><div class="project-grid">${featured.map(p=>projectCard(p)).join('')}</div></div></section><section class="story-block"><div class="story-image"><img src="/assets/living.jpg" alt="A light, open living and dining room" loading="lazy"></div><div class="story-copy"><span class="eyebrow light">More than a project</span><h2>It’s where<br>your life <em>happens.</em></h2><p>The kitchen where everyone gathers. The room that finally feels right. The outside space you’ll actually use.</p><p>We bring the conversation back to what matters: how you want your space to look, feel, and work for you.</p><a href="/about" data-link class="text-link light-link">Meet In & Out</a></div></section><section class="section"><div class="container"><div class="section-heading"><div><span class="eyebrow">A clear way forward</span><h2>Good projects start<br>with a conversation.</h2></div><p>You don’t need to have every detail figured out.<br>Let’s take it one step at a time.</p></div><div class="process-grid"><article>${icon('mail')}<h3>Tell us your idea</h3><p>Share your wish list, a little about your space, and what you have in mind.</p></article><article>${icon('ruler')}<h3>Work through the details</h3><p>Discuss the scope, materials, timing, and a clear estimate for the work.</p></article><article>${icon('home')}<h3>Bring your space to life</h3><p>Move forward with an agreed plan, from preparation to the final details.</p></article></div></div></section><section class="section faq-section"><div class="container faq-layout"><div><span class="eyebrow">Before we get started</span><h2>A few good<br>questions.</h2><a href="/request" data-link class="text-link">Ask us something else</a></div><div class="faq-list">${[['Can I ask about a small repair?','Absolutely. Tell us what needs attention, whether it’s one repair, a few finishing touches, or a larger renovation.'],['What if my project involves several services?','You can select more than one service in the request form and describe the whole project in one place.'],['Do I need plans or measurements before contacting you?','No. A description of your ideas is a good starting point. If you already have plans, measurements, or inspiration, mention them in your request.'],['How will I know the cost and timing?','Costs and schedules depend on the scope, materials, site conditions, and availability. Start with a request so those details can be discussed before work is agreed.']].map(([q,a])=>`<details><summary>${q}<span>${icon('plus')}</span></summary><p>${a}</p></details>`).join('')}</div></div></section>${cta()}</main>${footer()}`;
}
function services() {
  setTitle('Our services');
  return `${header('services')}<main id="main"><section class="page-intro container"><span class="eyebrow">Inside. Outside. All around.</span><h1>Your home.<br><em>Every possibility.</em></h1><p>From one small fix to a fresh start. Explore the spaces and services<br class="desktop-br"> we can help you bring together.</p></section><section class="container services-directory"><div class="filter-bar"><div class="filter-tabs" aria-label="Service groups">${['All services','Interiors','Exteriors','Systems & repairs','Commercial'].map((g,i)=>`<button class="filter-pill ${i===0?'active':''}" data-group="${g}" aria-pressed="${i===0}">${g}</button>`).join('')}</div><label class="search-field">${icon('search')}<span class="sr-only">Search services and jobs</span><input type="search" id="service-search" placeholder="What’s on your list?"></label></div><p class="result-count" id="service-results">${content.categories.length} areas of expertise</p><div class="directory-grid" id="service-grid">${content.categories.map(directoryCard).join('')}</div><div class="empty-state hidden" id="no-services"><h3>No exact match yet.</h3><p>Try a different word, or tell us what you have in mind.</p><a class="button" href="/request" data-link>Ask about your project</a></div></section>${cta('Big ideas. Small fixes. Let’s talk.')}</main>${footer()}`;
}
function directoryCard(c) {
  return `<article class="directory-card" data-category="${esc(c.id)}"><div class="directory-top"><span class="service-icon">${icon(c.icon)}</span><span class="small-meta">${esc(c.group)}</span></div><h2><a data-link href="/services/${esc(c.id)}">${esc(c.title)}</a></h2><p>${esc(c.description)}</p><ul>${c.tasks.slice(0,4).map(t=>`<li>${esc(t.title)}</li>`).join('')}</ul><a class="text-link" data-link href="/services/${esc(c.id)}">Explore all ${c.tasks.length} services</a></article>`;
}
function serviceDetail(id,search=new URL(currentRoute(),location.origin).search) {
  const c=content.categories.find(x=>x.id===id); if(!c)return notFound();
  setTitle(c.title);
  const taskId=new URLSearchParams(search).get('task') || '';
  const selected=c.tasks.find(t=>t.id===taskId);
  const related=content.posts.filter(p=>p.categoryIds.includes(id) && (!selected || p.taskIds.includes(taskId)));
  return `${header('services')}<main id="main"><div class="container breadcrumb"><a href="/services" data-link>Our services</a><span>/</span><span>${esc(c.title)}</span></div><section class="service-hero container"><div><span class="eyebrow">${esc(c.group)} · ${c.tasks.length} services</span><h1>${esc(c.title)}<span class="period">.</span></h1><p>${esc(c.description)}</p><a class="button" data-link href="/request?service=${esc(c.id)}">Let’s plan your project</a></div><img src="${esc(c.image)}" alt="${esc(c.title)} design inspiration" loading="eager"></section><section class="container service-body"><div><span class="eyebrow">The scope of work</span><h2>What’s on your wish list?</h2><p class="muted">Choose a job to see matching work in the project journal.</p><div class="task-list"><button class="task-item ${!selected?'selected':''}" data-task="" data-service="${esc(id)}" aria-pressed="${!selected}"><span>All projects in this category</span>${icon(!selected?'check':'plus')}</button>${c.tasks.map(t=>`<button class="task-item ${t.id===taskId?'selected':''}" data-task="${esc(t.id)}" data-service="${esc(id)}" aria-pressed="${t.id===taskId}"><span>${esc(t.title)}</span>${icon(t.id===taskId?'check':'plus')}</button>`).join('')}</div><div class="small-callout"><h3>Your project may involve more than one trade.</h3><p>Tell us the whole idea. We’ll discuss the scope, site requirements, and the right next steps together.</p><a href="/request?service=${esc(c.id)}" data-link class="text-link">Tell us about your plans</a></div></div><aside class="related-work" aria-label="Related project albums"><div class="aside-heading"><span class="eyebrow">Our work</span><span class="small-meta">${related.length} ${related.length===1?'story':'stories'}</span></div><h3>${selected?esc(selected.title):'A closer look.'}</h3><p class="small-meta">${selected?'Stories tagged with this job.':'From the project journal.'}</p>${related.length?related.map(p=>`<a class="related-card" href="/blog/${esc(p.slug)}" data-link><img src="${esc(cover(p)?.src || c.image)}" alt="${esc(p.title)}" loading="lazy"><span>${p.isDemo?'<small class="study-text">Design study</small>':''}<strong>${esc(p.title)}</strong><small>${p.gallery.length} photos · Read the story</small></span></a>`).join(''):`<div class="related-empty">${icon('photo')}<h4>A new story waiting to happen.</h4><p>There isn’t a published album for this job yet. Get in touch to discuss what you have in mind.</p><a href="/request?service=${esc(c.id)}" data-link class="text-link">Ask us about it</a></div>`}</aside></section>${cta()}</main>${footer()}`;
}
function work(journal=false) {
  setTitle(journal?'The project journal':'Our work');
  return `${header(journal?'blog':'work')}<main id="main"><section class="page-intro container"><span class="eyebrow">${journal?'Ideas. Spaces. Stories.':'A little inspiration goes a long way.'}</span><h1>${journal?'Behind the <em>details.</em>':'Spaces with <em>possibility.</em>'}</h1><p>${journal?'The thinking behind a space, the details that bring it together,<br>and a little inspiration for your own next chapter.':'Take a closer look at interiors, exteriors, and all the details in between.<br>Explore an album to see the full story.'}</p></section><section class="container work-directory"><div class="filter-bar"><div class="filter-tabs"><button class="filter-pill active" data-work-filter="all" aria-pressed="true">All ${journal?'stories':'projects'}</button>${['kitchen','bathroom','living-spaces','decks-outdoor','exterior'].filter(id=>content.categories.some(c=>c.id===id)).map(id=>`<button class="filter-pill" data-work-filter="${id}" aria-pressed="false">${esc(catName(id))}</button>`).join('')}</div><label class="search-field">${icon('search')}<span class="sr-only">Search project stories</span><input id="work-search" type="search" placeholder="Search the journal"></label></div><p class="preview-note">Design studies are illustrative sample albums. Real project stories can be added in the studio.</p><div class="project-grid ${journal?'journal-grid':''}" id="work-grid">${content.posts.map(p=>projectCard(p,journal)).join('')}</div><div class="empty-state hidden" id="no-projects"><h3>No stories found.</h3><p>Try another category or search.</p></div></section>${cta()}</main>${footer()}`;
}
function postDetail(slug) {
  const p=content.posts.find(p=>p.slug===slug); if(!p)return notFound();
  setTitle(p.title);
  const photo=cover(p), related=content.posts.filter(x=>x.id!==p.id && x.categoryIds.some(id=>p.categoryIds.includes(id))).slice(0,3);
  return `${header('blog')}<main id="main"><div class="container breadcrumb"><a href="/blog" data-link>Project journal</a><span>/</span><span>${p.isDemo?'Design study':'Project story'}</span></div><article class="project-detail"><header class="post-heading container"><div class="project-tags">${p.categoryIds.map(id=>`<a href="/services/${esc(id)}" data-link>${esc(catName(id))}</a>`).join('<span>/</span>')}</div><h1>${esc(p.title)}</h1><p>${esc(p.excerpt)}</p><div class="post-meta">${p.isDemo?'<span class="label-tag">Illustrative design study</span>':''}<span>${new Date(p.publishedAt+'T12:00:00').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}</span><span>${p.gallery.length} photos</span></div></header>${photo?`<div class="container"><button class="post-cover" data-album="${esc(p.id)}" data-index="${p.gallery.indexOf(photo)}" aria-label="Open project photo gallery"><img src="${esc(photo.src)}" alt="${esc(photo.alt)}"><span>${icon('photo')} View full album</span></button></div>`:''}<div class="container post-body"><div class="story-text">${p.isDemo?'<div class="sample-notice">This is a sample project story using stock photography, created to demonstrate the website. It does not represent completed In & Out work.</div>':''}${paragraphs(p.body)}</div><aside class="post-scope"><span class="eyebrow">In this story</span><h3>The details</h3>${p.taskIds.map(id=>{const c=content.categories.find(c=>c.tasks.some(t=>t.id===id)); const t=c?.tasks.find(t=>t.id===id); return t?`<a href="/services/${esc(c.id)}?task=${esc(t.id)}" data-link>${icon('check')} ${esc(t.title)}</a>`:'';}).join('')}<a href="/request?service=${esc(p.categoryIds[0] || '')}" class="button" data-link>Plan something similar</a></aside></div><section class="container album-section"><div class="section-heading"><h2>The photo album.</h2><span class="small-meta">Select a photo for a closer look</span></div><div class="album-grid">${p.gallery.map((g,i)=>`<figure><button data-album="${esc(p.id)}" data-index="${i}" aria-label="View photo ${i+1}: ${esc(g.alt)}"><img src="${esc(g.src)}" alt="${esc(g.alt)}" loading="lazy"></button>${g.caption?`<figcaption>${esc(g.caption)}</figcaption>`:''}</figure>`).join('')}</div></section></article>${related.length?`<section class="section container"><div class="section-heading"><div><span class="eyebrow">Keep exploring</span><h2>More to make you feel at home.</h2></div></div><div class="project-grid">${related.map(p=>projectCard(p)).join('')}</div></section>`:''}${cta()}</main>${footer()}`;
}
function about() {
  setTitle('About us');
  return `${header('about')}<main id="main"><section class="about-hero container"><div><span class="eyebrow">Meet In & Out</span><h1>For the place<br>you call <em>home.</em></h1><p>${esc(content.settings.about)}</p><a href="/request" data-link class="button">Let’s get to know your project</a></div><img src="/assets/exterior.jpg" alt="A welcoming contemporary home surrounded by greenery"></section><section class="section container about-copy"><span class="eyebrow">Services and solutions</span><h2>One conversation.<br>Plenty of possibilities.</h2><div><p>Some projects start with a big vision. Others start with a loose handle, a tired room, or a corner that could work a little better.</p><p>In & Out brings those ideas into one conversation. From kitchens and bathrooms to outdoor spaces and everyday upkeep, explore the work that fits your plans.</p><p>We start with your priorities, talk through the details, and agree on the scope before the work begins.</p></div></section><section class="values-section section"><div class="container process-grid"><article>${icon('mail')}<h3>A conversation first.</h3><p>There’s room for your questions, ideas, and the things you haven’t quite figured out yet.</p></article><article>${icon('ruler')}<h3>Clarity in the details.</h3><p>A thoughtful discussion of materials, scope, and expectations helps every project start well.</p></article><article>${icon('home')}<h3>Your space, your priorities.</h3><p>Everyday function matters as much as the finished look. Let’s make room for both.</p></article></div></section>${cta()}</main>${footer()}`;
}
function requestPage(search=new URL(currentRoute(),location.origin).search) {
  setTitle('Start your project');
  const selected=new URLSearchParams(search).get('service');
  return `${header()}<main id="main" class="container request-layout"><section class="request-copy"><span class="eyebrow">Tell us what’s next</span><h1>Good things<br>start <em>here.</em></h1><p>A room you’ve been dreaming about.<br>A repair you’re ready to cross off.<br>We’d love to hear about it.</p><div class="request-points"><span>${icon('check')} A little detail is all you need to start.</span><span>${icon('check')} Choose one service or a whole wish list.</span><span>${icon('check')} We’ll talk through the next steps together.</span></div><img src="/assets/detail.jpg" alt="Warm, thoughtful details in a finished kitchen" loading="lazy"><p class="small-meta">Not sure where to begin? That’s what the conversation is for.</p></section><section class="request-form-panel" aria-label="Project request"><span class="eyebrow">Your project starts with you</span><h2>What do you have in mind?</h2><div class="preview-notice">${isPagesPreview?'Website preview: use sample details to try this form. Nothing entered here is sent or saved.':'Local preview: this form saves your request in the admin inbox. Email delivery will be connected later.'}</div><form id="inquiry-form"><div class="form-grid"><label>Your name <span>*</span><input name="name" autocomplete="name" required maxlength="150" placeholder="First and last name"></label><label>Email address <span>*</span><input name="email" type="email" autocomplete="email" required maxlength="250" placeholder="you@example.com"></label><label>Phone number <span class="optional">Optional</span><input name="phone" type="tel" autocomplete="tel" maxlength="50" placeholder="Your phone number"></label><label>Project ZIP / postal code <span class="optional">Optional</span><input name="postcode" autocomplete="postal-code" maxlength="30" placeholder="Where is the project?"></label></div><fieldset class="service-choice"><legend>What can we help with? <span class="optional">Select any that apply</span></legend><div class="checkbox-pills">${content.categories.map(c=>`<label><input type="checkbox" name="categoryIds" value="${esc(c.id)}" ${selected===c.id?'checked':''}><span>${esc(c.shortTitle)}</span></label>`).join('')}</div></fieldset><label>Tell us about your project <span>*</span><textarea name="description" rows="5" required minlength="10" maxlength="5000" placeholder="A little about the space, what you’d like to change, and anything else we should know…"></textarea></label><div class="form-grid"><label>Your ideal timing<select name="timeline"><option value="">I’m still exploring</option><option>As soon as possible</option><option>Within 1–3 months</option><option>Within 3–6 months</option><option>Flexible / planning ahead</option></select></label><label>Estimated budget <span class="optional">Optional</span><select name="budget"><option value="">I’d like to discuss it</option><option>Under $5,000</option><option>$5,000–$15,000</option><option>$15,000–$50,000</option><option>$50,000–$100,000</option><option>$100,000+</option></select></label></div><label class="honeypot" aria-hidden="true">Leave this blank<input name="website" autocomplete="off" tabindex="-1"></label><label class="checkbox-label consent"><input name="consent" type="checkbox" required><span>${isPagesPreview?'I understand this is a preview and no request will be sent.':'You may contact me about this request.'} <a href="/privacy" data-link>Privacy details</a>.</span></label><p class="form-error" role="alert" id="inquiry-error"></p><button class="button button-full" type="submit">${isPagesPreview?'Preview project request':'Submit project request'}</button><p class="form-note">${isPagesPreview?'This demonstration does not contact the business.':'No commitment. Just the start of a conversation.'}</p></form></section></main>${footer()}`;
}
function adminPreview(){
  return `${header()}<main id="main"><section class="page-intro container"><span class="eyebrow">The In & Out content studio</span><h1>Good work.<br>Worth <em>sharing.</em></h1><p>A look at what happens behind the scenes.</p></section><section class="container section" style="padding-top:0"><div class="preview-notice"><strong>This is the public website preview.</strong> Live admin sign-in and editing are available in the local project, and are not connected to this shared review site. There is no admin account to sign into here.</div><div class="process-grid"><article>${icon('photo')}<h3>Project stories & albums</h3><p>The local studio lets the owner add descriptions, upload photos, choose covers, and publish or remove project stories.</p></article><article>${icon('layers')}<h3>Services & job tags</h3><p>Manage service categories and individual jobs, then tag stories so the right work appears on each service page.</p></article><article>${icon('mail')}<h3>Future project requests</h3><p>The form on this shared preview is a demonstration. It does not send, save, or share any request details.</p></article></div><div class="button-row" style="margin-top:40px"><a class="button" href="/work" data-link>Explore the project stories</a><a class="button button-secondary" href="/services" data-link>Explore the services</a></div></section></main>${footer()}`;
}
function privacy() {
  setTitle('Privacy');
  if(isPagesPreview)return `${header()}<main id="main" class="container legal-page"><span class="eyebrow">A note about your information</span><h1>Privacy in this preview.</h1><p>This shared website is a design demonstration of In & Out Services and Solutions. The project request form does not send or save the details you enter, and it does not contact the business.</p><h2>Trying the form</h2><p>Please use sample details. The form checks the required fields and shows a preview confirmation. There is no connected inbox, email delivery, or customer database on this review website.</p><h2>Admin access and hosting</h2><p>This preview has no live admin login or shared editing. The site does not set an admin session cookie or include analytics or advertising trackers. The hosting provider may keep routine access logs.</p><h2>Before launch</h2><p>The company’s final contact information, privacy notice, secure admin hosting, and request delivery will be configured separately before the live service launches.</p><a class="button" href="/request" data-link>Back to the form preview</a></main>${footer()}`;
  return `${header()}<main id="main" class="container legal-page"><span class="eyebrow">A note about your information</span><h1>Privacy in this preview.</h1><p>This is a local demonstration of the In & Out website. The project request form saves the information you enter to the local project inbox so the website owner can review the workflow. It does not send email or connect to outside customer-management tools.</p><h2>What the form collects</h2><p>Your name, email address, optional phone number and project postal code, selected services, project description, timing, and optional budget. Please use sample details when demonstrating the website.</p><h2>Storage and access</h2><p>Saved requests are available in the signed-in admin area. The administrator can delete requests there. The local files remain until the administrator removes them. The sign-in feature uses an essential session cookie; this preview has no analytics or advertising trackers.</p><h2>Before the website goes live</h2><p>This preview notice should be replaced with the company’s final privacy notice once its contact information, hosting, retention practices, and email provider are confirmed.</p><a class="button" href="/request" data-link>Back to your project</a></main>${footer()}`;
}
function notFound() { setTitle('Page not found'); return `${header()}<main id="main" class="container empty-page"><span class="eyebrow">A little off the plan</span><h1>This space is<br>still <em>unbuilt.</em></h1><p>We couldn’t find that page. Let’s get you back to familiar ground.</p><a href="/" class="button" data-link>Back to home</a></main>${footer()}`; }
function publicEvents() {
  const menu=document.querySelector('.menu-toggle');
  if(menu)menu.onclick=e=>{const button=e.currentTarget;const open=button.getAttribute('aria-expanded')!=='true';button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-label',open?'Close menu':'Open menu');document.querySelector('#main-nav').classList.toggle('open',open);button.innerHTML=icon(open?'close':'menu');};
  let group='All services';
  const filterServices=()=>{const q=document.querySelector('#service-search').value.trim().toLowerCase();let shown=0;document.querySelectorAll('[data-category]').forEach(el=>{const c=content.categories.find(c=>c.id===el.dataset.category);const visible=(group==='All services'||c.group===group)&&[c.title,c.description,...c.tasks.map(t=>t.title)].join(' ').toLowerCase().includes(q);el.hidden=!visible;if(visible)shown++;});document.querySelector('#service-results').textContent=`${shown} ${shown===1?'area':'areas'} of expertise`;document.querySelector('#no-services').classList.toggle('hidden',shown>0);};
  document.querySelector('#service-search')?.addEventListener('input',filterServices);
  document.querySelectorAll('[data-group]').forEach(b=>b.addEventListener('click',()=>{group=b.dataset.group;document.querySelectorAll('[data-group]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));});filterServices();}));
  document.querySelectorAll('[data-task]').forEach(b=>b.addEventListener('click',()=>navigate(`/services/${b.dataset.service}${b.dataset.task?'?task='+encodeURIComponent(b.dataset.task):''}`,{keepScroll:true})));
  let workFilter='all';
  const filterWork=()=>{const q=document.querySelector('#work-search').value.toLowerCase();const posts=content.posts.filter(p=>(workFilter==='all'||p.categoryIds.includes(workFilter))&&[p.title,p.excerpt,...p.categoryIds.map(catName)].join(' ').toLowerCase().includes(q));document.querySelector('#work-grid').innerHTML=adaptMarkup(posts.map(p=>projectCard(p,new URL(currentRoute(),location.origin).pathname==='/blog')).join(''));document.querySelector('#no-projects').classList.toggle('hidden',posts.length>0);};
  document.querySelector('#work-search')?.addEventListener('input',filterWork);
  document.querySelectorAll('[data-work-filter]').forEach(b=>b.addEventListener('click',()=>{workFilter=b.dataset.workFilter;document.querySelectorAll('[data-work-filter]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));});filterWork();}));
  document.querySelector('#inquiry-form')?.addEventListener('submit',async e=>{
    e.preventDefault(); const form=e.currentTarget;if(!form.reportValidity())return;
    const button=form.querySelector('button[type="submit"]'),error=document.querySelector('#inquiry-error');error.textContent='';
    if(isPagesPreview){
      const panel=document.querySelector('.request-form-panel');
      panel.innerHTML=adaptMarkup(`<div class="request-success" tabindex="-1"><span class="success-icon">${icon('check')}</span><span class="eyebrow">Preview complete</span><h2>You’ve tried the request form.</h2><p>This is how the project inquiry experience will work.</p><div class="preview-notice">Nothing was sent or saved. This demonstration did not contact the business or create a project request.</div><p>The live form will be connected after the website is approved.</p><a href="/" data-link class="button">Back to exploring</a></div>`);
      panel.querySelector('.request-success').focus();panel.scrollIntoView({behavior:reducedMotion()?'instant':'smooth',block:'center'});return;
    }
    button.disabled=true;button.textContent='Saving your request…';
    const fd=new FormData(form),payload=Object.fromEntries(fd);payload.categoryIds=fd.getAll('categoryIds');payload.consent=fd.get('consent')==='on';
    try { const result=await api('/api/inquiries',{method:'POST',body:payload});const panel=document.querySelector('.request-form-panel');panel.innerHTML=`<div class="request-success" tabindex="-1"><span class="success-icon">${icon('check')}</span><span class="eyebrow">A good place to start</span><h2>Thanks, ${esc(payload.name.split(' ')[0])}.</h2><p>Your project request has been saved in the demo inbox.</p><div class="preview-notice">This is a preview. No email has been sent. Your request is available in the admin area for review.</div><p class="small-meta">Request reference: ${esc((result.id || '').slice(0,8).toUpperCase())}</p><a href="/" data-link class="button">Back to exploring</a></div>`;panel.querySelector('.request-success').focus();panel.scrollIntoView({behavior:'smooth',block:'center'}); }
    catch(err){error.textContent=err.message;button.disabled=false;button.textContent='Submit project request';}
  });
}
let album=null,index=0;
function paintLightbox() {
  const g=album.gallery[index]; const dialog=document.querySelector('#lightbox');
  const focusSelector=document.activeElement?.matches('[data-lightbox-prev]')?'[data-lightbox-prev]':document.activeElement?.matches('[data-lightbox-next]')?'[data-lightbox-next]':'[data-lightbox-close]';
  dialog.innerHTML=`<div class="lightbox-top"><span>${esc(album.title)}</span><button class="icon-button" data-lightbox-close aria-label="Close photo viewer">${icon('close')}</button></div><img src="${esc(assetUrl(g.src))}" alt="${esc(g.alt)}"><div class="lightbox-bottom"><button class="button button-glass" data-lightbox-prev ${album.gallery.length<2?'disabled':''}>Previous</button><div><p>${esc(g.caption || g.alt)}</p><span>${index+1} / ${album.gallery.length}</span></div><button class="button button-glass" data-lightbox-next ${album.gallery.length<2?'disabled':''}>Next</button></div>`;
  dialog.querySelector('[data-lightbox-close]').onclick=()=>dialog.close();dialog.querySelector('[data-lightbox-prev]').onclick=()=>{index=(index-1+album.gallery.length)%album.gallery.length;paintLightbox();};dialog.querySelector('[data-lightbox-next]').onclick=()=>{index=(index+1)%album.gallery.length;paintLightbox();};
  if(dialog.open)dialog.querySelector(focusSelector).focus({preventScroll:true});
}
document.querySelector('#lightbox').addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();index=(index+(e.key==='ArrowRight'?1:-1)+album.gallery.length)%album.gallery.length;paintLightbox();}});
document.addEventListener('click',e=>{
  const skip=e.target.closest('a.skip-link[href="#main"]');
  if(isPagesPreview && skip && !e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&e.button===0){
    e.preventDefault();const main=document.querySelector('#main');if(main){main.setAttribute('tabindex','-1');main.focus({preventScroll:true});main.scrollIntoView({behavior:reducedMotion()?'instant':'smooth',block:'start'});}return;
  }
  const link=e.target.closest('a[data-link]');if(link && !e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&e.button===0){e.preventDefault();navigate(link.getAttribute('href'));}
  const photo=e.target.closest('[data-album]');if(photo){album=content.posts.find(p=>p.id===photo.dataset.album);index=Number(photo.dataset.index);paintLightbox();document.querySelector('#lightbox').showModal();}
});
function onHistoryChange(){
  if(revertingHistory){revertingHistory=false;lastHistorySignature='';void drainNavigation();return;}
  // Native anchors are not application routes, including the accessible skip link.
  if(isPagesPreview && location.hash && !location.hash.startsWith('#/'))return;
  const route=currentRoute(),index=history.state?.inoutIndex;
  if(route===currentUrl && index===historyIndex)return;
  const signature=location.href+'|'+String(index);
  if(signature===lastHistorySignature)return;lastHistorySignature=signature;
  void queueNavigation({kind:'pop',url:route,index,options:{}});
}
window.addEventListener('popstate',onHistoryChange);
if(isPagesPreview)window.addEventListener('hashchange',onHistoryChange);
window.addEventListener('beforeunload',e=>{if(navigationGuard){e.preventDefault();e.returnValue='';}});
function mountPublic(html) {
  const app=document.querySelector('#app'),template=document.createElement('template');template.innerHTML=adaptMarkup(html);
  const existingHeader=app.querySelector(':scope > .site-header'),nextHeader=template.content.querySelector('.site-header');
  const existingMain=app.querySelector(':scope > #main'),nextMain=template.content.querySelector('#main');
  const existingFooter=app.querySelector(':scope > .site-footer'),nextFooter=template.content.querySelector('.site-footer');
  if(!existingHeader || !nextHeader || !existingMain || !nextMain || !existingFooter || !nextFooter){app.replaceChildren(template.content);return;}
  // Keep the brand/navigation and footer mounted between public pages.
  existingHeader.querySelectorAll('nav a').forEach(link=>{
    const next=[...nextHeader.querySelectorAll('nav a')].find(item=>item.getAttribute('href')===link.getAttribute('href'));
    if(next?.hasAttribute('aria-current'))link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  });
  const menu=existingHeader.querySelector('.menu-toggle');
  if(menu){menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open menu');menu.innerHTML=icon('menu');}
  existingHeader.querySelector('#main-nav')?.classList.remove('open');
  existingMain.replaceWith(nextMain);
  if(existingFooter.outerHTML!==nextFooter.outerHTML)existingFooter.replaceWith(nextFooter);
}
export async function render(options={}) {
  const app=document.querySelector('#app'),url=new URL(options.url || currentRoute(),location.origin);
  const route=url.pathname.replace(/\/$/,'') || '/',isCurrent=options.isCurrent || (()=>true);
  if(route.startsWith('/admin')) {
    if(isPagesPreview){if(!isCurrent())return;document.body.classList.remove('studio-body');setNavigationGuard(null);setTitle('Admin preview');mountPublic(adminPreview());publicEvents();return;}
    const studio=await import('./studio.js?v=1.2.0');if(!isCurrent())return;
    document.body.classList.add('studio-body');await studio.renderStudio(route,{isCurrent,search:url.search});return;
  }
  if(!isCurrent())return;
  document.body.classList.remove('studio-body');setNavigationGuard(null);
  mountPublic(route==='/'?home():route==='/services'?services():route.startsWith('/services/')?serviceDetail(route.split('/')[2],url.search):route==='/work'?work():route==='/blog'?work(true):route.startsWith('/blog/')?postDetail(route.split('/')[2]):route==='/about'?about():route==='/request'?requestPage(url.search):route==='/privacy'?privacy():notFound());
  publicEvents();
}
async function boot() { try { await refreshContent(); await render(); }
catch(error) { document.querySelector('#app').innerHTML=`<main class="container empty-page"><h1>Let’s try that again.</h1><p>${esc(error.message)}</p><p>${isPagesPreview?'Please reload this preview in a moment.':'Make sure the local server is running, then reload this page.'}</p><button class="button" id="reload">Reload website</button></main>`;document.querySelector('#reload').onclick=()=>location.reload(); }

}
boot();
