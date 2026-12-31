'use strict';
const root = document.documentElement;
const theme = document.querySelector('.theme');
const motion = document.querySelector('.motion');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
function setTheme(light) {
  root.dataset.theme = light ? 'light' : 'dark';
  theme.title = light ? 'Gunakan tema gelap' : 'Gunakan tema terang';
  theme.setAttribute('aria-label', theme.title);
  document.querySelector('meta[name="theme-color"]').content = light ? '#f7f7fd' : '#08080c';
  window.dispatchEvent(new Event('portfolio:change'));
}
function setMotion(off) {
  root.classList.toggle('paused', off);
  if(off && document.getAnimations) document.getAnimations().forEach(animation=>animation.cancel());
  motion.title = off ? 'Putar animasi' : 'Jeda animasi';
  motion.setAttribute('aria-label',motion.title);
  window.dispatchEvent(new Event('portfolio:change'));
}
setTheme(root.dataset.theme === 'light');
setMotion(reduced.matches);
theme.addEventListener('click', () => {
  setTheme(root.dataset.theme !== 'light');
  try { localStorage.setItem('riziq-theme',root.dataset.theme); } catch {}
});
motion.addEventListener('click', () => setMotion(!root.classList.contains('paused')));
reduced.addEventListener('change', () => setMotion(reduced.matches));

const flipButton = document.querySelector('.flip');
const pendant = document.querySelector('.pendant');
const badge = document.querySelector('.badge');
const front = badge.querySelector('.front');
const reverse = badge.querySelector('.reverse');
function flipCard(){
  const flipped = badge.classList.toggle('flipped');
  if (reverse.contains(document.activeElement)) flipButton.focus({preventScroll:true});
  front.inert = flipped;
  reverse.inert = !flipped;
  flipButton.setAttribute('aria-pressed',String(flipped));
  flipButton.querySelector('span').textContent = flipped ? 'Lihat foto' : 'Balik kartu';
  document.querySelector('#orientation').textContent = flipped ? 'Sisi kontak Riziq Hilmi Santoso.' : 'Foto Riziq Hilmi Santoso.';
  if (flipped && flipButton.matches(':focus-visible')) reverse.querySelector('a').focus({preventScroll:true});
}
flipButton.addEventListener('click',flipCard);
pendant.addEventListener('click',event => {
  if (!event.target.closest('a') && !pendant.hasAttribute('data-dragged')) flipCard();
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && badge.classList.contains('flipped') && !document.querySelector('dialog[open]')) flipCard();
});

const serverText = [
  'Saya menggunakan cPanel untuk mengelola hosting dan situs web.',
  'Saya menggunakan Control Web Panel (CWP) untuk mengelola server dan layanan hosting.',
  'Saya mengelola server berbasis Linux dengan distribusi AlmaLinux.'
];
const serverButtons = [...document.querySelectorAll('.server-tabs button')];
serverButtons.forEach((button,i) => button.addEventListener('click', () => {
  serverButtons.forEach(item=>item.setAttribute('aria-pressed',String(button===item)));
  document.querySelector('#server-copy').textContent=serverText[i];
  window.dispatchEvent(new CustomEvent('portfolio:server',{detail:i}));
}));

const menu = document.querySelector('.menu');
const nav = document.querySelector('nav');
const setMenuOpen = (open = false) => {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
  nav.classList.toggle('open', open);
};
menu.addEventListener('click', event => {
  const opening = !nav.classList.contains('open');
  setMenuOpen(opening);
  if (opening && event.detail===0) {
    requestAnimationFrame(()=>nav.querySelector('a').focus({preventScroll:true}));
  }
});
document.addEventListener('click',event => {
  if (!menu.contains(event.target) && nav.classList.contains('open')) setMenuOpen();
});
document.addEventListener('keydown',event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenuOpen();
    menu.focus();
  }
});
document.addEventListener('focusin',event => {
  if (!event.target.closest('header') && nav.classList.contains('open')) setMenuOpen();
});
matchMedia('(max-width:980px)').addEventListener('change', () => setMenuOpen());

