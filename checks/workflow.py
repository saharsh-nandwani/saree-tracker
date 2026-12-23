# Full day-to-day workflow, as one story, on phone and computer. Checks the screens AND what's saved.
import sys,time,json
src=open('/home/claude/scripts/spec_e2e.py').read().split('errs=[]')[0].replace("ROLE_ARG=sys.argv[1] if len(sys.argv)>1 else 'owner'","ROLE_ARG='owner'")
exec(src)
from playwright.sync_api import sync_playwright
errs=[];log=[]
def step(name,fn):
    t=time.time()
    try: fn(); log.append(('OK ',name,time.time()-t))
    except Exception as e: log.append(('FAIL',name+' :: '+str(e).split('\n')[0][:160],time.time()-t))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for vp,tag,ph in [({'width':1366,'height':900},'computer',False),({'width':390,'height':844},'phone',True)]:
        log.append(('--',tag,0))
        DB.clear();DB.update(seed())
        ctx=b.new_context(viewport=vp,has_touch=ph,is_mobile=ph)
        def page(url=''):
            pg=ctx.new_page();pg.on('pageerror',lambda e:errs.append(tag+' '+str(e)))
            pg.route('**/*',lambda r,q: handle(r,q) if 'supabase.co' in q.url else r.continue_())
            pg.goto(APP+url);pg.wait_for_timeout(400);return pg
        def login(pg,name=None):
            if name:pg.click('text='+name)
            for k in '1234':pg.keyboard.press(k)
            pg.keyboard.press('Enter');pg.wait_for_timeout(700)
        def nav(pg,t):
            if ph and t in ('production','data','updates'):
                pg.click('nav [data-act=more]');pg.wait_for_timeout(150);pg.click(f'#modal [data-act=go][data-v={t}]')
            else: pg.click(f'nav [data-v={t}]')
            pg.wait_for_timeout(250)
        pg=page();login(pg,'Saharsh N')
        X={}
        def s1():
            nav(pg,'designs');pg.click('[data-act=new-design]:visible');pg.fill('#nd-name','WF Rust checks');pg.select_option('#nd-p','Saree')
            pg.click('[data-act=nd-sale][data-v=Wholesale]');pg.click('[data-act=nd-method][data-v=Weaving]');pg.select_option('#nd-v','v2');pg.click('#nd-save');pg.wait_for_timeout(700)
            d=[s for s in DB['sarees'] if s['name']=='WF Rust checks'];assert d,'design not saved';X['d']=d[0]
            assert pg.locator('#sv').count(),'design page did not open with Add update'
        step('1 Create design (Saree, Wholesale, Weaving, vendor)',s1)
        def s2():
            pg.click('[data-act=up-type][data-v="Butta colour change"]');pg.fill('#ut','Need rust colour sample');pg.fill('#rd',d(3));pg.wait_for_timeout(100)
            pg.select_option('#ra','v:v2');pg.click('#sv');pg.wait_for_timeout(700)
            ev=[e for e in DB['design_events'] if e['saree_id']==X['d']['id'] and 'rust' in (e.get('body') or '').lower()];assert ev,'update not saved'
            r=[r for r in DB['reminders'] if r['saree_id']==X['d']['id'] and r.get('assigned_vendor')=='v2'];assert r,'follow-up not saved for vendor';X['r']=r[0]
            assert pg.locator('text=Need rust colour sample').count(),'update not in history'
        step('2 Add update + follow-up for vendor',s2)
        def s3():
            pg.click('[data-act=back]');nav(pg,'today');assert pg.locator('text=WF Rust checks').count(),'not on Follow ups'
            pg.select_option('select[data-chg=tvs]','v2');pg.wait_for_timeout(200);assert pg.locator('text=WF Rust checks').count(),'vendor dropdown hides it';pg.select_option('select[data-chg=tvs]','v1');pg.wait_for_timeout(200);assert not pg.locator('#view >> text=WF Rust checks').count(),'shows under wrong vendor'
            pg.select_option('select[data-chg=tvs]','')
        step('3 Follow ups + vendor chip',s3)
        def s4():
            nav(pg,'designs');pg.select_option('select[data-chg=dv]','v2');pg.wait_for_timeout(200);assert pg.locator('.dcard:has-text("WF Rust checks")').count(),'vendor filter hides it'
            pg.select_option('select[data-chg=dv]','')
        step('4 Designs vendor dropdown',s4)
        def s5():
            nav(pg,'dash');assert not pg.locator('#view >> text=Need rust colour sample').count(),'unstarred update on dashboard'
        step('5 Dashboard latest updates',s5)
        def s5b():
            nav(pg,'updates');pg.select_option('select[data-chg=uf]','v:v2');pg.wait_for_timeout(200)
            assert pg.locator('text=Need rust colour sample').count(),'vendor filter on Updates misses assigned update'
            pg.select_option('select[data-chg=uf]','v:v1');pg.wait_for_timeout(200)
            assert not pg.locator('text=Need rust colour sample').count(),'update shows under wrong vendor'
            pg.select_option('select[data-chg=uf]','all')
        step('5b Updates filtered by vendor',s5b)
        def s6():
            nav(pg,'production');pg.click('[data-act=np-open]');pg.wait_for_timeout(200)
            assert not pg.locator('#np-pick').is_visible(),'designs shown before vendor'
            pg.select_option('#np-v','v2');pg.wait_for_timeout(150)
            c=pg.locator(f'.np-q[data-id="{X["d"]["id"]}"]');assert c.is_visible(),'vendor design not shown'
            others=[x for x in DB['sarees'] if x['id']!=X['d']['id'] and not x.get('deleted_at')]
            hid=sum(1 for x in others if not pg.locator(f'.np-q[data-id="{x["id"]}"]').is_visible());assert hid>0,'other vendors designs not hidden'
            pg.click('[data-act=np-all]');pg.wait_for_timeout(100);assert all(pg.locator(f'.np-q[data-id="{x["id"]}"]').is_visible() for x in others[:3]),'Show all broken'
            c.fill('120');pg.locator(f'.np-c[data-id="{X["d"]["id"]}"]').fill('Rust');pg.click('#np-save');pg.wait_for_timeout(700)
            l=[l for l in DB['production_lines'] if l['saree_id']==X['d']['id']];assert l and l[0]['quantity_pcs']==120,'production not saved'
            s=[s for s in DB['sarees'] if s['id']==X['d']['id']][0];assert s.get('stage')=='Production','stage not moved to Production: '+str(s.get('stage'))
            assert pg.locator('text=WF Rust checks').count(),'not on Production tab'
        step('6 New production from any design (stage moves)',s6)
        def s7():
            nav(pg,'designs');pg.click('.dcard:has-text("WF Rust checks")');pg.wait_for_timeout(300)
            h=pg.locator('#dp-h').inner_text() if pg.locator('#dp-h').count() else pg.content()
            assert 'Production: 120' not in h,'production shows in design history'
            assert pg.locator('text=Production').count(),'stage tag missing'
            pg.click('[data-act=back]')
        step('7 Design page hides production entries',s7)
        def s8():
            global ROLE;ROLE='vendor'
            vc=b.new_context(viewport=vp,has_touch=ph,is_mobile=ph);vp2=vc.new_page();vp2.on('pageerror',lambda e:errs.append(tag+' v '+str(e)));vp2.route('**/*',lambda r,q: handle(r,q) if 'supabase.co' in q.url else r.continue_());vp2.goto(APP+'?v=u3');vp2.wait_for_timeout(400);login(vp2);X['vshot']=vp2.screenshot(path=f'/home/claude/shots/wf-vendor-{tag}.png');vp2.click('nav [data-v=vfup]');vp2.wait_for_timeout(250);assert vp2.locator('text=Need rust colour sample').count(),'vendor does not see the task'
            assert vp2.locator('header .brand').inner_text().strip()=='UVS DESIGN','vendor title'
            vp2.click(f'[data-act=vf-done][data-id="{X["r"]["id"]}"]');vp2.wait_for_timeout(400)
            assert [r for r in DB['reminders'] if r['id']==X['r']['id']][0].get('status')=='vendor_done','vendor done not saved'
            vc.close();ROLE='owner'
        step('8 Vendor logs in via link, marks done',s8)
        def s9():
            global ROLE;ROLE='owner'
            pg.reload();pg.wait_for_timeout(900);nav(pg,'today');pg.click(f'[data-act=rem-confirm][data-id="{X["r"]["id"]}"]');pg.wait_for_timeout(400)
            assert [r for r in DB['reminders'] if r['id']==X['r']['id']][0].get('status')=='done','owner confirm not saved'
        step('9 Admin confirms vendor done',s9)
        def s10():
            nav(pg,'designs');pg.locator('.dcard:has-text("WF Rust checks") .cmore').click();pg.click('#modal [data-act=trash-one]');pg.wait_for_timeout(150)
            pg.click('#modal .mfoot button:not(.sec)');pg.wait_for_timeout(500)
            assert [s for s in DB['sarees'] if s['id']==X['d']['id']][0].get('deleted_at'),'not trashed'
            assert not pg.locator('.dcard:has-text("WF Rust checks")').count(),'still listed'
            nav(pg,'production');assert not pg.locator('#view >> text=WF Rust checks').count(),'trashed design still in Production'
        step('10 ⋯ menu → Move to Trash',s10)
        def s11():
            nav(pg,'designs');(pg.click('[data-act=menu]'),pg.click('#modal [data-act=menu-trash]'));pg.wait_for_timeout(200);pg.click(f'[data-act=restore][data-id="{X["d"]["id"]}"]');pg.wait_for_timeout(500)
            assert not [s for s in DB['sarees'] if s['id']==X['d']['id']][0].get('deleted_at'),'not restored'
            nav(pg,'production');assert pg.locator('#view >> text=WF Rust checks').count(),'restored design missing from Production'
        step('11 Restore from Trash brings production back',s11)
        def s12():
            pg.reload();t=time.time();pg.wait_for_selector('nav [data-v=dash]');X['open']=time.time()-t
            assert X['open']<3,f'slow reopen {X["open"]:.1f}s'
        step('12 Reopen speed (saved copy)',s12)
        ctx.close()
print('\n'.join(f'{a} {n} ({t:.1f}s)' for a,n,t in log))
print('JS ERRORS:',errs or 'none')
