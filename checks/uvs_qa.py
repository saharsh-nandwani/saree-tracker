import sys
sys.argv=['x','owner']
src=open('/home/claude/scripts/uvs_e2e.py').read().split('errs = []')[0]
exec(src)
qa=open('/home/claude/scripts/qa.py').read()
exec('AUDIT_JS'+qa.split('AUDIT_JS',1)[1].split('with sync_playwright')[0].replace("/home/claude/shots/qa-","/home/claude/shots/uqa-"))
AUDIT_JS=AUDIT_JS.replace("'.sbtns,.keypad,.qd,.sqd,.acts,.mode-toggle,.seg'","'.keypad,.qd,.seg,.sb,.tact,.hbtns,.chips,.chk'").replace("!e.closest('.grid-scroll,.kanban,.tabs,.toolbar,.mlist')","!e.closest('nav')")
errs=[]
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for vp,tag,phone in [({'width':390,'height':844},'phone',True),({'width':360,'height':740},'small',True),({'width':1024,'height':768},'tablet',False),({'width':1366,'height':860},'desk',False)]:
        for role in ['owner','staff']:
            ROLE=role;DB.clear();DB.update(seed())
            pg=b.new_page(viewport=vp);pg.on('pageerror',lambda e:errs.append(str(e)))
            pg.route('**/*',lambda r,q: handle(r,q) if 'supabase.co' in q.url else r.continue_())
            pg.goto(APP);pg.wait_for_timeout(400);audit(pg,f'{tag}-{role}-names',phone)
            pg.click('text='+('Saharsh N' if role=='owner' else 'Ramesh'))
            for k in '12': pg.click(f'[data-k="{k}"]')
            audit(pg,f'{tag}-{role}-pin',phone)
            for k in '34': pg.click(f'[data-k="{k}"]')
            pg.click('[data-k=ok]');pg.wait_for_timeout(600)
            def nav(t):
                if phone and t in ('dash','colours','production','updates'):
                    pg.click('nav [data-act=more]');pg.wait_for_timeout(150);pg.click(f'#modal [data-act=go][data-v={t}]')
                else: pg.click(f'nav [data-v={t}]')
            if role=='owner':
                for t in ['today','designs','samples','vendors','dash','colours','production','updates']:
                    nav(t);audit(pg,f'{tag}-{t}',phone)
                if phone: pg.click('nav [data-act=more]');audit(pg,f'{tag}-more',phone);pg.keyboard.press('Escape')
                nav('today');pg.click('.due-btn >> nth=0');audit(pg,f'{tag}-today-edit',phone)
                nav('designs');pg.click('#cd-s1');pg.wait_for_timeout(300)
                pg.click('[data-act=p-open] >> nth=0');audit(pg,f'{tag}-design',phone)
                pg.click('[data-act=up-open]');audit(pg,f'{tag}-design-update',phone)
                pg.evaluate('scrollTo(0,99999)');audit(pg,f'{tag}-design-bottom',phone)
                pg.click('#ln-mainsaree- [data-act=sm-back]');audit(pg,f'{tag}-cameback',phone);pg.click('#st-save');pg.wait_for_timeout(200);pg.click('#ln-mainsaree- [data-act=sm-no]');audit(pg,f'{tag}-needschanges',phone)
                pg.click('[data-act=sm-later][data-v="1"]');audit(pg,f'{tag}-decidelater',phone);pg.keyboard.press('Escape')
                pg.click('[data-act=edit-d]');audit(pg,f'{tag}-edit',phone);pg.keyboard.press('Escape')
                pg.click('[data-act=back]');nav('designs');pg.click('[data-act=new-design]');pg.select_option('#nd-p','Suit');audit(pg,f'{tag}-new',phone);pg.keyboard.press('Escape')
                nav('today');pg.click('[data-act=tg][data-v=vendor]');audit(pg,f'{tag}-byvendor',phone);pg.click('#view [data-act=visit] >> nth=0');(pg.locator('#modal .vrow').count() and pg.click('#modal .vrow >> nth=0'));audit(pg,f'{tag}-visit',phone);pg.keyboard.press('Escape')
                nav('today');pg.click('[data-act=tg][data-v=date]');pg.click('[data-act=cleanup]');audit(pg,f'{tag}-cleanup',phone);pg.keyboard.press('Escape')
                nav('production');pg.click('[data-act=run-new]');audit(pg,f'{tag}-run',phone);pg.keyboard.press('Escape')
                nav('vendors');pg.click('#view .item >> nth=0');audit(pg,f'{tag}-vendor',phone);pg.click('[data-act=ven-edit]');audit(pg,f'{tag}-vendoredit',phone);pg.keyboard.press('Escape')
                pg.click('[data-act=gsearch]');pg.fill('#gs','checks');audit(pg,f'{tag}-search',phone);pg.keyboard.press('Escape')
                pg.click('[data-act=menu]');audit(pg,f'{tag}-menu',phone);pg.click('#modal [data-act=logins]');pg.wait_for_timeout(300);audit(pg,f'{tag}-logins',phone);pg.keyboard.press('Escape')
            else:
                audit(pg,f'{tag}-staff',phone);pg.click('[data-act=staff-group][data-v=vendor]');audit(pg,f'{tag}-staff-vendor',phone)
                pg.click('[data-act=s-done] >> nth=0');audit(pg,f'{tag}-staff-confirm',phone)
            pg.close()
    b.close()
tot=0
for k,v in results.items():
    for i in v: print(k,i);tot+=1
print('TOTAL ISSUES:',tot,'across',len(results),'screens');print('JS ERRORS:',errs or 'none')