const links = [...document.querySelectorAll('nav a,.contact-btn')];
const sections = links.map(a => document.querySelector(a.hash));
let ticking = false;
function updateNavigation() {
  const offset = document.querySelector('header').offsetHeight + 36;
  document.querySelector(".top").classList.toggle("solid",scrollY>12);
  let index = 0;
  sections.forEach((section,i) => {
    if(section.getBoundingClientRect().top <= offset) index = i;
  });
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 5) index = links.length - 1;
  links.forEach((link,i) => {
    if(i === index)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
  ticking = false;
}
function scheduleUpdate(){
  if(!ticking) requestAnimationFrame(updateNavigation);
  ticking = true;
}
window.addEventListener('scroll', scheduleUpdate, {passive:true});
window.addEventListener('resize', scheduleUpdate);
window.addEventListener('pageshow', scheduleUpdate);

const dialog = document.getElementById('details');
const visual = dialog.querySelector('.detail-visual');
const visit = document.getElementById('visit');
const save = document.getElementById('save');
const printBtn = document.getElementById('print');
function showDetails(card) {
  const isCert = card.classList.contains('cert');
  const name = card.querySelector('h3').textContent.trim();
  const url = card.dataset.url;
  const original = isCert || card.dataset.original === 'true';
  dialog.classList.toggle('full', original);
  dialog.querySelector('#detail-type').textContent = isCert ? 'Sertifikat · '+card.querySelector('.small').textContent : card.dataset.type;
  dialog.querySelector('#detail-title').textContent = name;
  dialog.querySelector('#detail-description').textContent = isCert ? card.querySelector('p').textContent : card.dataset.info;
  visual.src = isCert ? 'assets/'+card.dataset.file : card.querySelector('img').dataset.preview;
  visual.alt = isCert ? 'Sertifikat '+name : card.querySelector('img').alt.replace('Ilustrasi','Dokumentasi');
  save.hidden = printBtn.hidden = !isCert;
  visit.hidden = !url;
  if(url)visit.href = url; else visit.removeAttribute('href');
  if(isCert)save.href = visual.src; else save.removeAttribute('href');
  dialog.showModal();
  dialog.scrollTop = 0;
}
document.querySelectorAll('.project button,.cert button').forEach(btn => {
  btn.addEventListener('click', () => showDetails(btn.closest('article')));
});
dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {if(event.target === dialog)dialog.close()});
printBtn.addEventListener('click', async () => { await visual.decode(); window.print() });


const one = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const stillMode = () => root.classList.contains('paused');
const twoDigits = n => String(n).padStart(2,'0');

// Keep the six articles in the DOM for search, filters and the shared lightbox.
const records = all('.project');
const reel = one('#reel');
const filters = all('[data-filter]');
const colors = ['#536fe830','#a462f53b','#7874ec33','#f7885f33','#32b48633','#d1993633'];
let current = 0, results = records.slice();
const thumbs = records.map((article,i)=>{
  const button = document.createElement('button');
  const img=article.querySelector('img').cloneNode();
  img.alt='';
  button.append(img);
  button.setAttribute('aria-label',article.querySelector('h3').textContent);
  button.addEventListener('click',()=>showProject(results.indexOf(article)));
  reel.append(button);
  return button;
});
function showProject(index,step=1){
  current=(index+results.length)%results.length;
  const active=results[current];
  records.forEach((article,i)=>{
    article.hidden=article!==active;
    thumbs[i].hidden=!results.includes(article);
    thumbs[i].setAttribute('aria-pressed',article===active);
  });
  one('#projects').style.setProperty('--glow',colors[records.indexOf(active)]);
  const count=one('#work-count');
  count.textContent=' / '+twoDigits(results.length);
  const value=document.createElement('span');
  value.textContent=twoDigits(current+1);
  count.prepend(value);
  one('#matches').textContent='Proyek '+(current+1)+' dari '+results.length+', '+active.querySelector('h3').textContent;
  all('.work-step').forEach(button=>button.hidden=results.length<=1);
  reel.hidden=results.length<=1;
  if(!stillMode() && step){
    active.querySelector('.cover').animate([
      {opacity:.2,transform:'translateX('+(step*35)+'px) rotateY('+(-step*12)+'deg) scale(.96)'},
      {opacity:1,transform:'none'}
    ],{duration:630,easing:'cubic-bezier(.2,.85,.25,1)'});
    active.querySelector('.case').animate([{opacity:0,transform:'translateY(15px)'},{opacity:1,transform:'none'}],{duration:440});
  }
  scheduleUpdate();
}
filters.forEach(button=>button.addEventListener('click',()=>{
  const key=button.dataset.filter;
  filters.forEach(other=>other.setAttribute('aria-pressed',other===button));
  results=records.filter(card=>key==='all'||card.dataset.category.split(' ').includes(key));
  showProject(0);
}));
all('.work-step').forEach(button=>button.addEventListener('click',()=>{
  const step=Number(button.dataset.step);
  showProject(current+step,step);
}));
one('#projects').addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight'].includes(event.key)||results.length===1)return;
  event.preventDefault();
  const step=event.key==='ArrowRight'?1:-1;
  showProject(current+step,step);
  thumbs[records.indexOf(results[current])].focus({preventScroll:true});
});
showProject(0,0);

