import sys,json,time,random
exec(open('/home/claude/scripts/spec_e2e.py').read().split('errs=[]')[0].replace("ROLE_ARG=sys.argv[1] if len(sys.argv)>1 else 'owner'","ROLE_ARG='owner'"))
random.seed(1)
def big(ND=1000):
    s=seed();V=[{'id':f'bv{i}','name':f'Vendor {i} '+('Textiles Private Limited' if i%7==0 else ''),'active':True,'phone':'98765%05d'%i} for i in range(60)];s['vendors']+=V
    s['manufacturers']+=[{'id':f'bm{i}','vendor_id':v['id'],'name':v['name'],'category':random.choice(['mainsaree','blouse','embroidery','kurta','dupatta'])} for i,v in enumerate(V)]
    st=['Design created','Sampling','Design Approval','Colourways','Production'];pr=['Saree','Blouse','Top and Dupatta','Semi stitch','Wholesale','Retail']
    for i in range(ND):
        sid=f'bs{i}';p=random.choice(pr);s['sarees'].append({'id':sid,'code':f'D-{1000+i}','name':f'Design {i} '+random.choice(['Zari checks','Ikkat','Bandhej','Leheriya','Patola']),'product':p,'stage':random.choice(st),'fabric':'Silk','method':['Weaving'],'created_at':ts(-random.randint(1,300)),'image_url':None})
        for k in random.sample(['mainsaree','blouse','embroidery','printing','border'] if p in('Saree','Wholesale','Retail') else ['kurta','dupatta','embroidery','bottom'],3):
            v=random.choice(V);s['workstreams'].append({'id':f'bw{i}{k}','saree_id':sid,'componenttype':k,'vendor_id':v['id'],'manufacturer':v['name'],'status':random.choice(['onme','onvendor','done','notstarted']),'next_action_date':d(random.randint(-20,20)) if random.random()<.6 else None,'iteration_count':1})
            for r in range(random.randint(0,4)):
                last=r==3 or random.random()<.4
                s['sample_rounds'].append({'id':f'br{i}{k}{r}','saree_id':sid,'componenttype':k,'round_no':r+1,'vendor_id':v['id'],'vendor':v['name'],'status':'withvendor' if last else 'rejected','sent_date':d(-30+r*5),'due_date':d(-25+r*5+random.randint(0,10)),'received_date':None if last else d(-26+r*5),'changes':['Pallu change'] if not last else []})
                if last:break
    for i in range(8000):s['design_events'].append({'id':f'be{i}','saree_id':f'bs{random.randint(0,ND-1)}','event_type':'update','body':f'Update {i}','created_by':'u1','created_at':ts(-random.randint(0,200)),'is_important':i%50==0})
    for i in range(1500):s['reminders'].append({'id':f'bm-{i}','saree_id':f'bs{random.randint(0,ND-1)}','due_date':d(random.randint(-10,20)),'note':f'Follow {i}','assigned_vendor':random.choice(V)['id'] if i%2 else None,'status':'open','created_at':ts(-5)})
    for i in range(500):s['production_lines'].append({'id':f'bp{i}','saree_id':f'bs{random.randint(0,ND-1)}','vendor_id':random.choice(V)['id'],'quantity_pcs':random.randint(20,500),'status':random.choice(['In production','Done','Received','Proposed']),'created_at':ts(-10)})
    return s
