import json, sys, datetime, re, urllib.parse as up
from playwright.sync_api import sync_playwright

APP = 'file:///home/claude/uvs/index.html'
OUT = '/home/claude/shots/u-'
T = datetime.date.today()
d = lambda n: (T + datetime.timedelta(days=n)).isoformat()
ts = lambda n: (datetime.datetime.now() + datetime.timedelta(days=n)).isoformat()
ROLE = sys.argv[1] if len(sys.argv) > 1 else 'owner'

def seed():
    return {
    'sarees': [
      {'id':'s1','code':'D-001','name':'Checks with Zari and a really long design name','product':'Saree','fabric':'40s cotton','saree_type':'Weave','stage':'Sampling','manual_stage':'Sampling','design_begin_date':d(-53),'image_url':None,'created_at':ts(-53),'colours':'Maroon, gold'},
      {'id':'s2','code':'D-002','name':'Black Ikkat','product':'Saree','fabric':'Silk','stage':'Design Approved','manual_stage':'Design Approved','image_url':None,'created_at':ts(-85)},
      {'id':'s3','code':'D-003','name':'Zeenat Anarkali Suit','product':'Suit','fabric':'Chanderi','stage':'CAD Stage','manual_stage':'CAD Stage','suit_type':'Unstitched','image_url':None,'created_at':ts(-10)},
      {'id':'s4','code':'D-004','name':'Old Done One','product':'Saree','stage':'Done','manual_stage':'Done','image_url':None,'created_at':ts(-200)},
      {'id':'s5','code':'D-005','name':'Binned','product':'Saree','stage':'','image_url':None,'created_at':ts(-5),'deleted_at':ts(-1),'deleted_by':'u1','delete_reason':'Duplicate'}],
    'workstreams': [
      {'id':'w1','saree_id':'s1','componenttype':'mainsaree','manufacturer':'Guddu Textiles Private Limited','vendor_id':'v1','status':'onvendor','next_action_date':d(-3),'iteration_count':2,'updated_at':ts(-3)},
      {'id':'w2','saree_id':'s1','componenttype':'blouse','manufacturer':'Suresh','vendor_id':'v4','status':'onme','next_action_date':None,'iteration_count':1},
      {'id':'w3','saree_id':'s2','componenttype':'mainsaree','manufacturer':'Jhandawala','vendor_id':'v2','status':'onvendor','next_action_date':d(0),'iteration_count':1},
      {'id':'w6','saree_id':'s3','componenttype':'kurta','manufacturer':'Meera','vendor_id':'v3','status':'onme','next_action_date':d(1),'iteration_count':1},
      {'id':'w4','saree_id':'s3','componenttype':'dupatta','manufacturer':'Meera','vendor_id':'v3','status':'onvendor','next_action_date':None,'iteration_count':1},
      {'id':'w5','saree_id':'s3','componenttype':'embroidery','manufacturer':'Ustad Rafiq','vendor_id':'v5','status':'onvendor','next_action_date':d(4),'iteration_count':1}],
    'vendors': [{'id':'v1','name':'Guddu Textiles Private Limited','phone':'9876543210','city':'Surat','active':True},{'id':'v2','name':'Jhandawala','active':True},{'id':'v3','name':'Meera','active':True},{'id':'v4','name':'Suresh','active':True},{'id':'v5','name':'Ustad Rafiq','active':True},{'id':'v6','name':'Guddu','active':True}],
    'manufacturers': [{'id':'m1','vendor_id':'v1','name':'Guddu Textiles Private Limited','category':'mainsaree'},{'id':'m2','vendor_id':'v2','name':'Jhandawala','category':'mainsaree'},
      {'id':'m3','vendor_id':'v3','name':'Meera','category':'dupatta'},{'id':'m4','vendor_id':'v4','name':'Suresh','category':'blouse'},{'id':'m5','vendor_id':'v5','name':'Ustad Rafiq','category':'embroidery'},{'id':'m6','vendor_id':'v6','name':'Guddu','category':'mainsaree'}],
    'sample_rounds': [
      {'id':'r1','saree_id':'s1','componenttype':'mainsaree','round_no':1,'vendor':'Guddu Textiles Private Limited','vendor_id':'v1','status':'rejected','sent_date':d(-20),'received_date':d(-12),'due_date':d(-13),'changes':['Pallu change','Colour share change'],'note':'Pallu too heavy','photo_url':None,'voice_url':None},
      {'id':'r2','saree_id':'s1','componenttype':'mainsaree','round_no':2,'vendor':'Guddu Textiles Private Limited','vendor_id':'v1','status':'withvendor','sent_date':d(-10),'due_date':d(-3),'changes':[]},
      {'id':'r3','saree_id':'s3','componenttype':'embroidery','round_no':1,'vendor':'Ustad Rafiq','vendor_id':'v5','status':'received','sent_date':d(-8),'received_date':d(0),'due_date':d(-1),'changes':[]},
      {'id':'r4','saree_id':'s2','componenttype':None,'colour_scheme_id':None,'round_no':1,'vendor':'Jhandawala','vendor_id':'v2','status':'approved','sent_date':d(-30),'received_date':d(-20),'decided_date':d(-20),'due_date':d(-21),'changes':[]},
      {'id':'r5','saree_id':'s2','componenttype':None,'colour_scheme_id':'c1','round_no':1,'vendor':'Jhandawala','vendor_id':'v2','status':'withvendor','sent_date':d(-2),'due_date':d(5),'changes':[]}],
    'design_events': [{'id':'e1','saree_id':'s1','event_type':'update','body':'Pallu change — make it lighter','update_types':['Pallu change'],'created_by':'u1','created_at':ts(-2),'is_important':True},
      {'id':'e2','saree_id':'s2','event_type':'sample','body':'Full sample approved in round 1','created_by':'u2','created_at':ts(-20),'is_important':True}],
    'reminders': [{'id':'m-1','saree_id':'s2','due_date':d(-1),'note':'Call about lot size','assigned_to':'u2','status':'open'},{'id':'m-2','saree_id':'s3','due_date':d(3),'note':'Check dupatta colour','assigned_to':None,'status':'open'}],
    'colour_schemes': [{'id':'c1','name':'Festive reds','colours':['Red','Maroon','Gold'],'status':'Awaiting approval','created_at':ts(-5)}],
    'colourways': [{'id':'cw1','saree_id':'s2','colour_scheme_id':'c1','status':'Open'}],
    'production_runs': [], 'production_lines': [],
    'staff_members': [{'user_id':'u1','name':'Saharsh N','role':'owner','is_active':True},{'user_id':'u2','name':'Ramesh','role':'staff','is_active':True}],
    }
