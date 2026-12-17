
function stageBox(d){const {stage,why,auto}=stageOf(d),i=FLOW.indexOf(stage),early=FLOW.indexOf(stage)<=1;
  return `<div class="flow" aria-label="Stage">${FLOW.map((s,j)=>`<span class="${j<i?'past':j===i?'now':''}">${esc(s)}</span>`).join('<i>›</i>')}</div>
  <div class="mut">${d.on_hold?'<b class="redt">On hold.</b> ':''}${why?esc(why)+'. ':''}The stage moves by itself as samples and production move.</div>
  <div class="row" style="margin:8px 0 12px">${early?['Designing','CAD Stage'].filter(s=>s!==stage).map(s=>`<button class="sm sec" data-act="mstage" data-v="${s}">Move to ${s}</button>`).join(''):''}
    <button class="sm sec" data-act="hold">${d.on_hold?'Resume':'Put on hold'}</button>
    ${stage==='Done'&&d.manual_stage==='Done'?'<button class="sm sec" data-act="mstage" data-v="">Reopen</button>':stage!=='Done'?'<button class="sm sec" data-act="mstage" data-v="Done">Mark design done</button>':''}
    ${d.manual_stage&&!early&&d.manual_stage!=='Done'&&(!auto||FLOW.indexOf(auto)<FLOW.indexOf(d.manual_stage))?`<button class="sm sec" data-act="mstage" data-v="">Use automatic stage</button>`:''}</div>`}
// ── DESIGN PAGE ──────────────────────────────────────────────────────────────
function freshUp(d){const lk=d.link_group_id?live().filter(x=>x.link_group_id===d.link_group_id&&x.id!==d.id).map(x=>x.id):[];
  return {id:d.id,types:[],detail:'',note:'',photo:null,photoPrev:'',voice:null,voiceUrl:'',voiceType:'',secs:0,rd:'',ra:'',rn:'',also:lk,stage:'',pcs:''}}
