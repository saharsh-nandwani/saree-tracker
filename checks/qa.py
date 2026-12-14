"""Visual QA: opens every screen at phone + desktop size and flags UI defects.
Checks: invisible/low-contrast text on controls, clipped/overlapping button text,
tiny tap targets on phones, content spilling off-screen, missing labels, JS errors."""
import json, sys, datetime, re
from playwright.sync_api import sync_playwright
sys.path.insert(0, '/home/claude/scripts')

APP = 'file:///home/claude/build/index.html'
T = datetime.date.today(); d = lambda n: (T + datetime.timedelta(days=n)).isoformat()
SAREES = [
  {'id':'s1','name':'Checks with Zari and a really long design name for wrapping','product':'Saree','fabric':'40s cotton','saree_type':'Weave','stage':'Sampling','design_begin_date':d(-53),'image_url':None,'created_at':'2026-01-01'},
  {'id':'s2','name':'Black Ikkat','product':'Saree','fabric':'Silk','stage':'Production','design_begin_date':d(-85),'image_url':None,'created_at':'2026-01-02'},
  {'id':'s3','name':'Zeenat Anarkali Suit','product':'Suit','fabric':'Chanderi','stage':'CAD Stage','design_begin_date':d(-10),'image_url':None,'created_at':'2026-01-03'}]
WS = [
  {'id':'w1','saree_id':'s1','componenttype':'mainsaree','manufacturer':'Guddu Textiles Private Limited','status':'onvendor','next_action_date':d(-3),'iteration_count':2},
  {'id':'w2','saree_id':'s1','componenttype':'blouse','manufacturer':'Suresh','status':'onme','next_action_date':None,'iteration_count':1},
  {'id':'w3','saree_id':'s2','componenttype':'mainsaree','manufacturer':'Jhandawala','status':'onvendor','next_action_date':d(0),'iteration_count':1},
  {'id':'w4','saree_id':'s3','componenttype':'dupatta','manufacturer':'Meera','status':'onvendor','next_action_date':None,'iteration_count':1}]
MF = [{'id':'m1','name':'Guddu Textiles Private Limited','category':'mainsaree'},{'id':'m3','name':'Meera','category':'dupatta'}]

T_=datetime.date.today(); dd=lambda n:(T_+datetime.timedelta(days=n)).isoformat()
SR=[{'id':'r1','saree_id':'s1','componenttype':'mainsaree','round_no':1,'vendor':'Guddu Textiles Private Limited','status':'rejected','sent_date':dd(-20),'received_date':dd(-12),'due_date':dd(-13),'changes':['Pallu change','Colour change','Butta cutting'],'note':'Pallu too heavy, make the butta smaller and lighten the maroon','photo_url':None,'voice_url':None},
  {'id':'r2','saree_id':'s1','componenttype':'mainsaree','round_no':2,'vendor':'Guddu Textiles Private Limited','status':'received','sent_date':dd(-10),'received_date':dd(0),'due_date':dd(-3),'changes':[]},
  {'id':'r3','saree_id':'s3','componenttype':'dupatta','round_no':1,'vendor':'Meera','status':'withvendor','sent_date':dd(-8),'due_date':dd(-1),'changes':[]},
  {'id':'r4','saree_id':'s2','componenttype':None,'round_no':1,'vendor':'Jhandawala','status':'withvendor','sent_date':dd(-2),'due_date':dd(5),'changes':[]}]
