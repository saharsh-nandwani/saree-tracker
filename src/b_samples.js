
// ── SAMPLE ROUNDS ────────────────────────────────────────────────────────────
// A sample line is a component (k) or the full design (k='design'), the latter optionally in a colour scheme (cs).
const SK=c=>c||'design';
const lineLabel=(k,cs)=>k==='design'?(cs?(sch(cs)||{}).name||'Colour scheme':'Full sample'):CL[k];
const lineCat=k=>k==='design'?'mainsaree':k;
function roundsOf(d,k,cs){return d.rounds.filter(r=>SK(r.componenttype)===k&&(k!=='design'||(r.colour_scheme_id||'')===(cs||''))).sort((a,b)=>a.round_no-b.round_no)}
function lastRound(d,k,cs){const r=roundsOf(d,k,cs);return r[r.length-1]||null}
async function insRound(d,obj){const r=(await saving(ins('sample_rounds',{saree_id:d.id,...obj})))[0];d.rounds.push(r);return r}
function updRound(d,r,obj){Object.assign(r,obj);return saving(patch('sample_rounds','id=eq.'+r.id,{...obj,updated_at:new Date().toISOString()}))}
function allLines(d){const seen=new Set(),out=[];d.rounds.forEach(r=>{const k=SK(r.componenttype),cs=k==='design'?(r.colour_scheme_id||''):'',key=k+'|'+cs;if(!seen.has(key)){seen.add(key);out.push([k,cs])}});return out}
function samplePool(){const t=todayStr(),out=[];
  live().forEach(d=>allLines(d).forEach(([k,cs])=>{const r=lastRound(d,k,cs);if(r)out.push({d,k,cs,r,diff:r.due_date?dayDiff(r.due_date,t):null})}));return out}
const isLate=x=>x.r.status==='withvendor'&&x.diff!==null&&x.diff<0;

function cameBack(d,k,cs){
  const r=lastRound(d,k,cs);if(!r||r.status!=='withvendor')return;
  const prevW=k!=='design'?wsSnap(d.ws[k]||{}):null;
  updRound(d,r,{status:'received',received_date:todayStr()}).catch(()=>{});
  if(prevW)upsertWs(d,k,{status:'onme',next_action_by:'me',next_action_date:todayStr(),next_action_note:'Round '+r.round_no+' sample came back. Check it.'}).catch(()=>{});
  logEv(d,{event_type:'sample',body:`${lineLabel(k,cs)} round ${r.round_no} came back from ${r.vendor||'vendor'}`});
  toast(`${lineLabel(k,cs)} round ${r.round_no} came back`,()=>{updRound(d,r,{status:'withvendor',received_date:null}).catch(()=>{});if(prevW)upsertWs(d,k,prevW).catch(()=>{});rerender()});
  rerender()}
function approveSample(d,k,cs){
  const r=lastRound(d,k,cs);if(!r||r.status==='approved'||r.status==='rejected')return;
  const prevR={status:r.status,received_date:r.received_date||null,decided_date:null},prevW=k!=='design'?wsSnap(d.ws[k]||{}):null;
  const hadStage=d.stages.includes('Design Approved'),cw=cs?S.cways.find(c=>c.saree_id===d.id&&c.colour_scheme_id===cs):null,cwPrev=cw&&cw.status;
  updRound(d,r,{status:'approved',received_date:r.received_date||todayStr(),decided_date:todayStr()}).catch(()=>{});
  if(prevW)upsertWs(d,k,{status:'done',completed_date:todayStr(),next_action_by:null,next_action_note:'Approved in round '+r.round_no}).catch(()=>{});
  else if(cw){cw.status='Approved';saving(patch('colourways','id=eq.'+cw.id,{status:'Approved'})).catch(()=>{})}
  else if(!hadStage)toggleStage(d,'Design Approved');
  logEv(d,{event_type:'sample',body:`${lineLabel(k,cs)} approved in round ${r.round_no}`,is_important:true});
  toast(`${lineLabel(k,cs)} approved in round ${r.round_no}`,()=>{updRound(d,r,prevR).catch(()=>{});if(prevW)upsertWs(d,k,prevW).catch(()=>{});
    else if(cw){cw.status=cwPrev;patch('colourways','id=eq.'+cw.id,{status:cwPrev}).catch(()=>{})}else if(!hadStage&&d.stages.includes('Design Approved'))toggleStage(d,'Design Approved');rerender()});
  rerender()}

// Send / Needs changes form
function openSm(d,k,cs,mode){
  const r=lastRound(d,k,cs),n=(r?r.round_no:0)+1;
  S.sm={id:d.id,k,cs:cs||'',mode,vendor:(r&&r.vendor)||vendorOf(d,k==='design'?'mainsaree':k)||'',due:addDays(7),note:'',changes:[],photo:null,photoPrev:'',voice:null,voiceUrl:'',voiceType:'',secs:0};
  openModal(`<h2>${mode==='reject'?'Needs changes':'Send sample'} · ${esc(lineLabel(k,cs))}</h2><div id="sm-body"></div>
  <div class="mfoot"><button class="sec" data-act="close-modal">Cancel</button><button id="sm-save" data-act="sm-save">${mode==='reject'?'Send for round '+n:'Send round '+n}</button></div>`);
  drawSm()}
