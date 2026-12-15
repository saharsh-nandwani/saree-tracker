
// ── SAMPLE ROUNDS ────────────────────────────────────────────────────────────
// A sample line is a component (k) or the full design (k='design'), the latter optionally in a colour scheme (cs).
const SK=c=>c||'design';
const lineLabel=(k,cs)=>k==='design'?(cs?(sch(cs)||{}).name||'Colour scheme':'Full sample'):CL[k];
const smpName=(k,cs)=>k==='design'&&!cs?'Full sample':lineLabel(k,cs)+' sample';
const lineCat=(k,d)=>k==='design'?(d?mainK(d):null):k;
function roundIdx(d){if(d._rc&&d._rn===d.rounds.length)return d._rc;const m={};d.rounds.forEach(r=>{const k=SK(r.componenttype),key=k+'|'+(k==='design'?(r.colour_scheme_id||''):'');(m[key]=m[key]||[]).push(r)});
  Object.values(m).forEach(a=>a.sort((x,y)=>x.round_no-y.round_no));d._rc=m;d._rn=d.rounds.length;return m}
function roundsOf(d,k,cs){return roundIdx(d)[k+'|'+(k==='design'?(cs||''):'')]||[]}
function lastRound(d,k,cs){const r=roundsOf(d,k,cs);return r[r.length-1]||null}
async function insRound(d,obj){const r=(await saving(ins('sample_rounds',{saree_id:d.id,...obj})))[0];d.rounds.push(r);return r}
function updRound(d,r,obj){Object.assign(r,obj);return saving(patch('sample_rounds','id=eq.'+r.id,{...obj,updated_at:new Date().toISOString()}))}
function allLines(d){return Object.keys(roundIdx(d)).map(key=>key.split('|'))}
function samplePool(){const t=todayStr(),out=[];
  live().forEach(d=>allLines(d).forEach(([k,cs])=>{const r=lastRound(d,k,cs);if(r)out.push({d,k,cs,r,diff:r.due_date?dayDiff(r.due_date,t):null})}));return out}
const isLate=x=>x.r.status==='withvendor'&&x.diff!==null&&x.diff<0;

const evx=ex=>({detail:ex.note||null,photo_url:ex.photo||null,voice_url:ex.voice||null,voice_secs:ex.voice?ex.secs:null,transcript:ex.transcript||null,transcript_lang:ex.transcript?ex.tlang:null});
function cameBack(d,k,cs,quiet,ex){ex=ex||{};
  const r=lastRound(d,k,cs);if(!r||r.status!=='withvendor')return;
  const prevW=k!=='design'?wsSnap(d.ws[k]||{}):null;
  updRound(d,r,{status:'received',received_date:todayStr(),...(ex.note?{back_note:ex.note}:{})}).catch(()=>{});
  if(prevW)upsertWs(d,k,{status:'onme',next_action_by:'me',next_action_date:todayStr(),next_action_note:'Round '+r.round_no+' sample came back. Check it.'}).catch(()=>{});
  logEv(d,{event_type:'sample',body:`${lineLabel(k,cs)} round ${r.round_no} came back from ${rv(r)||'vendor'}`,...evx(ex)});
  if(quiet)return;
  toast(`${lineLabel(k,cs)} round ${r.round_no} came back`,()=>{updRound(d,r,{status:'withvendor',received_date:null}).catch(()=>{});if(prevW)upsertWs(d,k,prevW).catch(()=>{});rerender()});
  rerender()}
function approveSample(d,k,cs,ex){ex=ex||{};
  const r=lastRound(d,k,cs);if(!r||r.status==='approved'||r.status==='rejected')return;
  const prevR={status:r.status,received_date:r.received_date||null,decided_date:null},prevW=k!=='design'?wsSnap(d.ws[k]||{}):null;
  const cw=cs?S.cways.find(c=>c.saree_id===d.id&&c.colour_scheme_id===cs):null,cwPrev=cw&&cw.status;
  updRound(d,r,{status:'approved',received_date:r.received_date||todayStr(),decided_date:todayStr(),outcome_note:ex.note||null,outcome_photo:ex.photo||null}).catch(()=>{});
  if(prevW)upsertWs(d,k,{status:'done',completed_date:todayStr(),next_action_by:null,next_action_note:'Approved in round '+r.round_no}).catch(()=>{});
  else if(cw){cw.status='Approved';saving(patch('colourways','id=eq.'+cw.id,{status:'Approved'})).catch(()=>{})}

  logEv(d,{event_type:'sample',body:`${lineLabel(k,cs)} approved in round ${r.round_no}`,...evx(ex),is_important:true});
  toast(`${lineLabel(k,cs)} approved in round ${r.round_no}`,()=>{updRound(d,r,prevR).catch(()=>{});if(prevW)upsertWs(d,k,prevW).catch(()=>{});
    else if(cw){cw.status=cwPrev;patch('colourways','id=eq.'+cw.id,{status:cwPrev}).catch(()=>{})}rerender()});
  rerender()}

