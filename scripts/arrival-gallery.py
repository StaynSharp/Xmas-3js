"""Offline visual comparison gallery. Input directory contains results.json, before/ and final/."""
import html
import json
import pathlib
import sys

root = pathlib.Path(sys.argv[1])
rows = json.loads((root / 'results.json').read_text())
batch = {r['id'] for r in json.loads(pathlib.Path(sys.argv[2]).read_text())} if len(sys.argv)>2 else set()
out = ['''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>To Your Window · Arrival review</title>
<style>
*{box-sizing:border-box}body{background:#081628;color:#ffefd2;font:16px/1.55 system-ui;margin:4vw}h1,h2{font:normal 2.5rem Georgia}h2{font-size:21px;margin:12px 0 2px}
p{max-width:750px;color:#c1d0e3}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(235px,100%),1fr));gap:26px}
img{display:block;width:100%;border-radius:8px;aspect-ratio:390/844}button,input,select{background:#213451;color:white;padding:10px;border:1px solid #597088;border-radius:6px;max-width:100%}
a{color:#a4dfec}small{color:#efc996}article{max-width:390px}nav{position:sticky;top:0;background:#081628f5;padding:10px 0;z-index:2;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
body.blind .info{visibility:hidden}button{cursor:pointer}article button{margin-top:8px}button:focus-visible{outline:2px solid #ffdc98}
</style>
<h1>To Your Window</h1><p>Snowy arrivals at 390 × 844, captured 3.2 seconds into delivery. Compare each revision with its earlier frame. Timings measure local model lookup, excluding drawing and network delay. These visual studies have no blind human acceptance.</p>
<nav><input placeholder="Search city or landmark" aria-label="Search"><select aria-label="Filter"><option value="">All scenes</option><option value="batch">Latest batch</option><option value="new">New models</option><option value="revised">Refinements</option><option value="stadium">Stadiums</option></select><button id="hide">Hide labels</button><b></b></nav><main>''']
esc = html.escape
for r in sorted(rows, key=lambda r: (r['id'] not in batch, r['rank'])):
    if r['kind'] != 'dedicated':
        continue
    k = str(r['id'])
    data = json.loads((root / 'final' / (k+'.json')).read_text())
    assert data['model'] == r['rendered'] and (root / 'final' / (k+'.jpg')).is_file()
    old = (root / 'before' / (k+'.jpg')).exists()
    prior = root / 'before' / (k+'.json')
    new = not old or (prior.exists() and json.loads(prior.read_text())['model']=='Winter impression')
    text = 'New' if new else 'Revised'
    tags = [text.lower()]
    if r['id'] in batch:
        tags.append('batch')
    if 'stadium' in r['rendered'].lower():
        tags.append('stadium')
    action = '<br><button onclick="flip(this)">Show previous</button>' if old else ''
    ref = r.get('source') or r['url']
    desc = 'Model reference' if r.get('source') else 'Alternate catalog candidate'
    out.append(f'''<article data-tags="{' '.join(tags)}"><img loading="lazy" src="final/{k}.jpg" alt="Arrival scene"><div class="info"><h2>{esc(r['label'])}</h2>{esc(r['rendered'])}<br>{esc(r['zh'])}<br><small>{text} · GeoNames {k} · {data['load']} ms</small><br><a href="{esc(ref)}">{desc}</a>{action}</div></article>''')
out.append('''</main><script>
function flip(b){const img=b.closest('article').querySelector('img'),old=img.src.includes('/before/');img.src=(old?'final/':'before/')+img.src.split('/').pop();b.textContent=old?'Show previous':'Show revision'}
const search=document.querySelector('input'),group=document.querySelector('select'),hide=document.querySelector('#hide');
function filter(){let n=0;for(const a of document.querySelectorAll('article')){a.hidden=!a.textContent.toLowerCase().includes(search.value.toLowerCase())||!a.dataset.tags.includes(group.value);if(!a.hidden)n++}document.querySelector('b').textContent=n+' scenes'}
search.oninput=filter;group.onchange=filter;hide.onclick=()=>{hide.textContent=document.body.classList.toggle('blind')?'Show labels':'Hide labels'};filter()
</script></html>''')
(root / 'index.html').write_text(''.join(out))
