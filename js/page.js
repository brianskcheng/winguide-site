// Language, theme, photo viewer, opening hours and the running stitch.
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let zh=false;
function setLang(z){zh=z;document.documentElement.lang=z?'zh-Hant-HK':'en';
  $$('[data-z]').forEach(e=>{e.dataset.e??=e.textContent;e.textContent=z?e.dataset.z:e.dataset.e});
  $$('[data-za]').forEach(e=>{e.dataset.ea??=e.alt;e.alt=z?e.dataset.za:e.dataset.ea});
  $$('.lang').forEach(b=>b.textContent=z?'English':'中文');
  try{localStorage.setItem('wg-lang',z?'zh':'en')}catch(e){}
  hours();label()}
// The button names the theme it switches to.
function label(){const d=document.documentElement.dataset.theme==='dark',s=$('#theme span');s.dataset.e=d?'Light':'Dark';s.dataset.z=d?'淺色':'深色';s.textContent=zh?s.dataset.z:s.dataset.e}
function hours(){const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Hong_Kong',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
  const m=p.hour*60+ +p.minute,o=p.weekday!=='Sun'&&m>=600&&m<1185;
  $$('.open').forEach(e=>e.textContent=o?(zh?'現正營業，至晚上七時四十五分':'Open now, until 7:45 p.m.'):(zh?'現已休息':'Closed right now'))}
function viewer(){const d=document.createElement('dialog');d.className='view';d.innerHTML='<div class="vt"><strong></strong><button type="button" id="vx" aria-label="Close">✕</button></div><div class="vs"></div>';document.body.append(d);
  const s=$('.vs',d);$('#vx',d).onclick=()=>d.close();d.onclick=e=>{if(e.target===s||e.target===d)d.close()};
  addEventListener('keydown',e=>{if(d.open&&/Arrow(L|R)/.test(e.key)){e.preventDefault();s.scrollBy({left:(e.key==='ArrowRight'?1:-1)*s.clientWidth*.8,behavior:'smooth'})}});
  $$('[data-shirt]').forEach(b=>b.onclick=()=>{const x=SHIRTS[b.dataset.shirt];$('strong',d).textContent=zh?x.z:x.n;s.replaceChildren(...x.p.map(([f,e,z],i)=>{const m=new Image;m.loading=i>1?'lazy':'eager';m.src=`assets/photos/${f}-1440.webp`;m.alt=zh?z:e;return m}));d.showModal();s.scrollLeft=0})}
function boot(){viewer();$$('.lang').forEach(b=>b.onclick=()=>setLang(!zh));let s;try{s=localStorage.getItem('wg-lang')}catch(e){}if(s==='zh')setLang(true);else hours()}
$('#theme').onclick=()=>{const r=document.documentElement;r.dataset.theme=r.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('wg-theme-v3',r.dataset.theme)}catch(e){}label()};
if(!calm){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.remove('wait');io.unobserve(e.target)}}),{threshold:1});$$('.st').forEach(e=>{if(e.getBoundingClientRect().top>innerHeight){e.classList.add('wait');io.observe(e)}})}
boot();label();