// Send / Needs changes form
function openSm(d,k,cs,mode){
  const r=lastRound(d,k,cs),n=(r?r.round_no:0)+1;
  S.sm={id:d.id,k,cs:cs||'',mode,vendor:(r&&rvId(r))||vendorIdOf(d,k==='design'?mainK(d):k)||'',due:addDays(7),later:false,note:'',changes:[],photo:null,photoPrev:'',voice:null,voiceUrl:'',voiceType:'',secs:0};
  openModal(`<h2>${mode==='reject'?'Needs changes':'Send sample'} · ${esc(lineLabel(k,cs))}</h2><div id="sm-body"></div>
  <div class="mfoot"><button class="sec" data-act="close-modal">Cancel</button><button id="sm-save" data-act="sm-save">${mode==='reject'?'Send round '+n+' now':'Send round '+n}</button></div>`);
  drawSm()}
function grabSm(){const m=S.sm;if(!m)return;if($('sm-note'))m.note=$('sm-note').value;if($('sm-due'))m.due=$('sm-due').value;if($('sm-vendor'))m.vendor=$('sm-vendor').value}
function vendorOptions(cat,cur){const act=S.vendors.filter(v=>v.active!==false||v.id===cur),mine=act.filter(v=>!cat||catsOf(v.id).includes(cat)),rest=act.filter(v=>!mine.includes(v));
  const o=v=>`<option value="${v.id}" ${v.id===cur?'selected':''}>${esc(v.name)}</option>`;
  return `<option value="">Choose vendor</option>${mine.map(o).join('')}${rest.length?`<optgroup label="Other vendors">${rest.map(o).join('')}</optgroup>`:''}`}
