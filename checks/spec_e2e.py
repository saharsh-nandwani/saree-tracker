import sys,json
ROLE_ARG=sys.argv[1] if len(sys.argv)>1 else 'owner'
sys.argv=['x','owner']
exec(open('/home/claude/scripts/uvs_e2e.py').read().split('errs = []')[0])
ROLE=ROLE_ARG
_seed=seed
def seed():
    s=_seed()
    for z in s['sarees']:
        z['stage']={'Sampling':'Sampling','Design Approved':'Production','CAD Stage':'Design created','Done':'Production'}.get(z.get('stage'),'Design created')
        if z['product']=='Suit': z['product']='Top and Dupatta'
    s['staff_members']=[{'user_id':'u1','name':'Saharsh N','role':'owner','is_active':True},{'user_id':'u2','name':'Ramesh','role':'staff','is_active':True},{'user_id':'u3','name':'Jhandawala','role':'vendor','is_active':True,'vendor_id':'v2'}]
    s['reminders'].append({'id':'m-3','saree_id':'s2','due_date':d(-1),'note':'Send lot plan','assigned_vendor':'v2','status':'open','created_at':ts(-1)})
    s['production_lines']=[{'id':'pl1','saree_id':'s2','vendor_id':'v2','vendor':'Jhandawala','quantity_pcs':100,'status':'In production','created_at':ts(-3)}]
    return s
USERS={'owner':('Saharsh N','u1'),'staff':('Ramesh','u2'),'vendor':('Jhandawala','u3')}
_h=handle
def handle(route,req):
    u=req.url
    if '/auth/v1/token' in u and (json.loads(req.post_data).get('password')=='1234' or 'refresh_token' in u):
        return route.fulfill(status=200,content_type='application/json',body=json.dumps({'access_token':'x.y.z','refresh_token':'r','expires_in':3600,'user':{'id':USERS[ROLE][1]}}))
    if '/rpc/list_staff_names' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps([{'user_id':x['user_id'],'name':x['name'],'role':x['role']} for x in DB['staff_members'] if x['role']!='vendor']))
    if '/rpc/vendor_login_name' in u: return route.fulfill(status=200,content_type='application/json',body=json.dumps(next((x['name'] for x in DB['staff_members'] if x['user_id']==json.loads(req.post_data)['p_uid']),None)))
    if '/rpc/vendor_followup_done' in u:
        i=json.loads(req.post_data)['p_id'];[r.update(status='vendor_done') for r in DB['reminders'] if r['id']==i];return route.fulfill(status=204,body='')
    if '/rpc/vendor_production_done' in u:
        i=json.loads(req.post_data)['p_id'];[r.update(status='Done') for r in DB['production_lines'] if r['id']==i];return route.fulfill(status=204,body='')
    if '/rpc/delete_vendor' in u:
        i=json.loads(req.post_data)['p_id'];DB['vendors']=[v for v in DB['vendors'] if v['id']!=i];return route.fulfill(status=204,body='')
    if '/rpc/delete_colour_scheme' in u:
        i=json.loads(req.post_data)['p_id'];DB['colour_schemes']=[v for v in DB['colour_schemes'] if v['id']!=i];return route.fulfill(status=204,body='')
    if '/rpc/add_vendor_login' in u: return route.fulfill(status=200,content_type='application/json',body='"u9"')
    return _h(route,req)
