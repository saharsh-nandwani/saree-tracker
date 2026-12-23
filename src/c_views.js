
// ── AUTH SCREENS ─────────────────────────────────────────────────────────────
const AUTH={staff:[],pick:null,pin:'',busy:false};
const BRAND0='<div class="brand big">UVS DESIGN DESK</div>';let BRAND=BRAND0;
async function showAuth(msg){
  $('app').classList.add('hidden');$('auth').classList.remove('hidden');const c=$('auth');c.innerHTML=BRAND+'<p class="mut">Loading…</p>';
  try{if(!(await rpc('owner_exists')))return renderSetup();AUTH.staff=((await rpc('list_staff_names'))||[]).filter(s=>s.role!=='vendor');
    const vl=new URLSearchParams(location.search).get('v')||lsGet('uvs_vlink',null);
    if(vl){const n=await rpc('vendor_login_name',{p_uid:vl}).catch(()=>null);if(n){lsSet('uvs_vlink',vl);BRAND='<div class="brand big">UVS DESIGN</div>';AUTH.pick={id:vl,name:n,vendor:true};AUTH.pin='';return renderPin(msg)}lsSet('uvs_vlink',null)}
    renderNames(msg)}
  catch(e){c.innerHTML=BRAND+`<h1>Can't reach the database</h1><p class="mut">${esc(e.message)}</p><button data-act="auth-retry">Try again</button>`}}
function renderSetup(err){$('auth').innerHTML=BRAND+`<h1>Set up your owner login</h1><p class="mut">First time only. Afterwards everyone signs in by tapping their name and typing a PIN.</p>
  <label for="su-name">Your name</label><input id="su-name" autocomplete="name"/>
  <div class="two"><div><label for="su-pin">PIN (4–8 digits)</label><input id="su-pin" type="password" inputmode="numeric" maxlength="8"/></div><div><label for="su-pin2">Type PIN again</label><input id="su-pin2" type="password" inputmode="numeric" maxlength="8"/></div></div>
  <p><button class="wide" data-act="setup">Create owner login</button></p><p class="err">${esc(err||'')}</p>`}
function renderNames(msg){$('auth').innerHTML=BRAND+`<h1>Who's working?</h1><p class="mut">Tap your name.</p><div class="names">${AUTH.staff.map(s=>
  `<button class="name-btn" data-act="pick" data-id="${esc(s.user_id)}" data-name="${esc(s.name)}"><span class="av">${esc(initials(s.name))}</span>${esc(s.name)}</button>`).join('')}</div><p class="err">${esc(msg||'')}</p>`}
function renderPin(err){const n=Math.max(4,AUTH.pin.length);
  $('auth').innerHTML=BRAND+`<h1>${AUTH.pick.vendor?'Hello ':''}${esc(AUTH.pick.name)}</h1><p class="mut">${AUTH.pick.vendor?'Type your PIN to see your work.':'Enter your PIN.'}</p>
  <div class="dots">${Array.from({length:n},(_,i)=>`<span class="${i<AUTH.pin.length?'on':''}"></span>`).join('')}</div>
  <div class="keypad">${[1,2,3,4,5,6,7,8,9].map(k=>`<button class="key" data-act="key" data-k="${k}">${k}</button>`).join('')}
  <button class="key" data-act="key" data-k="back" aria-label="Delete">⌫</button><button class="key" data-act="key" data-k="0">0</button>
  <button class="key ok" data-act="key" data-k="ok" ${AUTH.pin.length<4||AUTH.busy?'disabled':''}>${AUTH.busy?'…':'Sign in'}</button></div>
  <p class="err">${esc(err||'')}</p>${AUTH.pick.vendor?`<p class="mut" style="text-align:center">Forgot your PIN? Ask UVS for a new one.</p><p style="text-align:center;margin-top:36px"><button class="tlink" data-act="not-me">UVS team sign in</button></p>`:`<p style="text-align:center"><button class="sec sm" data-act="not-me">Not you?</button></p>`}`}
async function pinKey(k){if(AUTH.busy)return;
  if(k==='back')AUTH.pin=AUTH.pin.slice(0,-1);
  else if(k==='ok'){if(AUTH.pin.length<4)return renderPin('PIN is at least 4 digits');AUTH.busy=true;renderPin();
    try{await doLogin(AUTH.pick.id,AUTH.pin);AUTH.busy=false;AUTH.pin='';await start();return}catch(e){AUTH.busy=false;AUTH.pin='';return renderPin(e.message)}}
  else if(AUTH.pin.length<8)AUTH.pin+=k;renderPin()}
async function start(){
  const uid=S.session.user_id||jwtSub(S.session.access_token);
  const prefs=()=>{S.staffGroup=lsGet('st_sgroup','urgency');S.tg=lsGet('uvs_tg','date');S.tab=lsGet('uvs_tab2','dash');S.dv=lsGet('uvs_dv','')||'';if(!TABS.some(([k])=>k===S.tab))S.tab='dash'};
  const cm=lsGet('uvs_me',null),cc=lsGet('uvs_cache',null);let shown=false;
  if(cm&&cm.user_id===uid&&cc&&cc.uid===uid){S.me=cm;S.mode=cm.role==='vendor'?'vendor':'owner';prefs();applyData(cc.raw);$('auth').classList.add('hidden');$('app').classList.remove('hidden');S.openId=null;render();shown=true}
  const pRows=rest('staff_members','select=user_id,name,role,is_active,vendor_id&user_id=eq.'+uid);
  if(!S.me)S.me={user_id:uid};
  const pData=loadData().then(()=>true,e=>e);
  const rows=await pRows,me=rows&&rows[0];
  if(!me||!me.is_active){S.me=null;signOut('This login is switched off. Ask the owner.');return}
  S.me=me;lsSet('uvs_me',me);const ok=await pData;if(ok!==true){if(shown){toast('Showing saved copy. Can\'t reach the database');return}throw ok}
  if(shown){render();return}
  S.me=me;S.mode=me.role==='vendor'?'vendor':'owner';S.staffGroup=lsGet('st_sgroup','urgency');S.tg=lsGet('uvs_tg','date');S.tab=lsGet('uvs_tab2','dash');S.dv=lsGet('uvs_dv','')||'';if(!TABS.some(([k])=>k===S.tab))S.tab='dash';
  $('auth').classList.add('hidden');$('app').classList.remove('hidden');S.openId=null;render();scrollTo(0,0)}

// ── SHELL ────────────────────────────────────────────────────────────────────
// First four are the phone bottom bar; the rest sit under More.
const TABS=[['dash','Dashboard'],['designs','Designs'],['today','Follow ups'],['production','Production'],['vendors','Vendors'],['data','UVS Data'],['updates','Updates']];
function go(t){S.tab=t;S.trash=false;S.openId=null;S.sel=null;lsSet('uvs_tab2',t);$('view').innerHTML='';render();scrollTo(0,0)}
function openD(id){S.openId=id;$('view').innerHTML='';render();scrollTo(0,0)}
function rerender(){if(S.me)render()}
function render(){
  syncStages();const staff=S.mode==='staff';
  $('who').textContent=S.me.name+(staff&&isOwner()?' · staff view':'');
  $('hbtns').innerHTML=(staff?'':'<button class="hb" data-act="gsearch">Search</button>')+`<button class="hb" data-act="refresh" aria-label="Reload">↻</button><button class="hb" data-act="menu">Menu</button>`;
  if(staff){$('nav').innerHTML='';$('nav').classList.add('hidden');return renderStaff()}
  $('nav').classList.remove('hidden');
  const tb=todayBuckets(),sp=samplePool(),badge={today:tb.overdue.length+tb.today.length};
  const xtra=TABS.slice(4).some(([k])=>k===S.tab);
  morph($('nav'),TABS.map(([k,l],i)=>`<button class="${i>3?'xtra ':''}${S.tab===k&&!S.openId?'on':''}" data-act="go" data-v="${k}">${l}${badge[k]?` <span class="nb">${badge[k]}</span>`:''}</button>`).join('')+`<button class="more-btn ${xtra&&!S.openId?'on':''}" data-act="more">More</button>`);
  if(S.openId)return designPage();
  const v=$('view');
  ({dash:dashV,today:todayV,designs:listD,samples:samV,colours:colV,production:prodV,vendors:venV,updates:feedV}[S.tab]||dashV)(v);
}
function openModal(html){closeModal();const m=document.createElement('div');m.id='modal';m.innerHTML=`<div class="panel" role="dialog" aria-modal="true">${html}</div>`;
  m.addEventListener('mousedown',e=>{if(e.target===m)closeModal()});document.body.appendChild(m)}
