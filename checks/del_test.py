import sys
exec(open('/home/claude/scripts/spec_e2e.py').read().split('errs=[]')[0].replace("ROLE_ARG=sys.argv[1] if len(sys.argv)>1 else 'owner'","ROLE_ARG='owner'"))
errs=[];from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for vp in [{'width':390,'height':844},{'width':1280,'height':900}]:
        DB.clear();DB.update(seed());pg=b.new_page(viewport=vp);pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.route('**/*',lambda r,q: handle(r,q) if 'supabase.co' in q.url else r.continue_())
        pg.goto(APP);pg.wait_for_timeout(300);pg.click('text=Saharsh N')
        for k in '1234':pg.keyboard.press(k)
        pg.keyboard.press('Enter');pg.wait_for_timeout(600)
        nav=lambda t:(pg.click('nav [data-act=more]'),pg.click(f'#modal [data-act=go][data-v={t}]')) if vp['width']<800 and t in('production',) else pg.click(f'nav [data-v={t}]')
        nav('vendors');pg.click('[data-act=ven-new]');pg.fill('#vf-n','Dye House');pg.fill('#vf-new','Dyeing');pg.click('[data-act=vf-add]');pg.screenshot(path='/home/claude/shots/del-makes.png');pg.click('#dlg-ok');pg.wait_for_timeout(400)
        assert [m for m in DB['manufacturers'] if m['category']=='Dyeing'],'custom make not saved'
        pg.click('#view [data-act=ven][data-v=v6]');pg.click('[data-act=ven-edit]');pg.click('[data-act=ven-del]');pg.click('#cf-ok');pg.wait_for_timeout(500)
        assert not [v for v in DB['vendors'] if v['id']=='v6'],'vendor not deleted'
        pg.click('nav [data-v=designs]');pg.click('#cd-s1');pg.wait_for_timeout(200)
        pass #pg.click('[data-act=p-open][data-v="s1:blouse:"]');pg.click('[data-act=part-del][data-k=blouse]');pg.click('#cf-ok');pg.wait_for_timeout(400)
        pass #assert not [w for w in DB['workstreams'] if w['saree_id']=='s1' and w['componenttype']=='blouse'],'part not removed'
        pass #pg.click('[data-act=p-open][data-v="s1:mainsaree:"]');pg.click('[data-act=rd-del] >> nth=0');pg.click('#cf-ok');pg.wait_for_timeout(400)
        pass #assert len([r for r in DB['sample_rounds'] if r['saree_id']=='s1'])==1,'round not deleted'
        pg.click('[data-act=ev-del] >> nth=0');pg.click('#cf-ok');pg.wait_for_timeout(300)
        pg.click('[data-act=back]');pg.click('nav [data-v=today]');pg.click('#view [data-act=rem-del] >> nth=0');pg.click('#cf-ok');pg.wait_for_timeout(300)
        (pg.click('nav [data-act=more]'),pg.click('#modal [data-act=go][data-v=production]')) if vp['width']<800 else pg.click('nav [data-v=production]');pg.click('[data-act=pl-del] >> nth=0');pg.click('#cf-ok');pg.wait_for_timeout(300);assert not DB['production_lines'],'production not deleted'
        pass #pg.click('nav [data-v=designs]');pg.click('#cd-s2');pg.wait_for_timeout(200);pg.click('[data-act=p-open][data-v="s2:design:c1"]');pg.click('[data-act=cs-edit] >> nth=0');pg.click('[data-act=cs-del]');pg.click('#cf-ok');pg.wait_for_timeout(500);assert not DB['colour_schemes'],'scheme not deleted'
        pg.click('nav [data-v=designs]');(pg.click('[data-act=menu]'),pg.click('#modal [data-act=menu-trash]'));pg.click('[data-act=d-forever] >> nth=0');pg.click('#cf-ok');pg.wait_for_timeout(400)
        assert not [x for x in DB['sarees'] if x['id']=='s5'],'design not deleted forever'
        pg.close()
    b.close()
print('ERRORS',errs or 'none')
