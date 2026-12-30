#!/usr/bin/env python3
"""Build index.html (House style) from content.json.   python3 scripts/build_page.py
Edit words in content.json or here, looks in css/page.css, behaviour in js/page.js."""
import json,html
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
SITE='https://winguide.com.hk/'
D=json.loads((ROOT/'content.json').read_text(encoding='utf8'))
E=lambda s:html.escape(s,quote=True)
def T(en,zh=None):
    if isinstance(en,dict): en,zh=en['en'],en['zh']
    return f'<span data-z="{E(zh)}">{E(en)}</span>'
PH={}
def walk(n):
    if isinstance(n,dict):
        if 'lqip' in n: PH[n['src'].split('/')[-1][:-9]]=n['caption']
        for v in n.values(): walk(v)
    elif isinstance(n,list):
        for v in n: walk(v)
walk(D)
def img(n,alt='',cls='cover',sizes='(max-width:860px) 50vw, 380px',lazy=True,pos=''):
    c=PH[n];st=f' style="object-position:{pos}"' if pos else ''
    u=f'assets/photos/{n}'
    return f'<img class="{cls}" src="{u}-720.webp" srcset="{u}-720.webp 720w, {u}-1440.webp 1440w" sizes="{sizes}" alt="{E(c["en"])}" data-za="{E(c["zh"])}"{" loading=lazy" if lazy else ""} decoding="async"{st}>'