// Horizontal drags keep native vertical scrolling available on touchscreens.
function swipe(target,finish){
  let from=null;
  target.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||e.target.closest('a'))return;
    from={x:e.clientX,y:e.clientY};
    target.removeAttribute('data-dragged');
    target.setPointerCapture(e.pointerId);
  });
  target.addEventListener('pointerup',e=>{
    if(!from)return;
    const dx=e.clientX-from.x,dy=e.clientY-from.y;
    from=null;
    if(Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.25){
      target.dataset.dragged='true';
      finish(dx<0?1:-1);
    }
  });
  target.addEventListener('pointercancel',()=>{from=null});
  target.addEventListener('click',e=>{
    if(target.hasAttribute('data-dragged')&&e.detail){
      e.stopImmediatePropagation();
      target.removeAttribute('data-dragged');
    }
  },true);
}
all('.cover').forEach(cover=>swipe(cover,step=>{
  if(results.length>1)showProject(current+step,step);
}));
swipe(pendant,flipCard);

// Load the original textured computer only as the work history approaches.
const nearStudio=new IntersectionObserver(entries=>{
  if(!entries[0].isIntersecting)return;
  nearStudio.disconnect();
  for(const src of ['ui/model.js','komputer.js']){
    const tag=document.createElement('script');
    tag.async=false;
    tag.src=src;
    tag.onerror=()=>one('.stage').classList.add('static');
    document.head.append(tag);
  }
},{rootMargin:'480px'});
nearStudio.observe(one('.stage'));

const appear=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(!entry.isIntersecting)continue;
    const target=entry.target;
    appear.unobserve(target);
    if(stillMode()||entry.boundingClientRect.top<0)continue;
    target.animate([{opacity:0,transform:'translateY(27px)'},{opacity:1,transform:'none'}],{duration:750,easing:'cubic-bezier(.16,.85,.24,1)'});
  }
},{rootMargin:'0px 0px -4% 0px'});
all('h2,.bio>p,.education,.job,.cert,.channels,.skill-list,.servers').forEach(el=>appear.observe(el));

