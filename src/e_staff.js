
// ── STAFF CHASE LIST ─────────────────────────────────────────────────────────
function staffItems(){const t=todayStr(),out=[];
  live().forEach(d=>{compsFor(d).forEach(c=>{const w=d.ws[c.k];if(!w||w.status!=='onvendor')return;const r=lastRound(d,c.k,'');
      out.push({kind:'ws',d,k:c.k,cs:'',label:c.l,vendor:vendorOf(d,c.k),vid:vendorIdOf(d,c.k),round:r&&r.status==='withvendor'?r.round_no:null,note:w.next_action_note,date:w.next_action_date,diff:w.next_action_date?dayDiff(w.next_action_date,t):null})});
    allLines(d).filter(([k])=>k==='design').forEach(([k,cs])=>{const r=lastRound(d,k,cs);if(!r||r.status!=='withvendor')return;
      out.push({kind:'smp',d,k,cs,label:smpName(k,cs),vendor:rv(r),vid:rvId(r),round:r.round_no,note:r.note,date:r.due_date,diff:r.due_date?dayDiff(r.due_date,t):null,r})})});
  return out}
function staffBuckets(){const b={overdue:[],today:[],waiting:[],nodate:[]};staffItems().forEach(x=>(x.diff===null?b.nodate:x.diff<0?b.overdue:x.diff===0?b.today:b.waiting).push(x));
  Object.values(b).forEach(a=>a.sort((p,q)=>(p.diff??1e9)-(q.diff??1e9)));return b}
function scard(x,sec){const d=x.d,need=x.diff===null,id=`${d.id}|${x.k}|${x.cs}|${x.kind}`;
  const urg=sec==='overdue'?['r','Overdue '+(-x.diff)+'d']:sec==='today'?['w','Due today']:sec==='waiting'?['','In '+plural(x.diff,'day')]:['','No date set'];
  return `<article class="scard" id="sc-${esc(id)}">${thumb(d,'sph')}<div class="sc">
  <div class="row sp"><h3>${esc(d.name||'Untitled')}</h3><span class="tag ${urg[0]}">${urg[1]}</span></div>
  <div><span class="tag b">${esc(x.label)}</span> ${x.vendor?vtag(x.vendor):'<span class="tag">No vendor set</span>'}${x.round&&x.round>1?` <span class="tag">Round ${x.round}</span>`:''}</div>
  ${x.note?`<div class="mut">${esc(x.note)}</div>`:''}
  <div class="sacts"><button class="big ok" data-act="s-done" data-v="${esc(id)}">${x.kind==='smp'||x.round?'✓ Sample came back':'✓ Mark as done'}</button>
  <div><label>Next follow-up${need?' <b class="redt">needed</b>':''}</label><input type="date" class="${need?'need':''}" data-chg="s-date" data-v="${esc(id)}" value="${esc(x.date||'')}"/></div></div>
  <div class="qd"><button class="sec sm" data-act="staff-note" data-id="${d.id}">Add note</button><span class="mut">Called them? Next follow-up:</span>${[[1,'Tomorrow'],[3,'In 3 days'],[7,'Next week']].map(([n,l])=>`<button data-act="s-qdate" data-v="${esc(id)}" data-n="${n}">${l}</button>`).join('')}</div></div></article>`}