DB = seed()
calls = []
n = [0]
def filt(rows, qs):
    out = rows
    for k, v in qs.items():
        if k in ('select','order','on_conflict','limit'): continue
        v = v[0]
        if v.startswith('eq.'): out = [r for r in out if str(r.get(k)) == v[3:]]
    return out

def handle(route, req):
    u, m = req.url, req.method
    pd = '' if '/storage/' in u else (req.post_data or '')
    calls.append((m, u.split('.co')[-1][:100], pd[:600]))
    j = lambda b, s=200: route.fulfill(status=s, content_type='application/json', body=json.dumps(b))
    if '/rpc/owner_exists' in u: return j(True)
    if '/rpc/list_staff_names' in u: return j([{'user_id':'u1','name':'Saharsh N','role':'owner'},{'user_id':'u2','name':'Ramesh','role':'staff'}])
    if '/rpc/list_all_staff' in u: return j([dict(x) for x in DB['staff_members']])
    if '/rpc/merge_vendors' in u:
        b=json.loads(req.post_data);fr,to=b['p_from'],b['p_to'];nm_=[v for v in DB['vendors'] if v['id']==to][0]['name']
        for t in ('workstreams','sample_rounds','production_lines'):
            for r in DB.get(t,[]):
                if r.get('vendor_id')==fr: r['vendor_id']=to
        DB['vendors']=[v for v in DB['vendors'] if v['id']!=fr];DB['manufacturers']=[m for m in DB['manufacturers'] if m.get('vendor_id')!=fr];return route.fulfill(status=204,body='')
    if '/rpc/resolve_staff_login' in u: return j('u-x@saree-tracker.internal')
    if '/auth/v1/token' in u:
        body = json.loads(req.post_data)
        if body.get('password') != '1234': return j({'error_description':'Invalid login credentials'}, 400)
        return j({'access_token':'x.y.z','refresh_token':'r','expires_in':3600,'user':{'id':'u1' if ROLE=='owner' else 'u2'}})
    if '/auth/v1/logout' in u: return route.fulfill(status=204, body='')
    if '/storage/' in u: return j({'Key':'x'})
    mt = re.search(r'/rest/v1/([a-z_]+)\??(.*)$', u)
    if not mt: return j({'message':'unmocked '+u}, 404)
    t, qs = mt.group(1), up.parse_qs(mt.group(2))
    rows = DB.setdefault(t, [])
    if m == 'GET': return j(filt(rows, qs))
    if m == 'POST':
        body = json.loads(req.post_data); items = body if isinstance(body, list) else [body]; out = []
        for it in items:
            if t == 'workstreams':
                ex = [r for r in rows if r['saree_id']==it['saree_id'] and r['componenttype']==it['componenttype']]
                if ex: ex[0].update(it); out.append(ex[0]); continue
            n[0] += 1; it = {'id': f'{t[:3]}{n[0]}', 'created_at': datetime.datetime.now().isoformat(), **it}
            if t == 'sarees': it.setdefault('code', f'D-0{n[0]}')
            if t == 'sample_rounds': it.setdefault('changes', [])
            rows.append(it); out.append(it)
        return j(out, 201)
    if m == 'PATCH':
        body = json.loads(req.post_data)
        for r in filt(rows, qs): r.update(body)
        return route.fulfill(status=204, body='')
    if m == 'DELETE':
        rm = filt(rows, qs); DB[t] = [r for r in rows if r not in rm]; return route.fulfill(status=204, body='')
    return j({'message':'unmocked'}, 404)