function designPage(){
  const d=D(S.openId);if(!d){S.openId=null;return render()}
  if(!S.up||S.up.id!==d.id){S.up=freshUp(d);S.upOpen=false}const u=S.up,people=Object.values(S.people).filter(p=>p.is_active!==false);
  const lk=d.link_group_id?live().filter(x=>x.link_group_id===d.link_group_id&&x.id!==d.id):[];
  const used=compsFor(d).filter(c=>d.ws[c.k]||vendorOf(d,c.k)),unused=compsFor(d).filter(c=>!used.includes(c));
  // part details: vendor, follow-up (only when no sample is out), note, hold / done
  const pextra=c=>{const w=d.ws[c.k]||{},st=w.status||'notstarted',r=lastRound(d,c.k,''),out=r&&(r.status==='withvendor'||r.status==='received');
    return `<div class="two"><div><label>Vendor</label><select data-chg="r-vendor" data-k="${c.k}">${vendorOptions(c.k,vendorIdOf(d,c.k))}${isOwner()?'<option value="__new">+ Add a new vendor…</option>':''}</select></div>
    ${out?`<div><label>Expected back</label><input type="date" data-chg="sdate" data-id="${d.id}" data-k="${c.k}" data-cs="" value="${esc(r.due_date||'')}"/>${qd('sqdate',d.id,c.k+'" data-cs="')}</div>`
      :`<div><label>Next follow-up</label><input type="date" data-chg="r-date" data-k="${c.k}" value="${esc(w.next_action_date||'')}"/>${qd('r-qdate',d.id,c.k)}</div>`}</div>
    <input class="note" data-chg="r-note" data-k="${c.k}" value="${esc(w.next_action_note||'')}" placeholder="Note, e.g. colour issue, sent by courier" aria-label="${esc(c.l)} note"/>
    <div class="chips" style="margin:8px 0">${st==='hold'?`<button class="pick" data-act="p-st" data-k="${c.k}" data-v="onme">Resume</button>`:`<button class="pick" data-act="p-st" data-k="${c.k}" data-v="hold">Put on hold</button>`}
      ${st==='done'?`<button class="pick" data-act="p-st" data-k="${c.k}" data-v="onme">Reopen</button>`:out?'':`<button class="pick" data-act="p-st" data-k="${c.k}" data-v="done">Done without a sample</button>`}${isOwner()?`<button class="pick danger" data-act="part-del" data-k="${c.k}">Remove part</button>`:''}</div>`};
  const cw=S.cways.filter(w=>w.saree_id===d.id),freeCs=S.schemes.filter(s=>!cw.some(w=>w.colour_scheme_id===s.id));
  const ev=S.events.filter(e=>e.saree_id===d.id),shown=S.showAll?ev:ev.filter(e=>e.is_important),days={};
  shown.forEach(e=>{const k=ymd(new Date(e.created_at));(days[k]=days[k]||[]).push(e)});const keys=Object.keys(days).sort().reverse(),t=todayStr();
  const up=S.rems.filter(r=>r.saree_id===d.id&&r.status!=='done').sort((a,b)=>a.due_date<b.due_date?-1:1);
  const upHas=u.types.length||u.note||u.detail||u.photo||u.voice||u.rd||(u.stage&&u.stage!==d.stages[0])||(REC&&REC.target===u),upOpen=S.upOpen||upHas;
  morph($('view'),`<p><button class="sec sm" data-act="back">← Back</button></p><div class="detail"><div class="dl">
  <div class="panel" id="dp-left"><div class="dtop">${d.image_url?`<div class="bigph"><button class="cover" data-act="ph-view" data-v="${esc(d.image_url)}" aria-label="View photo full size"><img src="${esc(d.image_url)}" alt=""/></button>${isVendor()?'':'<button class="sm sec rep" data-act="pick-file" data-for="cover-file">Replace photo</button>'}</div>`:''}
    <div class="dhead"><div class="row sp"><h1>${esc(d.name)}</h1>${isOwner()?'<button class="sec sm" data-act="edit-d">Edit</button>':''}</div>
    <div class="mut">${esc([d.code,d.product,d.fabric,(d.method||[]).join(' + ')].filter(Boolean).join(' · '))}</div>
    ${d.image_url?'':'<button class="sec sm addph" data-act="pick-file" data-for="cover-file">+ Add photo</button>'}</div></div><input type="file" id="cover-file" accept="image/*" data-chg="cover-file" hidden/>
    ${stageBox(d)}
    <div class="mut" style="margin-top:6px">Linked: ${lk.map(x=>`<a href="#" data-act="open" data-id="${x.id}">${esc(x.code||'')} ${esc(x.name)}</a>`).join(', ')||'none'} ${isVendor()?'':`<button class="sm sec" data-act="link">Link design</button>${d.link_group_id?' <button class="sm sec" data-act="unlink">Unlink</button>':''}`}</div></div>
    <div class="panel" id="dp-upd">${upOpen?`<div class="row sp"><h2 class="ph2" style="margin:0">Add update</h2><button class="sm sec" data-act="up-close">Close</button></div><div class="chk" style="margin-top:10px">${CHG.map(c=>`<button class="pick ${u.types.includes(c)?'on':''}" data-act="up-type" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <label for="ud">Detail (optional)</label><input id="ud" data-up="detail" value="${esc(u.detail)}" placeholder="${u.types.includes('Other')?'Describe the other change':'e.g. new size'}"/>
    <label for="ut">Note (optional)</label><textarea id="ut" data-up="note" placeholder="Type, or record a voice note in Hindi, Hinglish or English">${esc(u.note)}</textarea>
    <div class="media" style="margin-top:10px">${voiceBtns(u,'up-voice-x','up-rec')}
    ${u.photoPrev?`<img class="prev" src="${u.photoPrev}" alt=""/><button class="sec sm" data-act="up-photo-x">Remove photo</button>`:`<button class="sec" data-act="pick-file" data-for="up-file">+ Add photo</button>`}</div><input type="file" id="up-file" accept="image/*" data-chg="up-file" hidden/>
    ${lk.length?`<div class="chk" style="margin-top:10px">${lk.map(x=>`<button class="pick ${u.also.includes(x.id)?'on':''}" data-act="up-also" data-v="${x.id}">Also on ${esc(x.code||x.name)}</button>`).join('')}</div>`:''}
    <div class="two"><div><label for="ust">Stage</label><select id="ust" data-up="stage" data-chg="up-stage">${FLOW.map(s=>`<option ${(u.stage||d.stages[0])===s?'selected':''}>${s}</option>`).join('')}</select></div>
    ${(u.stage||d.stages[0])==='Production'?`<div><label for="upc">Pieces for production</label><input id="upc" type="number" min="1" inputmode="numeric" data-up="pcs" value="${esc(u.pcs||d.production_pcs||'')}"/></div>`:'<div></div>'}</div>
    <div class="two"><div><label for="rd">Follow-up date</label><input id="rd" type="date" data-up="rd" value="${esc(u.rd)}"/></div>
    <div><label for="ra">Assign to</label><select id="ra" data-up="ra" data-chg="up-ra"><option value="">Nobody</option><optgroup label="Vendors">${S.vendors.filter(v=>v.active!==false).map(v=>`<option value="v:${v.id}" ${u.ra==='v:'+v.id?'selected':''}>${esc(v.name)}</option>`).join('')}</optgroup><optgroup label="Team">${people.filter(p=>p.role!=='vendor').map(p=>`<option value="${p.user_id}" ${u.ra===p.user_id?'selected':''}>${esc(p.name)}</option>`).join('')}</optgroup>${isOwner()?'<option value="__new">+ Other: add a vendor…</option>':''}</select></div></div>
    ${u.rd?`<label for="rn">Follow-up note</label><input id="rn" data-up="rn" value="${esc(u.rn)}" placeholder="e.g. call Guddu about pallu"/>`:''}
    <p class="row"><button id="sv" data-act="save-up">Save update</button></p>`:`<button class="wide sec" data-act="up-open">+ Add update, photo or voice note</button>`}</div></div>
  <div class="dr">
    <div class="panel" id="dp-comps"><h2 class="ph2">Parts</h2>${used.map(c=>lineBlock(d,c.k,'',c.l,pextra(c))).join('')||'<p class="mut">No parts yet. Add the ones this design needs.</p>'}
      ${unused.length?`<div class="chips" style="margin-top:10px"><span class="mut">Add:</span>${unused.map(c=>`<button class="pick" data-act="add-comp" data-k="${c.k}">+ ${esc(c.l)}</button>`).join('')}</div>`:''}</div>
    <div class="panel" id="dp-full"><h2 class="ph2">Full sample</h2>${lineBlock(d,'design','','Base colours')}
      ${cw.map(w=>{const s=sch(w.colour_scheme_id)||{};return lineBlock(d,'design',w.colour_scheme_id,s.name||'Colour scheme',`<div class="swatches">${(s.colours||[]).map(c=>`<span>${esc(c)}</span>`).join('')}${isOwner()?`<button class="sm sec" data-act="cs-edit" data-id="${w.colour_scheme_id}">Edit</button>`:''}</div>`)}).join('')}
      <div class="row" style="margin-top:10px"><select id="cw-pick"><option value="new">+ New colour scheme…</option>${freeCs.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select><button class="sm sec" data-act="cw-add">Add colour scheme</button></div>
</div>
    <div id="dp-h"><div class="row sp"><h2>History</h2><button class="sm sec" data-act="show-all">${S.showAll?'Important only':'Show everything'}</button></div>
    <div id="dp-hist">${up.length?`<div class="tl">`+up.map(r=>`<div class="ev up"><time>Coming up · ${fmtD(r.due_date)}${r.due_date<t?' · <b class="redt">overdue</b>':''} · for ${esc(remWho(r))}</time><div>${esc(r.note||'Follow up')} <button class="sm sec" data-act="rem-done" data-id="${r.id}">Done</button>${isOwner()?` <button class="sm danger" data-act="rem-del" data-id="${r.id}">Delete</button>`:''}</div></div>`).join('')+'</div>':''}
    ${keys.map((k,i)=>{const l=days[k];return `<details class="dy" ${i<2?'open':''}><summary><b>${new Date(k+'T00:00:00').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'})}${k===t?' (today)':''}</b> · ${plural(l.length,'update')}</summary><div class="tl">${l.map(e=>evHTML(e,false)).join('')}</div></details>`}).join('')}
    ${ev.length?'':'<div class="empty">No history yet. Updates, sample rounds and status changes show up here.</div>'}</div>
    ${isOwner()?'<p><button class="sec sm" data-act="del-d">Move design to Trash</button></p>':''}</div>
  </div></div>`)}
async function saveUpdate(){
  const u=S.up,d=D(u.id),btn=$('sv');if(REC&&REC.target===u)return toast('Stop the recording first');
  const note=u.note.trim(),det=u.detail.trim(),newSt=u.stage&&u.stage!==d.stages[0]?u.stage:'',pcs=+u.pcs||0,ra=u.ra||'',vid=ra.startsWith('v:')?ra.slice(2):'';
  if(!u.types.length&&!note&&!u.photo&&!u.voice&&!u.rd&&!newSt&&!det)return toast('Tick what changed, add a note, photo or voice note, change the stage, or set a follow-up');
  if(u.types.includes('Other')&&!note&&!det&&!u.voice)return toast('For Other, write what changed in Detail or Note');
  if((newSt||u.stage)==='Production'&&!pcs&&!d.production_pcs)return toast('Enter the number of pieces for production');
  btn.disabled=true;btn.textContent='Saving…';
  try{
    if(u.types.length||note||det||u.photo||u.voice){
      const photo=u.photo?await uploadImage(u.photo,d.name):null,voice=u.voice?await uploadBlob(u.voice,'voice_'+slug(d.name)+'_'+Date.now()+'.'+voiceExt(u.voiceType),u.voiceType.split(';')[0]):null;
      const tg=[d.id,...u.also],bt=tg.length>1?crypto.randomUUID():null,body=u.types.length?u.types.join(', ')+(note?' — '+note:''):(note||det||(voice?'Voice note':'Photo'));
      for(const id of tg)if(!await logEv(D(id),{event_type:'update',body,update_types:u.types.length?u.types:null,detail:det||null,photo_url:photo,voice_url:voice,voice_secs:voice?u.secs:null,transcript:voice&&u.transcript||null,transcript_lang:voice&&u.transcript?u.tlang:null,batch_id:bt}))throw new Error('the update did not reach the server');
    }
    if(newSt){const old=d.stages[0];await patchSaree(d,{stage:newSt,current_status:overall([newSt]),...(newSt==='Production'&&pcs?{production_pcs:pcs}:{})});d.stages=[newSt];
      logEv(d,{event_type:'status',body:`Stage: ${old} → ${newSt}${newSt==='Production'&&pcs?` · ${pcs} pcs`:''}`});
      if(newSt==='Production'&&pcs){const l=(await saving(ins('production_lines',{saree_id:d.id,vendor_id:vid||vendorIdOf(d,mainK(d))||null,vendor:vname(vid||vendorIdOf(d,mainK(d)))||null,quantity_pcs:pcs,status:'In production',due_date:u.rd||null})))[0];S.lines.push(l)}}
    else if(u.stage==='Production'&&pcs&&pcs!==d.production_pcs)await patchSaree(d,{production_pcs:pcs});
    if(u.rd){const r=await saving(ins('reminders',{saree_id:d.id,due_date:u.rd,note:(note||u.types.join(', ')||det||'Follow up').slice(0,240),assigned_to:vid?null:(ra||null),assigned_vendor:vid||null}));S.rems.push({status:'open',...r[0]})}
    if(u.voiceUrl)URL.revokeObjectURL(u.voiceUrl);S.up=freshUp(d);S.upOpen=false;toast('Saved');render();
  }catch(e){toast('Not saved: '+e.message);btn.disabled=false;btn.textContent='Save update'}}
function editDetails(){const d=D(S.openId),sel=(id,opts,cur)=>`<select id="${id}"><option value="">—</option>${opts.map(o=>`<option ${cur===o?'selected':''}>${esc(o)}</option>`).join('')}</select>`;
  dlg('Edit details',`<label for="ed-n">Design name *</label><input id="ed-n" value="${esc(d.name)}"/>
  <div class="two"><div><label for="ed-p">Product</label><select id="ed-p">${PRODUCTS.map(p=>`<option ${d.product===p?'selected':''}>${p}</option>`).join('')}</select></div><div><label for="ed-k">Suit kind (suits only)</label>${sel('ed-k',SUIT_KINDS,d.suit_type)}</div></div>
  <label>Sold as</label><div class="chips">${SALE.map(x=>`<label class="pick chk"><input type="checkbox" class="ed-sale" value="${x}" ${(d.sale_type||[]).includes(x)?'checked':''}/> ${x}</label>`).join('')}</div>
  <label for="ed-t">Type</label>${sel('ed-t',TYPES,d.saree_type)}
  <div class="two"><div><label for="ed-f">Fabric</label><input id="ed-f" value="${esc(d.fabric||'')}"/></div><div><label for="ed-c">Colours</label><input id="ed-c" value="${esc(d.colours||'')}"/></div></div>
  <div class="two"><div><label for="ed-s">Design source</label>${sel('ed-s',SOURCES,d.design_source)}</div><div><label for="ed-dn">Designer</label><input id="ed-dn" value="${esc(d.designer_name||'')}"/></div></div>
  <div class="two"><div><label for="ed-b">Begin date</label><input id="ed-b" type="date" value="${esc(d.design_begin_date||'')}"/></div><div><label for="ed-nt">Notes</label><input id="ed-nt" value="${esc(d.notes||'')}"/></div></div>`,'Save',async()=>{
    const name=$('ed-n').value.trim();if(!name)throw new Error('A design needs a name');
    const prod=$('ed-p').value,oldMain=mainK(d);
    if(prod!==d.product){const w=d.ws[oldMain],nk=mainK({product:prod});if(w&&!d.ws[nk])await upsertWs(d,nk,{status:w.status,vendor_id:w.vendor_id||null,manufacturer:w.manufacturer||null,next_action_date:w.next_action_date||null,next_action_note:w.next_action_note||null})}
    const sale=[...document.querySelectorAll('.ed-sale:checked')].map(x=>x.value);
    await patchSaree(d,{name,product:prod,sale_type:sale.length?sale:null,saree_type:$('ed-t').value||null,fabric:$('ed-f').value.trim()||null,colours:$('ed-c').value.trim()||null,design_source:$('ed-s').value||null,designer_name:$('ed-dn').value.trim()||null,design_begin_date:$('ed-b').value||null,notes:$('ed-nt').value.trim()||null})})}
function addVendorInline(d,k){
  dlg('New '+esc(CL[k])+' vendor',`<label for="nv-n">Name *</label><input id="nv-n"/><label for="nv-p">Phone / WhatsApp</label><input id="nv-p" type="tel"/>`,'Add and use',async()=>{
    const n=$('nv-n').value.trim();if(!n)throw new Error('Enter a name');let v=V(vidByName(n));
    if(!v){v=(await saving(ins('vendors',{name:n,phone:$('nv-p').value.trim()||null})))[0];S.vendors.push(v);S.vendors.sort((a,b)=>a.name.localeCompare(b.name))}
    if(!catsOf(v.id).includes(k)){const r=await saving(ins('manufacturers',{name:v.name,category:k,vendor_id:v.id}));S.mfrs.push(r[0])}
    await upsertWs(d,k,{vendor_id:v.id,manufacturer:v.name})});setTimeout(()=>$('nv-n')&&$('nv-n').focus(),0)}
function addColourway(d){const v=$('cw-pick').value;
  if(v!=='new'){ins('colourways',{saree_id:d.id,colour_scheme_id:v}).then(r=>{S.cways.push(r[0]);logEv(d,{event_type:'status',body:'Colour scheme added: '+((sch(v)||{}).name||'')});render()}).catch(e=>toast(e.message));return}
  dlg('New colour scheme',`<label for="cf-n">Name *</label><input id="cf-n" placeholder="e.g. Festive reds"/><label for="cf-c">Colours (separate with commas)</label><input id="cf-c" placeholder="Red, Maroon, Gold"/>`,'Add to design',async()=>{
    const n=$('cf-n').value.trim();if(!n)throw new Error('Give the scheme a name');const s=(await saving(ins('colour_schemes',{name:n,colours:cols($('cf-c').value)})))[0];S.schemes.unshift(s);
    const w=(await saving(ins('colourways',{saree_id:d.id,colour_scheme_id:s.id})))[0];S.cways.push(w);logEv(d,{event_type:'status',body:'Colour scheme added: '+n})})}
function linkForm(d){const g=d.link_group_id,room=3-(g?live().filter(x=>x.link_group_id===g).length:1),av=live().filter(x=>x.id!==d.id&&!x.link_group_id);
  if(room<=0)return toast('A group can have at most 3 designs');
  dlg('Link designs',`<p class="mut">Pick up to ${room} related design${room>1?'s':''}. An update on one can be saved on all of them.</p><div class="chk">${av.map(x=>`<label class="pick"><input type="checkbox" class="lkc" value="${x.id}"/>${esc(x.code||'')} ${esc(x.name)}</label>`).join('')||'<span class="mut">No other designs available</span>'}</div>`,'Link',async()=>{
    const ids=[...document.querySelectorAll('.lkc:checked')].map(i=>i.value);if(!ids.length)throw new Error('Choose at least one design');if(ids.length>room)throw new Error('Choose up to '+room);
    const gid=g||crypto.randomUUID();for(const id of [d.id,...ids]){const x=D(id);if(x.link_group_id!==gid)await patchSaree(x,{link_group_id:gid})}S.up=null})}
function trashForm(d){dlg('Move to Trash?',`<p>${esc(d.name)} (${esc(d.code||'')}) will be hidden from every list and its open follow-ups closed. You can restore it from Trash.</p><label for="dl-r">Reason (optional)</label><input id="dl-r"/>`,'Move to Trash',async()=>{
  await patchSaree(d,{deleted_at:new Date().toISOString(),deleted_by:S.me.user_id,delete_reason:$('dl-r').value.trim()||null});
  const op=S.rems.filter(r=>r.saree_id===d.id&&r.status==='open');if(op.length){await saving(patch('reminders','saree_id=eq.'+d.id+'&status=eq.open',{status:'done',completed_by:S.me.user_id,completed_at:new Date().toISOString()}));op.forEach(r=>r.status='done')}
  S.openId=null;S.tab='designs'})}

// ── NEW DESIGN ───────────────────────────────────────────────────────────────
function newDesign(){S.nd={file:null,preview:'',early:'Designing'};
  openModal(`<h2>New design</h2><div id="nd-body"></div><p class="err" id="nd-err"></p><div class="mfoot"><button class="sec" data-act="close-modal">Cancel</button><button id="nd-save" data-act="nd-save">Create design</button></div>`);drawNd();setTimeout(()=>$('nd-name').focus(),0)}
function drawNd(){const v=k=>$(k)?$(k).value:'',n=S.nd;
  $('nd-body').innerHTML=`<button class="cover small" data-act="pick-file" data-for="nd-file">${n.preview?`<img src="${n.preview}" alt=""/><span>Change photo</span>`:`${IMG_PH}<span>Add reference photo</span>`}</button><input type="file" id="nd-file" accept="image/*" data-chg="nd-file" hidden/>
  <label for="nd-name">Design name *</label><input id="nd-name" value="${esc(v('nd-name'))}" placeholder="e.g. RAF Blue and Red"/>
  <div class="two"><div><label for="nd-p">Product</label><select id="nd-p" data-chg="nd-p"><option ${v('nd-p')!=='Suit'?'selected':''}>Saree</option><option ${v('nd-p')==='Suit'?'selected':''}>Suit</option></select></div>
  ${v('nd-p')==='Suit'?`<div><label for="nd-k">Suit kind</label><select id="nd-k">${SUIT_KINDS.map(t=>`<option ${v('nd-k')===t?'selected':''}>${t}</option>`).join('')}</select></div></div><div class="two">`:''}
  <div><label for="nd-t">Type</label><select id="nd-t"><option value="">—</option>${TYPES.map(t=>`<option ${v('nd-t')===t?'selected':''}>${t}</option>`).join('')}</select></div></div>
  <div class="two"><div><label for="nd-f">Fabric</label><input id="nd-f" value="${esc(v('nd-f'))}"/></div><div><label for="nd-c">Colours</label><input id="nd-c" value="${esc(v('nd-c'))}"/></div></div>
  <div class="two"><div><label for="nd-v">${v('nd-p')==='Suit'?'Kurta / top vendor':'Saree vendor'}</label><select id="nd-v">${vendorOptions(v('nd-p')==='Suit'?'kurta':'mainsaree',v('nd-v'))}</select></div><div><label for="nd-s">Design source</label><select id="nd-s"><option value="">—</option>${SOURCES.map(t=>`<option ${v('nd-s')===t?'selected':''}>${t}</option>`).join('')}</select></div></div>
  <label>Starting stage</label><div class="chips">${['Designing','CAD Stage'].map(s=>`<button class="pick ${n.early===s?'on':''}" data-act="nd-stage" data-v="${s}">${s}</button>`).join('')}</div><p class="mut">After this the stage moves by itself as samples and production move.</p>`}
async function saveNdOld(){const name=$('nd-name').value.trim();if(!name){$('nd-err').textContent='Give the design a name.';return $('nd-name').focus()}
  const btn=$('nd-save');btn.disabled=true;btn.textContent='Creating…';
  try{const st=[S.nd.early];
    const row=(await ins('sarees',{name,product:$('nd-p').value,suit_type:$('nd-p').value==='Suit'&&$('nd-k')?$('nd-k').value:null,saree_type:$('nd-t').value||null,fabric:$('nd-f').value.trim()||null,colours:$('nd-c').value.trim()||null,design_source:$('nd-s').value||null,design_begin_date:todayStr(),stage:S.nd.early,manual_stage:S.nd.early,current_status:overall(st),created_by:S.me.user_id}))[0];
    const d=prep({...row,ws:{},rounds:[]});S.designs.unshift(d);const vend=$('nd-v').value;
    if(S.nd.file){try{await patchSaree(d,{image_url:await uploadImage(S.nd.file,name)})}catch(e){toast('Design saved, but the photo failed to upload')}}
    if(vend)await upsertWs(d,mainK(d),{vendor_id:vend,manufacturer:vname(vend)});
    logEv(d,{event_type:'status',body:'Design created',is_important:true});S.nd=null;closeModal();openD(d.id);toast('Design created');
  }catch(e){$('nd-err').textContent='Could not create: '+e.message;btn.disabled=false;btn.textContent='Create design'}}

// ── STAFF LOGINS (owner) ─────────────────────────────────────────────────────
async function openLogins(){openModal(`<h2>Staff logins</h2><div id="sl-body"><p class="mut">Loading…</p></div><div class="mfoot"><button class="sec" data-act="close-modal">Close</button></div>`);drawLogins()}
async function drawLoginsOld(){let list=[];try{list=await rpc('list_all_staff')||[]}catch(e){$('sl-body').innerHTML=`<p>${esc(e.message)}</p>`;return}
  $('sl-body').innerHTML=`<p class="mut">Everyone signs in by tapping their name and typing their PIN. Staff only see the vendor chase list.</p>
  ${list.map(s=>`<div class="item" style="flex-wrap:wrap"><div><b>${esc(s.name)}</b> <span class="tag ${s.role==='owner'?'g':''}">${s.role==='owner'?'Owner':'Staff'}</span>${s.is_active?'':' <span class="tag r">Switched off</span>'}</div>
    <div class="row"><button class="sm sec" data-act="pin-show" data-id="${s.user_id}">Change PIN</button>${s.user_id===S.me.user_id?'':`<button class="sm sec" data-act="staff-active" data-id="${s.user_id}" data-v="${s.is_active?'0':'1'}">${s.is_active?'Switch off':'Switch on'}</button>`}</div>
    <div class="row hidden" id="pin-${s.user_id}" style="width:100%"><input type="password" inputmode="numeric" maxlength="8" placeholder="New PIN, 4–8 digits"/><button class="sm" data-act="pin-save" data-id="${s.user_id}">Save PIN</button></div></div>`).join('')}
  <h2>Add someone</h2><div class="two"><div><label for="sl-name">Name</label><input id="sl-name" placeholder="e.g. Ramesh"/></div><div><label for="sl-pin">PIN (4–8 digits)</label><input id="sl-pin" type="password" inputmode="numeric" maxlength="8"/></div></div>
  <div class="row" style="margin-top:10px"><select id="sl-role"><option value="staff">Staff (vendor follow-ups only)</option><option value="owner">Owner (everything)</option></select><button data-act="staff-add">Add login</button></div>`}