S={s['id']:s for s in D['shirts']}
name=lambda p:p['src'].split('/')[-1][:-9]
SH=json.dumps({s['id']:{'n':s['name']['en'],'z':s['name']['zh'],'p':[[name(p),p['caption']['en'],p['caption']['zh']] for p in s['photos']]} for s in D['shirts']},ensure_ascii=False)
V=D['visit'];Q=D['testimonial']
mail='mailto:shirt@winguide.com.hk?subject=Shirt%20enquiry&body=Hello%2C%0A%0AI%20would%20like%20to%20enquire%20about%20cloth%20and%20prices%20for%20a%20tailor-made%20shirt.%0A%0AName%3A%0APhone%3A%0A%0AThank%20you.'
quote=T('For 16 years I have only worn Win Guide shirts.','十六年來，我只穿穎佳的恤衫。')
video='<video controls playsinline preload="none" poster="assets/video/raymond-wong.jpg"><source src="assets/video/raymond-wong.mp4" type="video/mp4"><track kind="captions" src="assets/video/raymond-wong.en.vtt" srclang="en" label="English" default></video>'
facts=[('300+','cloths','款布料'),('27','collars','款領型'),('25','button colours','種鈕色'),('30','embroidery patterns','款刺繡圖案')]
pay=' · '.join(T(p) for p in D['payments'])
nav=[('work','The shirts','出品'),('how','How it works','流程'),('prices','Prices','價錢'),('contact','Visit','到訪')]
navs=''.join(f'<a href="#{i}">{T(a,b)}</a>' for i,a,b in nav)
mark=lambda c:f'<span class="mark" style="background:{c}"></span>'
crop={'vivid-violet':('vivid-violet-3','vivid-violet-5','vivid-violet-6'),'diamond-indigo':('diamond-indigo-2','diamond-indigo-4','diamond-indigo-5'),'white-daphne':('white-daphne-2','white-daphne-4','white-daphne-6'),'timeless-azure':('timeless-azure-0','timeless-azure-2','timeless-azure-9'),'persian-pink':('persian-pink-0','persian-pink-3','persian-pink-4'),'actual-checkered-monochrome':('actual-checkered-monochrome-1','actual-checkered-monochrome-4','actual-checkered-monochrome-5')}
hp=['extra-123989716638863','extra-102584272112741','timeless-azure-3','extra-115458137492021']
val=T("Three hundred-plus mill cloths and experienced tailors. Shirts start at HK$450.","三百多款廠布，經驗裁縫。每件由港幣四百五十元起。")
W=D['why'];wb=lambda i:val if i==2 else T(W[i]['body'])
head=f'''<nav id="top"><a class="b" href="#top">{mark('var(--text)')}{T(D['wordmark'])}</a>{navs}<button class="theme" type="button" id="theme">{T('Dark','深色')}</button><button class="lang" type="button" id="lang">中文</button></nav>'''
lock=f'<p class="lock">{T("Since 1960, made in Hong Kong","始於一九六零，香港製造")}</p>'
st='<div class="w"><div class="st" aria-hidden="true"></div></div>'
F=f'''<div class="w facts">{''.join(f'<p><b>{n}</b>{T(a,b)}</p>' for n,a,b in facts)}</div>'''
def hd(t,p=''): return f'<div class="hd"><h2>{t}</h2>{"<p>"+p+"</p>" if p else ""}</div>'
def tes(c=''): return f'''<section class="s {c}" id="testimonials"><div class="w tes">{video}<div><p class="q">{quote}</p><p>{T(Q['name'])}</p><small>{T(Q['role'])}</small></div></div></section>'''
def how(c=''): return f'''<section class="s {c}" id="how"><div class="w">{hd(T(D['ui']['howTitle']))}<ol class="how">{''.join(f'<li><figure>{img(hp[i],x["title"]["en"])}</figure><h3>{T(x["title"])}</h3><p>{T(x["body"])}</p></li>' for i,x in enumerate(D['process']))}</ol></div></section>'''
def prices(c=''): return f'''<section class="s {c}" id="prices"><div class="w">{hd(T('Cloth and prices','布料與價錢'))}<ul class="pr">{''.join(f'<li>{T(f["name"])}<b>{f["price"]}</b><small>{T(f["note"])}</small></li>' for f in D['fabrics'])}{''.join(f'<li class="t"><h3>{m["name"]}</h3><small>{T(m["origin"])}</small><p>{T(m["note"])}</p></li>' for m in D['mills'])}</ul></div></section>'''
pair=f'''<div class="w pair" id="shop"><figure><div>{img('extra-115458150825353','Cutters and sewers in the Hong Kong factory')}</div><figcaption>{T(D['ui']['workshop'])}</figcaption></figure><figure><div>{img('extra-206387801733087','The Causeway Bay shop')}</div><figcaption>{T(D['ui']['storefront'])}</figcaption></figure></div>'''
def visit(c=''): return f'''<section class="s {c}" id="contact"><div class="w vis"><div><h2>{T('Visit the shop','到訪舖面')}</h2><p>{T(V['address'])}</p><p class="m">{T(V['mtr'])}</p><div class="row"><a class="btn" href="tel:{V['tel']}">{T('Call','致電')}&nbsp;{V['office']}</a><a class="btn g" href="{V['map']}" target="_blank" rel="noopener">{T('Directions','路線')}</a></div></div><dl><div><dt class="open"></dt><dd>{T(V['hours'])}</dd></div><div><dt>{T('Email','電郵')}</dt><dd><a href="{mail}">{V['email']}</a></dd></div><div><dt>{T('Payment','付款方式')}</dt><dd>{pay}</dd></div></dl><iframe class="map" style="grid-column:1/-1" title="Island Beverley, Causeway Bay" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="{E(V['mapEmbed'])}"></iframe></div></section>
<footer>{mark('var(--text)')}<p>Win Guide Limited · 穎佳 · {T('since 1960','始於一九六零')}</p><a href="{V['facebook']}" target="_blank" rel="noopener">Facebook</a><a href="{V['instagram']}" target="_blank" rel="noopener">Instagram</a></footer>'''
mono=lambda:'<div class="mono">'+''.join(f'<figure>{img(n,"Embroidered cuffs")}</figure>' for n in['extra-120254370345731','extra-120254377012397','extra-120254380345730'])+'</div>'
cta=f'<div class="row"><a class="btn" href="#contact">{T("Get measured","上來量身")}</a><a class="btn g" href="#work">{T("See the shirts","看看出品")}</a></div>'
cards=''.join(f'''<li><button type="button" class="zoomy" data-shirt="{k}" aria-label="{E(s['name']['en'])}, all photos">{img(pos='50% 8%',n=crop[k][0] if k!='actual-checkered-monochrome' else crop[k][1])}<span class="in">{img(crop[k][1] if k!='actual-checkered-monochrome' else crop[k][2])}</span></button><h3>{T(s['name'])}</h3><p>{T(s['hook'])}</p></li>''' for k,s in S.items())
BODY=f'''{head}<header class="w hero"><div>{lock}<h1>{T(D['tagline'])}</h1><p class="m">{T(D['story'])}</p>{cta}</div><div class="trip"><figure>{img('timeless-azure-1',lazy=False,pos='50% 30%',sizes='(max-width:860px) 62vw, 440px')}</figure><figure>{img('persian-pink-4',lazy=False,sizes='(max-width:860px) 33vw, 230px')}</figure><figure>{img('timeless-azure-9',lazy=False,sizes='(max-width:860px) 33vw, 230px')}</figure></div></header>
{st}{F}{st}
<section class="s" id="work"><div class="w">{hd(T(D['ui']['workTitle']))}<ul class="shirts">{cards}</ul></div></section>
<section class="s alt" id="why"><div class="w why"><figure>{img('diamond-indigo-4',pos='70% 50%',sizes='(max-width:860px) 150vw, 900px')}</figure><div><h2>{T(D['ui']['whyTitle'])}</h2><ul>{''.join(f'<li><h3>{T(x["title"])}</h3><p>{wb(i)}</p></li>' for i,x in enumerate(W))}</ul></div></div></section>
{tes()}{st}<section class="s" id="monograms"><div class="w">{hd(T(D['ui']['monoTitle']))}{mono()}</div></section>{how('alt')}<div class="s" style="padding-bottom:0">{pair}</div>{prices()}{visit('alt')}'''
LD=json.dumps({'@context':'https://schema.org','@type':'LocalBusiness','name':'Win Guide Limited','alternateName':'穎佳','image':SITE+'assets/brand/cover.jpg','logo':SITE+'assets/brand/logo.png','url':SITE,'telephone':V['office'],'email':V['email'],'priceRange':'HK$450+','sameAs':[V['facebook'],V['instagram']],'address':{'@type':'PostalAddress','streetAddress':'Rm 1204, 12/F, Island Beverley, 1 Great George Street','addressLocality':'Causeway Bay','addressRegion':'Hong Kong','addressCountry':'HK'},'openingHoursSpecification':{'@type':'OpeningHoursSpecification','dayOfWeek':['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],'opens':'10:00','closes':'19:45'}},ensure_ascii=False)
DESC='Tailor-made shirts, made in Hong Kong since 1960. Visit Win Guide 穎佳 in Causeway Bay to be measured. From HK$450.'
PAGE=f"""<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Win Guide 穎佳 | Tailor-made shirts, Hong Kong since 1960</title>
<meta name="description" content="{DESC}">
<link rel="canonical" href="{SITE}">
<meta property="og:type" content="website">
<meta property="og:url" content="{SITE}">
<meta property="og:title" content="Win Guide 穎佳 | Tailor-made shirts since 1960">
<meta property="og:description" content="{DESC}">
<meta property="og:image" content="{SITE}assets/brand/cover.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="assets/brand/logo.png">
<script>try{{document.documentElement.dataset.theme=localStorage.getItem('wg-theme-v3')==='dark'?'dark':'light'}}catch(e){{}}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Inter:wght@400;500&family=Noto+Serif+TC:wght@500&family=Noto+Sans+TC:wght@400&display=swap">
<link rel="stylesheet" href="css/page.css">
<script type="application/ld+json">{LD}</script>
</head>
<body>
{BODY}
<script>const SHIRTS={SH};</script>
<script src="js/page.js"></script>
</body>
</html>
"""
(ROOT/'index.html').write_text(PAGE,encoding='utf8')
print('index.html',len(PAGE)//1024,'KB')