errs = []
def shot(pg, name, full=True): pg.screenshot(path=f'{OUT}{ROLE}-{name}.png', full_page=full)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for vp, tag in [({'width':1440,'height':900}, 'd'), ({'width':390,'height':844}, 'm')]:
        DB.clear(); DB.update(seed())
        pg = b.new_page(viewport=vp)
        pg.on('console', lambda msg: msg.type=='error' and errs.append(tag+' '+msg.text))
        pg.on('pageerror', lambda e: errs.append(tag+' PAGEERROR '+str(e)))
        pg.route('**/*', lambda r, q: handle(r, q) if 'supabase.co' in q.url else r.continue_())
        pg.goto(APP); pg.wait_for_timeout(500)
        pg.click('text=' + ('Saharsh N' if ROLE=='owner' else 'Ramesh'))
        for k in '1234': pg.keyboard.press(k)
        pg.keyboard.press('Enter'); pg.wait_for_timeout(800)
        shot(pg, f'{tag}-1home')
        def nav(t):
            if tag=='m' and t in ('dash','colours','production','updates'):
                pg.click('nav [data-act=more]'); pg.wait_for_timeout(150); pg.click(f'#modal [data-act=go][data-v={t}]')
            else: pg.click(f'nav [data-v={t}]')
            pg.wait_for_timeout(250)
        if ROLE == 'owner':
            for t in ['today','designs','samples','vendors','dash','colours','production','updates']:
                nav(t); shot(pg, f'{tag}-2{t}')
            nav('designs'); pg.click('#cd-s1'); pg.wait_for_timeout(400); shot(pg, f'{tag}-3design')
            # update form opens on tap; text survives other changes on the page
            pg.click('[data-act=up-open]'); pg.click('[data-act=up-type][data-v="Pallu change"]'); pg.fill('#ut', 'Lighter pallu please'); pg.fill('#rd', d(2)); pg.wait_for_timeout(100); pg.fill('#rn', 'Call Guddu')
            pg.click('[data-act=p-open][data-v="s1:blouse:"]'); pg.wait_for_timeout(300)
            assert pg.input_value('#ut') == 'Lighter pallu please', 'note lost on rerender'
            pg.set_input_files('#up-file', '/home/claude/uvs/icon-192.png'); pg.wait_for_timeout(300); shot(pg, f'{tag}-3b-form')
            pg.click('#sv'); pg.wait_for_timeout(700); shot(pg, f'{tag}-4saved')
            # blouse: first sample; saree: came back -> needs changes -> decide later -> send next round
            pg.click('#ln-blouse- [data-act=sm-send]'); pg.wait_for_timeout(300); shot(pg, f'{tag}-5send', False); pg.click('#sm-save'); pg.wait_for_timeout(600)
            pg.click('#ln-mainsaree- [data-act=sm-back]'); pg.fill('#st-note','Looks close'); pg.click('#st-save'); pg.wait_for_timeout(300)
            assert [r for r in DB['sample_rounds'] if r['id']=='r2'][0].get('back_note')=='Looks close'
            pg.click('#ln-mainsaree- [data-act=sm-no]'); pg.wait_for_timeout(300)
            pg.click('[data-act=sm-chg][data-v="Butta size change"]'); pg.fill('#sm-note', 'Smaller butta'); pg.click('[data-act=sm-later][data-v="1"]'); pg.wait_for_timeout(100)
            assert pg.input_value('#sm-note') == 'Smaller butta'
            shot(pg, f'{tag}-6later', False); pg.click('#sm-save'); pg.wait_for_timeout(700)
            r2=[r for r in DB['sample_rounds'] if r['id']=='r2'][0]; assert r2['status']=='rejected' and r2.get('decide_by'), 'decide later not saved'
            assert not [r for r in DB['sample_rounds'] if r['saree_id']=='s1' and r['componenttype']=='mainsaree' and r['round_no']==3], 'round 3 sent too early'
            pg.click('#ln-design- [data-act=sm-send]'); pg.wait_for_timeout(300); pg.click('#sm-save'); pg.wait_for_timeout(600)
            pg.select_option('#cw-pick', 'c1'); pg.click('[data-act=cw-add]'); pg.wait_for_timeout(500)
            pg.click('[data-act=p-open][data-v="s1:mainsaree:"]'); pg.wait_for_timeout(300)
            shot(pg, f'{tag}-7design-after')
            pg.click('[data-act=edit-d]'); pg.fill('#ed-c', 'Maroon, gold, cream'); pg.click('#dlg-ok'); pg.wait_for_timeout(400)
            pg.click('[data-act=link]'); pg.wait_for_timeout(200); pg.click('.lkc >> nth=0', force=True); pg.click('#dlg-ok'); pg.wait_for_timeout(500)
            pg.click('[data-act=back]'); pg.wait_for_timeout(300)
            # Today: needs-changes item shows; send round 3 from there
            nav('today'); shot(pg, f'{tag}-8today')
            pg.click('#view [data-act=sm-send][data-id=s1][data-k=mainsaree]'); pg.wait_for_timeout(300); pg.click('#sm-save'); pg.wait_for_timeout(600)
            assert [r for r in DB['sample_rounds'] if r['saree_id']=='s1' and r['componenttype']=='mainsaree' and r['round_no']==3], 'round 3 not sent'
            pg.click('.due-btn >> nth=0'); pg.wait_for_timeout(200); shot(pg, f'{tag}-8b-today-edit')
            # vendor visit for Guddu Textiles: tick round 3 came back + full sample came back
            nav('today'); pg.click('[data-act=tg][data-v=vendor]'); pg.wait_for_timeout(200); shot(pg, f'{tag}-8c-byvendor'); pg.click('#view [data-act=visit][data-v=v1]'); pg.wait_for_timeout(300)
            pg.click('#modal [data-act=vv-back] >> nth=0'); pg.click('#modal [data-act=vv-back] >> nth=1'); pg.wait_for_timeout(100); shot(pg, f'{tag}-9visit', False)
            pg.click('#vv-save'); pg.wait_for_timeout(700)
            assert len([r for r in DB['sample_rounds'] if r.get('vendor_id')=='v1' and r['status']=='received'])>=2, 'visit did not mark came back'
            pg.click('[data-act=tg][data-v=date]')
            pg.click('#view [data-act=sm-ok] >> nth=0'); pg.click('#st-save'); assert pg.inner_text('#st-err'), 'approve without note allowed'
            pg.fill('#st-note','Pallu as is, colours final'); pg.click('#st-save'); pg.wait_for_timeout(300); pg.click('#toast [data-act=undo]'); pg.wait_for_timeout(300)
            pg.click('#view [data-act=sm-ok] >> nth=0'); pg.fill('#st-note','Final'); pg.click('#st-save'); pg.wait_for_timeout(300)
            assert [r for r in DB['sample_rounds'] if r.get('outcome_note')=='Final'], 'approve note not saved'
            nav('samples'); shot(pg, f'{tag}-9b-samples')
            nav('today'); pg.click('[data-act=cleanup]'); pg.wait_for_timeout(300); shot(pg, f'{tag}-9c-cleanup', False); pg.click('#cl-save'); pg.wait_for_timeout(700)
            # colours approve + production
            nav('colours'); pg.click('[data-act=cs-st][data-v=Approved]'); pg.wait_for_timeout(200)
            nav('production'); pg.click('[data-act=run-new]'); pg.wait_for_timeout(300)
            pg.fill('.pf-q >> nth=0', '120'); pg.click('#dlg-ok'); pg.wait_for_timeout(600); shot(pg, f'{tag}-11production')
            # vendors: merge + new
            nav('vendors'); pg.click('#view [data-act=ven][data-v=v1]'); pg.wait_for_timeout(300); shot(pg, f'{tag}-12vendor', False)
            pg.click('[data-act=ven-edit]'); pg.wait_for_timeout(200); pg.fill('#vf-t', 'Surat'); pg.click('#dlg-ok'); pg.wait_for_timeout(400)
            pg.click('#view [data-act=ven][data-v=v6]'); pg.wait_for_timeout(200); pg.click('[data-act=ven-edit]'); pg.select_option('#vf-m','v1')
            pg.once('dialog', lambda dg: dg.accept()); pg.click('#dlg-ok'); pg.wait_for_timeout(600)
            assert not [v for v in DB['vendors'] if v['id']=='v6'], 'merge failed'
            pg.click('[data-act=ven-new]'); pg.fill('#vf-n', 'New Weaver'); pg.click('label:has(.vf-c[value=bottom])'); pg.fill('#vf-p','9999999999'); pg.click('#dlg-ok'); pg.wait_for_timeout(400)
            # search from anywhere
            pg.click('[data-act=gsearch]'); pg.fill('#gs','zeenat'); pg.wait_for_timeout(200); shot(pg, f'{tag}-13search', False)
            pg.click('#gs-res [data-act=open] >> nth=0'); pg.wait_for_timeout(400); shot(pg, f'{tag}-14suit')
            assert 'Kurta' in pg.inner_text('#dp-comps') or 'Dupatta' in pg.inner_text('#dp-comps')
            # new suit + hold + trash/restore
            nav('designs'); pg.click('[data-act=new-design]'); pg.wait_for_timeout(200)
            pg.fill('#nd-name', 'Test suit'); pg.select_option('#nd-p','Suit'); pg.wait_for_timeout(150); pg.select_option('#nd-k','Semi-stitched'); pg.click('[data-act=nd-stage][data-v="CAD Stage"]'); shot(pg, f'{tag}-15newsuit', False)
            pg.click('#nd-save'); pg.wait_for_timeout(700); shot(pg, f'{tag}-16newsuit-page')
            assert [x for x in DB['sarees'] if x['name']=='Test suit' and x.get('suit_type')=='Semi-stitched'], 'suit kind not saved'
            pg.click('[data-act=hold]'); pg.wait_for_timeout(300); pg.click('[data-act=hold]'); pg.wait_for_timeout(300)
            pg.click('[data-act=del-d]'); pg.fill('#dl-r','test'); pg.click('#dlg-ok'); pg.wait_for_timeout(500)
            nav('designs'); pg.click('[data-act=trash]'); pg.wait_for_timeout(200); pg.click('[data-act=restore] >> nth=0'); pg.wait_for_timeout(300)
            nav('dash'); shot(pg, f'{tag}-17dash')
            pg.click('[data-act=menu]'); pg.wait_for_timeout(200); shot(pg, f'{tag}-18menu', False); pg.click('#modal [data-act=logins]'); pg.wait_for_timeout(400); pg.keyboard.press('Escape')
            pg.click('[data-act=menu]'); pg.click('#modal [data-act=mode][data-v=staff]'); pg.wait_for_timeout(300); shot(pg, f'{tag}-19staffview')
        else:
            pg.click('[data-act=staff-note] >> nth=0'); pg.fill('#st-note','Vendor says 2 more days'); pg.click('#st-save'); pg.wait_for_timeout(500)
            assert [e for e in DB['design_events'] if e.get('body')=='Vendor says 2 more days'], 'staff note not saved'
            pg.click('[data-act=s-qdate] >> nth=0'); pg.wait_for_timeout(500)
            pg.click('[data-act=staff-group][data-v=vendor]'); pg.wait_for_timeout(300); shot(pg, f'{tag}-2byvendor')
            pg.click('[data-act=staff-group][data-v=urgency]'); pg.wait_for_timeout(300)
            pg.click('[data-act=s-done] >> nth=0'); pg.wait_for_timeout(200); shot(pg, f'{tag}-3confirm', False)
            pg.click('#cf-ok'); pg.wait_for_timeout(700); shot(pg, f'{tag}-4after')
        pg.close()
    b.close()
print('ERRORS:', errs or 'none')
for c in calls:
    if c[0] not in ('GET',) and 'token' not in c[1] and 'rpc' not in c[1]: print(c)
