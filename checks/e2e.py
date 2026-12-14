import json, sys, datetime
from playwright.sync_api import sync_playwright

APP = 'file:///home/claude/build/index.html'
OUT = '/home/claude/shots/'
T = datetime.date.today()
d = lambda n: (T + datetime.timedelta(days=n)).isoformat()

ROLE = sys.argv[1] if len(sys.argv) > 1 else 'owner'
SAREES = [
  {'id':'s1','name':'Checks with Zari','product':'Saree','fabric':'40s cotton','saree_type':'Weave','stage':'Sampling','design_begin_date':d(-53),'image_url':None,'created_at':'2026-01-01'},
  {'id':'s2','name':'Black Ikkat','product':'Saree','fabric':'Silk','saree_type':'Print','stage':'Production','design_begin_date':d(-85),'image_url':None,'created_at':'2026-01-02'},
  {'id':'s3','name':'Zeenat Anarkali Suit','product':'Suit','fabric':'Chanderi','stage':'CAD Stage','design_begin_date':d(-10),'image_url':None,'created_at':'2026-01-03'},
  {'id':'s4','name':'Old Done One','product':'Saree','stage':'Done','image_url':None,'created_at':'2026-01-04'},
]
WS = [
  {'id':'w1','saree_id':'s1','componenttype':'mainsaree','manufacturer':'Guddu','status':'onvendor','next_action_date':d(-3),'iteration_count':2},
  {'id':'w2','saree_id':'s1','componenttype':'blouse','manufacturer':'Suresh','status':'onme','next_action_date':None,'iteration_count':1},
  {'id':'w3','saree_id':'s2','componenttype':'mainsaree','manufacturer':'Jhandawala','status':'onvendor','next_action_date':d(0),'iteration_count':1},
  {'id':'w4','saree_id':'s3','componenttype':'dupatta','manufacturer':'Meera','status':'onvendor','next_action_date':None,'iteration_count':1},
  {'id':'w5','saree_id':'s3','componenttype':'embroidery','manufacturer':'Ustad Rafiq','status':'onvendor','next_action_date':d(4),'iteration_count':1},
]
SR = [
  {'id':'r1','saree_id':'s1','componenttype':'mainsaree','round_no':1,'vendor':'Guddu','status':'rejected','sent_date':d(-20),'received_date':d(-12),'due_date':d(-13),'changes':['Pallu change','Colour change'],'note':'Pallu too heavy','photo_url':None,'voice_url':None},
  {'id':'r2','saree_id':'s1','componenttype':'mainsaree','round_no':2,'vendor':'Guddu','status':'withvendor','sent_date':d(-10),'due_date':d(-3),'changes':[]},
  {'id':'r3','saree_id':'s3','componenttype':'embroidery','round_no':1,'vendor':'Ustad Rafiq','status':'received','sent_date':d(-8),'received_date':d(0),'due_date':d(-1),'changes':[]},
  {'id':'r4','saree_id':'s2','componenttype':None,'round_no':1,'vendor':'Jhandawala','status':'withvendor','sent_date':d(-2),'due_date':d(5),'changes':[]},
]
MF = [{'id':'m1','name':'Guddu','category':'mainsaree'},{'id':'m2','name':'Jhandawala','category':'mainsaree'},{'id':'m3','name':'Meera','category':'dupatta'}]
calls = []