function renderStaff(){
  const b=staffBuckets(),total=b.overdue.length+b.today.length+b.waiting.length+b.nodate.length;
  const seg=`<div class="seg big">${[['urgency','By urgency'],['vendor','By vendor']].map(([k,l])=>`<button class="${S.staffGroup===k?'on':''}" data-act="staff-group" data-v="${k}">${l}</button>`).join('')}</div>`;
  let body='';
  if(S.staffGroup==='vendor'){const all=[...b.overdue.map(x=>[x,'overdue']),...b.today.map(x=>[x,'today']),...b.waiting.map(x=>[x,'waiting']),...b.nodate.map(x=>[x,'nodate'])],by={};
    all.forEach(([x,s])=>{const v=x.vendor||'No vendor set';(by[v]=by[v]||[]).push([x,s])});const urgent=a=>a.filter(([,s])=>s==='overdue'||s==='today').length;
    body=Object.keys(by).sort((p,q)=>urgent(by[q])-urgent(by[p])||p.localeCompare(q)).map(v=>`<div class="ssec">${v==='No vendor set'?'<b>No vendor set</b>':vtag(v)} <span class="mut">${by[v].length}</span>${urgent(by[v])?` <span class="tag r">${urgent(by[v])} urgent</span>`:''}
      ${v!=='No vendor set'&&by[v][0][0].vid?`<button class="sm sec" style="margin-left:auto" data-act="copy-msg" data-v="${by[v][0][0].vid}">Copy WhatsApp message</button><button class="sm sec" data-act="visit" data-v="${by[v][0][0].vid}">Samples in / out</button>`:''}</div>${by[v].map(([x,s])=>scard(x,s)).join('')}`).join('')}
  else{const sec=(k,t,hint)=>b[k].length?`<div class="ssec"><h2>${t}</h2><span class="mut">${b[k].length} · ${hint}</span></div>${b[k].map(x=>scard(x,k)).join('')}`:'';
    body=sec('overdue','Overdue','Chase these first')+sec('today','Due today','Before end of day')+sec('waiting','Waiting on vendor','Next call is booked')+sec('nodate','Missing date','Add a follow-up date')}
  morph($('view'),`<h1>Vendor follow-ups <span class="mut">${plural(total,'job')}</span></h1>${seg}${body||'<div class="empty">Nothing to chase right now.</div>'}`)}
function staffFind(v){const [id,k,cs,kind]=v.split('|');return staffItems().find(x=>x.d.id===id&&x.k===k&&x.cs===cs&&x.kind===kind)}
function staffSetDate(x,date){
  if(x.kind==='ws')return setPartDate(x.d,x.k,date);
  return setSampleDate(x.d,x.k,x.cs,date)}