def mock(role, owner_exists=True):
    def h(route, req):
        u, m = req.url, req.method
        j = lambda b, s=200: route.fulfill(status=s, content_type='application/json', body=json.dumps(b))
        if 'fonts.g' in u: return route.fulfill(status=200, body='')
        if 'owner_exists' in u: return j(owner_exists)
        if 'list_staff_names' in u: return j([{'user_id':'u1','name':'Saharsh Nandwani','role':'owner'},{'user_id':'u2','name':'Ramesh','role':'staff'}])
        if 'list_all_staff' in u: return j([{'user_id':'u1','name':'Saharsh Nandwani','role':'owner','is_active':True},{'user_id':'u2','name':'Ramesh','role':'staff','is_active':True}])
        if 'resolve_staff_login' in u: return j('x@y')
        if '/auth/v1/token' in u: return j({'access_token':'a.b.c','refresh_token':'r','expires_in':3600,'user':{'id':'u1' if role=='owner' else 'u2'}})
        if '/staff_members' in u: return j([{'user_id':'u1','name':'Saharsh Nandwani','role':'owner','is_active':True}] if role=='owner' else [{'user_id':'u2','name':'Ramesh','role':'staff','is_active':True}])
        if '/sarees' in u and m=='GET': return j(SAREES)
        if '/workstreams' in u and m=='GET': return j(WS)
        if '/manufacturers' in u and m=='GET': return j(MF)
        if '/sample_rounds' in u and m=='GET': return j(SR)
        if '/storage/' in u: return j({'Key':'x'})
        if m in ('POST','PATCH'): b=json.loads(req.post_data or '{}'); b.setdefault('id','n1'); b.setdefault('changes',[]); return j([b], 201)
        return j({'message':'unmocked'}, 404)
    return h

AUDIT_JS = r"""(phone)=>{
 const out=[];const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>0.05};
 const rgb=c=>{const m=c.match(/[\d.]+/g);return m?m.map(Number):[0,0,0,0]};
 const bgOf=e=>{let n=e,layers=[];while(n&&n.nodeType===1){const c=rgb(getComputedStyle(n).backgroundColor);if(c[3]===undefined)c[3]=1;if(c[3]>0){layers.push(c);if(c[3]>=0.95)break}n=n.parentElement}
   let acc=[255,255,255];for(let i=layers.length-1;i>=0;i--){const [r,g,b,a]=layers[i];acc=[r*a+acc[0]*(1-a),g*a+acc[1]*(1-a),b*a+acc[2]*(1-a)]}return acc};
 const lum=([r,g,b])=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
 const contrast=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
 const name=e=>(e.innerText||e.value||e.getAttribute('aria-label')||e.getAttribute('placeholder')||'').trim().replace(/\s+/g,' ').slice(0,40);
 document.querySelectorAll('button,a,input,select,textarea,.pill,.vendor,h1,h2,h3').forEach(e=>{
   if(!vis(e)||e.closest('.hidden,.rpanel:not(.open)')||(phone&&e.closest('.side:not(.open)')))return;const r=e.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight*4)return;
   const s=getComputedStyle(e),txt=(e.innerText||'').trim();
   if(txt&&!e.matches('input,select,textarea')){const fg=rgb(s.color);const cr=contrast(fg.slice(0,3),bgOf(e));
     if(cr<3)out.push(['LOW CONTRAST '+cr.toFixed(1),name(e)])}
   if(e.matches('button')&&!txt&&!e.getAttribute('aria-label')&&!e.querySelector('svg,img'))out.push(['EMPTY BUTTON',e.outerHTML.slice(0,60)]);
   if(e.matches('button,.pill')&&txt&&s.textOverflow!=='ellipsis'&&e.scrollWidth>e.clientWidth+2)out.push(['TEXT CLIPPED',name(e)]);
   if(phone&&e.matches('button,input,select')&&!e.disabled&&(r.height<30||r.width<30)&&!e.closest('.round,.pop'))out.push(['SMALL TAP TARGET '+Math.round(r.width)+'x'+Math.round(r.height),name(e)]);
   if(r.right>innerWidth+1&&!e.closest('.grid-scroll,.kanban,.tabs,.toolbar,.mlist'))out.push(['OFF SCREEN',name(e)]);
 });
 // overlapping sibling buttons (text drawn over each other)
 document.querySelectorAll('.sbtns,.keypad,.qd,.sqd,.acts,.mode-toggle,.seg').forEach(g=>{const bs=[...g.querySelectorAll(':scope>button,:scope>div>button')].filter(vis).map(b=>[b,b.getBoundingClientRect()]);
   for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){const a=bs[i][1],b=bs[j][1];if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)out.push(['OVERLAP',name(bs[i][0])+' / '+name(bs[j][0])])}});
 if(document.documentElement.scrollWidth>innerWidth+1)out.push(['PAGE SCROLLS SIDEWAYS',document.documentElement.scrollWidth+'px']);
 return out}"""

