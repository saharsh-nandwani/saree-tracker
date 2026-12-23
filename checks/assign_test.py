# Assign to a vendor WITHOUT a date: must be saved and show everywhere; with a date: Follow ups tab.
exec(open('/home/claude/scripts/spec_e2e.py').read().split('errs=[]')[0].replace("ROLE_ARG=sys.argv[1] if len(sys.argv)>1 else 'owner'","ROLE_ARG='owner'"))
from playwright.sync_api import sync_playwright
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for W,ph in ((390,True),(1366,False)):
        ROLE='owner';DB.clear();DB.update(seed())
        def mk(u=''):
            pg=b.new_context(viewport={'width':W,'height':844},has_touch=ph,is_mobile=ph).new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.route('**/*',lambda r,q: handle(r,q) if 'supabase.co' in q.url else r.continue_())
            pg.goto(APP+u);pg.wait_for_timeout(500)
            if not u:pg.click('text=Saharsh N')
            for k in '1234':pg.keyboard.press(k)
            pg.keyboard.press('Enter');pg.wait_for_timeout(700);return pg
        pg=mk();sid=DB['sarees'][0]['id'];pg.click('nav [data-v=designs]');pg.click(f'.dcard[data-id="{sid}"]');pg.wait_for_timeout(300)
        def upd(note,date=None):
            pg.click('[data-act=up-type][data-v="Pallu change"]');pg.fill('#ut',note)
            if date:pg.fill('#rd',date);pg.wait_for_timeout(150)
            pg.select_option('#ra','v:v2');pg.click('#sv');pg.wait_for_timeout(700)
        upd('make it lighter');r=[x for x in DB['reminders'] if 'lighter' in (x.get('note') or '')];assert r and r[0]['due_date'] is None and r[0]['assigned_vendor']=='v2',DB['reminders']
        assert pg.locator('#dp-hist >> text=no date').count();upd('call after ten days',d(10))
        pg.click('nav [data-v=today]');pg.select_option('select[data-chg=tvs]','v2');pg.wait_for_timeout(200);assert pg.locator('#view >> text=make it lighter').count(),'admin follow ups'
        assert 'Invalid' not in pg.inner_text('#view') and 'NaN' not in pg.inner_text('#view')
        pg.select_option('select[data-chg=tvs]','');pg.click('[data-act=tg][data-v=vendor]');pg.wait_for_timeout(200);assert pg.locator('#view >> text=make it lighter').count()
        if ph:pg.click('nav [data-act=more]');pg.click('#modal [data-act=go][data-v=updates]')
        else:pg.click('nav [data-v=updates]')
        pg.select_option('select[data-chg=uf]','v:v2');pg.wait_for_timeout(200);assert pg.locator('#view >> text=make it lighter').count(),'updates filter'
        ROLE='vendor';v=mk('?v=u3');tx=v.inner_text('#view');assert 'make it lighter' in tx,tx;assert 'call after ten days' not in tx;assert 'coming later' in tx
        v.screenshot(path=f'/tmp/as1-{W}.png');v.click('nav [data-v=vfup]');v.wait_for_timeout(200);tx=v.inner_text('#view');assert 'call after ten days' in tx and 'make it lighter' not in tx;v.screenshot(path=f'/tmp/as2-{W}.png')
        v.click('nav [data-v=vwork]');v.click(f'[data-act=vf-done][data-id="{r[0]["id"]}"]');v.wait_for_timeout(300);assert v.locator('text=UVS will confirm').count()
        print(W,'ok')
print('ERRORS',errs or 'none')
