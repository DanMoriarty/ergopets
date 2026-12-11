# Record the website's clips: the real pane (mocked Office.js) beside an illustrative spreadsheet.
#   npm install --no-save @fontsource/nunito @fontsource/pixelify-sans && python3 tools/record_clips.py
# Needs Python with playwright and Pillow, and Chrome.
import json, time, io, re, mimetypes, pathlib, sys
from playwright.sync_api import sync_playwright
from PIL import Image
R=pathlib.Path(__file__).resolve().parent.parent; OUT=R/'site'/'media'
MOCK=(R/'tests/e2e/office-mock.js').read_text()
FONTS=''
for fam,pkg,ws in [('Nunito','nunito',[600,700,800,900]),('Pixelify Sans','pixelify-sans',[600,700])]:
    for w in ws: FONTS+=f"@font-face{{font-family:'{fam}';font-weight:{w};src:url(http://ergo.local/f/{pkg}/{pkg}-latin-{w}-normal.woff2)}}"
rows=[['Item','Jan','Feb','Mar','Total'],['Coffee','120','135','128','383'],['Software','310','310','342','962'],['Travel','540','220','615','1,375'],['Plants','45','0','60','105'],['Snacks','88','92','','180'],['Printing','35','41','29','105']]
def sheet():
    cols='ABCDE'; h='<tr><th></th>'+''.join(f'<th>{c}</th>' for c in cols)+'</tr>'
    for r in range(1,22):
        d=rows[r-1] if r<=len(rows) else []
        h+=f'<tr><th>{r}</th>'+''.join(f'<td id="{c}{r}" class="{"b" if r==1 else ""} {"n" if i else ""}">{d[i] if i<len(d) else ""}</td>' for i,c in enumerate(cols))+'</tr>'
    return h