from playwright.sync_api import sync_playwright
res=[];errs=[]
def login(pg):
    pg.goto(APP);pg.wait_for_timeout(300);pg.click('text=Saharsh N')
    for k in '1234':pg.keyboard.press(k)
    t=time.time();pg.keyboard.press('Enter');pg.wait_for_selector('nav button.on',timeout=60000);return time.time()-t
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    # 1. big data on a phone with 4x CPU slowdown (a mid-range Android)
    DB.clear();DB.update(big(1000));print('data: designs',len(DB['sarees']),'rounds',len(DB['sample_rounds']),'events',len(DB['design_events']),'follow-ups',len(DB['reminders']))
    pg=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);pg.on('pageerror',lambda e:errs.append('big '+str(e)))
    cdp=pg.context.new_cdp_session(pg);cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
    pg.route('**/*',lambda r,q: handle(r,q) if 'supabase.co' in q.url else r.continue_())
    res.append(('login + first screen (dashboard)',login(pg)))
    def tm(label,fn):
        t=time.time();fn();pg.evaluate('new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)))');res.append((label,time.time()-t))
    tm('open Designs (1000 cards)',lambda:pg.click('nav [data-v=designs]'))
    tm('type search "ikkat"',lambda:(pg.fill('#dq','ikkat'),pg.wait_for_timeout(200)))
    tm('open Follow ups',lambda:(pg.fill('#dq',''),pg.click('nav [data-v=today]')))
    tm('Follow ups by vendor',lambda:pg.click('[data-act=tg][data-v=vendor]'))
    tm('open Production',lambda:pg.click('nav [data-v=production]'))
    tm('open a design',lambda:(pg.click('nav [data-v=designs]'),pg.click('#cd-bs5')))
    tm('change part status',lambda:(pg.click('[data-act=p-open] >> nth=0')))
    tm('UVS Data samples table',lambda:(pg.click('[data-act=back]'),pg.click('nav [data-act=more]'),pg.click('#modal [data-act=go][data-v=data]'),pg.click('[data-act=dt][data-v=samples]')))
    t=time.time()
    for i in range(30):pg.click('nav [data-v='+['dash','designs','today','production'][i%4]+']')
    res.append(('30 rapid tab switches',time.time()-t))
    res.append(('page memory MB',pg.evaluate('performance.memory?Math.round(performance.memory.usedJSHeapSize/1e6):0')))
    pg.close()
    # 2. server errors on every save
    DB.clear();DB.update(seed());pg=b.new_page(viewport={'width':390,'height':844});pg.on('pageerror',lambda e:errs.append('500s '+str(e)))
    fail={'on':False}
    def h500(r,q):
        if fail['on'] and q.method in('POST','PATCH') and '/rest/v1/' in q.url and '/rpc/' not in q.url: return r.fulfill(status=500,content_type='application/json',body='{"message":"server down"}')
        return handle(r,q)
    pg.route('**/*',lambda r,q: h500(r,q) if 'supabase.co' in q.url else r.continue_())
    login(pg);fail['on']=True
    pg.click('nav [data-v=designs]');pg.click('#cd-s1');pg.click('[data-act=up-open]');pg.fill('#ut','will fail');pg.click('#sv');pg.wait_for_timeout(500)
    msg=pg.inner_text('#toast');btn=pg.locator('#sv').count() and pg.is_enabled('#sv');kept=pg.locator('#ut').count() and pg.input_value('#ut')
    res.append(('save update with server error -> message / button usable / text kept',f'{msg!r} / {btn} / {kept==("will fail")}'))
    pg.click('#ln-blouse- [data-act=sm-send]');pg.click('#sm-save');pg.wait_for_timeout(400);res.append(('send sample with server error -> form message',pg.inner_text('#sm-err')))
    pg.keyboard.press('Escape');fail['on']=False;pg.close()
    # 3. offline at start
    pg=b.new_page();pg.route('**/*',lambda r,q: r.abort() if 'supabase.co' in q.url else r.continue_());pg.goto(APP);pg.wait_for_timeout(800)
    res.append(('offline at start -> screen',pg.inner_text('#auth')[:80].replace('\n',' | ')));pg.close()
    # 4. slow network + double taps: count duplicate writes
    DB.clear();DB.update(seed());pg=b.new_page(viewport={'width':390,'height':844});pg.on('pageerror',lambda e:errs.append('slow '+str(e)))
    def hslow(r,q):
        if q.method in('POST','PATCH'):time.sleep(1.2)
        return handle(r,q)
    pg.route('**/*',lambda r,q: hslow(r,q) if 'supabase.co' in q.url else r.continue_())
    login(pg);n0=len(DB['design_events']);r0=len(DB['sample_rounds']);s0=len(DB['sarees'])
    pg.click('nav [data-v=designs]');pg.click('#cd-s1');pg.click('[data-act=up-open]');pg.fill('#ut','double tap')
    pg.evaluate("(()=>{const b=document.querySelector('#sv');b.click();b.click()})()");pg.wait_for_timeout(4000)
    res.append(('double-tap Save update (slow net) -> updates saved',len([e for e in DB['design_events'] if e.get('body')=='double tap'])))
    pg.click('#ln-blouse- [data-act=sm-send]');pg.evaluate("(()=>{const b=document.querySelector('#sm-save');b.click();b.click()})()");pg.wait_for_timeout(5000)
    res.append(('double-tap Send sample -> rounds created',len(DB['sample_rounds'])-r0))
    pg.click('[data-act=back]');pg.click('[data-act=new-design]:visible');pg.fill('#nd-name','Dup test');pg.evaluate("(()=>{const b=document.querySelector('#nd-save');b.click();b.click()})()");pg.wait_for_timeout(5000)
    res.append(('double-tap Create design -> designs created',len([x for x in DB['sarees'] if x['name']=='Dup test'])))
    pg.close()
    # 5. hostile text (script in names/notes) + very long text
    DB.clear();DB.update(seed());DB['sarees'][0]['name']='<img src=x onerror="window.__x=1">'+'Very long design name '*8;DB['design_events'][0]['body']='<script>window.__x=2</script>'+'x'*3000
    DB['vendors'][0]['name']='"><svg onload=window.__x=3>';pg=b.new_page(viewport={'width':360,'height':740});pg.on('pageerror',lambda e:errs.append('xss '+str(e)))
    pg.route('**/*',lambda r,q: handle(r,q) if 'supabase.co' in q.url else r.continue_());login(pg)
    for t in['designs','today','production']:pg.click(f'nav [data-v={t}]')
    pg.click('nav [data-v=designs]');pg.click('#cd-s1');pg.wait_for_timeout(300)
    res.append(('script injection ran?',pg.evaluate('window.__x||false')));res.append(('long text -> page wider than screen?',pg.evaluate('document.documentElement.scrollWidth>innerWidth')))
    pg.close()
    # 6. expired session mid-use
    DB.clear();DB.update(seed());pg=b.new_page();exp={'n':0}
    def hexp(r,q):
        if '/rest/v1/workstreams' in q.url and q.method=='POST' and exp['n']==0:exp['n']=1;return r.fulfill(status=401,content_type='application/json',body='{"message":"JWT expired"}')
        return handle(r,q)
    pg.route('**/*',lambda r,q: hexp(r,q) if 'supabase.co' in q.url else r.continue_());login(pg)
    pg.click('nav [data-v=designs]');pg.click('#cd-s1');pg.click('[data-act=add-comp] >> nth=0');pg.wait_for_timeout(800)
    res.append(('expired login during save -> retried and saved',exp['n']==1 and len([w for w in DB['workstreams'] if w['saree_id']=='s1'])>2));pg.close()
    b.close()
for k,v in res:print(f'{k}: {round(v,2) if isinstance(v,float) else v}')
print('JS ERRORS:',errs or 'none')
