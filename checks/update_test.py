import shutil,subprocess,sys,time
exec(open('/home/claude/scripts/spec_e2e.py').read().split('errs=[]')[0].replace("ROLE_ARG=sys.argv[1] if len(sys.argv)>1 else 'owner'","ROLE_ARG='owner'"))
from playwright.sync_api import sync_playwright
U='http://localhost:8765/';srv=subprocess.Popen([sys.executable,'/tmp/srv.py']);time.sleep(1)
R='/home/claude/saree-tracker/'
def deploy(v,mark):
    h=open('/home/claude/uvs/index.html').read().replace('</body>',f'<i id="{mark}"></i></body>');open('/tmp/site/index.html','w').write(h)
    open('/tmp/site/sw.js','w').write(open(R+'sw.js').read().replace('st-shell-v45',f'st-shell-v{v}'))
def wait(pg,sel,s=12):
    t=time.time()
    while time.time()-t<s:
        try:
            if pg.locator(sel).count(): return round(time.time()-t,1)
        except Exception: pass
        pg.wait_for_timeout(200)
    return None
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    DB.clear();DB.update(seed());ctx=b.new_context(viewport={'width':390,'height':844})
    ctx.route(lambda u:'supabase.co' in u,lambda r,q:handle(r,q))
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(U);pg.wait_for_timeout(1500);pg.click('text=Saharsh N')
    for k in '1234':pg.click(f'[data-k="{k}"]')
    pg.click('[data-k=ok]');pg.wait_for_timeout(1000)
    print('old page:',pg.evaluate("document.documentElement.innerHTML.includes('data-chg=\"old\"')"))
    deploy(45,'mk45');pg.goto(U);print('1 old phone, opened ONCE -> new version after',wait(pg,'#mk45'),'s')
    pg.wait_for_timeout(1500);deploy(46,'mk46');pg.goto(U);print('2 next update, opened once ->',wait(pg,'#mk46'),'s')
    pg.wait_for_timeout(9000);pg.click('nav [data-v=designs]');pg.click('.dcard >> nth=0');pg.wait_for_timeout(400);pg.fill('#ut','half typed note')
    deploy(47,'mk47');pg.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.update())");pg.wait_for_timeout(9000)
    print('3 mid-typing: kept',pg.input_value('#ut'),'| reloaded:',bool(pg.locator('#mk47').count()))
    pg.fill('#ut','');pg.click('[data-act=back]');pg.evaluate("document.activeElement.blur()");print('4 after leaving the design -> new after',wait(pg,'#mk47',15),'s')
    pg.wait_for_timeout(6000);n=pg.evaluate("performance.getEntriesByType('navigation')[0].type+' '+Math.round(performance.now()/1000)+'s'");print('5 no reload loop:',n)
    print('still signed in:',pg.locator('nav [data-v=designs]').is_visible(),'ERR',errs or 'none')
finally: srv.kill()