HOST=f'''<!doctype html><meta charset=utf-8><style>{FONTS}
body{{margin:0;width:760px;height:620px;font:14px Nunito,sans-serif;color:#222;background:#fff;overflow:hidden}}
.top{{height:34px;background:#1D6F42;color:#fff;display:flex;align-items:center;padding:0 14px;font-weight:700}}
.fx{{height:30px;border-bottom:1px solid #ddd;display:flex;align-items:center;gap:14px;padding:0 10px;background:#f6f6f6}}
.main{{display:flex;height:555px}} table{{border-collapse:collapse;table-layout:fixed;width:420px;align-self:flex-start}}
td,th{{border:1px solid #e1e1e1;height:25px;padding:0 6px;overflow:hidden;white-space:nowrap}} th{{background:#f3f3f3;font-weight:600;color:#666;width:34px}}
td.b{{font-weight:800}} td.n{{text-align:right}}
#sel{{position:absolute;border:2px solid #107C41;pointer-events:none;transition:all .25s;box-sizing:border-box}}
.pane{{width:340px;border-left:1px solid #ccc}} .ph{{height:30px;display:flex;align-items:center;padding:0 12px;font-weight:800;border-bottom:1px solid #ddd}} iframe{{border:0;width:340px;height:524px;display:block}}
#cur{{pointer-events:none;position:absolute;left:300px;top:300px;width:18px;height:24px;transition:left .45s,top .45s;z-index:9}}
</style><div class=top>Budget.xlsx</div><div class=fx><b id=ref style="width:60px">A1</b><i>fx</i><span id=val></span></div>
<div class=main><table>{sheet()}</table><div class=pane><div class=ph>ErgoPets</div><iframe src="http://ergo.local/pane/taskpane.html"></iframe></div></div><div id=sel></div>
<svg id=cur viewBox="0 0 18 24"><path d="M1 1v18l5-4 3 8 4-2-3-7h7z" fill="#fff" stroke="#000" stroke-width="1.5"/></svg>'''
def route(r):
    u=r.request.url
    if 'fonts.googleapis' in u: return r.fulfill(content_type='text/css',body=FONTS)
    if 'appsforoffice' in u: return r.fulfill(content_type='text/javascript',body=MOCK)
    if not u.startswith('http://ergo.local/'): return r.abort()
    p=u.split('?')[0].replace('http://ergo.local/','')
    if p=='host.html': return r.fulfill(content_type='text/html',body=HOST)
    if p.startswith('f/'):
        _,pkg,f=p.split('/'); return r.fulfill(content_type='font/woff2',headers={'access-control-allow-origin':'*'},body=(R/'node_modules/@fontsource'/pkg/'files'/f).read_bytes())
    f=R/'src'/p
    if not f.exists(): return r.fulfill(status=404,body='')
    r.fulfill(content_type={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.png':'image/png'}[f.suffix],body=f.read_bytes())
STATE={'yard':['swifty','miso','capy','biscuit'],'equipped':{'swifty':{'head':'santa-hat'}},'settings':{'scene':'day','petSize':2,'weather':False}}

def run(name,script,state=STATE):
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=b.new_page(viewport={'width':760,'height':620}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.route('**/*',route)
        pg.add_init_script("if(!sessionStorage.s){sessionStorage.s=1;localStorage.setItem('ergopets.v1',%s)}"%json.dumps(json.dumps(state)))
        pg.goto('http://ergo.local/host.html')
        fr=None
        while not fr:
            pg.wait_for_timeout(100); fr=next((f for f in pg.frames if 'taskpane' in f.url),None)
        fr.wait_for_selector('body[data-ready="true"]')
        frames=[]
        def wait(ms):
            end=time.time()+ms/1000
            while time.time()<end:
                t=time.time(); frames.append((t,pg.screenshot())); pg.wait_for_timeout(max(1,int(80-(time.time()-t)*1000)))
        def cur(x,y): pg.evaluate("([x,y])=>{cur.style.left=x+'px';cur.style.top=y+'px'}",[x,y])
        def select(a,fire=True):
            bb=pg.locator('#'+a).bounding_box(); cur(bb['x']+bb['width']/2,bb['y']+10); wait(450)
            pg.evaluate("([a,b])=>{Object.assign(sel.style,{left:b.x+'px',top:b.y+'px',width:b.width+'px',height:b.height+'px'});ref.textContent=a;val.textContent=document.getElementById(a).textContent}",[a,bb])
            if fire: fr.evaluate("a=>window.__mock.fireSelect(a)",a)
        def type_(a,text):
            for i in range(len(text)):
                pg.evaluate("([a,t])=>{document.getElementById(a).textContent=t;val.textContent=t}",[a,text[:i+1]]); wait(160)
            fr.evaluate("()=>window.__mock.fireChange()")
        def click(css):
            bb=fr.locator(css).first.bounding_box(); x,y=bb['x']+bb['width']/2,bb['y']+bb['height']/2
            cur(x,y); wait(500); fr.locator(css).first.click(force=True)
        def pat(i=0):
            x,y,s=fr.evaluate("i=>{const y=window.__ergopets.yard,p=y.pets[i],c=document.getElementById('yard').getBoundingClientRect(),s=c.width/document.getElementById('yard').width,[cx,cy]=y.centre(p);return [cx*s,cy*s,s]}",i)
            o=pg.locator('iframe').bounding_box(); cur(o['x']+x,o['y']+y); fr.evaluate("i=>{const y=window.__ergopets.yard;y.petPet(y.pets[i].id)}",i)
        script(pg,fr,wait,select,type_,click,pat)
        b.close()
    ims=[];durs=[]
    for i,(t,png) in enumerate(frames):
        d=int(((frames[i+1][0] if i+1<len(frames) else t+.5)-t)*1000)
        ims.append(Image.open(io.BytesIO(png)).convert('RGB')); durs.append(min(max(d,40),600))
    ims[0].save(OUT/f'{name}.png')
    ims[0].save(OUT/f'{name}.webp',save_all=True,append_images=ims[1:],duration=durs,loop=0,quality=82,method=4)
    print(name,len(ims),sum(durs)/1000,(OUT/f'{name}.webp').stat().st_size,errs[:3])

def work(pg,fr,wait,select,type_,click,pat):
    wait(900); select('B2'); wait(1800); select('E4'); wait(1800)
    fr.evaluate("()=>window.__ergopets.yard.nap()"); wait(2800)
    select('D6',False); type_('D6','97'); wait(2600)
def play(pg,fr,wait,select,type_,click,pat):
    wait(500); click('#leaf'); wait(700); click('#act-ball'); wait(3500); pat(0); wait(700); pat(1); wait(900)
    click('#leaf'); wait(500); click('#act-treat'); wait(3000)
def make(pg,fr,wait,select,type_,click,pat):
    wait(400); click('#leaf'); wait(500); click('#view-home [data-open="maker"]'); wait(900)
    click('#presets button:nth-child(2)'); wait(800); click('#presets button:nth-child(3)'); wait(800)
    click('#maker-name')
    for n in ['M','Mo','Moc','Moch','Mochi']: fr.fill('#maker-name',n); wait(160)
    click('#maker-add'); wait(900); click('#phone-close'); wait(3000)
for n,s,st in [('work',work,STATE),('play',play,STATE),('make',make,{**STATE,'yard':['swifty','miso','capy']})]:
    if len(sys.argv)<2 or n in sys.argv[1:]: run(n,s,st)
