import sys,json
sys.argv=['x','owner']
exec(open('/home/claude/scripts/uvs_e2e.py').read().split('errs = []')[0])
FAKE=r"""
navigator.mediaDevices.getUserMedia=async()=>({getTracks:()=>[{stop(){}}]});
window.MediaRecorder=class{constructor(){this.state='inactive';this.mimeType='audio/webm'}start(){this.state='recording'}stop(){this.state='inactive';this.ondataavailable&&this.ondataavailable({data:new Blob(['x'],{type:'audio/webm'})});setTimeout(()=>this.onstop&&this.onstop(),10)}};
window.SpeechRecognition=window.webkitSpeechRecognition=class{start(){window.__sr=this;setTimeout(()=>{const res=[Object.assign([{transcript:'पल्लू थोड़ा हल्का करो'}],{isFinal:true})];this.onresult&&this.onresult({resultIndex:0,results:res})},200)}stop(){setTimeout(()=>this.onend&&this.onend(),20)}abort(){}};
"""
errs=[];tr=[]
def h2(r,q):
    if 'mymemory' in q.url:
        tr.append(q.url);return r.fulfill(status=200,content_type='application/json',body=json.dumps({'responseStatus':200,'responseData':{'translatedText':'Make the pallu a little lighter'}}))
    return handle(r,q) if 'supabase.co' in q.url else r.continue_()
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for vp,tag in [({'width':1366,'height':900},'d'),({'width':390,'height':844},'m')]:
        DB.clear();DB.update(seed())
        pg=b.new_page(viewport=vp);pg.add_init_script(FAKE);pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
        pg.route('**/*',h2);pg.goto(APP);pg.wait_for_timeout(400)
        pg.click('text=Saharsh N')
        for k in '1234':pg.keyboard.press(k)
        pg.keyboard.press('Enter');pg.wait_for_timeout(600)
        print('secure',pg.evaluate('isSecureContext'))
        pg.click('nav [data-v=designs]');pg.click('#cd-s1');pg.wait_for_timeout(300)
        pg.click('[data-act=up-open]');pg.fill('#ut','Also check border')
        pg.click('[data-act=up-rec]');pg.wait_for_timeout(500);pg.screenshot(path=f'/home/claude/shots/v-{tag}-1rec.png')
        pg.click('[data-act=up-rec]');pg.wait_for_timeout(900);pg.screenshot(path=f'/home/claude/shots/v-{tag}-2done.png')
        print(tag,'note:',repr(pg.input_value('#ut')))
        pg.click('#sv');pg.wait_for_timeout(700);pg.screenshot(path=f'/home/claude/shots/v-{tag}-3saved.png',full_page=True)
        # sample needs-changes modal
        pg.click('#dp-comps [data-act=sm-back] >> nth=0');pg.click('#st-save');pg.wait_for_timeout(200);pg.click('#dp-comps [data-act=sm-no] >> nth=0');pg.wait_for_timeout(200)
        pg.fill('#sm-note','Colour off');pg.click('[data-act=sm-rec]');pg.wait_for_timeout(400);pg.click('[data-act=sm-rec]');pg.wait_for_timeout(900)
        print(tag,'sm note:',repr(pg.input_value('#sm-note')));pg.screenshot(path=f'/home/claude/shots/v-{tag}-4modal.png')
        pg.click('#sm-save');pg.wait_for_timeout(700)
        pg.close()
    b.close()
print('translate calls',len(tr),tr[:1]);print('ERRORS',errs or 'none')
for c in calls:
    if 'transcript' in c[2]: print(c)