// ── ACTIONS ──────────────────────────────────────────────────────────────────
const ds=el=>D(el.dataset.id);
const ACT={
  'auth-retry':()=>showAuth(),
  pick:el=>{AUTH.pick={id:el.dataset.id,name:el.dataset.name};AUTH.pin='';renderPin()},
  key:el=>pinKey(el.dataset.k),
  'not-me':()=>{BRAND=BRAND0;AUTH.pick=null;AUTH.pin='';lsSet('uvs_vlink',null);if(location.search)history.replaceState(null,'',location.pathname);renderNames()},
  setup:async el=>{const n=$('su-name').value.trim(),p=$('su-pin').value.trim(),p2=$('su-pin2').value.trim();
    if(!n)return renderSetup('Type your name.');if(!/^\d{4,8}$/.test(p))return renderSetup('PIN must be 4 to 8 digits.');if(p!==p2)return renderSetup('The two PINs do not match.');
    el.disabled=true;el.textContent='Setting up…';try{const uid=await rpc('bootstrap_owner',{p_name:n,p_pin:p});await doLogin(uid,p);await start()}catch(e){renderSetup(e.message)}},
  signout:()=>signOut(),
  undo:()=>{const u=toastUndo;$('toast').classList.add('hidden');toastUndo=null;if(u){u();toast('Undone')}},
  mode:el=>{closeModal();S.mode=el.dataset.v;S.openId=null;$('view').innerHTML='';render();scrollTo(0,0)},
  refresh:async()=>{try{await loadData();render();toast('Up to date')}catch(e){toast('Could not reload: '+e.message)}},
  logins:()=>openLogins(),
  go:el=>{closeModal();go(el.dataset.v)},
  more:()=>openMore(),menu:()=>openMenu(),gsearch:()=>openSearch(),
  visit:el=>openVisit(el.dataset.v),'visit-pick':()=>visitPick(),
  'vv-back':el=>{const st=S.visit.back,k=el.dataset.v;st.has(k)?st.delete(k):st.add(k);drawVisit()},
  'vv-send':el=>{const st=S.visit.send,k=el.dataset.v;st.has(k)?st.delete(k):st.add(k);drawVisit()},
  'vv-save':()=>saveVisit(),
  'p-open':el=>{const k=el.dataset.v;S.popen.has(k)?S.popen.delete(k):S.popen.add(k);render()},
  't-open':el=>{const k=el.dataset.v;S.topen.has(k)?S.topen.delete(k):S.topen.add(k);render()},
  'p-st':el=>{const d=D(S.openId),k=el.dataset.k;setStatus(d,k,el.dataset.v).then(render).catch(()=>{});render()},
  't-done':el=>{const d=ds(el),k=el.dataset.k;confirmBox('Mark '+CL[k]+' done?',d.name+' – no sample is logged for this part.','Mark done',()=>{setStatus(d,k,'done').then(render).catch(()=>{});render()})},
  'up-open':()=>{S.upOpen=true;render();setTimeout(()=>$('ut')&&$('ut').focus(),0)},
  'up-close':()=>{if(REC&&REC.target===S.up)stopRec();S.up=null;S.upOpen=false;render()},
  'sm-later':el=>{grabSm();S.sm.later=el.dataset.v==='1';S.sm.due=S.sm.later?addDays(2):addDays(7);drawSm()},
  'go-today':el=>{S.tt=el.dataset.v;go('today')},
  'go-samples':el=>{S.sf=el.dataset.v;S.vf='all';go('samples')},
  'go-updates':el=>{S.uf=el.dataset.v;go('updates')},
  jump:el=>{S.fs=el.dataset.v;S.q='';go('designs')},
  scroll:el=>{const t=$(el.dataset.v);t&&t.scrollIntoView({behavior:'smooth'})},
  rg:el=>{S.rg=+el.dataset.v;render()},
  tt:el=>{S.tt=el.dataset.v;render()},
  open:(el,e)=>{e.preventDefault();closeModal();openD(el.dataset.id)},
  back:()=>{S.openId=null;$('view').innerHTML='';render();scrollTo(0,0)},
  trash:()=>{S.trash=true;$('view').innerHTML='';render()},
  restore:el=>{const d=ds(el);patchSaree(d,{deleted_at:null,deleted_by:null,delete_reason:null}).then(()=>{logEv(d,{event_type:'status',body:'Restored from Trash'});toast('Restored');render()}).catch(()=>{})},
  'new-design':()=>newDesign(),
  'nd-stage':el=>{S.nd.early=el.dataset.v;drawNd()},
  'nd-save':()=>saveNd(),
  'close-modal':()=>closeModal(),
  'pick-file':el=>$(el.dataset.for).click(),
  // today rows
  tstatus:el=>{const d=ds(el);if(statusOf(d,el.dataset.k)===el.dataset.v)return;setStatus(d,el.dataset.k,el.dataset.v).then(render).catch(()=>{});render()},
  qdate:el=>{setPartDate(ds(el),el.dataset.k,addDays(+el.dataset.n)).then(render).catch(()=>{});render()},
  sqdate:el=>{setSampleDate(ds(el),el.dataset.k,el.dataset.cs,addDays(+el.dataset.n)).then(render).catch(()=>{});render()},
  'rem-done':el=>{const r=S.rems.find(x=>x.id===el.dataset.id);if(!r)return;const d=D(r.saree_id);r.status='done';r.completed_by=S.me.user_id;
    saving(patch('reminders','id=eq.'+r.id,{status:'done',completed_by:S.me.user_id,completed_at:new Date().toISOString()})).catch(()=>{});
    if(d)logEv(d,{event_type:'status',body:'Follow-up done: '+(r.note||'follow up')});
    toast('Marked done',()=>{r.status='open';patch('reminders','id=eq.'+r.id,{status:'open',completed_by:null,completed_at:null}).catch(()=>{});render()});render()},
  star:el=>{const e=S.events.find(x=>x.id===el.dataset.id);if(!e||String(e.id).startsWith('tmp'))return;e.is_important=!e.is_important;saving(patch('design_events','id=eq.'+e.id,{is_important:e.is_important})).catch(()=>{});render()},
  // design page
  'edit-d':()=>editDetails(),
  mstage:el=>{const d=D(S.openId),v=el.dataset.v||null;setManualStage(d,v);if(v==='Done')logEv(d,{event_type:'status',body:'Marked design done',is_important:true})},
  hold:()=>toggleHold(D(S.openId)),
  'r-status':el=>{const d=ds(el),k=el.dataset.k;if(statusOf(d,k)===el.dataset.v)return;setStatus(d,k,el.dataset.v).then(render).catch(()=>{});render()},
  'r-qdate':el=>{setPartDate(ds(el),el.dataset.k,addDays(+el.dataset.n)).then(render).catch(()=>{});render()},
  'add-comp':el=>{const d=D(S.openId);upsertWs(d,el.dataset.k,{status:'notstarted'}).then(render).catch(()=>{});render()},
  'up-type':el=>{const u=S.up,c=el.dataset.v;u.types=u.types.includes(c)?u.types.filter(x=>x!==c):[...u.types,c];render()},
  'up-also':el=>{const u=S.up,c=el.dataset.v;u.also=u.also.includes(c)?u.also.filter(x=>x!==c):[...u.also,c];render()},
  'up-rec':()=>recToggle(S.up,render),
  'up-voice-x':()=>{const u=S.up;if(u.voiceUrl)URL.revokeObjectURL(u.voiceUrl);Object.assign(u,{voice:null,voiceUrl:'',secs:0,transcript:'',english:'',tstate:''});render()},
  'up-photo-x':()=>{Object.assign(S.up,{photo:null,photoPrev:''});render()},
  'save-up':()=>saveUpdate(),
  'del-d':()=>trashForm(D(S.openId)),
  'cw-add':()=>addColourway(D(S.openId)),
  link:()=>linkForm(D(S.openId)),
  unlink:()=>{const d=D(S.openId);confirmBox('Unlink this design?','It will no longer share updates with its group.','Unlink',()=>{patchSaree(d,{link_group_id:null}).then(()=>{S.up=null;render()}).catch(()=>{})})},
  tv:el=>{S.tv=el.dataset.v;render()},
  'show-all':()=>{S.showAll=S.showAll===false;render()},
  // samples
  'sm-send':el=>openSm(ds(el),el.dataset.k,el.dataset.cs,'send'),
  'sm-back':el=>openStep(ds(el),el.dataset.k,el.dataset.cs,'back'),
  'sm-ok':el=>openStep(ds(el),el.dataset.k,el.dataset.cs,'ok'),
  'st-save':()=>saveStep(),'st-rec':()=>{grabSt();recToggle(S.st,drawStep,grabSt)},
  'st-voice-x':()=>{grabSt();if(S.st.voiceUrl)URL.revokeObjectURL(S.st.voiceUrl);Object.assign(S.st,{voice:null,voiceUrl:'',secs:0,transcript:'',english:'',tstate:''});drawStep()},
  'st-photo-x':()=>{grabSt();S.st.photo=null;S.st.photoPrev='';drawStep()},
  'staff-note':el=>openStep(ds(el),'','','note'),
  tg:el=>{S.tg=el.dataset.v;lsSet('uvs_tg',S.tg);render()},
  cleanup:()=>openCleanup(),'cl-save':()=>saveCleanup(),
  'cl-set':el=>{S.cl.pick[el.dataset.k]=el.dataset.v;drawCleanup()},
  'cl-all':el=>{Object.keys(S.cl.pick).forEach(k=>S.cl.pick[k]=el.dataset.v);legacyParts().forEach(x=>S.cl.pick[x.d.id+'|'+x.c.k]=el.dataset.v);drawCleanup()},
  'sm-no':el=>openSm(ds(el),el.dataset.k,el.dataset.cs,'reject'),
  'sm-hist':el=>{const key=el.dataset.id+':'+el.dataset.k+':'+el.dataset.cs;S.hist.has(key)?S.hist.delete(key):S.hist.add(key);render()},
  'sm-q':el=>{grabSm();S.sm.due=addDays(+el.dataset.n);drawSm()},
  'sm-chg':el=>{grabSm();const c=el.dataset.v,a=S.sm.changes;S.sm.changes=a.includes(c)?a.filter(x=>x!==c):[...a,c];drawSm()},
  'sm-photo-x':()=>{grabSm();S.sm.photo=null;S.sm.photoPrev='';drawSm()},
  'sm-rec':()=>{grabSm();recToggle(S.sm,drawSm,grabSm)},
  'sm-voice-x':()=>{grabSm();if(S.sm.voiceUrl)URL.revokeObjectURL(S.sm.voiceUrl);Object.assign(S.sm,{voice:null,voiceUrl:'',secs:0,transcript:'',english:'',tstate:''});drawSm()},
  'sm-save':()=>saveSm(),
  // colours, production, vendors
  'cs-new':()=>csForm(),
  'cs-edit':el=>csForm(el.dataset.id),
  'cs-st':el=>{const s=S.schemes.find(x=>x.id===el.dataset.id);s.status=el.dataset.v;saving(patch('colour_schemes','id=eq.'+s.id,{status:s.status})).catch(()=>{});toast(s.name+': '+s.status);render()},
  'run-new':()=>runForm(),
  'run-st':el=>{const r=S.runs.find(x=>x.id===el.dataset.id),st=el.dataset.v;r.status=st;S.lines.filter(l=>l.run_id===r.id).forEach(l=>l.status=st);
    saving(Promise.all([patch('production_runs','id=eq.'+r.id,{status:st}),patch('production_lines','run_id=eq.'+r.id,{status:st})])).catch(()=>{});toast('Run: '+st);render()},
  ven:el=>venD(el.dataset.v),
  'ven-new':()=>venForm(),
  'ven-edit':el=>venForm(el.dataset.v),
  'copy-msg':async el=>{const t=vendorMessage(el.dataset.v);try{await navigator.clipboard.writeText(t);toast('Message copied. Paste it in WhatsApp.')}catch(e){prompt('Copy this message:',t)}},
  // staff
  'staff-group':el=>{S.staffGroup=el.dataset.v;lsSet('st_sgroup',S.staffGroup);render()},
  's-qdate':el=>{const x=staffFind(el.dataset.v);if(!x)return;staffSetDate(x,addDays(+el.dataset.n)).then(()=>{toast('Next follow-up '+fmtD(addDays(+el.dataset.n)));render()}).catch(()=>{})},
  's-done':el=>{const x=staffFind(el.dataset.v);if(!x)return;
    confirmBox(x.kind==='smp'||x.round?'Sample came back?':'Mark as done?',`${x.d.name} – ${x.label}${x.vendor?' from '+x.vendor:''}`,x.kind==='smp'||x.round?'Yes, it came back':'Yes, mark done',()=>{
      const card=document.getElementById('sc-'+el.dataset.v);if(card)card.classList.add('gone');
      setTimeout(()=>{if(x.kind==='smp'||x.round)cameBack(x.d,x.k,x.cs);else{setStatus(x.d,x.k,'done',{quiet:true}).catch(()=>{});toast('Marked done');render()}},250)})},
  // logins
  'pin-show':el=>{const b=$('pin-'+el.dataset.id);b.classList.toggle('hidden');b.querySelector('input').focus()},
  'pin-save':async el=>{const p=$('pin-'+el.dataset.id).querySelector('input').value.trim();if(!/^\d{4,8}$/.test(p))return toast('PIN must be 4 to 8 digits');
    try{await rpc('set_staff_pin',{p_user_id:el.dataset.id,p_pin:p});toast('PIN changed');drawLogins()}catch(e){toast(e.message)}},
  'staff-active':async el=>{try{await rpc('set_staff_active',{p_user_id:el.dataset.id,p_active:el.dataset.v==='1'});drawLogins()}catch(e){toast(e.message)}},
  'staff-add':async el=>{const n=$('sl-name').value.trim(),p=$('sl-pin').value.trim(),r=$('sl-role').value;
    if(!n)return toast('Type a name');if(!/^\d{4,8}$/.test(p))return toast('PIN must be 4 to 8 digits');el.disabled=true;
    try{await rpc('add_staff_member',{p_name:n,p_pin:p,p_role:r});toast(n+' can now sign in');const pp=await rest('staff_members','select=user_id,name,role,is_active');S.people=Object.fromEntries(pp.map(x=>[x.user_id,x]));drawLogins()}
    catch(e){toast(e.message);el.disabled=false}},
};
const readImg=(f,cb)=>{const r=new FileReader();r.onload=()=>cb(r.result);r.readAsDataURL(f)};
const CHG2={
  tdate:el=>setPartDate(ds(el),el.dataset.k,el.value||null).then(render).catch(()=>{}),
  sdate:el=>setSampleDate(ds(el),el.dataset.k,el.dataset.cs,el.value||null).then(render).catch(()=>{}),
  rf:el=>{S.rf=el.value;render()},tvs:el=>{S.tv=el.value;render()},fs:el=>{S.fs=el.value;render()},fp:el=>{S.fp=el.value;render()},sf:el=>{S.sf=el.value;render()},vf:el=>{S.vf=el.value;render()},uf:el=>{S.uf=el.value;render()},
  'r-vendor':el=>{const d=D(S.openId),k=el.dataset.k;if(el.value==='__new'){el.value=vendorIdOf(d,k);return addVendorInline(d,k)}
    upsertWs(d,k,{vendor_id:el.value||null,manufacturer:vname(el.value)||null}).then(render).catch(()=>{});logEv(d,{event_type:'status',body:`${CL[k]} vendor: ${vname(el.value)||'none'}`})},
  'r-date':el=>setPartDate(D(S.openId),el.dataset.k,el.value||null).then(render).catch(()=>{}),
  'r-note':el=>{const d=D(S.openId),w=d.ws[el.dataset.k]||{};if((w.next_action_note||'')===el.value.trim())return;upsertWs(d,el.dataset.k,{next_action_note:el.value.trim()||null}).catch(()=>{})},
  'cover-file':async el=>{const f=el.files[0];el.value='';if(!f)return;const d=D(S.openId);toast('Uploading photo…');
    try{await patchSaree(d,{image_url:await uploadImage(f,d.name)});logEv(d,{event_type:'update',body:'Photo replaced'});toast('Photo updated');render()}catch(e){toast('Upload failed: '+e.message)}},
  'up-file':el=>{const f=el.files[0];el.value='';if(!f)return;S.up.photo=f;readImg(f,u=>{S.up.photoPrev=u;render()})},
  'nd-file':el=>{const f=el.files[0];if(!f)return;S.nd.file=f;readImg(f,u=>{S.nd.preview=u;drawNd()})},
  'sm-file':el=>{const f=el.files[0];if(!f||!S.sm)return;grabSm();S.sm.photo=f;readImg(f,u=>{if(S.sm){S.sm.photoPrev=u;drawSm()}})},
  'pf-s':()=>runLines(),
  'st-file':el=>{const f=el.files[0];if(!f||!S.st)return;grabSt();S.st.photo=f;readImg(f,u=>{if(S.st){S.st.photoPrev=u;drawStep()}})},
  'nd-p':()=>drawNd(),
  ddate:el=>{const d=ds(el),r=lastRound(d,el.dataset.k,el.dataset.cs);if(!r||!el.value)return;updRound(d,r,{decide_by:el.value}).then(render).catch(()=>{});if(el.dataset.k!=='design')upsertWs(d,el.dataset.k,{next_action_date:el.value}).catch(()=>{})},
  'pf-v':el=>document.querySelectorAll('.pf-lv').forEach(x=>x.value=el.value),
  's-date':el=>{const x=staffFind(el.dataset.v);if(!x)return;staffSetDate(x,el.value||null).then(()=>{toast('Saved');setTimeout(render,600)}).catch(()=>{})},
};