function closeModal(){const m=$('modal');if(m){stopRec();S.sm&&(S.sm.dead=true);S.sm=null;S.st&&(S.st.dead=true);S.st=null;m.remove()}}
function confirmBox(title,text,ok,fn){openModal(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="mfoot"><button class="sec" data-act="close-modal">Cancel</button><button id="cf-ok">${esc(ok)}</button></div>`);
  $('cf-ok').onclick=()=>{closeModal();fn()};setTimeout(()=>$('cf-ok').focus(),0)}
// simple form dialog: fn throws Error(message) to keep it open
function dlg(title,body,ok,fn){openModal(`<h2>${title}</h2>${body}<p class="err" id="dlg-err"></p><div class="mfoot"><button class="sec" data-act="close-modal">Cancel</button><button id="dlg-ok">${ok}</button></div>`);
  $('dlg-ok').onclick=async()=>{const b=$('dlg-ok');b.disabled=true;try{await fn();closeModal();rerender()}catch(e){$('dlg-err').textContent=e.message||'Failed';b.disabled=false}}}

// ── TODAY: component follow-ups + reminders ──────────────────────────────────
// Every due date in one list: sample rounds (parts, full design, colour schemes), part follow-ups and reminders.
// A part with a sample out shows once, as the sample.
function todayItems(){
  const t=todayStr(),out=[];
  live().forEach(d=>{const open={};
    allLines(d).forEach(([k,cs])=>{const r=lastRound(d,k,cs);if(!r||!(r.status==='withvendor'||r.status==='received'||(r.status==='rejected'&&r.decide_by)))return;if(k!=='design')open[k]=1;
      const date=r.status==='received'?(r.received_date||t):r.status==='rejected'?r.decide_by:r.due_date;out.push({kind:'smp',d,k,cs,r,date,diff:date?dayDiff(date,t):null})});
    compsFor(d).forEach(c=>{if(open[c.k])return;const w=d.ws[c.k];if(!w||w.status==='done'||w.status==='hold')return;const date=w.next_action_date;
      if(!(w.status==='onme'||w.status==='onvendor'||date))return;out.push({kind:'ws',d,c,w,date,diff:date?dayDiff(date,t):null})})});
  S.rems.filter(r=>r.status==='open').forEach(r=>{const d=D(r.saree_id);if(!d||d.deleted_at)return;if(S.rf==='mine'&&r.assigned_to&&r.assigned_to!==S.me.user_id)return;
    out.push({kind:'rem',d,r,date:r.due_date,diff:r.due_date?dayDiff(r.due_date,t):null})});
  return out}
function todayBuckets(items){items=items||todayItems();const b={overdue:[],today:[],onme:[],onvendor:[],later:[],nodate:[]};
  items.forEach(x=>{if(x.diff!==null&&x.diff<0)b.overdue.push(x);else if(x.diff===0)b.today.push(x);else if(x.kind==='rem')(x.diff!==null?b.later:x.r.assigned_vendor?b.onvendor:b.onme).push(x);
    else if(x.kind==='smp')(x.r.status==='withvendor'?b.onvendor:b.onme).push(x);else if(x.w.status==='onme')b.onme.push(x);else if(x.w.status==='onvendor')b.onvendor.push(x);if(x.diff===null)b.nodate.push(x)});
  Object.values(b).forEach(a=>a.sort((p,q)=>(p.date||'9999')<(q.date||'9999')?-1:1));return b}
function dueLabel(diff){if(diff===null)return['none','No date'];if(diff<0)return['od',plural(-diff,'day')+' overdue'];if(diff===0)return['td','Today'];return['','In '+plural(diff,'day')]}
const qd=(act,id,k)=>`<div class="qd">${[[1,'Tomorrow'],[3,'+3 days'],[7,'+1 week']].map(([n,l])=>`<button data-act="${act}" data-id="${id}" data-k="${k}" data-n="${n}">${l}</button>`).join('')}</div>`;
const sbtns=(d,k,st,act)=>`<div class="seg">${['onme','onvendor','done','hold'].map(s=>`<button class="${s===st?'on '+s:''}" data-act="${act}" data-id="${d.id}" data-k="${k}" data-v="${s}">${STATUS[s]}</button>`).join('')}</div>`;
// One compact row per due item: what it is, when, and the one action that moves it on. Tap the date to change it.
function trowBase(x){const [dc,dl]=dueLabel(x.diff),d=x.d,key=x.kind==='rem'?'r'+x.r.id:x.kind==='smp'?'s'+d.id+x.k+x.cs:'w'+d.id+x.c.k,open=S.topen.has(key);
  let tag,sub,act,edit='',cls=dc==='od'?'od':'';
  if(x.kind==='smp'){const st=lineState(d,x.k,x.cs),r=x.r;tag=`<span class="tag">${esc(smpName(x.k,x.cs))}</span>`;sub=st.line;act=st.btns;if(r.status==='received')cls=cls||'bk';
    if(r.status==='withvendor')edit=`<label>Expected back</label><input type="date" data-chg="sdate" data-id="${d.id}" data-k="${x.k}" data-cs="${x.cs}" value="${esc(r.due_date||'')}"/>${qd('sqdate',d.id,x.k+'" data-cs="'+x.cs)}`;
    if(r.status==='rejected')edit=`<label>Decide by</label><input type="date" data-chg="ddate" data-id="${d.id}" data-k="${x.k}" data-cs="${x.cs}" value="${esc(r.decide_by||'')}"/>`}
  else if(x.kind==='ws'){const {c,w}=x;tag=`<span class="tag">${esc(c.l)}</span> ${vtag(vendorOf(d,c.k))}`;sub=esc(w.next_action_note||(w.status==='onme'?'With you':'With the vendor, no sample logged'));
    act=`<button class="sm sec" data-act="sm-send" data-id="${d.id}" data-k="${c.k}" data-cs="">Send sample</button><button class="sm sec" data-act="t-done" data-id="${d.id}" data-k="${c.k}">Done</button>`;
    edit=`<label>Next follow-up</label><input type="date" class="${!x.date?'need':''}" data-chg="tdate" data-id="${d.id}" data-k="${c.k}" value="${esc(x.date||'')}"/>${qd('qdate',d.id,c.k)}`}
  else{tag='<span class="tag b">Follow-up</span>';sub=esc(x.r.note||'Follow up')+` · for ${esc(x.r.assigned_to?nm(x.r.assigned_to):'anyone')}`;act=`<button class="sm" data-act="rem-done" data-id="${x.r.id}">Done</button>`}
  return `<div class="item trow ${cls}" id="tr-${key}">${thumb(d)}<div class="tmain"><a href="#" data-act="open" data-id="${d.id}"><b>${esc(d.name)}</b></a> <span class="mut">${esc(d.code||'')}</span><div>${tag}</div><div class="mut">${sub}</div></div>
  <div class="tright">${edit?`<button class="due-btn ${dc}" data-act="t-open" data-v="${key}">${dl}${x.date?' · '+fmtD(x.date):''} <span aria-hidden="true">${open?'▴':'▾'}</span></button>`:`<span class="due ${dc}">${dl}</span>`}<div class="sb">${act}</div></div>
  ${open&&edit?`<div class="tedit">${edit}</div>`:''}</div>`}
function todayV(v){
  const q=S.q.toLowerCase(),items=todayItems().filter(x=>!q||[x.d.name,x.d.code,x.kind==='ws'?vendorOf(x.d,x.c.k)+' '+x.c.l:x.kind==='smp'?rv(x.r)+' '+lineLabel(x.k,x.cs):x.r.note].join(' ').toLowerCase().includes(q)),b=todayBuckets(items),tab=S.tt in b||S.tt==='all'?S.tt:'all';
  const vOf=x=>(x.kind==='smp'?rvId(x.r):x.kind==='ws'?vendorIdOf(x.d,x.c.k):x.r&&x.r.assigned_vendor)||'',vc={};items.forEach(x=>{const k=vOf(x);if(k)vc[k]=(vc[k]||0)+1});
  S.rf='all';const tv=S.tv&&V(S.tv)?S.tv:'';
  const tabs=[['','All',items.length],...Object.keys(vc).sort((a,c)=>vname(a).localeCompare(vname(c))).map(k=>[k,vname(k),vc[k]])];
  const shown=tv?items.filter(x=>vOf(x)===tv):items,byDate=(p,q)=>(p.date||'9999')<(q.date||'9999')?-1:1,sec=(t,a)=>a.length?`<h2>${t} <span class="mut">(${a.length})</span></h2>`+capped(a,'t'+t,trow):'';
  let body;
  if(S.tg==='vendor'){const g={};shown.forEach(x=>{const k=vOf(x)||'_';(g[k]=g[k]||[]).push(x)});
    const urg=a=>a.filter(x=>x.diff!==null&&x.diff<=0).length;
    body=Object.keys(g).sort((a,c)=>(a==='_')-(c==='_')||urg(g[c])-urg(g[a])||vname(a).localeCompare(vname(c))).map(k=>`<div class="vgrp"><h2>${k==='_'?'Follow-ups':esc(vname(k))} <span class="mut">(${g[k].length})</span></h2>
      ${k==='_'?'':`<button class="sm sec" data-act="visit" data-v="${k}">Samples in / out</button><button class="sm sec" data-act="copy-msg" data-v="${k}">Copy message</button>`}</div>`+capped(g[k].sort(byDate),'g'+k,trow,8)).join('')}
  else body=tv?capped(shown.slice().sort(byDate),'tv'+tv,trow):sec('Overdue',b.overdue)+sec('Due today',b.today)+sec('Needs me',b.onme)+sec('With vendors',b.onvendor)+sec('Coming follow-ups',b.later);
  const old=0;
  morph(v,`<div class="row sp th-row"><h1>Follow ups</h1><div class="seg tg"><button class="${S.tg!=='vendor'?'on':''}" data-act="tg" data-v="date">By date</button><button class="${S.tg==='vendor'?'on':''}" data-act="tg" data-v="vendor">By vendor</button></div></div>
  ${old?`<div class="banner"><div><b>${plural(old,'old part')}</b> marked "With vendor" with no sample logged.</div><button class="sm" data-act="cleanup">Sort them out</button></div>`:''}
  <div class="bar"><input id="tq" placeholder="Search design, vendor, part" value="${esc(S.q)}" data-in="q"/>
    <select data-chg="tvs"><option value="">All vendors (${items.length})</option>${S.vendors.slice().sort((a,c)=>a.name.localeCompare(c.name)).map(x=>`<option value="${x.id}" ${tv===x.id?'selected':''}>${esc(x.name)} (${vc[x.id]||0})</option>`).join('')}</select></div>

  <div id="tl-body">${body||'<div class="empty">Nothing here. Every follow-up is on track.</div>'}</div>`)}
// ── ONE-TIME CLEANUP of parts marked "With vendor" before samples were tracked ──
function legacyParts(){const out=[];live().forEach(d=>compsFor(d).forEach(c=>{const w=d.ws[c.k];if(w&&w.status==='onvendor'&&!roundsOf(d,c.k,'').length)out.push({d,c,w})}));return out}
function openCleanup(){S.cl={pick:{},sent:addDays(-7)};legacyParts().forEach(x=>S.cl.pick[x.d.id+'|'+x.c.k]='out');
  openModal(`<h2>Sort out old parts</h2><div id="cl-body"></div><p class="err" id="cl-err"></p><div class="mfoot"><button class="sec" data-act="close-modal">Later</button><button id="cl-save" data-act="cl-save">Save</button></div>`);drawCleanup()}
function drawCleanup(){const c=S.cl,b=$('cl-body');if(!c||!b)return;if($('cl-sent'))c.sent=$('cl-sent').value;const L=legacyParts();
  b.innerHTML=`<p class="mut">These were marked "With vendor" before samples were tracked. Say where each one really is. "Out" logs it as sample round 1.</p>
  <div class="row"><span class="mut">Set all:</span>${[['out','Out with vendor'],['me','With me'],['off','Not active']].map(([v,l])=>`<button class="sm sec" data-act="cl-all" data-v="${v}">${l}</button>`).join('')}</div>
  <label for="cl-sent">Roughly when were the "out" ones sent?</label><input id="cl-sent" type="date" value="${esc(c.sent)}"/>
  ${L.map(x=>{const k=x.d.id+'|'+x.c.k,p=c.pick[k];return `<div class="clrow"><div><b>${esc(x.d.name)}</b> <span class="mut">${esc(x.d.code||'')}</span><div class="mut">${esc(x.c.l)} · ${esc(vendorOf(x.d,x.c.k)||'no vendor')}${x.w.next_action_date?' · follow-up '+fmtD(x.w.next_action_date):''}</div></div>
  <div class="seg">${[['out','Out'],['me','With me'],['off','Not active']].map(([v,l])=>`<button class="${p===v?'on':''}" data-act="cl-set" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div></div>`}).join('')}`}
async function saveCleanup(){const c=S.cl;if($('cl-sent'))c.sent=$('cl-sent').value;const L=legacyParts(),btn=$('cl-save'),n={out:0,me:0,off:0};btn.disabled=true;btn.textContent='Saving…';
  try{for(const x of L){const p=c.pick[x.d.id+'|'+x.c.k];if(!p)continue;n[p]++;
      if(p==='out'){const vid=vendorIdOf(x.d,x.c.k),due=x.w.next_action_date||addDays(7);
        await insRound(x.d,{componenttype:x.c.k,round_no:1,vendor_id:vid||null,vendor:vname(vid)||null,status:'withvendor',sent_date:c.sent||todayStr(),due_date:due,note:'Logged during cleanup'});
        await upsertWs(x.d,x.c.k,{next_action_date:due,iteration_count:1})}
      else await upsertWs(x.d,x.c.k,{status:p==='me'?'onme':'notstarted',next_action_by:p==='me'?'me':null})}
    S.cl=null;closeModal();toast(`${n.out} logged as samples, ${n.me} with you, ${n.off} not active`);render()}
  catch(e){$('cl-err').textContent='Could not save: '+e.message;btn.disabled=false;btn.textContent='Save'}}

// ── DASHBOARD ────────────────────────────────────────────────────────────────
function lastTouch(d){let t=d.created_at||'';const e=S.events.find(x=>x.saree_id===d.id);if(e&&e.created_at>t)t=e.created_at;
  Object.values(d.ws).forEach(w=>{if(w.updated_at&&w.updated_at>t)t=w.updated_at});d.rounds.forEach(r=>{if(r.updated_at&&r.updated_at>t)t=r.updated_at});return t}
function dashV(v){
  const ds=live(),DAY=864e5,tb=todayBuckets(),sp=samplePool(),cnt=s=>ds.filter(d=>s==='Hold'?d.on_hold:d.stages[0]===s).length,tot=ds.length||1;
  const stuck=ds.filter(d=>!isDone(d)&&!d.stages.includes('Hold')).map(d=>({d,age:Math.floor((Date.now()-new Date(lastTouch(d)||Date.now()))/DAY)})).filter(x=>x.age>=7).sort((a,b)=>b.age-a.age);
  const rec=S.events.filter(e=>Date.now()-new Date(e.created_at)<S.rg*DAY&&e.created_by),by={};rec.forEach(e=>by[e.created_by]=(by[e.created_by]||0)+1);
  const ppl=Object.entries(by).sort((a,b)=>b[1]-a[1]),mx=ppl[0]?ppl[0][1]:1,att=[...tb.overdue,...tb.today].slice(0,6);
  const back=sp.filter(x=>x.r.status==='received').length,late=sp.filter(isLate).length;
  const T=[['Total designs',ds.length,'data-act="jump" data-v="All"',''],['In sampling',cnt('Sampling'),'data-act="jump" data-v="Sampling"',''],['Design approved',cnt('Design Approved'),'data-act="jump" data-v="Design Approved"',''],
    ['Overdue follow-ups',tb.overdue.length,'data-act="go-today" data-v="overdue"',tb.overdue.length?'r':''],['Due today',tb.today.length,'data-act="go-today" data-v="today"',''],
    ['No update 7+ days',stuck.length,'data-act="scroll" data-v="stk"',stuck.length?'w':''],['Samples came back',back,'data-act="go-samples" data-v="Came back"',back?'w':''],['Late samples',late,'data-act="go-samples" data-v="Late"',late?'r':'']];
  const attRow=x=>{const d=x.d,lbl=x.kind==='rem'?esc(x.r.note||'Follow up'):x.kind==='smp'?`${esc(smpName(x.k,x.cs))} round ${x.r.round_no} · ${x.r.status==='received'?'came back':'with '+esc(rv(x.r)||'vendor')}`:`${esc(x.c.l)} · ${esc(STATUS[x.w.status]||'')}${vendorOf(d,x.c.k)?' · '+esc(vendorOf(d,x.c.k)):''}`;
    return `<div class="item ${x.diff<0?'od':''}"><div><a href="#" data-act="open" data-id="${d.id}"><b>${esc(d.name)}</b></a><div>${lbl}</div><div class="mut">${x.diff<0?'Overdue · ':'Today · '}${fmtD(x.date)}</div></div>
    ${x.kind==='rem'?`<button class="sm" data-act="rem-done" data-id="${x.r.id}">Done</button>`:`<button class="sm sec" data-act="open" data-id="${d.id}">Open</button>`}</div>`};
  morph(v,`<h1>Dashboard</h1><div class="stats">${T.map(([l,n,a,c])=>`<button class="stat ${c}" ${a}><b>${n}</b><span>${l}</span></button>`).join('')}</div>
  <div class="dg"><div><h2>Design pipeline <span class="mut">(tap a stage)</span></h2>${[...FLOW,'Hold'].map(x=>`<button class="pr" data-act="jump" data-v="${esc(x)}"><span>${esc(x)}</span><span class="pb"><i style="width:${cnt(x)/tot*100}%"></i></span><b>${cnt(x)}</b></button>`).join('')}</div>
  <div><h2>Needs attention</h2>${att.length?att.map(attRow).join('')+(tb.overdue.length+tb.today.length>6?'<button class="sec sm" data-act="go" data-v="today">See all</button>':''):'<div class="empty">Nothing overdue or due today.</div>'}</div>
  <div id="stk"><h2>Designs with no update for 7+ days</h2>${stuck.length?stuck.slice(0,8).map(({d,age})=>`<div class="item click" data-act="open" data-id="${d.id}"><div><b>${esc(d.name)}</b> <span class="mut">${esc(d.code||'')}</span><div class="mut">${esc(d.stages.join(', ')||'No stage')}</div></div><span class="tag w">${age} days</span></div>`).join(''):'<div class="empty">Every open design has a recent update.</div>'}</div>
  <div><h2>Team activity</h2><div class="rg">${[7,30].map(n=>`<button class="sm ${S.rg===n?'':'sec'}" data-act="rg" data-v="${n}">Last ${n} days</button>`).join('')}</div>${ppl.length?ppl.map(([id,n])=>`<button class="pr" data-act="go-updates" data-v="${id}"><span>${esc(nm(id))}</span><span class="pb"><i style="width:${n/mx*100}%"></i></span><b>${n}</b></button>`).join(''):'<div class="empty">No activity in this period.</div>'}</div></div>
  <h2>Latest updates</h2><div class="tl">${S.events.slice(0,6).map(e=>evHTML(e,true)).join('')||'<div class="empty">No updates yet.</div>'}</div>`)}

// ── DESIGNS ──────────────────────────────────────────────────────────────────
function sampleLine(d){const ls=allLines(d).map(([k,cs])=>({k,cs,r:lastRound(d,k,cs)})).filter(x=>x.r.status==='withvendor'||x.r.status==='received');
  return ls.length?ls.slice(0,2).map(x=>`${esc(lineLabel(x.k,x.cs))} round ${x.r.round_no} ${x.r.status==='received'?'came back':'with vendor'}`).join(' · '):''}
function cards(){const q=S.q.toLowerCase(),l=live().filter(d=>(S.fs==='All'||d.stages.includes(S.fs))&&(S.fp==='All'||d.product===S.fp)&&
    `${d.name} ${d.code} ${d.fabric||''} ${d.colours||''} ${d.saree_type||''} ${compsFor(d).map(c=>vendorOf(d,c.k)).join(' ')}`.toLowerCase().includes(q));
  return l.length?l.map(d=>{const n=S.rems.filter(r=>r.saree_id===d.id&&r.status==='open').length,sl=sampleLine(d);
    return `<div class="card click" data-act="open" data-id="${d.id}" id="cd-${d.id}">${d.image_url?thumb(d,'cimg'):''}<h3>${esc(d.name)}</h3><div class="mut">${esc([d.code,d.product,d.fabric].filter(Boolean).join(' · '))}</div>
    <p>${d.stages.map(stag).join(' ')}</p>${sl?`<div class="mut">${sl}</div>`:''}<div class="mut">${esc(d.colours||'')}${n?`${d.colours?' · ':''}${plural(n,'follow-up')} open`:''}</div></div>`}).join(''):`<div class="empty">${live().length?'No designs match.':'No designs yet. Tap “+ New design” to add the first one.'}</div>`}
function listD(v){if(S.trash)return trashV(v);
  const tr=S.designs.filter(d=>d.deleted_at).length;
  morph(v,`<h1>Designs</h1><div class="bar"><input id="dq" placeholder="Search name, code, fabric, colour, vendor" value="${esc(S.q)}" data-in="q"/>
  <select data-chg="fs">${['All',...FLOW,'Hold'].map(s=>`<option value="${esc(s)}" ${s===S.fs?'selected':''}>${s==='All'?'All stages':esc(s)}</option>`).join('')}</select>
  <select data-chg="fp">${['All','Saree','Suit'].map(s=>`<option value="${s}" ${s===S.fp?'selected':''}>${s==='All'?'Sarees and suits':s+'s'}</option>`).join('')}</select>
  <button data-act="new-design">+ New design</button></div><div class="cards">${cards()}</div>${tr?`<p><button class="sec sm" data-act="trash">Trash (${tr})</button></p>`:''}`)}
function trashV(v){const l=S.designs.filter(d=>d.deleted_at);
  morph(v,`<p><button class="sec sm" data-act="go" data-v="designs">← Designs</button></p><h1>Trash</h1>`+(l.length?l.map(d=>`<div class="item"><div><b>${esc(d.name)}</b> <span class="mut">${esc(d.code||'')}</span><div class="mut">Deleted ${when(d.deleted_at)} by ${esc(nm(d.deleted_by))}${d.delete_reason?' · '+esc(d.delete_reason):''}</div></div><button class="sm" data-act="restore" data-id="${d.id}">Restore</button></div>`).join(''):'<div class="empty">Trash is empty.</div>'))}

// ── SAMPLES ──────────────────────────────────────────────────────────────────
const SF=['All','Out','Came back','Late','Needs changes','Approved'];
function samV(v){
  const q=S.q.toLowerCase(),sf=SF.includes(S.sf)?S.sf:'All',pool=samplePool().filter(x=>{const st=x.r.status;
    if(sf==='Out'&&st!=='withvendor')return false;if(sf==='Came back'&&st!=='received')return false;if(sf==='Late'&&!isLate(x))return false;
    if(sf==='Needs changes'&&st!=='rejected')return false;if(sf==='Approved'&&st!=='approved')return false;
    if(S.vf!=='all'&&rvId(x.r)!==S.vf)return false;return !q||[x.d.name,x.d.code,rv(x.r),lineLabel(x.k,x.cs)].join(' ').toLowerCase().includes(q)});
  pool.sort((a,b)=>(b.r.updated_at||b.r.sent_date||'')>(a.r.updated_at||a.r.sent_date||'')?1:-1);
  const vendors=[...new Set(S.designs.flatMap(d=>d.rounds.map(rvId)).filter(Boolean))].map(V).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name));
  const row=x=>{const {d,k,cs,r}=x,late=isLate(x),rs=roundsOf(d,k,cs),days=r.received_date&&r.sent_date?dayDiff(r.received_date,r.sent_date):null;
    return `<div class="item click" data-act="open" data-id="${d.id}">${thumb(d)}<div class="tmain"><b>${esc(d.name)}</b> <span class="mut">${esc(d.code||'')}</span>
    <div>${esc(lineLabel(k,cs))} · ${vtag(rv(r))} · <span class="tag ${r.status==='received'||r.status==='rejected'?'w':r.status==='approved'?'g':late?'r':''}">${late?'Late':RST[r.status]}</span></div>
    <div class="mut">${plural(rs.length,'round')} · last sent ${fmtD(r.sent_date)||'—'}${r.received_date?' · back '+fmtD(r.received_date)+(days!=null?' ('+plural(days,'day')+')':''):r.due_date?' · due '+fmtD(r.due_date):''}</div>
    ${r.outcome_note||r.back_note||r.note?`<div class="mut">“${esc(r.outcome_note||r.back_note||r.note)}”</div>`:''}</div></div>`};
  morph(v,`<h1>Samples</h1><div class="bar"><input id="sq" placeholder="Search design, vendor, part" value="${esc(S.q)}" data-in="q"/>
  <select data-chg="sf">${SF.map(s=>`<option ${s===sf?'selected':''}>${s}</option>`).join('')}</select>
  <select data-chg="vf"><option value="all">All vendors</option>${vendors.map(v=>`<option value="${v.id}" ${S.vf===v.id?'selected':''}>${esc(v.name)}</option>`).join('')}</select></div>
  ${pool.length?pool.map(row).join(''):'<div class="empty">No samples match. Send one from a design\'s page.</div>'}`)}

// ── COLOUR SCHEMES ───────────────────────────────────────────────────────────
function colV(v){
  morph(v,`<h1>Colour schemes</h1><p><button data-act="cs-new">+ New colour scheme</button></p>`+(S.schemes.length?S.schemes.map(s=>{
    const cw=S.cways.filter(w=>w.colour_scheme_id===s.id),ds=cw.map(w=>{const d=D(w.saree_id);return d&&!d.deleted_at?`<a href="#" data-act="open" data-id="${d.id}">${esc(d.name)}</a>${w.status==='Approved'?' ✓':''}`:''}).filter(Boolean);
    return `<div class="item"><div><b>${esc(s.name)}</b> <span class="tag ${s.status==='Approved'?'g':s.status==='Awaiting approval'?'w':s.status==='Rejected'?'r':''}">${esc(s.status)}</span>
    <div class="swatches">${(s.colours||[]).map(c=>`<span>${esc(c)}</span>`).join('')}</div>${s.notes?`<div class="mut">${esc(s.notes)}</div>`:''}<div class="mut">Designs: ${ds.join(', ')||'none yet'}</div></div>
    <div class="tact">${['In development','Rejected'].includes(s.status)?`<button class="sm sec" data-act="cs-st" data-id="${s.id}" data-v="Awaiting approval">Request approval</button>`:''}
    ${isOwner()&&s.status==='Awaiting approval'?`<button class="sm ok" data-act="cs-st" data-id="${s.id}" data-v="Approved">Approve</button><button class="sm sec" data-act="cs-st" data-id="${s.id}" data-v="Rejected">Reject</button>`:''}
    <button class="sm sec" data-act="cs-edit" data-id="${s.id}">Edit</button></div></div>`}).join(''):'<div class="empty">No colour schemes yet.</div>'))}
const cols=v=>v.split(',').map(x=>x.trim()).filter(Boolean);
function csForm(id){const s=S.schemes.find(x=>x.id===id)||{};
  dlg(id?'Edit colour scheme':'New colour scheme',`${id&&isOwner()?`<p><button class="sm danger" data-act="cs-del" data-id="${id}">Delete colour scheme</button></p>`:''}<label for="cf-n">Name *</label><input id="cf-n" value="${esc(s.name||'')}" placeholder="e.g. Festive reds"/>
  <label for="cf-c">Colours (separate with commas)</label><textarea id="cf-c" placeholder="Red, Maroon, Gold, Navy, Green, Cream">${esc((s.colours||[]).join(', '))}</textarea><label for="cf-o">Notes</label><input id="cf-o" value="${esc(s.notes||'')}"/>`,'Save',async()=>{
    const n=$('cf-n').value.trim();if(!n)throw new Error('Give the scheme a name');const row={name:n,colours:cols($('cf-c').value),notes:$('cf-o').value.trim()||null};
    if(id){await saving(patch('colour_schemes','id=eq.'+id,row));Object.assign(s,row)}else{const r=await saving(ins('colour_schemes',row));S.schemes.unshift(r[0])}})}

// ── PRODUCTION ───────────────────────────────────────────────────────────────
function prodV(v){const t=todayStr();
  morph(v,`<h1>Production</h1><p><button data-act="run-new">+ New production run</button></p>`+(S.runs.length?S.runs.map(r=>{const ls=S.lines.filter(l=>l.run_id===r.id),tot=ls.reduce((a,l)=>a+(l.quantity_pcs||0),0),late=r.status!=='Delivered'&&ls.some(l=>l.due_date&&l.due_date<t);
    return `<div class="panel" style="margin-bottom:12px"><div class="row sp"><div><b>${esc(r.name||((sch(r.colour_scheme_id)||{}).name)||'Base colours')}</b> <span class="tag ${r.status==='Delivered'?'g':late?'r':r.status==='In production'?'w':''}">${late?'Late · ':''}${esc(r.status)}</span>
    <div class="mut">${esc(r.colour_scheme_id?(sch(r.colour_scheme_id)||{}).name||'':'Base colours')} · ${tot} pcs in total</div></div>
    <div>${r.status==='Planned'?`<button class="sm" data-act="run-st" data-id="${r.id}" data-v="In production">Start</button>`:''}${r.status==='In production'?`<button class="sm ok" data-act="run-st" data-id="${r.id}" data-v="Delivered">Mark delivered</button>`:''}</div></div>
    ${ls.map(l=>{const d=D(l.saree_id);return `<div class="item ${r.status!=='Delivered'&&l.due_date&&l.due_date<t?'od':''}" style="margin:8px 0 0"><div><a href="#" data-act="open" data-id="${l.saree_id}"><b>${esc(d?d.name:'Design')}</b></a> <span class="mut">${esc(d&&d.code||'')}</span><div class="mut">${esc(vname(l.vendor_id)||l.vendor||'No vendor')}${l.due_date?' · due '+fmtD(l.due_date):''}</div></div><b>${l.quantity_pcs??'–'} pcs</b></div>`}).join('')}</div>`}).join(''):'<div class="empty">No production runs yet. Approve a design (or a colour scheme on it), then create a run.</div>'))}
function eligible(csId){return live().filter(d=>csId?S.cways.some(w=>w.saree_id===d.id&&w.colour_scheme_id===csId&&w.status==='Approved'):FLOW.indexOf(d.stages[0])>=FLOW.indexOf('Design Approved')&&!S.lines.some(l=>l.saree_id===d.id))}
function runLines(){const cs=$('pf-s').value,ds=eligible(cs),vv=$('pf-v').value;
  $('pf-l').innerHTML=ds.length?ds.map(d=>`<div class="row pl"><span>${esc(d.name)} <span class="mut">${esc(d.code||'')}</span></span><input class="pf-q" data-id="${d.id}" type="number" min="0" inputmode="numeric" placeholder="pcs"/><select class="pf-lv">${vendorOptions(mainK(d),vv||vendorIdOf(d,mainK(d)))}</select></div>`).join('')
    :`<p class="mut">No designs are approved ${cs?'in this colour scheme':'yet'}. ${cs?'Approve the colour scheme sample on a design first.':'Approve a full sample (or tick the Design Approved stage) first.'}</p>`}
function runForm(){
  dlg('New production run',`<label for="pf-n">Run name (optional)</label><input id="pf-n" placeholder="e.g. Diwali lot 1"/>
  <label for="pf-s">Colours</label><select id="pf-s" data-chg="pf-s"><option value="">Base colours</option>${S.schemes.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select>
  <div class="two"><div><label for="pf-v">Vendor for all</label><select id="pf-v" data-chg="pf-v">${vendorOptions(null,'')}</select></div><div><label for="pf-d">Due date *</label><input id="pf-d" type="date" value="${addDays(30)}"/></div></div>
  <label>Pieces for each design</label><div id="pf-l"></div>`,'Create run',async()=>{
    const due=$('pf-d').value;if(!due)throw new Error('Choose a due date');
    const rows=[...document.querySelectorAll('.pf-q')].map(q=>({n:+q.value,id:q.dataset.id,v:q.parentElement.querySelector('.pf-lv').value})).filter(x=>x.n>0);
    if(!rows.length)throw new Error('Enter pieces for at least one design');
    const r=(await saving(ins('production_runs',{name:$('pf-n').value.trim()||null,colour_scheme_id:$('pf-s').value||null})))[0];S.runs.unshift(r);
    const ls=await saving(ins('production_lines',rows.map(x=>({run_id:r.id,saree_id:x.id,vendor_id:x.v||null,vendor:vname(x.v)||null,quantity_pcs:x.n,due_date:due}))));S.lines.push(...ls);
    rows.forEach(x=>{const d=D(x.id);logEv(d,{event_type:'status',body:`Production run: ${x.n} pcs with ${vname(x.v)||'vendor'}, due ${fmtD(due)}`,is_important:true})})});runLines()}

// ── VENDORS (one record each) ────────────────────────────────────────────────
function vendorLoad(id){const sp=samplePool().filter(x=>rvId(x.r)===id&&(x.r.status==='withvendor'||x.r.status==='received')),jobs=[];
  live().forEach(d=>compsFor(d).forEach(c=>{const w=d.ws[c.k];if(w&&w.status==='onvendor'&&vendorIdOf(d,c.k)===id&&!(lastRound(d,c.k,'')||{}).status?.match(/withvendor|received/))jobs.push({d,c,w})}));
  const done=S.designs.flatMap(d=>d.rounds).filter(r=>rvId(r)===id&&r.received_date&&r.sent_date),days=done.map(r=>dayDiff(r.received_date,r.sent_date)),lateN=done.filter(r=>r.due_date&&r.received_date>r.due_date).length;
  return{sp,jobs,late:sp.filter(isLate).length,avg:days.length?Math.round(days.reduce((a,b)=>a+b,0)/days.length):null,lateRate:done.length?Math.round(lateN/done.length*100):null,doneN:done.length}}
function venV(v){const q=S.q.toLowerCase(),vs=S.vendors.filter(x=>!q||(x.name+' '+catsOf(x.id).map(c=>CL[c]||c).join(' ')+' '+(x.city||'')).toLowerCase().includes(q));
  morph(v,`<h1>Vendors</h1><div class="bar"><input id="vq" placeholder="Search vendor, part, city" value="${esc(S.q)}" data-in="q"/>${isOwner()?'<button data-act="ven-new">+ Add vendor</button>':''}</div>`+(vs.length?vs.map(m=>{const L=vendorLoad(m.id);
    return `<div class="item click" data-act="ven" data-v="${m.id}" style="${m.active!==false?'':'opacity:.55'}"><div><b>${esc(m.name)}</b> <span class="mut">${esc(m.city||'')}</span>
    <div>${catsOf(m.id).map(c=>`<span class="tag">${esc(CL[c]||c)}</span>`).join(' ')}</div><div class="mut">${esc(m.contact_person||'')}${m.phone?' · '+esc(m.phone):''}${m.active!==false?'':' · inactive'}${L.avg!=null?` · samples back in ${L.avg} days on average`:''}</div></div>
    <div style="text-align:right">${L.sp.length?`<span class="tag">${plural(L.sp.length,'sample')}</span>`:''}${L.late?` <span class="tag r">${L.late} late</span>`:''}${L.jobs.length?` <span class="tag b">${plural(L.jobs.length,'job')}</span>`:''}</div></div>`}).join(''):'<div class="empty">No vendors yet.</div>'))}
const waNum=p=>{let x=String(p||'').replace(/\D/g,'');if(x.length===10)x='91'+x;return x};
function venDBase(id){const m=V(id)||{},L=vendorLoad(id);
  openModal(`<h2>${esc(m.name)}</h2><div class="mut">${esc([m.contact_person,m.city].filter(Boolean).join(' · '))}</div>
  <div>${catsOf(id).map(c=>`<span class="tag">${esc(CL[c]||c)}</span>`).join(' ')}</div>
  ${L.doneN?`<p class="mut">Samples back in <b>${L.avg} days</b> on average · ${L.lateRate}% came back late · ${plural(L.doneN,'round')} so far</p>`:''}
  ${m.phone?`<p class="row"><a class="btnl" href="tel:${esc(m.phone)}">Call ${esc(m.phone)}</a><a class="btnl sec" href="https://wa.me/${waNum(m.phone)}?text=${encodeURIComponent(vendorMessage(id))}" target="_blank" rel="noopener">WhatsApp</a></p>`:''}
  ${m.notes?`<p>${esc(m.notes)}</p>`:''}
  <h2>Samples out (${L.sp.length})</h2>${L.sp.length?L.sp.map(x=>`<div class="item ${isLate(x)?'od':''}"><div><a href="#" data-act="open" data-id="${x.d.id}"><b>${esc(x.d.name)}</b></a> <span class="mut">${esc(lineLabel(x.k,x.cs))} · round ${x.r.round_no}</span><div class="mut">${x.r.status==='received'?'Came back':'Due '+(fmtD(x.r.due_date)||'—')}</div></div></div>`).join(''):'<p class="mut">Nothing out.</p>'}
  <h2>Other jobs with this vendor (${L.jobs.length})</h2>${L.jobs.length?L.jobs.map(x=>`<div class="item"><div><a href="#" data-act="open" data-id="${x.d.id}"><b>${esc(x.d.name)}</b></a> <span class="mut">${esc(x.c.l)}</span><div class="mut">Follow up ${fmtD(x.w.next_action_date)||'—'}</div></div></div>`).join(''):'<p class="mut">None.</p>'}
  <div class="mfoot"><button class="sec" data-act="close-modal">Close</button><button class="sec" data-act="visit" data-v="${id}">Samples in / out</button>${L.sp.length+L.jobs.length?`<button class="sec" data-act="copy-msg" data-v="${id}">Copy message</button>`:''}${isOwner()?`<button data-act="ven-edit" data-v="${id}">Edit</button>`:''}</div>`)}
function venForm(id){const m=V(id)||{},cats=id?catsOf(id):[],others=S.vendors.filter(x=>x.id!==id);
  dlg(id?'Edit vendor':'New vendor',`<label for="vf-n">Name *</label><input id="vf-n" value="${esc(m.name||'')}"/>
  <label>Makes</label><div class="chk" id="vf-makes">${[...MAKES,...customMakes().filter(m=>!MAKES.some(([k])=>k===m)).map(m=>[m,m])].map(([k,l])=>`<label class="pick"><input type="checkbox" class="vf-c" value="${esc(k)}" ${cats.includes(k)?'checked':''}/>${esc(l)}</label>`).join('')}</div>
  <div class="row" style="margin-top:6px"><input id="vf-new" placeholder="Add an option, e.g. Dyeing, Zari" style="flex:1"/><button class="sm sec" data-act="vf-add">+ Add</button></div>
  <div class="two"><div><label for="vf-p">Phone / WhatsApp</label><input id="vf-p" type="tel" value="${esc(m.phone||'')}"/></div><div><label for="vf-cp">Contact person</label><input id="vf-cp" value="${esc(m.contact_person||'')}"/></div></div>
  <div class="two"><div><label for="vf-t">City</label><input id="vf-t" value="${esc(m.city||'')}"/></div><div><label for="vf-o">Notes</label><input id="vf-o" value="${esc(m.notes||'')}"/></div></div>
  ${id?`<label class="pick" style="margin-top:12px"><input type="checkbox" id="vf-a" ${m.active!==false?'checked':''}/> Active</label>
  <label for="vf-m">Same vendor entered twice? Merge into</label><select id="vf-m"><option value="">Don't merge</option>${others.map(o=>`<option value="${o.id}">${esc(o.name)}</option>`).join('')}</select>
  <p class="mut">Merging moves every part, sample and production line of ${esc(m.name)} to the vendor you pick, then removes ${esc(m.name)}.</p><p><button class="sm danger" data-act="ven-del" data-v="${id}">Delete vendor</button></p>`:''}`,'Save',async()=>{
    const name=$('vf-n').value.trim();if(!name)throw new Error('Enter a vendor name');const want=[...document.querySelectorAll('.vf-c:checked')].map(i=>i.value);
    const merge=id&&$('vf-m').value;
    if(merge){const to=V(merge);if(!confirm(`Merge ${m.name} into ${to.name}? This can't be undone.`))throw new Error('Not merged');
      await saving(rpc('merge_vendors',{p_from:id,p_to:merge}));await loadData();return}
    if(!want.length)throw new Error('Tick at least one part they make');
    const dup=S.vendors.find(x=>x.id!==id&&x.name.trim().toLowerCase()===name.toLowerCase());if(dup)throw new Error(`${dup.name} already exists. Use "Merge into" to combine them.`);
    const info={name,phone:$('vf-p').value.trim()||null,contact_person:$('vf-cp').value.trim()||null,city:$('vf-t').value.trim()||null,notes:$('vf-o').value.trim()||null,active:id?$('vf-a').checked:true};
    let vid=id;if(id){await saving(patch('vendors','id=eq.'+id,info));Object.assign(m,info)}else{const r=(await saving(ins('vendors',info)))[0];S.vendors.push(r);vid=r.id}
    for(const r of S.mfrs.filter(x=>x.vendor_id===vid&&!want.includes(x.category))){await saving(del('manufacturers','id=eq.'+r.id));S.mfrs=S.mfrs.filter(x=>x!==r)}
    if(id&&m.name!==name)await saving(patch('manufacturers','vendor_id=eq.'+vid,{name}));S.mfrs.filter(x=>x.vendor_id===vid).forEach(x=>x.name=name);
    const add=want.filter(c=>!catsOf(vid).includes(c));if(add.length){const r=await saving(ins('manufacturers',add.map(c=>({name,category:c,vendor_id:vid}))));S.mfrs.push(...r)}
    S.vendors.sort((a,b)=>a.name.localeCompare(b.name))})}
function vendorMessage(id){const L=vendorLoad(id),items=[...L.sp.filter(x=>x.r.status==='withvendor').map(x=>`${x.d.name} – ${lineLabel(x.k,x.cs)} sample (round ${x.r.round_no})`),...L.jobs.map(x=>`${x.d.name} – ${x.c.l}`)];
  return `Hi ${vname(id)}, checking on these:\n`+[...new Set(items)].map((t,i)=>`${i+1}. ${t}`).join('\n')+`\nWhen can we expect them? Thanks.`}

const saidLine=x=>x.transcript&&x.transcript_lang==='translated'?`<div class="said"><b>In English:</b> ${esc(x.transcript)}</div>`:'';
// ── UPDATES FEED ─────────────────────────────────────────────────────────────
function evHTML(e,showD,noStar){const d=D(e.saree_id),t=e.event_type,lk=e.batch_id?S.events.filter(x=>x.batch_id===e.batch_id&&x.id!==e.id).map(x=>(D(x.saree_id)||{}).code).filter(Boolean):[];
  return `<div class="ev ${t==='status'||t==='sample'?'st':''} ${e.is_important?'imp':''}"><time>${when(e.created_at)} · <b>${esc(nm(e.created_by))}</b>${e.voice_url?' · voice note':''}${isOwner()&&!String(e.id).startsWith('tmp')?`<button class="xdel" data-act="ev-del" data-id="${e.id}" aria-label="Delete update">✕</button>`:''}${noStar?'':`<button class="star" data-act="star" data-id="${e.id}" aria-label="Mark important">${e.is_important?'★':'☆'}</button>`}</time>
  <div>${showD&&d?`<a href="#" data-act="open" data-id="${d.id}"><b>${esc(d.name)}</b></a> · `:''}${esc(e.body||'')}</div>
  ${(e.update_types||[]).length?`<div>${e.update_types.map(c=>`<span class="tag r">${esc(c)}</span>`).join(' ')}</div>`:''}${e.detail?`<div class="mut">${esc(e.detail)}</div>`:''}
  ${e.voice_url?`<audio controls preload="none" src="${esc(e.voice_url)}"></audio>`:''}${saidLine(e)}${e.photo_url?`<a href="${esc(e.photo_url)}" target="_blank" rel="noopener"><img src="${esc(e.photo_url)}" alt="" loading="lazy"/></a>`:''}${lk.length?`<div class="mut">Same update also on ${esc(lk.join(', '))}</div>`:''}</div>`}
function evVendor(e){const t=Date.parse(e.created_at);const r=S.rems.find(r=>r.saree_id===e.saree_id&&r.assigned_vendor&&Math.abs(Date.parse(r.created_at)-t)<180000);return r?r.assigned_vendor:''}
function feedV(v){if(S.uf&&S.uf!=='all'&&!S.uf.startsWith('v:'))S.uf='all';const l=S.events.filter(e=>S.uf==='all'||(S.uf.startsWith('v:')?evVendor(e)===S.uf.slice(2):e.created_by===S.uf)).filter((e,i,a)=>!e.batch_id||a.findIndex(x=>x.batch_id===e.batch_id)===i).slice(0,200);
  morph(v,`<h1>Updates</h1><div class="bar"><select data-chg="uf"><option value="all">Everyone</option>${S.vendors.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(x=>`<option value="v:${x.id}" ${S.uf==='v:'+x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div>
  <div class="tl">${l.length?l.map(e=>evHTML(e,true)).join(''):`<div class="empty">${S.uf&&S.uf.startsWith('v:')?'No updates assigned to '+esc(vname(S.uf.slice(2)))+' yet.':'No updates yet.'}</div>`}</div>`)}

// ── MORE / MENU / SEARCH ─────────────────────────────────────────────────────
function openMore(){openModal(`<h2>More</h2><div class="menu">${TABS.slice(4).map(([k,l])=>`<button class="sec wide" data-act="go" data-v="${k}">${l}</button>`).join('')}</div><div class="mfoot"><button class="sec" data-act="close-modal">Close</button></div>`)}
function openMenu(){const staff=S.mode==='staff';openModal(`<h2>${esc(S.me.name)}</h2><div class="menu">
  ${isOwner()?`<button class="sec wide" data-act="mode" data-v="${staff?'owner':'staff'}">${staff?'Back to owner view':'Staff view (vendor follow-ups)'}</button>`:''}
  ${isOwner()&&!staff?'<button class="sec wide" data-act="logins">Staff logins</button>':''}<button class="sec wide" data-act="signout">Sign out</button></div><div class="mfoot"><button class="sec" data-act="close-modal">Close</button></div>`)}
function openSearch(){openModal(`<h2>Search</h2><input id="gs" data-in="gs" placeholder="Design name, code, colour or vendor" autocomplete="off"/><div id="gs-res"></div>`);setTimeout(()=>$('gs')&&$('gs').focus(),0);drawSearch('')}
function drawSearch(q){q=q.trim().toLowerCase();const el=$('gs-res');if(!el)return;
  const ds=q?live().filter(d=>`${d.name} ${d.code} ${d.colours||''} ${d.fabric||''} ${d.product} ${compsFor(d).map(c=>vendorOf(d,c.k)).join(' ')}`.toLowerCase().includes(q)).slice(0,12):[];
  const vs=q?S.vendors.filter(v=>v.name.toLowerCase().includes(q)).slice(0,5):[];
  el.innerHTML=!q?'<p class="mut">Start typing. Tap a result to open it.</p>':(ds.map(d=>`<button class="res" data-act="open" data-id="${d.id}">${thumb(d)}<span><b>${esc(d.name)}</b><br><span class="mut">${esc([d.code,d.product,d.stages.join(', ')].filter(Boolean).join(' · '))}</span></span></button>`).join('')+
    vs.map(v=>`<button class="res" data-act="ven" data-v="${v.id}"><span class="th ph">V</span><span><b>${esc(v.name)}</b><br><span class="mut">Vendor · ${esc(catsOf(v.id).map(c=>CL[c]||c).join(', '))}</span></span></button>`).join('')||'<p class="mut">Nothing found.</p>')}

// ── VENDOR VISIT: everything that came back and everything handed over, in one go ──
function visitLists(vid){const back=[],send=[];
  live().forEach(d=>{allLines(d).forEach(([k,cs])=>{const r=lastRound(d,k,cs);if(!r||rvId(r)!==vid)return;if(r.status==='withvendor')back.push({d,k,cs,r});if(r.status==='rejected')send.push({d,k,cs,r})});
    compsFor(d).forEach(c=>{const w=d.ws[c.k];if(!w||w.status==='done'||w.status==='hold'||roundsOf(d,c.k,'').length)return;if(vendorIdOf(d,c.k)===vid)send.push({d,k:c.k,cs:'',r:null})})});
  return{back,send}}
const vkey=x=>x.d.id+'|'+x.k+'|'+x.cs;
const HOW={came:'Vendor came by',sent:'We sent it',visit:'We visited'};
function openVisit(vid){S.visit={vid,back:new Set(),send:new Set(),due:addDays(7),how:'came'};
  openModal(`<h2>Samples in / out · ${esc(vname(vid))}</h2><div id="vv-body"></div><p class="err" id="vv-err"></p><div class="mfoot"><button class="sec" data-act="close-modal">Cancel</button><button id="vv-save" data-act="vv-save">Save</button></div>`);drawVisit()}
function drawVisit(){const v=S.visit,b=$('vv-body');if(!v||!b)return;if($('vv-due'))v.due=$('vv-due').value;const L=visitLists(v.vid);
  const row=(x,set,act,sub)=>`<button class="vrow ${set.has(vkey(x))?'on':''}" data-act="${act}" data-v="${esc(vkey(x))}" aria-pressed="${set.has(vkey(x))}"><span class="tick">${set.has(vkey(x))?'✓':''}</span>${thumb(x.d)}<span><b>${esc(x.d.name)}</b><br><span class="mut">${sub}</span></span></button>`;
  b.innerHTML=`<p class="mut">Tick what you got back and what's going to them. Everything saves together.</p>
  <h2>Received from them</h2>${L.back.length?L.back.map(x=>row(x,v.back,'vv-back',`${esc(lineLabel(x.k,x.cs))} · round ${x.r.round_no}${x.r.due_date?' · due '+fmtD(x.r.due_date):''}`)).join(''):'<p class="mut">Nothing is out with this vendor.</p>'}
  <h2>Going to them</h2>${L.send.length?L.send.map(x=>row(x,v.send,'vv-send',`${esc(lineLabel(x.k,x.cs))} · ${x.r?'round '+(x.r.round_no+1)+' (changes from round '+x.r.round_no+')':'first sample'}`)).join(''):'<p class="mut">Nothing is waiting to go to this vendor. Parts show up here once this vendor is set on them.</p>'}
  ${v.send.size?`<label for="vv-due">Expected back by</label><input id="vv-due" type="date" value="${esc(v.due)}"/>`:''}`;
  const sv=$('vv-save');if(sv)sv.textContent=v.back.size||v.send.size?`Save (${[v.back.size?v.back.size+' back':'',v.send.size?v.send.size+' sent':''].filter(Boolean).join(', ')})`:'Save'}
async function saveVisit(){const v=S.visit;if($('vv-due'))v.due=$('vv-due').value;if(!v.back.size&&!v.send.size)return $('vv-err').textContent='Tick at least one sample.';
  if(v.send.size&&!v.due)return $('vv-err').textContent='Pick when they should be back.';
  const btn=$('vv-save');btn.disabled=true;btn.textContent='Saving…';const L=visitLists(v.vid),get=k=>[...L.back,...L.send].find(x=>vkey(x)===k);
  try{for(const k of v.back){const x=get(k);if(x)cameBack(x.d,x.k,x.cs,true)}
    for(const k of v.send){const x=get(k);if(!x)continue;const what=x.r?[...(x.r.changes||[]),x.r.note||''].filter(Boolean).join(', '):'';await sendRound(x.d,x.k,x.cs,v.vid,v.due,'',what);
      if(what)logEv(x.d,{event_type:'sample',body:`${lineLabel(x.k,x.cs)} round ${x.r.round_no+1} sent to ${vname(v.vid)}, back by ${fmtD(v.due)}`,detail:what})}
    const msg=[v.back.size?v.back.size+' came back':'',v.send.size?v.send.size+' sent':''].filter(Boolean).join(', ');S.visit=null;closeModal();toast(vname(v.vid)+': '+msg);render()}
  catch(e){$('vv-err').textContent='Could not save: '+e.message;btn.disabled=false;btn.textContent='Save'}}
function visitPick(){const vs=S.vendors.filter(v=>v.active!==false).map(v=>({v,L:visitLists(v.id)})).sort((a,b)=>(b.L.back.length+b.L.send.length)-(a.L.back.length+a.L.send.length)||a.v.name.localeCompare(b.v.name));
  openModal(`<h2>Samples in / out</h2><p class="mut">Pick the vendor.</p><div class="menu">${vs.map(({v,L})=>`<button class="sec wide" data-act="visit" data-v="${v.id}" style="justify-content:space-between"><span>${esc(v.name)}</span><span class="mut">${L.back.length?L.back.length+' out':''}${L.back.length&&L.send.length?' · ':''}${L.send.length?L.send.length+' to send':''}</span></button>`).join('')}</div><div class="mfoot"><button class="sec" data-act="close-modal">Close</button></div>`)}