const fine=matchMedia('(pointer:fine) and (hover:hover)');
function parallax(node,update){
  node.addEventListener('pointermove',e=>{
    if(stillMode()||!fine.matches||e.pointerType==='touch')return;
    const r=node.getBoundingClientRect();
    update((e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.height-.5);
  });
  const clear=()=>update(0,0);
  node.addEventListener('pointerleave',clear);
  window.addEventListener('portfolio:change',clear);
}
parallax(pendant,(x,y)=>{
  pendant.style.setProperty('--ry',x*24+'deg');
  pendant.style.setProperty('--rx',-y*20+'deg');
});
all('.cover').forEach(el=>parallax(el,(x,y)=>{
  el.style.setProperty('--ay',x*13+'deg');
  el.style.setProperty('--ax',-y*12+'deg');
}));
all('.brand,.contact-btn,.actions .btn,.socials a,.round').forEach(el=>parallax(el,(x,y)=>{
  el.style.transform=x||y?'translate('+x*12+'px,'+y*10+'px)':'';
}));
all('.word').forEach(word=>{
  const stop=word.querySelector('.stop');
  const letters=[...word.firstChild.textContent].map(char=>{
    const i=document.createElement('i');
    if(char===' ')i.className='gap';
    i.textContent=char;
    return i;
  });
  word.replaceChildren(...letters);
  if(stop)word.append(stop);
  parallax(word,(x,y)=>{
    letters.forEach((letter,i)=>{
      const dist=(x+.5)*letters.length-i-.5;
      const weight=x||y?Math.exp(-dist*dist*.75):0;
      letter.style.transform='translateY('+(-.085*weight)+'em) rotateX('+(weight*y*45)+'deg)';
      letter.style.color=weight>.02?'color-mix(in srgb, var(--accent) '+(weight*85)+'%, var(--ink))':'';
      letter.style.textShadow=weight>.05?'0 '+(.027*weight)+'em 0 #8c7cc866':'';
    });
  });
});
const cursor=one('.cursor');
let cx=0,cy=0,tx=0,ty=0,cursorFrame=0;
function trail(){
  cx+=(tx-cx)*.34;cy+=(ty-cy)*.34;
  cursor.style.transform='translate3d('+cx+'px,'+cy+'px,0)';
  cursorFrame=Math.abs(cx-tx)+Math.abs(cy-ty)>.35?requestAnimationFrame(trail):0;
}
document.addEventListener('pointermove',e=>{
  if(stillMode()||!fine.matches||e.pointerType!=='mouse')return;
  tx=e.clientX;ty=e.clientY;
  if(!cursor.classList.contains('on')){cx=tx;cy=ty;cursor.classList.add('on')}
  cursor.classList.toggle('over',!!e.target.closest('a,button,summary,.pendant'));
  if(!cursorFrame)trail();
});
for (const event of ['blur','portfolio:change','scroll','keydown'])window.addEventListener(event,()=>cursor.classList.remove('on'),{passive:true});
root.addEventListener('pointerleave',()=>cursor.classList.remove('on'));

// A bounded first visit sequence. The silhouette samples the actual local font.
(async function introduce(){
  if(!root.classList.contains('enter'))return;
  const splash=one('.splash'), canvas=splash.querySelector('canvas');
  const ctx=canvas.getContext('2d'), label=splash.querySelector('span');
  const w=canvas.width=1200,h=canvas.height=440;
  const start=performance.now();
  let ready=false,points=[];
  Promise.allSettled([document.fonts.ready,one('#still').decode()]).then(()=>{
    ready=true;
    ctx.font='650 99px Jakarta, sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('Riziq Hilmi Santoso',600,220);
    const map=ctx.getImageData(0,0,w,h).data;
    for(let y=130;y<310;y+=4)for(let x=0;x<w;x+=4){
      if(map[(y*w+x)*4+3]>100)points.push([x,y,Math.random()*900-450,Math.random()*430-215,Math.random()+.3]);
    }
    ctx.clearRect(0,0,w,h);
  });
  function finish(){
    root.classList.remove('enter');
    splash.remove();
  }
  function tick(now){
    if(!root.classList.contains('enter')||stillMode()||scrollY>5||document.hidden){finish();return}
    const time=now-start;
    const progress=Math.min(ready||time>1550?1:.91,time/1040);
    label.textContent=Math.floor(progress*100)+'%';
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle=getComputedStyle(root).getPropertyValue('--accent');
    const fall=Math.pow(Math.max(0,1-time/820),2);
    ctx.globalAlpha=Math.min(1,fall*7);
    for(const [x,y,dx,dy,z] of points)ctx.fillRect(x+dx*fall*z,y+dy*fall*z,z*2,z*2);
    if(progress<1){requestAnimationFrame(tick);return}
    splash.classList.add('leaving');
    try {sessionStorage.setItem('rhs-visited','1')}catch{}
    setTimeout(finish,650);
  }
  document.addEventListener('keydown',finish,{once:true});
  requestAnimationFrame(tick);
})();
