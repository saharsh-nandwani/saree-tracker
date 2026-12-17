import sys
exec(open('/home/claude/scripts/spec_e2e.py').read().split('errs=[]')[0].replace("ROLE_ARG=sys.argv[1] if len(sys.argv)>1 else 'owner'","ROLE_ARG='owner'"))
qa=open('/home/claude/scripts/qa.py').read()
exec('AUDIT_JS'+qa.split('AUDIT_JS',1)[1].split('with sync_playwright')[0].replace("/home/claude/shots/qa-","/home/claude/shots/sq-"))
AUDIT_JS=AUDIT_JS.replace("'.sbtns,.keypad,.qd,.sqd,.acts,.mode-toggle,.seg'","'.keypad,.qd,.seg,.sb,.tact,.hbtns,.chips,.chk,.row'").replace("!e.closest('.grid-scroll,.kanban,.tabs,.toolbar,.mlist')","!e.closest('nav,.tblw')")
errs=[]
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for vp,tag,phone in [({'width':360,'height':740},'small',True),({'width':390,'height':844},'phone',True),({'width':430,'height':932},'big',True),({'width':1024,'height':768},'tablet',False)]:
        for role in ['owner','staff','vendor']:
            ROLE=role;DB.clear();DB.update(seed())
            pg=b.new_page(viewport=vp,has_touch=phone,is_mobile=phone);pg.on('pageerror',lambda e:errs.append(str(e)))
            pg.route('**/*',lambda r,q: handle(r,q) if 'supabase.co' in q.url else r.continue_())
            pg.goto(APP+('?v=u3' if role=='vendor' else ''));pg.wait_for_timeout(300)
            if role=='owner':audit(pg,f'{tag}-names',phone)
            if role!='vendor':pg.click('text='+USERS[role][0])
            for k in '1234':pg.click(f'[data-k="{k}"]')
            if role=='owner':audit(pg,f'{tag}-pin',phone)
            pg.click('[data-k=ok]');pg.wait_for_timeout(500)
            def nav(t):
                if phone and t in ('vendors','data','samples','colours','updates'):
                    pg.click('nav [data-act=more]');pg.wait_for_timeout(100);pg.click(f'#modal [data-act=go][data-v={t}]')
                else: pg.click(f'nav [data-v={t}]')
                pg.wait_for_timeout(150)
            A=lambda n:audit(pg,f'{tag}-{role}-{n}',phone)
            if role=='vendor':
                A('work');pg.click('nav [data-v=vdesigns]');A('designs');pg.click('#view .card >> nth=0');pg.wait_for_timeout(200);A('design')
                pg.click('[data-act=back]');pg.click('nav [data-v=vprod]');A('prod');pg.click('[data-act=vp-open]');A('prodform');pg.keyboard.press('Escape')
            else:
                for t in ['dash','designs','today','production','vendors','updates']+(['data'] if role=='owner' else []):
                    nav(t);A(t)
                if phone:pg.click('nav [data-act=more]');A('more');pg.keyboard.press('Escape')
                pg.click('[data-act=menu]');A('menu');pg.keyboard.press('Escape')
                pg.click('[data-act=gsearch]');pg.fill('#gs','ikkat');A('search');pg.keyboard.press('Escape')
                nav('today');pg.click('[data-act=tg][data-v=vendor]');A('today-vendor');pg.click('[data-act=tg][data-v=date]')
                nav('designs');pg.click('[data-act=new-design]');pg.select_option('#nd-v','__other');pg.wait_for_timeout(100);A('newdesign');pg.keyboard.press('Escape')
                if role=='owner':pg.click('[data-act=sel-on]');pg.click('#cd-s1');A('select');pg.click('[data-act=sel-off]')
                pg.click('#cd-s1');pg.wait_for_timeout(200);A('design');pg.click('[data-act=up-open]');pg.select_option('#ust','Production');pg.wait_for_timeout(150);A('update')
                pg.click('[data-act=p-open] >> nth=0');A('part')
                pg.click('#ln-mainsaree- [data-act=sm-back]');A('cameback');pg.keyboard.press('Escape')
                pg.click('[data-act=back]');nav('production');pg.click('[data-act=np-open]');A('newprod');pg.keyboard.press('Escape')
                nav('vendors');pg.click('#view [data-act=ven][data-v=v2]');A('vendor');pg.keyboard.press('Escape')
            pg.close()
    b.close()
tot=0
for k,v in results.items():
    for i in v: print(k,i);tot+=1
print('TOTAL ISSUES:',tot,'across',len(results),'screens');print('JS ERRORS:',errs or 'none')