results = {}
def audit(pg, label, phone):
    pg.wait_for_timeout(250)
    issues = pg.evaluate(AUDIT_JS, phone)
    seen=set(); uniq=[i for i in issues if not (tuple(i) in seen or seen.add(tuple(i)))]
    results[label] = uniq
    pg.screenshot(path=f'/home/claude/shots/qa-{label}.png')

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for vp, tag, phone in [({'width':390,'height':844},'phone',True),({'width':360,'height':740},'small',True),({'width':1024,'height':768},'tablet',False),({'width':1366,'height':860},'desk',False)]:
        errs=[]
        # first-run setup screen
        pg=b.new_page(viewport=vp); pg.route('**/*', lambda r,q: mock('owner',False)(r,q) if ('supabase' in q.url or 'fonts.g' in q.url) else r.continue_())
        pg.goto(APP); audit(pg,f'{tag}-setup',phone); pg.close()
        for role in ['owner','staff']:
            pg=b.new_page(viewport=vp); pg.on('pageerror',lambda e: errs.append(str(e)))
            pg.route('**/*', lambda r,q,role=role: mock(role)(r,q) if ('supabase' in q.url or 'fonts.g' in q.url) else r.continue_())
            pg.goto(APP); audit(pg,f'{tag}-{role}-names',phone)
            pg.click('.name-btn >> nth='+('0' if role=='owner' else '1'))
            audit(pg,f'{tag}-{role}-pin-empty',phone)
            for k in '1234': pg.click(f'[data-k="{k}"]')
            audit(pg,f'{tag}-{role}-pin-full',phone)
            pg.click('[data-k=ok]'); pg.wait_for_timeout(600)
            if role=='owner':
                audit(pg,f'{tag}-today',phone)
                pg.click('[data-act=view][data-v=grid]' if not phone else '.bn[data-v=grid]'); audit(pg,f'{tag}-designs',phone)
                if not phone: pg.click('[data-act=view][data-v=kanban]'); audit(pg,f'{tag}-kanban',phone)
                pg.click('[data-act=view][data-v=samples]' if not phone else '.bn[data-v=samples]'); pg.wait_for_timeout(300); audit(pg,f'{tag}-samples',phone)
                pg.click('#page [data-act=sm-no] >> nth=0'); pg.wait_for_timeout(300); audit(pg,f'{tag}-needschanges',phone); pg.keyboard.press('Escape')
                pg.click('#page [data-act=open] >> nth=0'); pg.wait_for_timeout(400)
                pg.click('#rpanel [data-act=sm-hist] >> nth=0'); pg.wait_for_timeout(300); audit(pg,f'{tag}-record',phone)
                pg.click('#rpanel [data-act=sm-send] >> nth=0'); pg.wait_for_timeout(300); audit(pg,f'{tag}-sendsample',phone); pg.keyboard.press('Escape')
                pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
                pg.click('.bn-new' if phone else '[data-act=new-design] >> nth=0'); audit(pg,f'{tag}-newdesign',phone); pg.keyboard.press('Escape')
                if phone: pg.click('.bn[data-act=burger]'); pg.wait_for_timeout(350); audit(pg,f'{tag}-menu',phone)
                pg.click('[data-act=manufacturers]'); audit(pg,f'{tag}-manufacturers',phone); pg.keyboard.press('Escape')
                if phone: pg.click('.bn[data-act=burger]'); pg.wait_for_timeout(350)
                pg.click('[data-act=staff-logins]'); pg.wait_for_timeout(300); audit(pg,f'{tag}-stafflogins',phone); pg.keyboard.press('Escape')
            else:
                audit(pg,f'{tag}-stafftasks',phone)
                pg.click('[data-act=s-done] >> nth=0'); audit(pg,f'{tag}-confirm',phone); pg.keyboard.press('Escape')
                pg.click('[data-act=staff-group][data-v=vendor]'); audit(pg,f'{tag}-byvendor',phone)
            pg.close()
        results[f'{tag}-JS-ERRORS']=[[e,''] for e in errs]
    b.close()
total=0
for k,v in results.items():
    if v: total+=len(v); print(f'\n[{k}]'); [print('  ',a,'|',n) for a,n in v]
print('\nTOTAL ISSUES:',total,'across',len(results),'screens')