errs=[]
from playwright.sync_api import sync_playwright
def shot(pg,n,full=True): pg.screenshot(path=f'/home/claude/shots/s-{ROLE}-{n}.png',full_page=full)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for vp,tag in [({'width':1366,'height':900},'d'),({'width':390,'height':844},'m')]:
        DB.clear();DB.update(seed())
        pg=b.new_page(viewport=vp);pg.on('pageerror',lambda e:errs.append(tag+' '+str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(tag+' '+m.text))
        pg.route('**/*',lambda r,q: handle(r,q) if 'supabase.co' in q.url else r.continue_())
        pg.goto(APP+('?v=u3' if ROLE=='vendor' else ''));pg.wait_for_timeout(400)
        if ROLE!='vendor':pg.click('text='+USERS[ROLE][0])
        for k in '1234':pg.keyboard.press(k)
        pg.keyboard.press('Enter');pg.wait_for_timeout(700);shot(pg,f'{tag}-1home')
        def nav(t):
            if tag=='m' and t in ('production','data','updates'):
                pg.click('nav [data-act=more]');pg.wait_for_timeout(150);pg.click(f'#modal [data-act=go][data-v={t}]')
            else: pg.click(f'nav [data-v={t}]')
            pg.wait_for_timeout(250)
        if ROLE=='owner':
            for t in ['designs','today','production','vendors','data']: nav(t);shot(pg,f'{tag}-2{t}')
            nav('designs');pg.click('[data-act=new-design]:visible');pg.fill('#nd-name','Spec test');pg.select_option('#nd-p','Semi stitch');pg.click('[data-act=nd-method][data-v=Weaving]');pg.click('[data-act=nd-sale][data-v=Wholesale]');pg.click('[data-act=nd-method][data-v=Embroidery]')
            pg.select_option('#nd-v','__other');pg.wait_for_timeout(100);pg.fill('#nd-name','Spec test');pg.fill('#nd-vo','Zanda');shot(pg,f'{tag}-3new',False);pg.click('#nd-save');pg.wait_for_timeout(700)
            x=[s for s in DB['sarees'] if s['name']=='Spec test'][0];assert x.get('sale_type')==['Wholesale'],x;assert x['method']==['Weaving','Embroidery'] and x['product']=='Semi stitch',x
            assert [v for v in DB['vendors'] if v['name']=='Zanda'],'other vendor not added'
            pg.click('[data-act=up-open]');pg.click('[data-act=up-type][data-v="Pallu change"]');pg.fill('#ut','Lighter pallu')
            pg.select_option('#ust','Production');pg.wait_for_timeout(200);pg.fill('#upc','150');pg.fill('#rd',d(3));pg.wait_for_timeout(150)
            vz=[v for v in DB['vendors'] if v['name']=='Zanda'][0]['id'];pg.select_option('#ra','v:'+vz);shot(pg,f'{tag}-4update')
            pg.click('#sv');pg.wait_for_timeout(800)
            x=[s for s in DB['sarees'] if s['name']=='Spec test'][0];assert x['stage']=='Production' and x.get('production_pcs')==150,x
            assert [l for l in DB['production_lines'] if l['saree_id']==x['id'] and l['quantity_pcs']==150],'no production line'
            assert [r for r in DB['reminders'] if r.get('assigned_vendor')==vz],'follow-up not assigned to vendor'
            shot(pg,f'{tag}-5design')
            pg.click('[data-act=back]');nav('designs');pg.click('[data-act=sel-on]');pg.click('#cd-s4');pg.click('[data-act=sel-trash]');pg.click('#cf-ok');pg.wait_for_timeout(500)
            assert [s for s in DB['sarees'] if s['id']=='s4'][0].get('deleted_at'),'bulk trash failed'
            nav('dash');pg.click('[data-act=rg][data-v="30"]');shot(pg,f'{tag}-6dash')
            nav('production');pg.click('[data-act=np-open]');pg.select_option('#np-v','v2');pg.fill('.np-q >> nth=0','40');pg.fill('.np-c >> nth=0','Red');shot(pg,f'{tag}-7newprod',False);pg.click('#np-save');pg.wait_for_timeout(600)
            nav('data');pg.click('[data-act=dt][data-v=samples]');shot(pg,f'{tag}-8data')
            nav('vendors');pg.click('#view [data-act=ven][data-v=v2]');pg.wait_for_timeout(200);shot(pg,f'{tag}-9vendor',False);pg.fill('#vl-pin','4321');pg.click('[data-act=vl-add]');pg.wait_for_timeout(300)
        elif ROLE=='staff':
            assert pg.locator('nav [data-v=data]').count()==0,'staff sees UVS Data'
            nav('today');shot(pg,f'{tag}-2followups');nav('designs');pg.click('#cd-s1');pg.wait_for_timeout(300)
            assert pg.locator('[data-act=edit-d]').count()==0 and pg.locator('[data-act=del-d]').count()==0,'staff can edit/delete'
            pg.click('[data-act=up-open]');pg.fill('#ut','Staff note');pg.click('#sv');pg.wait_for_timeout(500);shot(pg,f'{tag}-3design')
        else:
            shot(pg,f'{tag}-2work');pg.click('[data-act=vf-done] >> nth=0');pg.wait_for_timeout(400)
            assert [r for r in DB['reminders'] if r['status']=='vendor_done']
            pg.click('nav [data-v=vdesigns]');pg.wait_for_timeout(200);pg.click('#view .card >> nth=0');pg.wait_for_timeout(300);shot(pg,f'{tag}-3design')
            assert pg.locator('[data-act=up-open]').count()==0,'vendor can add updates'
            pg.click('[data-act=back]');pg.click('nav [data-v=vprod]');pg.click('[data-act=vp-done] >> nth=0');pg.wait_for_timeout(300)
            pg.click('[data-act=vp-open]');pg.fill('#vp-c','Blue');pg.fill('#vp-n','60');pg.click('#dlg-ok');pg.wait_for_timeout(400);shot(pg,f'{tag}-4prod')
            assert [l for l in DB['production_lines'] if l.get('status')=='Proposed' and l.get('added_by_vendor')],'vendor production not added'
        pg.close()
    b.close()
print('ERRORS',errs or 'none')
