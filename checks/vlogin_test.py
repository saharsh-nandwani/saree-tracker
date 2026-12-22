# Vendor login: create, new PIN, switch off/on (admin) and the vendor's PIN screen.
import json,urllib.parse
exec(open('/home/claude/scripts/spec_e2e.py').read().split('errs=[]')[0].replace("ROLE_ARG=sys.argv[1] if len(sys.argv)>1 else 'owner'","ROLE_ARG='owner'"))
from playwright.sync_api import sync_playwright
errs=[];calls=[]
def h(r,q):
    u=q.url;p=json.loads(q.post_data) if q.post_data and '/rpc/' in u else {}
    ok=lambda:r.fulfill(status=200,content_type='application/json',body='null')
    if '/rpc/add_vendor_login' in u: calls.append(p);DB['staff_members'].append({'user_id':'u9','name':'New','role':'vendor','is_active':True,'vendor_id':p['p_vendor_id']});return ok()
    if '/rpc/set_staff_pin' in u: calls.append(p);return ok()
    if '/rpc/set_staff_active' in u:
        calls.append(p);[x.update(is_active=p['p_active']) for x in DB['staff_members'] if x['user_id']==p['p_user_id']];return ok()
    if 'staff_members' in u and 'vendor_id=eq.' in u and q.method=='GET':
        v=u.split('vendor_id=eq.')[1].split('&')[0];return r.fulfill(status=200,content_type='application/json',body=json.dumps([x for x in DB['staff_members'] if x.get('vendor_id')==v and x['role']=='vendor']))
    return handle(r,q)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    DB.clear();DB.update(seed())
    def mk():
        pg=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True).new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.route('**/*',lambda r,q: h(r,q) if 'supabase.co' in q.url else r.continue_());return pg
    v=mk();v.goto(APP+'?v=u3');v.wait_for_timeout(600);v.screenshot(path='/tmp/a1.png');assert not v.locator('text=Not you?').count() and v.locator('text=Hello').count()
    pg=mk();pg.goto(APP);pg.wait_for_timeout(400);pg.click('text=Saharsh N')
    for k in '1234':pg.click(f'[data-k="{k}"]')
    pg.click('[data-k=ok]');pg.wait_for_timeout(600);pg.click('nav [data-v=vendors]');pg.wait_for_timeout(300)
    def op(x): pg.click(f'#view [data-act=ven][data-v={x}] >> nth=0');pg.wait_for_timeout(500)
    def shot(n): pg.locator('.vlc').evaluate("e=>e.scrollIntoView({block:'center'})");pg.wait_for_timeout(150);pg.screenshot(path=n)
    op('v1');assert pg.locator('text=No login yet').count();pin=pg.input_value('#vl-pin');assert len(pin)==4;shot('/tmp/a2.png')
    pg.click('[data-act=vl-add]');pg.wait_for_timeout(500);assert calls[-1]=={'p_vendor_id':'v1','p_pin':pin},calls
    href=urllib.parse.unquote(pg.get_attribute('.vlc a.btn','href'));assert '9876543210' in href and pin in href and '?v=u9' in href,href;shot('/tmp/a3.png')
    pg.click('[data-act=vl-edit]');pg.wait_for_timeout(300);pg.fill('#vl-pin','12');pg.click('[data-act=vl-newpin]');n=len(calls)
    pg.fill('#vl-pin','5566');pg.click('[data-act=vl-newpin]');pg.wait_for_timeout(400);assert len(calls)==n+1 and calls[-1]=={'p_user_id':'u9','p_pin':'5566'}
    pg.click('[data-act=vl-active]');pg.wait_for_timeout(400);assert pg.locator('text=Login is off').count() and calls[-1]['p_active'] is False
    pg.click('[data-act=vl-active]');pg.wait_for_timeout(400);assert pg.locator('text=Login is on').count();assert '5566' not in pg.locator('.vlc').inner_html(),'old PIN lingers';shot('/tmp/a4.png')
    pg.goto(APP+'?v=u3');pg.wait_for_timeout(700);assert pg.locator('text=private window').count(),'no hint for admin'
print('ERRORS',errs or 'none')