Object.assign(ACT,SPEC_ACT);Object.assign(CHG2,SPEC_CHG);
// ── EVENTS ───────────────────────────────────────────────────────────────────
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el)return;if(el.tagName==='A')e.preventDefault();const f=ACT[el.dataset.act];if(f)f(el,e)});
document.addEventListener('change',e=>{const el=e.target.closest('[data-chg]');if(el&&CHG2[el.dataset.chg])CHG2[el.dataset.chg](el,e)});
let qT;document.addEventListener('input',e=>{const el=e.target;
  if(el.dataset.up&&S.up){const was=!!S.up[el.dataset.up];S.up[el.dataset.up]=el.value;if(el.dataset.up==='rd'&&was!==!!el.value)render();return}
  if(el.dataset.in==='npq'){const q=el.value.toLowerCase();document.querySelectorAll('.npc').forEach(c=>c.style.display=(c.dataset.vok&&(!q||c.dataset.k.includes(q)))?'':'none');return}
  if(el.dataset.in==='gs'){drawSearch(el.value);return}
  if(el.dataset.in==='q'){clearTimeout(qT);qT=setTimeout(()=>{S.q=el.value;render()},150)}});
document.addEventListener('keydown',e=>{const t=e.target;
  if(e.key==='Enter'&&t.matches('input[data-chg]:not([type=date])'))t.blur();
  if(e.key==='Enter'&&(t.id==='su-pin2'||t.id==='su-pin'))ACT.setup(document.querySelector('[data-act=setup]'));
  if(!$('auth').classList.contains('hidden')&&AUTH.pick&&!t.matches('input')){if(/^\d$/.test(e.key))pinKey(e.key);else if(e.key==='Backspace')pinKey('back');else if(e.key==='Enter')pinKey('ok')}
  if(e.key==='/'&&!t.matches('input,textarea,select')&&S.me&&S.mode==='owner'&&!$('modal')){e.preventDefault();openSearch()}
  if(e.key==='Escape'){if($('modal'))return closeModal();if(S.openId)return ACT.back()}});