def handle(route, req):
    u, m = req.url, req.method
    pd = '' if '/storage/' in u else (req.post_data or '')
    calls.append((m, u.split('.co')[-1][:90], pd[:160]))
    j = lambda b, s=200: route.fulfill(status=s, content_type='application/json', body=json.dumps(b))
    if 'fonts.g' in u: return route.fulfill(status=200, body='')
    if '/rpc/owner_exists' in u: return j(True)
    if '/rpc/list_staff_names' in u: return j([{'user_id':'u1','name':'Saharsh N','role':'owner'},{'user_id':'u2','name':'Ramesh','role':'staff'}])
    if '/rpc/resolve_staff_login' in u: return j('u-x@saree-tracker.internal')
    if '/auth/v1/token' in u:
        body = json.loads(req.post_data)
        if body.get('password') != '1234': return j({'error_description':'Invalid login credentials'}, 400)
        uid = 'u1' if ROLE=='owner' else 'u2'
        return j({'access_token':'x.y.z','refresh_token':'r','expires_in':3600,'user':{'id':uid}})
    if '/staff_members' in u:
        return j([{'user_id':'u1','name':'Saharsh N','role':'owner','is_active':True}] if ROLE=='owner' else [{'user_id':'u2','name':'Ramesh','role':'staff','is_active':True}])
    if '/rest/v1/sarees' in u and m=='GET': return j(SAREES)
    if '/rest/v1/workstreams' in u and m=='GET': return j(WS)
    if '/rest/v1/manufacturers' in u and m=='GET': return j(MF)
    if '/rest/v1/sample_rounds' in u and m=='GET': return j(SR)
    if '/rest/v1/sample_rounds' in u and m=='POST':
        b = json.loads(req.post_data); b['id']='rn'+str(len(calls)); b.setdefault('changes',[]); return j([b], 201)
    if '/rest/v1/sample_rounds' in u and m=='PATCH': return route.fulfill(status=204, body='')
    if '/storage/v1/' in u: return j({'Key':'x'})
    if '/rest/v1/workstreams' in u and m=='POST':
        b = json.loads(req.post_data); b.setdefault('id','new'); return j([b], 201)
    if '/rest/v1/sarees' in u and m=='PATCH': return route.fulfill(status=204, body='')
    if '/rest/v1/sarees' in u and m=='POST':
        b = json.loads(req.post_data); b['id']='s9'; return j([b], 201)
    return j({'message':'unmocked '+u}, 404)

errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for vp, tag in [({'width':1440,'height':900}, 'd'), ({'width':390,'height':844}, 'm')]:
        pg = b.new_page(viewport=vp)
        pg.on('console', lambda msg: msg.type=='error' and errs.append(msg.text))
        pg.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)))
        pg.route('**/*', lambda r, q: handle(r, q) if 'supabase.co' in q.url or 'fonts.g' in q.url else r.continue_())
        pg.goto(APP); pg.wait_for_timeout(500)
        pg.screenshot(path=f'{OUT}{ROLE}-{tag}-1login.png')
        pg.click('text=' + ('Saharsh N' if ROLE=='owner' else 'Ramesh'))
        for k in '9999': pg.keyboard.press(k)
        pg.click('[data-k=ok]'); pg.wait_for_timeout(300)
        pg.screenshot(path=f'{OUT}{ROLE}-{tag}-2wrongpin.png')
        for k in '1234': pg.keyboard.press(k)
        pg.keyboard.press('Enter'); pg.wait_for_timeout(700)
        pg.screenshot(path=f'{OUT}{ROLE}-{tag}-3home.png', full_page=True)
        if ROLE=='owner':
            pg.click('[data-act=view][data-v=samples]' if tag=='d' else '.bn[data-v=samples]'); pg.wait_for_timeout(300)
            pg.screenshot(path=f'{OUT}{ROLE}-{tag}-s1samples.png', full_page=True)
            pg.click('#page [data-act=sm-no] >> nth=0'); pg.wait_for_timeout(300)
            pg.click('[data-act=sm-chg][data-v="Butta size"]'); pg.fill('#sm-note','Make butta smaller')
            pg.click('[data-act=sm-chg][data-v="Colour change"]'); pg.click('[data-act=sm-q][data-n="14"]')
            pg.set_input_files('#sm-file', '/home/claude/build/icon-192.png'); pg.wait_for_timeout(300)
            pg.screenshot(path=f'{OUT}{ROLE}-{tag}-s2reject.png')
            pg.click('#sm-save'); pg.wait_for_timeout(600)
            pg.screenshot(path=f'{OUT}{ROLE}-{tag}-s3after.png', full_page=True)
            pg.click('#page [data-act=sm-back] >> nth=0'); pg.wait_for_timeout(300)
            pg.click('#page [data-act=sm-ok] >> nth=0'); pg.wait_for_timeout(300)
            print('TOAST', pg.eval_on_selector('#toast','e=>e.outerHTML'))
            pg.click('#toast [data-act=undo]', timeout=4000); pg.wait_for_timeout(300)
            pg.screenshot(path=f'{OUT}{ROLE}-{tag}-s4undone.png', full_page=True)
            pg.click('#page [data-act=open][data-id=s1]'); pg.wait_for_timeout(400)
            pg.click('#rpanel [data-act=sm-hist][data-k=mainsaree]'); pg.wait_for_timeout(300)
            pg.screenshot(path=f'{OUT}{ROLE}-{tag}-s5panel.png')
            pg.click('#rpanel [data-act=sm-send][data-k=blouse]'); pg.wait_for_timeout(300)
            pg.screenshot(path=f'{OUT}{ROLE}-{tag}-s6send.png')
            pg.click('#sm-save'); pg.wait_for_timeout(600)
            pg.screenshot(path=f'{OUT}{ROLE}-{tag}-s7panel2.png')
            pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
            pg.click('[data-act=view][data-v=today]' if tag=='d' else '.bn[data-v=today]'); pg.wait_for_timeout(300)
        if ROLE=='owner' and tag=='d':
            pg.click('[data-act=view][data-v=grid]'); pg.wait_for_timeout(300)
            pg.screenshot(path=f'{OUT}{ROLE}-{tag}-4grid.png')
            pg.click('td[data-id=s2][data-col="v:blouse"]'); pg.wait_for_timeout(200)
            pg.screenshot(path=f'{OUT}{ROLE}-{tag}-5picker.png')
            pg.keyboard.press('Escape')
            pg.click('[data-act=view][data-v=kanban]'); pg.wait_for_timeout(300)
            pg.screenshot(path=f'{OUT}{ROLE}-{tag}-6kanban.png')
            pg.click('.kcard >> nth=0'); pg.wait_for_timeout(400)
            pg.screenshot(path=f'{OUT}{ROLE}-{tag}-7panel.png')
            pg.click('#rpanel [data-act=r-status][data-k=blouse][data-v=hold]'); pg.wait_for_timeout(300)
            pg.screenshot(path=f'{OUT}{ROLE}-{tag}-7b-undo.png')
            pg.click('[data-act=undo]'); pg.wait_for_timeout(300)
            pg.click('#rpanel [data-act=r-product][data-v=Suit]'); pg.wait_for_timeout(300)
            pg.screenshot(path=f'{OUT}{ROLE}-{tag}-8panel-suit.png')
            pg.keyboard.press('Escape')
            pg.click('[data-act=new-design] >> nth=0'); pg.wait_for_timeout(300)
            pg.screenshot(path=f'{OUT}{ROLE}-{tag}-9new.png')
            pg.fill('#nd-name','Test new'); pg.click('#nd-save'); pg.wait_for_timeout(600)
            pg.keyboard.press('Escape')
            pg.click('[data-act=mode][data-v=staff]'); pg.wait_for_timeout(300)
            pg.screenshot(path=f'{OUT}{ROLE}-{tag}-10staff.png', full_page=True)
        if ROLE=='owner' and tag=='m':
            pg.click('.bn[data-v=grid]'); pg.wait_for_timeout(300)
            pg.screenshot(path=f'{OUT}{ROLE}-{tag}-4designs.png')
            pg.click('.mrow >> nth=1'); pg.wait_for_timeout(500)
            pg.screenshot(path=f'{OUT}{ROLE}-{tag}-5record.png', full_page=False)
            pg.click('#rpanel [data-act=add-comp] >> nth=0'); pg.wait_for_timeout(300)
            pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
            pg.click('.bn-new'); pg.wait_for_timeout(400)
            pg.screenshot(path=f'{OUT}{ROLE}-{tag}-6new.png')
        if ROLE=='staff':
            pg.click('[data-act=s-qdate] >> nth=0'); pg.wait_for_timeout(800)
            pg.click('[data-act=staff-group][data-v=vendor]'); pg.wait_for_timeout(300)
            pg.screenshot(path=f'{OUT}{ROLE}-{tag}-3b-byvendor.png', full_page=True)
            pg.click('[data-act=staff-group][data-v=urgency]'); pg.wait_for_timeout(300)
            pg.click('[data-act=s-done] >> nth=0'); pg.wait_for_timeout(200)
            pg.screenshot(path=f'{OUT}{ROLE}-{tag}-4confirm.png')
            pg.click('#cf-ok'); pg.wait_for_timeout(600)
            pg.screenshot(path=f'{OUT}{ROLE}-{tag}-5after.png', full_page=True)
        pg.close()
    b.close()
print('ERRORS:', errs or 'none')
for c in calls:
    if c[0] != 'GET': print(c)