function drawSm(){
  const m=S.sm,b=$('sm-body');if(!m||!b)return;const d=D(m.id),r=lastRound(d,m.k,m.cs),n=(r?r.round_no:0)+1;
  const due=`<div><label for="sm-due">${m.later?'Decide by':'Expected back by'}</label><input id="sm-due" type="date" value="${esc(m.due)}"/>
    <div class="qd">${[[3,'In 3 days'],[7,'1 week'],[14,'2 weeks']].map(([x,l])=>`<button data-act="sm-q" data-n="${x}">${l}</button>`).join('')}</div></div>`;
  const vend=`<div><label for="sm-vendor">${m.mode==='reject'?'Round '+n+' goes to':'Vendor'}</label><select id="sm-vendor">${vendorOptions(lineCat(m.k,d),m.vendor)}</select></div>`;
  const head=`<div class="mhead">${thumb(d)}<div><b>${esc(d.name)}</b><div class="mut">${esc(d.code||'')} · ${esc(lineLabel(m.k,m.cs))} · ${r&&m.mode==='reject'?'round '+r.round_no+' came back':'round '+n}</div></div></div>`;
  if(m.mode==='send'){b.innerHTML=head+`<div class="two">${vend}${due}</div><label for="sm-note">Note (optional)</label><input id="sm-note" value="${esc(m.note)}" placeholder="e.g. 2 colours, send by courier"/><p class="err" id="sm-err"></p>`;return}
  b.innerHTML=head+`<label>What should change?</label><div class="chk">${CHG.map(c=>`<button class="pick ${m.changes.includes(c)?'on':''}" data-act="sm-chg" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>
  <label for="sm-note">Note for the vendor</label><textarea id="sm-note" placeholder="e.g. pallu too heavy, make the butta smaller">${esc(m.note)}</textarea>
  <label>Photo and voice note</label><div class="media">
    ${m.photoPrev?`<img class="prev" src="${m.photoPrev}" alt=""/><button class="sec sm" data-act="sm-photo-x">Remove photo</button>`:`<button class="sec" data-act="pick-file" data-for="sm-file">+ Add photo</button>`}
    ${voiceBtns(m,'sm-voice-x','sm-rec')}</div><input type="file" id="sm-file" accept="image/*" data-chg="sm-file" hidden/>
  <label>Next round</label><div class="seg big"><button class="${m.later?'':'on'}" data-act="sm-later" data-v="0">Send round ${n} now</button><button class="${m.later?'on':''}" data-act="sm-later" data-v="1">Decide later</button></div>
  <div class="two">${m.later?'':vend}${due}</div>${m.later?'<p class="mut">The part waits with you. It shows in Today on the date you pick.</p>':''}<p class="err" id="sm-err"></p>`;
  const sv=$('sm-save');if(sv)sv.textContent=m.later?'Save, decide later':'Send round '+n+' now'}
// Sends the next round of one sample line to a vendor and moves the part along with it.
async function sendRound(d,k,cs,vid,due,note,what){
  const comp=k==='design'?null:k,prev=lastRound(d,k,cs),n=(prev?prev.round_no:0)+1;
  await insRound(d,{componenttype:comp,colour_scheme_id:comp?null:(cs||null),round_no:n,vendor_id:vid||null,vendor:vname(vid)||null,status:'withvendor',sent_date:todayStr(),due_date:due,note:note||null});
  if(comp){const w=d.ws[comp]||{};await upsertWs(d,comp,{status:'onvendor',next_action_by:'vendor',next_action_date:due,iteration_count:n,completed_date:null,
    next_action_note:('Round '+n+(what?': '+what:' sent')).slice(0,240),...(vid?{vendor_id:vid,manufacturer:vname(vid)}:{}),...(w.started_date?{}:{started_date:todayStr()})})}
  if(!what)logEv(d,{event_type:'sample',body:`${lineLabel(k,cs)} round ${n} sent to ${vname(vid)||'vendor'}, back by ${fmtD(due)}`,detail:note||null});
  return n}
async function saveSm(){
  grabSm();const m=S.sm,d=D(m.id),k=m.k,cs=m.cs||null,err=$('sm-err'),btn=$('sm-save');
  if(REC)return err.textContent='Stop the recording first.';
  if(!m.due){err.textContent='Pick when it should be back.';return}
  if(m.mode==='reject'&&!m.changes.length&&!m.note.trim()&&!m.photo&&!m.voice)return err.textContent='Tick what should change, or add a note, photo or voice note.';
  const label=btn.textContent;btn.disabled=true;btn.textContent='Saving…';
  try{
    const prev=lastRound(d,k,m.cs);let photo=null,voice=null;const what=m.mode==='reject'?[...m.changes,m.note.trim()].filter(Boolean).join(', '):'';
    if(m.mode==='reject'&&prev){
      if(m.photo)photo=await uploadImage(m.photo,d.name+'_round'+prev.round_no);
      if(m.voice)voice=await uploadBlob(m.voice,'voice_'+slug(d.name)+'_'+Date.now()+'.'+voiceExt(m.voiceType),m.voiceType.split(';')[0]);
      await updRound(d,prev,{status:'rejected',received_date:prev.received_date||todayStr(),decided_date:todayStr(),decide_by:m.later?m.due:null,changes:m.changes,note:m.note.trim()||null,photo_url:photo,voice_url:voice,voice_secs:voice?m.secs:null,transcript:voice&&m.transcript||null,transcript_lang:voice&&m.transcript?m.tlang:null});
    }
    let n=null;
    if(m.mode==='reject'&&m.later){if(k!=='design')await upsertWs(d,k,{status:'onme',next_action_by:'me',next_action_date:m.due,next_action_note:('Round '+prev.round_no+' needs changes: '+what).slice(0,240)})}
    else n=await sendRound(d,k,m.cs,m.vendor,m.due,m.mode==='send'?m.note.trim():'',what);
    if(m.mode==='reject')logEv(d,{event_type:'sample',body:`${lineLabel(k,m.cs)} round ${prev.round_no} needs changes. `+(m.later?`Next round to be decided by ${fmtD(m.due)}`:`Round ${n} sent to ${vname(m.vendor)||'vendor'}`),update_types:m.changes.length?m.changes:null,detail:m.note.trim()||null,photo_url:photo,voice_url:voice,voice_secs:voice?m.secs:null,transcript:voice&&m.transcript||null,transcript_lang:voice&&m.transcript?m.tlang:null,is_important:true});
    if(m.voiceUrl)URL.revokeObjectURL(m.voiceUrl);
    S.sm=null;closeModal();toast(n?`Round ${n} sent to ${vname(m.vendor)||'vendor'} · back by ${fmtD(m.due)}`:`Saved. Decide by ${fmtD(m.due)}`);rerender();
  }catch(e){err.textContent='Could not save: '+e.message;btn.disabled=false;btn.textContent=label}}

// Where one sample line stands, and the one or two buttons that move it on.
function lineState(d,k,cs){
  cs=cs||'';const r=lastRound(d,k,cs),t=todayStr(),A=(act,cls,l)=>`<button class="sm ${cls}" data-act="${act}" data-id="${d.id}" data-k="${k}" data-cs="${cs}">${l}</button>`;
  const w=k!=='design'?d.ws[k]||{}:{};
  if(r&&r.status==='withvendor'){const diff=r.due_date?dayDiff(r.due_date,t):null;
    return{r,cls:diff!==null&&diff<0?'late':'out',line:`Round ${r.round_no} with ${esc(rv(r)||'vendor')} · ${r.due_date?(diff<0?`<b class="redt">${plural(-diff,'day')} late</b>`:diff===0?'due today':'back by '+fmtD(r.due_date)):'no date'}`,btns:A('sm-back','','It came back')}}
  if(r&&r.status==='received')return{r,cls:'back',line:`Round ${r.round_no} came back. Check it.`,btns:A('sm-ok','ok','✓ Approve')+A('sm-no','warn','Needs changes')}
  if(r&&r.status==='rejected')return{r,cls:'back',line:`Round ${r.round_no} needs changes${r.decide_by?' · decide by '+fmtD(r.decide_by):''}`,btns:A('sm-send','','Send round '+(r.round_no+1))}
  if(w.status==='hold')return{r,cls:'',line:'On hold',btns:''}
  if((r&&r.status==='approved')||w.status==='done')return{r,cls:'good',line:r&&r.status==='approved'?`✓ Approved in round ${r.round_no}`:'✓ Done',btns:''}
  return{r,cls:'',line:w.next_action_date?'Follow up '+fmtD(w.next_action_date):'No sample sent yet',btns:A('sm-send','sec','Send sample')}}
// One line per part / full sample / colour scheme; tap to open details.
function lineBlock(d,k,cs,label,extra){
  cs=cs||'';const st=lineState(d,k,cs),key=d.id+':'+k+':'+cs,open=S.popen.has(key),rs=roundsOf(d,k,cs),vn=k!=='design'?vendorOf(d,k):(st.r?rv(st.r):'');
  return `<div class="line ${st.cls}" id="ln-${k}-${cs}"><div class="lhead"><button class="lexp" data-act="p-open" data-v="${key}" aria-expanded="${open}"><span class="ln"><b>${esc(label)}</b>${vn?` <span class="mut">${esc(vn)}</span>`:''}</span><span class="ls">${st.line}</span><span class="chev">${open?'▴':'▾'}</span></button>${st.btns?`<div class="sb">${st.btns}</div>`:''}</div>
  ${open?`<div class="lbody">${extra||''}${rs.length?`<div class="tl">${rs.slice().reverse().map(histRow).join('')}</div>`:'<p class="mut">No sample rounds yet.</p>'}
    ${st.r&&st.r.status==='approved'?`<button class="sm sec" data-act="sm-send" data-id="${d.id}" data-k="${k}" data-cs="${cs}">Start a new round</button>`:''}</div>`:''}</div>`}
function histRow(r){
  return `<div class="ev ${r.status==='approved'?'st':r.status==='rejected'?'rj':''}"><time>${isOwner()?`<button class="xdel" data-act="rd-del" data-id="${r.id}" aria-label="Delete round">✕</button>`:''}Round ${r.round_no} · ${esc(rv(r)||'No vendor')} · sent ${fmtD(r.sent_date)||'—'}${r.received_date?' · back '+fmtD(r.received_date):''}</time>
  <div><span class="tag ${r.status==='approved'?'g':r.status==='rejected'?'r':r.status==='received'?'w':''}">${RST[r.status]||r.status}</span>${(r.changes||[]).map(c=>` <span class="tag r">${esc(c)}</span>`).join('')}</div>
  ${r.note?`<div>${esc(r.note)}</div>`:''}${r.back_note?`<div><b>Came back:</b> ${esc(r.back_note)}</div>`:''}${r.outcome_note?`<div><b>Approved:</b> ${esc(r.outcome_note)}</div>`:''}${r.outcome_photo?`<a href="${esc(r.outcome_photo)}" target="_blank" rel="noopener"><img src="${esc(r.outcome_photo)}" alt="Approved sample" loading="lazy"/></a>`:''}${r.voice_url?`<audio controls preload="none" src="${esc(r.voice_url)}"></audio>`:''}${saidLine(r)}${r.photo_url?`<a href="${esc(r.photo_url)}" target="_blank" rel="noopener"><img src="${esc(r.photo_url)}" alt="Sample photo" loading="lazy"/></a>`:''}</div>`}

// Note sheet for "came back", "approve" and plain notes. Text is the record; photo and voice are optional.
function openStep(d,k,cs,kind){
  S.st={id:d.id,k,cs:cs||'',kind,note:'',photo:null,photoPrev:'',voice:null,voiceUrl:'',voiceType:'',secs:0};
  openModal(`<h2>${kind==='back'?'Sample came back':kind==='ok'?'Approve sample':'Add a note'}</h2><div id="st-body"></div><p class="err" id="st-err"></p>
  <div class="mfoot"><button class="sec" data-act="close-modal">Cancel</button><button id="st-save" data-act="st-save" class="${kind==='ok'?'ok':''}">${kind==='back'?'Mark came back':kind==='ok'?'✓ Approve':'Save note'}</button></div>`);
  drawStep();setTimeout(()=>$('st-note')&&$('st-note').focus(),0)}
function grabSt(){if(S.st&&$('st-note'))S.st.note=$('st-note').value}
function drawStep(){const m=S.st,b=$('st-body');if(!m||!b)return;const d=D(m.id),r=m.kind==='note'?null:lastRound(d,m.k,m.cs);
  const ph={back:'How does it look? Anything off? (optional)',ok:'What exactly is approved? e.g. pallu as is, colours final',note:'What happened? e.g. vendor needs 2 more days'}[m.kind];
  b.innerHTML=`<div class="mhead">${thumb(d)}<div><b>${esc(d.name)}</b><div class="mut">${esc(d.code||'')}${r?' · '+esc(lineLabel(m.k,m.cs))+' · round '+r.round_no+(rv(r)?' · '+esc(rv(r)):''):''}</div></div></div>
  <label for="st-note">Note${m.kind==='back'?' (optional)':''}</label><textarea id="st-note" placeholder="${ph}">${esc(m.note)}</textarea>
  <div class="media" style="margin-top:10px">${voiceBtns(m,'st-voice-x','st-rec')}${m.photoPrev?`<img class="prev" src="${m.photoPrev}" alt=""/><button class="sec sm" data-act="st-photo-x">Remove photo</button>`:`<button class="sec" data-act="pick-file" data-for="st-file">+ Photo (optional)</button>`}</div>
  <input type="file" id="st-file" accept="image/*" data-chg="st-file" hidden/>`}
async function saveStep(){grabSt();const m=S.st,d=D(m.id),err=$('st-err'),btn=$('st-save');if(REC)return err.textContent='Stop the recording first.';
  const note=m.note.trim();if(m.kind!=='back'&&!note&&!m.voice)return err.textContent=m.kind==='ok'?'Write what is approved.':'Write a note or record one.';
  btn.disabled=true;btn.textContent='Saving…';
  try{const photo=m.photo?await uploadImage(m.photo,d.name+'_'+m.kind):null,voice=m.voice?await uploadBlob(m.voice,'voice_'+slug(d.name)+'_'+Date.now()+'.'+voiceExt(m.voiceType),m.voiceType.split(';')[0]):null;
    const ex={note,photo,voice,secs:m.secs,transcript:voice&&m.transcript||null,tlang:m.tlang};if(m.kind!=='note'){S.st=null;closeModal()}
    if(m.kind==='back')cameBack(d,m.k,m.cs,false,ex);else if(m.kind==='ok')approveSample(d,m.k,m.cs,ex);
    else{if(!await logEv(d,{event_type:'update',body:note||'Voice note',...evx(ex)}))throw new Error('the note did not reach the server');S.st=null;closeModal();toast('Note saved');render()}}
  catch(e){err.textContent='Could not save: '+e.message;btn.disabled=false;btn.textContent='Save'}}