window.addEventListener('focus',()=>{if(S.me&&!$('modal')&&!REC&&document.activeElement===document.body)loadData().then(()=>{if(S.up&&!D(S.up.id))S.up=null;render()}).catch(()=>{})});
let wasPh=innerWidth<800;addEventListener('resize',()=>{const p=innerWidth<800;if(p!==wasPh){wasPh=p;if(S.me&&!isVendor())render()}});
let hidAt=0;document.addEventListener('visibilitychange',()=>{if(document.hidden){hidAt=Date.now();return}
  if(S.me&&Date.now()-hidAt>30000&&!$('modal')&&!REC&&!(document.activeElement&&document.activeElement.matches('input,textarea,select')))loadData().then(()=>{if(S.up&&!D(S.up.id))S.up=null;render()}).catch(()=>{})});
// New version: check on open, on return and every 15 min; reload by itself, but never over something being typed, recorded or saved.
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){
  const had=!!navigator.serviceWorker.controller;let want=false,quietAt=Date.now();
  ['input','pointerdown','keydown'].forEach(t=>addEventListener(t,()=>{quietAt=Date.now()},true));
  const busy=()=>{const u=S.up,m=$('modal'),a=document.activeElement;
    return REC||(m&&!m.classList.contains('hidden')&&m.innerHTML.trim())||(a&&a.matches('input,textarea,select'))||(AUTH&&AUTH.pin)
      ||(u&&(u.types.length||u.note||u.detail||u.photo||u.voice||u.rd||u.pcs||(u.stage&&D(u.id)&&u.stage!==D(u.id).stages[0])))||pending||(S.openId&&!document.hidden)||(!document.hidden&&Date.now()-quietAt<4000&&S.me&&want!=='open')};
  const go=()=>{if(want&&!busy()){want=false;location.reload()}};
  const t0=Date.now();
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had)return;want=Date.now()-t0<8000?'open':true;go()});
  setInterval(go,2000);
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{const chk=()=>r.update().catch(()=>{});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)chk();else go()});setInterval(chk,900000)}).catch(()=>{});
}
(async()=>{S.session=lsGet('st_session',null);
  if(S.session){try{await start();const lv=new URLSearchParams(location.search).get('v');if(lv&&S.me&&S.me.user_id!==lv)toast('You are signed in as '+S.me.name+'. To see the vendor\'s view, open this link in a private window.');return}catch(e){S.session=null;lsSet('st_session',null)}}
  showAuth()})();
}