function grabSm(){const m=S.sm;if(!m)return;if($('sm-note'))m.note=$('sm-note').value;if($('sm-due'))m.due=$('sm-due').value;if($('sm-vendor'))m.vendor=$('sm-vendor').value}
function vendorOptions(cat,cur){const names=[...new Set(S.mfrs.filter(m=>m.active!==false&&(!cat||m.category===cat)).map(m=>m.name))],all=[...new Set(S.mfrs.filter(m=>m.active!==false).map(m=>m.name))].filter(n=>!names.includes(n));
  if(cur&&!names.includes(cur)&&!all.includes(cur))names.unshift(cur);
  return `<option value="">Choose vendor</option>${names.map(n=>`<option ${n===cur?'selected':''}>${esc(n)}</option>`).join('')}${all.length?`<optgroup label="Other vendors">${all.map(n=>`<option ${n===cur?'selected':''}>${esc(n)}</option>`).join('')}</optgroup>`:''}`}
function drawSm(){
  const m=S.sm,b=$('sm-body');if(!m||!b)return;const d=D(m.id),r=lastRound(d,m.k,m.cs),n=(r?r.round_no:0)+1;
  const due=`<div><label for="sm-due">Expected back by</label><input id="sm-due" type="date" value="${esc(m.due)}"/>
    <div class="qd">${[[3,'In 3 days'],[7,'1 week'],[14,'2 weeks']].map(([x,l])=>`<button data-act="sm-q" data-n="${x}">${l}</button>`).join('')}</div></div>`;
  const vend=`<div><label for="sm-vendor">${m.mode==='reject'?'Round '+n+' goes to':'Vendor'}</label><select id="sm-vendor">${vendorOptions(lineCat(m.k),m.vendor)}</select></div>`;
  const head=`<div class="mhead">${thumb(d)}<div><b>${esc(d.name)}</b><div class="mut">${esc(d.code||'')} · ${esc(lineLabel(m.k,m.cs))} · ${r&&m.mode==='reject'?'round '+r.round_no+' came back':'round '+n}</div></div></div>`;
  if(m.mode==='send'){b.innerHTML=head+`<div class="two">${vend}${due}</div><label for="sm-note">Note (optional)</label><input id="sm-note" value="${esc(m.note)}" placeholder="e.g. 2 colours, send by courier"/><p class="err" id="sm-err"></p>`;return}
  b.innerHTML=head+`<label>What should change?</label><div class="chk">${CHG.map(c=>`<button class="pick ${m.changes.includes(c)?'on':''}" data-act="sm-chg" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>
  <label for="sm-note">Note for the vendor</label><textarea id="sm-note" placeholder="e.g. pallu too heavy, make the butta smaller">${esc(m.note)}</textarea>
  <label>Photo and voice note</label><div class="media">
    ${m.photoPrev?`<img class="prev" src="${m.photoPrev}" alt=""/><button class="sec sm" data-act="sm-photo-x">Remove photo</button>`:`<button class="sec" data-act="pick-file" data-for="sm-file">+ Add photo</button>`}
    ${voiceBtns(m,'sm-voice-x','sm-rec')}</div><input type="file" id="sm-file" accept="image/*" data-chg="sm-file" hidden/>
  <div class="two">${vend}${due}</div><p class="err" id="sm-err"></p>`}
async function saveSm(){
  grabSm();const m=S.sm,d=D(m.id),k=m.k,cs=m.cs||null,err=$('sm-err'),btn=$('sm-save');
  if(REC)return err.textContent='Stop the recording first.';
  if(!m.due){err.textContent='Pick when it should be back.';return}
  if(m.mode==='reject'&&!m.changes.length&&!m.note.trim()&&!m.photo&&!m.voice)return err.textContent='Tick what should change, or add a note, photo or voice note.';
  const label=btn.textContent;btn.disabled=true;btn.textContent='Saving…';
  try{
    const comp=k==='design'?null:k,prev=lastRound(d,k,m.cs),n=(prev?prev.round_no:0)+1;let photo=null,voice=null;
    if(m.mode==='reject'&&prev){
      if(m.photo)photo=await uploadImage(m.photo,d.name+'_round'+prev.round_no);
      if(m.voice)voice=await uploadBlob(m.voice,'voice_'+slug(d.name)+'_'+Date.now()+'.'+voiceExt(m.voiceType),m.voiceType.split(';')[0]);
      await updRound(d,prev,{status:'rejected',received_date:prev.received_date||todayStr(),decided_date:todayStr(),changes:m.changes,note:m.note.trim()||null,photo_url:photo,voice_url:voice,voice_secs:voice?m.secs:null,transcript:voice&&m.transcript||null,transcript_lang:voice&&m.transcript?m.tlang:null});
    }
    await insRound(d,{componenttype:comp,colour_scheme_id:comp?null:cs,round_no:n,vendor:m.vendor||null,status:'withvendor',sent_date:todayStr(),due_date:m.due,note:m.mode==='send'?(m.note.trim()||null):null});
    if(comp){const w=d.ws[comp]||{},what=m.mode==='reject'?[...m.changes,m.note.trim()].filter(Boolean).join(', '):m.note.trim();
      await upsertWs(d,comp,{status:'onvendor',next_action_by:'vendor',next_action_date:m.due,iteration_count:n,completed_date:null,
        next_action_note:('Round '+n+(what?': '+what:' sent')).slice(0,240),...(m.vendor?{manufacturer:m.vendor}:{}),...(w.started_date?{}:{started_date:todayStr()})})}
    else if(!d.stages.includes('Sampling')&&!d.stages.includes('Design Approved'))toggleStage(d,'Sampling');
    if(m.mode==='reject')logEv(d,{event_type:'sample',body:`${lineLabel(k,m.cs)} round ${prev.round_no} needs changes. Round ${n} sent to ${m.vendor||'vendor'}`,update_types:m.changes.length?m.changes:null,detail:m.note.trim()||null,photo_url:photo,voice_url:voice,voice_secs:voice?m.secs:null,transcript:voice&&m.transcript||null,transcript_lang:voice&&m.transcript?m.tlang:null,is_important:true});
    else logEv(d,{event_type:'sample',body:`${lineLabel(k,m.cs)} round ${n} sent to ${m.vendor||'vendor'}, back by ${fmtD(m.due)}`,detail:m.note.trim()||null});
    if(m.voiceUrl)URL.revokeObjectURL(m.voiceUrl);
    S.sm=null;closeModal();toast(`Round ${n} sent to ${m.vendor||'vendor'} · back by ${fmtD(m.due)}`);rerender();
  }catch(e){err.textContent='Could not save: '+e.message;btn.disabled=false;btn.textContent=label}}

// Status strip for one sample line (design page)
function smpBlock(d,k,cs){
  cs=cs||'';const rs=roundsOf(d,k,cs),r=rs[rs.length-1],t=todayStr(),A=(act,cls,l)=>`<button class="sm ${cls}" data-act="${act}" data-id="${d.id}" data-k="${k}" data-cs="${cs}">${l}</button>`;
  let cls='',line,btns;
  if(!r){line='No sample sent yet';btns=A('sm-send','sec','Send sample')}
  else if(r.status==='withvendor'){const diff=r.due_date?dayDiff(r.due_date,t):null;cls=diff!==null&&diff<0?'late':'';
    line=`<b>Round ${r.round_no}</b> with ${esc(r.vendor||'vendor')} · ${r.due_date?(diff<0?`<b class="redt">${plural(-diff,'day')} late</b>`:diff===0?'due today':'back by '+fmtD(r.due_date)):'no date'}`;btns=A('sm-back','','It came back')}
  else if(r.status==='received'){cls='back';line=`<b>Round ${r.round_no}</b> came back${r.received_date?' '+fmtD(r.received_date):''}. Check it.`;btns=A('sm-ok','ok','✓ Approve')+A('sm-no','warn','Needs changes')}
  else if(r.status==='approved'){cls='good';line=`<b>✓ Approved</b> in round ${r.round_no}${r.decided_date?' · '+fmtD(r.decided_date):''}`;btns=A('sm-send','sec','New round')}
  else{line=`<b>Round ${r.round_no}</b> needs changes`;btns=A('sm-send','sec','Send next round')}
  const key=d.id+':'+k+':'+cs,open=S.hist.has(key);
  return `<div class="smp ${cls}"><div class="sl">${line}</div><div class="sb">${btns}</div></div>
  ${rs.length?`<button class="link" data-act="sm-hist" data-id="${d.id}" data-k="${k}" data-cs="${cs}">${open?'Hide':'Show'} sample history (${plural(rs.length,'round')})</button>`:''}
  ${open?`<div class="tl">${rs.slice().reverse().map(histRow).join('')}</div>`:''}`}
function histRow(r){
  return `<div class="ev ${r.status==='approved'?'st':r.status==='rejected'?'rj':''}"><time>Round ${r.round_no} · ${esc(r.vendor||'No vendor')} · sent ${fmtD(r.sent_date)||'—'}${r.received_date?' · back '+fmtD(r.received_date):''}</time>
  <div><span class="tag ${r.status==='approved'?'g':r.status==='rejected'?'r':r.status==='received'?'w':''}">${RST[r.status]||r.status}</span>${(r.changes||[]).map(c=>` <span class="tag r">${esc(c)}</span>`).join('')}</div>
  ${r.note?`<div>${esc(r.note)}</div>`:''}${r.voice_url?`<audio controls preload="none" src="${esc(r.voice_url)}"></audio>`:''}${saidLine(r)}${r.photo_url?`<a href="${esc(r.photo_url)}" target="_blank" rel="noopener"><img src="${esc(r.photo_url)}" alt="Sample photo" loading="lazy"/></a>`:''}</div>`}
