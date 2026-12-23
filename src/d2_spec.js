
// ── UVS SPEC: overrides and new screens (later declarations replace earlier ones) ──
const remWho=r=>r.assigned_vendor?vname(r.assigned_vendor)||'vendor':r.assigned_to?nm(r.assigned_to):'anyone';
// Stage is set by hand (Add update). Hold stays a separate switch.
function stageOf(d){return{stage:(d.stage||'Design created').split(',')[0],why:'',auto:null}}
function syncStages(){S.designs.forEach(d=>{const st=(d.stage||'Design created').split(',')[0];d.stages=[FLOW.includes(st)?st:'Design created']})}
function stageBox(d){const stage=d.stages[0],i=FLOW.indexOf(stage);
  return `<div class="flow" aria-label="Stage">${FLOW.map((s,j)=>`<span class="${j<i?'past':j===i?'now':''}">${esc(s)}</span>`).join('<i>›</i>')}</div>
  <div class="mut" style="margin:6px 0">Change the stage in Add update.</div>`}

// Nav by role: owner sees everything, staff no UVS Data, vendor has own screen.
const SPEC_ORDER=['dash','designs','data','vendors','today','updates','production'],PHONE_ORDER=['dash','designs','today','vendors','data','updates','production'];
function tabsFor(){const o=innerWidth<800?PHONE_ORDER:SPEC_ORDER;return TABS.filter(([k])=>k!=='data'||isOwner()).sort((a,b)=>o.indexOf(a[0])-o.indexOf(b[0]))}
function render(){
  syncStages();
  $('who').textContent=S.me.name;{const b=document.querySelector('header .brand');if(b)b.textContent=isVendor()?'UVS DESIGN':'UVS DESIGN DESK'}
  $('hbtns').innerHTML=(isVendor()?'':'<button class="hb" data-act="gsearch">Search</button>')+`<button class="hb" data-act="menu">Menu</button>`;
  if(isVendor())return renderVendor();
  const T=tabsFor(),badge={today:todayItems().filter(x=>x.diff!==null&&x.diff<=0).length},xtra=T.slice(4).some(([k])=>k===S.tab);
  $('nav').classList.remove('hidden');
  morph($('nav'),T.map(([k,l],i)=>`<button class="${i>3?'xtra ':''}${S.tab===k&&!S.openId?'on':''}" data-act="go" data-v="${k}">${l}${badge[k]?` <span class="nb">${badge[k]}</span>`:''}</button>`).join('')+`<button class="more-btn ${xtra&&!S.openId?'on':''}" data-act="more">More</button>`);
  if(S.openId)return designPage();
  const v=$('view');({dash:dashV,today:todayV,designs:listD,samples:samV,colours:colV,production:prodV,vendors:venV,updates:feedV,data:dataV}[S.tab]||dashV)(v);
}
function openMore(){openModal(`<h2>More</h2><div class="menu">${tabsFor().slice(4).map(([k,l])=>`<button class="sec wide" data-act="go" data-v="${k}">${l}</button>`).join('')}</div><div class="mfoot"><button class="sec" data-act="close-modal">Close</button></div>`)}
function openMenu(){openModal(`<h2>${esc(S.me.name)}</h2><div class="menu">${isOwner()?'<button class="sec wide" data-act="menu-trash">Trash ('+S.designs.filter(d=>d.deleted_at).length+')</button><button class="sec wide" data-act="logins">Logins</button>':''}<button class="sec wide" data-act="signout">Sign out</button></div><div class="mfoot"><button class="sec" data-act="close-modal">Close</button></div>`)}

// Follow ups: reminders go to vendors or team; vendor marks done, you confirm.
function todayItems(){
  const t=todayStr(),out=[];
  live().forEach(d=>{const open={};
    allLines(d).forEach(([k,cs])=>{const r=lastRound(d,k,cs);if(!r||!(r.status==='withvendor'||r.status==='received'||(r.status==='rejected'&&r.decide_by)))return;if(k!=='design')open[k]=1;
      const date=r.status==='received'?(r.received_date||t):r.status==='rejected'?r.decide_by:r.due_date;out.push({kind:'smp',d,k,cs,r,date,diff:date?dayDiff(date,t):null})});
    compsFor(d).forEach(c=>{if(open[c.k])return;const w=d.ws[c.k];if(!w||w.status==='done'||w.status==='hold')return;const date=w.next_action_date;
      if(!(w.status==='onme'||w.status==='onvendor'||date))return;out.push({kind:'ws',d,c,w,date,diff:date?dayDiff(date,t):null})})});
  S.rems.filter(r=>r.status!=='done').forEach(r=>{const d=D(r.saree_id);if(!d||d.deleted_at)return;if(S.rf==='mine'&&r.assigned_to&&r.assigned_to!==S.me.user_id)return;
    out.push({kind:'rem',d,r,date:r.due_date,diff:r.status==='vendor_done'?0:r.due_date?dayDiff(r.due_date,t):null})});
  return out}
function trow(x){if(x.kind!=='rem')return trowBase(x);const d=x.d,r=x.r,[dc,dl]=r.status==='vendor_done'?['td','Marked done']:dueLabel(x.diff);
  return `<div class="item trow ${dc==='od'?'od':r.status==='vendor_done'?'bk':''}" id="tr-r${r.id}">${thumb(d)}<div class="tmain"><a href="#" data-act="open" data-id="${d.id}"><b>${esc(d.name)}</b></a> <span class="mut">${esc(d.code||'')}</span>
  <div><span class="tag">Follow-up</span> ${r.assigned_vendor?vtag(vname(r.assigned_vendor)):''}</div><div class="mut">${esc(r.note||'Follow up')}${r.assigned_vendor?'':' · for '+esc(remWho(r))}${r.status==='vendor_done'?' · <b>vendor says done</b>':''}</div></div>
  <div class="tright"><span class="due ${dc}">${dl}${r.status==='vendor_done'||!r.due_date?'':' · '+fmtD(r.due_date)}</span><div class="sb">${r.status==='vendor_done'?`<button class="sm ok" data-act="rem-confirm" data-id="${r.id}">✓ Got it</button><button class="sm sec" data-act="rem-reopen" data-id="${r.id}">Not done</button>`:`<button class="sm" data-act="rem-done" data-id="${r.id}">Done</button>`}${isOwner()?`<button class="sm danger" data-act="rem-del" data-id="${r.id}">Delete</button>`:''}</div></div></div>`}

// Dashboard per spec: pipeline, needs attention, vendor activity (7/30 days, tap to open), starred updates.
function vendorActivity(days){const since=addDays(-days),c={};const add=(id)=>{if(id)c[id]=(c[id]||0)+1};
  S.designs.forEach(d=>d.rounds.forEach(r=>{if((r.sent_date||'')>=since)add(rvId(r))}));
  S.rems.forEach(r=>{if(r.assigned_vendor&&(r.created_at||'').slice(0,10)>=since)add(r.assigned_vendor)});
  S.lines.forEach(l=>{if((l.created_at||'').slice(0,10)>=since)add(l.vendor_id)});
  return Object.entries(c).filter(([id])=>V(id)).sort((a,b)=>b[1]-a[1])}
function dashV(v){
  const ds=live(),tb=todayBuckets(),cnt=s=>ds.filter(d=>s==='Hold'?d.on_hold:d.stages[0]===s).length,tot=ds.length||1,att=[...tb.overdue,...tb.today].slice(0,12);
  const va=vendorActivity(S.rg),mx=va[0]?va[0][1]:1,star=S.events.filter(e=>{const d=D(e.saree_id);return e.is_important&&d&&!d.deleted_at}).sort((a,b)=>a.created_at<b.created_at?1:-1).slice(0,12);
  const attRow=x=>{const d=x.d,lbl=x.kind==='rem'?esc(x.r.note||'Follow up')+(x.r.assigned_vendor?' · '+esc(vname(x.r.assigned_vendor)):''):x.kind==='smp'?`${esc(smpName(x.k,x.cs))} round ${x.r.round_no} · ${x.r.status==='received'?'came back':'with '+esc(rv(x.r)||'vendor')}`:esc([x.c.l,vendorOf(d,x.c.k)].filter(Boolean).join(' · '));
    return `<button class="ar ${x.diff<0?'od':''}" data-act="open" data-id="${d.id}">${thumb(d,'ath')}<span class="an"><b>${esc(d.name)}</b><span class="mut">${lbl}</span></span><span class="ad ${x.diff<0?'late':''}">${x.diff<0?fmtD(x.date):'Today'}</span></button>`};
  const pipe=`<div class="panel"><h2 class="ph2">Design pipeline <span class="mut">tap a stage</span></h2>${FLOW.map(x=>`<button class="pr ${STC[x]||''}" data-act="jump" data-v="${esc(x)}"><span>${esc(x)}</span><span class="pb"><i style="width:${cnt(x)/tot*100}%"></i></span><b>${cnt(x)}</b></button>`).join('')}</div>`;
  const ven=`<div class="panel"><h2 class="ph2">Vendor activity <span class="mut">tap a vendor</span></h2><div class="rg">${[7,30].map(n=>`<button class="sm ${S.rg===n?'':'sec'}" data-act="rg" data-v="${n}">Last ${n} days</button>`).join('')}</div>
    ${va.length?va.map(([id,n])=>`<button class="pr" data-act="ven" data-v="${id}"><span>${esc(vname(id))}</span><span class="pb"><i style="width:${n/mx*100}%"></i></span><b>${n}</b></button>`).join(''):'<div class="empty">Nothing given to vendors in this period.</div>'}</div>`;
  const need=`<div class="panel"><h2 class="ph2">Needs attention <span class="mut">overdue and due today</span></h2>${att.length?att.map(attRow).join('')+(tb.overdue.length+tb.today.length>12?'<button class="sec sm" data-act="go" data-v="today">See all</button>':''):'<div class="empty">Nothing overdue or due today.</div>'}</div>`;
  morph(v,`<h1>Dashboard</h1><div class="dg3"><div class="dcol">${pipe}${ven}</div><div class="dcol">${need}</div></div>
  <div class="panel" style="margin-top:14px"><h2 class="ph2">Starred updates <span class="mut">star updates on a design to pin them here</span></h2>${star.length?`<div class="tl">${star.map(e=>evHTML(e,true,true)).join('')}</div>`:'<div class="empty">Nothing starred yet. Open a design and tap ☆ on an update to show it here.</div>'}</div>`)}

// Designs: filters by stage and product, select several to move to Trash.
function listD(v){if(S.trash)return trashV(v);
  const tr=S.designs.filter(d=>d.deleted_at).length,sel=S.sel;
  morph(v,`<div class="row sp"><h1>Designs</h1><button class="ph-only" data-act="new-design">+ New design</button></div><div class="bar"><input id="dq" placeholder="Search name, code, fabric, vendor" value="${esc(S.q)}" data-in="q"/>
  <select data-chg="fs">${['All',...FLOW].map(s=>`<option value="${esc(s)}" ${s===S.fs?'selected':''}>${s==='All'?'All stages':esc(s)}</option>`).join('')}</select>
  <select data-chg="fp">${['All',...PRODUCTS].map(s=>`<option value="${esc(s)}" ${s===S.fp?'selected':''}>${s==='All'?'All products':esc(s)}</option>`).join('')}</select>
  <div class="seg sale-seg">${['All',...SALE].map(x=>`<button class="${(S.fw||'All')===x?'on':''}" data-act="fw" data-v="${x}">${x==='All'?'Both':x}</button>`).join('')}</div>
  
  <select data-chg="dv"><option value="">All vendors</option>${S.vendors.filter(x=>x.active!==false).slice().sort((x,y)=>x.name.localeCompare(y.name)).map(x=>`<option value="${x.id}" ${x.id===S.dv?'selected':''}>${esc(x.name)}</option>`).join('')}</select>
  <button class="dt-only" data-act="new-design">+ New design</button></div>
  ${S.dv&&V(S.dv)?(()=>{const vv=V(S.dv),n=live().filter(d=>vparts(d,S.dv)).length;return `<div class="vstrip"><div><b>${esc(vv.name)}</b> <span class="mut">${esc([vv.phone,vv.city].filter(Boolean).join(' · '))}</span><div class="mut">${plural(n,'design')} with this vendor</div></div><div class="row"><button class="sm" data-act="ven" data-v="${vv.id}">Vendor page</button><button class="sm sec" data-act="dv-clear">Show all</button></div></div>`})():''}
  ${isOwner()?`<div class="row" style="margin-bottom:10px">${sel?`<b>${sel.size} selected</b><button class="sm" data-act="sel-trash" ${sel.size?'':'disabled'}>Move to Trash</button><button class="sm sec" data-act="sel-off">Cancel</button>`:`<button class="sm sec" data-act="sel-on">Select designs</button>`}</div>`:''}
  <div class="cards">${cards()}</div>`)}
function vparts(d,id){const ps=compsFor(d).filter(c=>vendorIdOf(d,c.k)===id).map(c=>c.l);if(d.rounds.some(r=>rvId(r)===id&&!r.componenttype))ps.push('Full sample');
  if(S.rems.some(r=>r.saree_id===d.id&&r.assigned_vendor===id&&r.status!=='done'))ps.push('Follow-up');return ps.length?[...new Set(ps)]:null}
function cards(){const q=S.q.toLowerCase(),sel=S.sel,l=live().filter(d=>(S.fs==='All'||d.stages.includes(S.fs))&&(S.fp==='All'||d.product===S.fp)&&(!S.fw||S.fw==='All'||(d.sale_type||[]).includes(S.fw))&&(!S.dv||vparts(d,S.dv))&&
    `${d.name} ${d.code} ${d.fabric||''} ${d.colours||''} ${(d.method||[]).join(' ')} ${compsFor(d).map(c=>vendorOf(d,c.k)).join(' ')}`.toLowerCase().includes(q));
  return l.length?capped(l,'cards',d=>{const n=S.rems.filter(r=>r.saree_id===d.id&&r.status!=='done').length,sl=sampleLine(d),on=sel&&sel.has(d.id);
    return `<div class="card click dcard ${on?'picked':''}" data-act="${sel?'sel-tog':'open'}" data-id="${d.id}" id="cd-${d.id}">${sel?`<span class="tick">${on?'✓':''}</span>`:(isOwner()?`<button class="cmore" data-act="card-more" data-id="${d.id}" aria-label="More options">⋯</button>`:'')}${thumb(d,'dth')}<div class="dci"><h3>${esc(d.name)}</h3><div class="mut">${esc([d.code,d.product,d.fabric].filter(Boolean).join(' · '))}</div>
    <p>${d.stages.map(stag).join(' ')} ${saleTags(d)}</p>${S.dv&&vparts(d,S.dv)?`<div class="vpl">${esc(vparts(d,S.dv).join(' · '))}</div>`:''}${sl?`<div class="mut">${sl}</div>`:''}${n?`<div class="mut">${plural(n,'follow-up')} open</div>`:''}</div></div>`}):`<div class="empty">${live().length?'No designs match.':'No designs yet. Tap “+ New design” to add the first one.'}</div>`}

// New design per spec.
function newDesign(){S.nd={file:null,preview:'',method:[],sale:[]};
  openModal(`<h2>New design</h2><div id="nd-body"></div><p class="err" id="nd-err"></p><div class="mfoot"><button class="sec" data-act="close-modal">Cancel</button><button id="nd-save" data-act="nd-save">Create design</button></div>`);drawNd();setTimeout(()=>$('nd-name').focus(),0)}
function drawNd(){const v=k=>$(k)?$(k).value:'',n=S.nd,vend=v('nd-v');
  $('nd-body').innerHTML=`<button class="cover small" data-act="pick-file" data-for="nd-file">${n.preview?`<img src="${n.preview}" alt=""/><span>Change photo</span>`:`${IMG_PH}<span>Add reference photo</span>`}</button><input type="file" id="nd-file" accept="image/*" data-chg="nd-file" hidden/>
  <label for="nd-name">Design name *</label><input id="nd-name" value="${esc(v('nd-name'))}"/>
  <div class="two"><div><label for="nd-p">Product</label><select id="nd-p">${PRODUCTS.map(p=>`<option ${v('nd-p')===p?'selected':''}>${p}</option>`).join('')}</select></div>
  <div><label for="nd-s">Stage</label><select id="nd-s">${FLOW.map(s=>`<option ${v('nd-s')===s?'selected':''}>${s}</option>`).join('')}</select></div></div>
  <label>Sold as (pick one or both)</label><div class="chips">${SALE.map(m=>`<button class="pick ${n.sale.includes(m)?'on':''}" data-act="nd-sale" data-v="${m}">${m}</button>`).join('')}</div>
  <label>Method (pick one or more)</label><div class="chips">${METHODS.map(m=>`<button class="pick ${n.method.includes(m)?'on':''}" data-act="nd-method" data-v="${m}">${m}</button>`).join('')}</div>
  <div class="two"><div><label for="nd-f">Fabric</label><input id="nd-f" value="${esc(v('nd-f'))}"/></div><div><label for="nd-src">Design source</label><input id="nd-src" value="${esc(v('nd-src'))}"/></div></div>
  <label for="nd-v">Vendor</label><select id="nd-v" data-chg="nd-v">${vendorOptions(null,vend==='__other'?'':vend)}<option value="__other" ${vend==='__other'?'selected':''}>Other (type a new vendor)</option></select>
  ${vend==='__other'?`<input id="nd-vo" placeholder="New vendor name" value="${esc(v('nd-vo'))}" style="margin-top:6px"/>`:''}`}
async function saveNd(){const name=$('nd-name').value.trim();if(!name){$('nd-err').textContent='Give the design a name.';return $('nd-name').focus()}
  const btn=$('nd-save');btn.disabled=true;btn.textContent='Creating…';
  try{const st=$('nd-s').value;let vend=$('nd-v').value;
    if(vend==='__other'){const nn=($('nd-vo')&&$('nd-vo').value.trim())||'';if(!nn)throw new Error('Type the new vendor name');let x=V(vidByName(nn));
      if(!x){if(!isOwner())throw new Error('Only the owner can add vendors');x=(await ins('vendors',{name:nn}))[0];S.vendors.push(x)}vend=x.id}
    const row=(await ins('sarees',{name,product:$('nd-p').value,sale_type:S.nd.sale.length?S.nd.sale:null,method:S.nd.method,fabric:$('nd-f').value.trim()||null,design_source:$('nd-src').value.trim()||null,design_begin_date:todayStr(),stage:st,current_status:overall([st]),created_by:S.me.user_id}))[0];
    const d=prep({...row,ws:{},rounds:[]});S.designs.unshift(d);
    if(S.nd.file){try{await patchSaree(d,{image_url:await uploadImage(S.nd.file,name)})}catch(e){toast('Design saved, but the photo failed to upload')}}
    if(vend){await upsertWs(d,mainK(d),{vendor_id:vend,manufacturer:vname(vend)});if(false){try{const r=await ins('manufacturers',{name:vname(vend),category:mainK(d),vendor_id:vend});S.mfrs.push(r[0])}catch(e){}}}
    logEv(d,{event_type:'status',body:'Design created'});S.nd=null;closeModal();openD(d.id);toast('Design created');
  }catch(e){$('nd-err').textContent='Could not create: '+e.message;btn.disabled=false;btn.textContent='Create design'}}

// Production per spec: from designs moved to Production, vendor adds runs, you approve / mark received.
const PST={Proposed:'Vendor proposed','Planned':'In production','In production':'In production',Done:'Vendor says done',Delivered:'Received',Received:'Received',Rejected:'Not approved'};
function prodRow(l,act){const d=D(l.saree_id);return `<div class="item ${l.status==='Done'||l.status==='Proposed'?'bk':''}">${thumb(d)}<div class="tmain"><a href="#" data-act="open" data-id="${l.saree_id}"><b>${esc(d?d.name:'Design')}</b></a> <span class="mut">${esc(d&&d.code||'')}</span>
  <div><b>${l.quantity_pcs??'–'} pcs</b>${l.colour?' · '+esc(l.colour):''} · ${vtag(vname(l.vendor_id)||l.vendor)}</div><div class="mut">${PST[l.status]||l.status}${l.due_date?' · due '+fmtD(l.due_date):''}${l.added_by_vendor?' · added by vendor':''}</div></div><div class="tact">${act}${isOwner()?`<button class="sm danger" data-act="pl-del" data-id="${l.id}">Delete</button>`:''}</div></div>`}
function prodV(v){
  const L=S.lines.filter(l=>{const d=D(l.saree_id);return d&&!d.deleted_at}),g=s=>L.filter(l=>s.includes(l.status)),A=(id,st,cls,t)=>`<button class="sm ${cls}" data-act="pl-st" data-id="${id}" data-v="${st}">${t}</button>`;
  const prop=g(['Proposed']),run=g(['Planned','In production']),vd=g(['Done']),rec=g(['Delivered','Received']);
  const sec=(t,a,f)=>a.length?`<h2>${t} <span class="mut">(${a.length})</span></h2>`+capped(a,'p'+t,l=>prodRow(l,f(l))):'';
  morph(v,`<div class="row sp"><h1>Production</h1><button data-act="np-open">+ New production</button></div>
  ${sec('Vendor proposed, needs your OK',prop,l=>A(l.id,'In production','ok','Approve')+A(l.id,'Rejected','sec','Not now'))}
  ${sec('Vendor says done, confirm you received it',vd,l=>A(l.id,'Received','ok','✓ Received')+A(l.id,'In production','sec','Not yet'))}
  ${sec('In production',run,l=>A(l.id,'Received','sec','Mark received'))}
  ${sec('Received',rec.slice(0,30),()=>'')}
  ${L.length?'':'<div class="empty">Nothing in production yet. Move a design to Production in Add update, or tap “+ New production”.</div>'}`)}
function newProd(){S.np={sel:{}};const ds=live().slice().sort((a,b)=>(b.stages[0]==='Production')-(a.stages[0]==='Production')||a.name.localeCompare(b.name));
  openModal(`<h2>New production</h2><label for="np-v">Vendor</label><select id="np-v" data-chg="np-v">${vendorOptions(null,'')}</select>
  <div id="np-pick" class="hidden"><label>Designs <span class="mut" id="np-lbl">type pieces for each one you're starting</span></label>${ds.length>6?'<input id="np-q" placeholder="Find a design by name or code" data-in="npq"/>':''}
  <p class="mut" id="np-none"></p><div class="npgrid">${ds.map(d=>`<div class="npc" data-k="${esc((d.name+' '+(d.code||'')).toLowerCase())}" data-vs="${S.vendors.filter(x=>vparts(d,x.id)||S.lines.some(l=>l.saree_id===d.id&&l.vendor_id===x.id)).map(x=>x.id).join(' ')}">${d.image_url?`<img src="${esc(d.image_url)}" alt=""/>`:`<span class="th ph">${IMG_PH}</span>`}<b>${esc(d.name)}</b><span class="mut">${esc([d.code,d.stages[0]].filter(Boolean).join(' · '))}</span>
    <input class="np-q" data-id="${d.id}" type="number" min="0" inputmode="numeric" placeholder="pcs"/><input class="np-c" data-id="${d.id}" placeholder="Colour (optional)"/></div>`).join('')||'<p class="mut">No designs yet. Add a design first.</p>'}</div></div>
  <label for="np-d">Due date</label><input id="np-d" type="date" value="${addDays(30)}"/><p class="err" id="np-err"></p>
  <div class="mfoot"><button class="sec" data-act="close-modal">Cancel</button><button id="np-save" data-act="np-save">Create run</button></div>`)}
async function saveProd(){const vid=$('np-v').value,due=$('np-d').value,rows=[...document.querySelectorAll('.np-q')].map(q=>({id:q.dataset.id,n:+q.value,c:(document.querySelector(`.np-c[data-id="${q.dataset.id}"]`)||{}).value||''})).filter(x=>x.n>0);
  if(!vid)return $('np-err').textContent='Pick the vendor.';if(!rows.length)return $('np-err').textContent='Enter pieces for at least one design.';
  const b=$('np-save');b.disabled=true;
  try{const r=(await saving(ins('production_runs',{name:null})))[0];S.runs.unshift(r);
    const ls=await saving(ins('production_lines',rows.map(x=>({run_id:r.id,saree_id:x.id,vendor_id:vid,vendor:vname(vid),quantity_pcs:x.n,colour:x.c.trim()||null,due_date:due||null,status:'In production'}))));S.lines.push(...ls);
    for(const x of rows){const d=D(x.id);if(d&&d.stages[0]!=='Production'){await patchSaree(d,{stage:'Production'});syncStages()}}
    rows.forEach(x=>logEv(D(x.id),{event_type:'status',body:`Production: ${x.n} pcs${x.c?' in '+x.c:''} with ${vname(vid)}`}));closeModal();toast('Production started');render()}
  catch(e){$('np-err').textContent='Could not save: '+e.message;b.disabled=false}}

// UVS Data: everything in tables, admin only, with CSV download.
const DT={designs:'Designs',vendors:'Vendors',samples:'Samples',followups:'Follow ups',production:'Production',updates:'Updates'};
function dataRows(k){
  if(k==='designs')return[['Photo','Code','Name','Product','Method','Fabric','Stage','Sold as','Vendors','Sample rounds','Open follow-ups','Pieces','Created'],live().map(d=>[d.image_url||'',d.code,d.name,d.product,(d.method||[]).join(' + '),d.fabric,d.stages[0],(d.sale_type||[]).join(' + '),[...new Set(compsFor(d).map(c=>vendorOf(d,c.k)).filter(Boolean))].join(', '),d.rounds.length,S.rems.filter(r=>r.saree_id===d.id&&r.status!=='done').length,d.production_pcs||'',(d.created_at||'').slice(0,10)])];
  if(k==='vendors')return[['Name','Phone','Place','About','Makes','Samples out','Avg days back','% late','Production pcs'],S.vendors.map(v=>{const L=vendorLoad(v.id);return[v.name,v.phone,v.city,v.notes,catsOf(v.id).map(c=>CL[c]||c).join(', '),L.sp.length,L.avg??'',L.lateRate??'',S.lines.filter(l=>l.vendor_id===v.id).reduce((a,l)=>a+(l.quantity_pcs||0),0)]})];
  if(k==='samples')return[['Design','Part','Round','Vendor','Status','Sent','Due','Back','Changes','Note'],live().flatMap(d=>d.rounds.map(r=>[d.name,lineLabel(SK(r.componenttype),r.colour_scheme_id||''),r.round_no,rv(r),RST[r.status],r.sent_date,r.due_date,r.received_date,(r.changes||[]).join(', '),r.outcome_note||r.note||r.back_note]))];
  if(k==='followups')return[['Design','Due','Note','For','Status'],S.rems.map(r=>[(D(r.saree_id)||{}).name,r.due_date,r.note,remWho(r),r.status])];
  if(k==='production')return[['Design','Vendor','Pieces','Colour','Status','Due'],S.lines.map(l=>[(D(l.saree_id)||{}).name,vname(l.vendor_id)||l.vendor,l.quantity_pcs,l.colour,PST[l.status]||l.status,l.due_date])];
  return[['When','Design','By','Update','Detail','Starred'],S.events.map(e=>[(e.created_at||'').slice(0,16).replace('T',' '),(D(e.saree_id)||{}).name,nm(e.created_by),e.body,e.detail,e.is_important?'★':''])]}
function dataV(v){if(!isOwner())return morph(v,'<div class="empty">Only admins can see UVS Data.</div>');
  const k=S.dt||'designs',[h,rows]=dataRows(k),q=S.q.toLowerCase(),f=rows.filter(r=>!q||r.join(' ').toLowerCase().includes(q));
  morph(v,`<div class="row sp"><h1>UVS Data</h1><button class="sec sm" data-act="csv">Download CSV</button></div>
  <div class="chips">${Object.entries(DT).map(([x,l])=>`<button class="pick ${k===x?'on':''}" data-act="dt" data-v="${x}">${l}</button>`).join('')}</div>
  <div class="bar"><input id="dtq" placeholder="Search this table" value="${esc(S.q)}" data-in="q"/></div>
  <div class="tblw"><table class="tbl"><thead><tr>${h.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${f.slice(0,300).map(r=>`<tr>${r.map((c,i)=>h[i]==='Photo'?`<td>${c?`<img class="tth" src="${esc(c)}" alt="" loading="lazy"/>`:''}</td>`:`<td>${esc(c??'')}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="mut">${plural(f.length,'row')}${f.length>300?' · showing the first 300. Search to narrow it down, or download the CSV for all of them.':''}</p>`)}
function downloadCsv(){const k=S.dt||'designs',[h,rows]=dataRows(k),c=x=>'"'+String(x??'').replace(/"/g,'""')+'"',csv=[h,...rows].map(r=>r.map(c).join(',')).join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+csv],{type:'text/csv'}));a.download=`uvs-${k}-${todayStr()}.csv`;a.click()}

// Vendor page: their tasks; owner can give them a login.
function venD(id){venDBase(id);const m=$('modal');if(!m)return;const rems=S.rems.filter(r=>r.assigned_vendor===id&&r.status!=='done'),pl=S.lines.filter(l=>l.vendor_id===id&&!['Received','Delivered','Rejected'].includes(l.status));
  const extra=`<h2>Follow ups (${rems.length})</h2>${rems.map(r=>`<div class="item"><div><a href="#" data-act="open" data-id="${r.saree_id}"><b>${esc((D(r.saree_id)||{}).name||'Design')}</b></a><div class="mut">${esc(r.note||'')} · ${fmtD(r.due_date)||'no date'}${r.status==='vendor_done'?' · vendor says done':''}</div></div></div>`).join('')||'<p class="mut">None.</p>'}
  <h2>Production (${pl.length})</h2>${pl.map(l=>`<div class="item"><div><b>${esc((D(l.saree_id)||{}).name||'Design')}</b><div class="mut">${l.quantity_pcs} pcs · ${PST[l.status]||l.status}</div></div></div>`).join('')||'<p class="mut">None.</p>'}
  ${isOwner()?`<h2>Vendor login</h2><div id="vl-link"></div>`:''}`;
  const f=m.querySelector('.mfoot');f.insertAdjacentHTML('beforebegin',extra);if(isOwner())vlLink(id)}
// Vendor login card: no login / login on (send, new PIN, switch off) / switched off. `pin` is only known right after it is set.
const rndPin=()=>{let p;do{p=String(1000+crypto.getRandomValues(new Uint32Array(1))[0]%9000)}while(/^(\d)\1+$/.test(p)||'0123456789 9876543210'.includes(p));return p};
async function vlLink(id,pin,edit){const el0=$('vl-link');if(!el0)return;if(!el0.innerHTML)el0.innerHTML='<p class="mut">Loading…</p>';let r;
  try{r=await rest('staff_members','select=user_id,is_active&role=eq.vendor&vendor_id=eq.'+id)||[]}catch(e){el0.innerHTML='<p class="mut">Could not load the login. Close this and open it again.</p>';return}
  const el=$('vl-link');if(!el)return;const u=r[0],n=vname(id),ph=(V(id)||{}).phone;
  const pinBox=(act,label,uid)=>`<label for="vl-pin">PIN</label><div class="row"><input id="vl-pin" inputmode="numeric" maxlength="8" autocomplete="off" value="${rndPin()}" style="max-width:130px"/><button class="sm" data-act="${act}" data-v="${id}" data-id="${uid||''}">${label}</button>${uid?`<button class="sm sec" data-act="vl-cancel" data-v="${id}">Cancel</button>`:''}</div><p class="mut">Use this one or type your own, 4 to 8 digits.</p>`;
  if(!u){el.innerHTML=`<div class="vlc"><b>No login yet</b><p class="mut">${esc(n)} will only see their own designs, follow-ups and production.</p>${pinBox('vl-add','Create login')}</div>`;return}
  if(!u.is_active){el.innerHTML=`<div class="vlc"><b>Login is off</b> <p class="mut">${esc(n)} can't sign in.</p><button class="sm" data-act="vl-active" data-v="${id}" data-id="${u.user_id}" data-on="1">Switch on</button></div>`;return}
  const link=location.origin+location.pathname+'?v='+u.user_id,msg=`Hello ${n}, this is your UVS Design page. You can see your designs and follow-ups here:\n${link}${pin?`\n\nYour PIN: ${pin}`:'\n\nSign in with your PIN.'}`;
  el.innerHTML=`<div class="vlc"><b class="vlon">Login is on</b>${pin?`<p class="vlpin">PIN: <b>${esc(pin)}</b></p><p class="mut">Send it now. You won't be able to see this PIN again, only set a new one.</p>`:''}
    ${edit?pinBox('vl-newpin','Save PIN',u.user_id):`<div class="row"><a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/${ph?waNum(ph):''}?text=${encodeURIComponent(msg)}">${pin?'Send link and PIN':'Send link'} on WhatsApp</a><button class="sm sec" data-act="vl-copy" data-v="${esc(msg)}">Copy</button></div>
    ${ph?'':'<p class="mut">No phone number saved, so WhatsApp will ask who to send it to.</p>'}
    <div class="row vlmore"><button class="sm sec" data-act="vl-edit" data-v="${id}">Set new PIN</button><button class="sm sec" data-act="vl-active" data-v="${id}" data-id="${u.user_id}" data-on="">Switch off</button></div>`}</div>`}
async function drawLogins(){let list=[];try{list=await rpc('list_all_staff')||[]}catch(e){$('sl-body').innerHTML=`<p>${esc(e.message)}</p>`;return}
  const R={owner:'Admin',staff:'Staff',vendor:'Vendor'};
  $('sl-body').innerHTML=`<p class="mut">Admin: everything. Staff: add updates, assign vendors and follow-ups, but can't edit or delete. Vendor: only their own work. Vendor logins are made from the vendor's page.</p>
  ${list.map(s=>`<div class="item" style="flex-wrap:wrap"><div><b>${esc(s.name)}</b> <span class="tag ${s.role==='owner'?'g':''}">${R[s.role]||s.role}</span>${s.is_active?'':' <span class="tag r">Switched off</span>'}</div>
    <div class="row"><button class="sm sec" data-act="pin-show" data-id="${s.user_id}">Change PIN</button>${s.user_id===S.me.user_id?'':`<button class="sm sec" data-act="staff-active" data-id="${s.user_id}" data-v="${s.is_active?'0':'1'}">${s.is_active?'Switch off':'Switch on'}</button>`}</div>
    <div class="row hidden" id="pin-${s.user_id}" style="width:100%"><input type="password" inputmode="numeric" maxlength="8" placeholder="New PIN, 4–8 digits"/><button class="sm" data-act="pin-save" data-id="${s.user_id}">Save PIN</button></div></div>`).join('')}
  <h2>Add admin or staff</h2><div class="two"><div><label for="sl-name">Name</label><input id="sl-name"/></div><div><label for="sl-pin">PIN (4–8 digits)</label><input id="sl-pin" type="password" inputmode="numeric" maxlength="8"/></div></div>
  <div class="row" style="margin-top:10px"><select id="sl-role"><option value="staff">Staff</option><option value="owner">Admin</option></select><button data-act="staff-add">Add login</button></div>`}

// ── VENDOR VIEW: only their designs, history, follow ups and production ──
function renderVendor(){$('nav').classList.remove('hidden');const T=[['vwork','To do'],['vdesigns','Designs'],['vprod','Production'],['vfup','Follow ups']];if(!T.some(([k])=>k===S.tab))S.tab='vwork';
  morph($('nav'),T.map(([k,l])=>`<button class="${S.tab===k&&!S.openId?'on':''}" data-act="go" data-v="${k}">${l}</button>`).join(''));
  const v=$('view');if(S.openId)return vDesign(v);({vwork:vWork,vdesigns:vDesigns,vprod:vProd,vfup:vFups}[S.tab])(v)}
const vLate=d=>{const x=d?dayDiff(d,todayStr()):1;return x<0?` · <b class="redt">${plural(-x,'day')} late</b>`:x===0?' · <b>today</b>':''};
const vTask=r=>{const d=D(r.saree_id),od=r.due_date&&r.due_date<todayStr()&&r.status==='open';return `<div class="item ${od?'od':''}">${thumb(d)}<div class="tmain"><a href="#" data-act="open" data-id="${r.saree_id}"><b>${esc(d?d.name:'Design')}</b></a><div>${esc(r.note||'Follow up')}</div>${r.due_date?`<div class="mut">By ${fmtD(r.due_date)}${vLate(r.due_date)}</div>`:''}</div>
    <div class="tact">${r.status==='vendor_done'?'<span class="tag g">Done ✓ UVS will confirm</span>':`<button class="sm ok" data-act="vf-done" data-id="${r.id}">✓ Done</button>`}</div></div>`};
function vFups(v){const l=S.rems.filter(r=>r.status!=='done'&&r.due_date).sort((a,b)=>a.due_date<b.due_date?-1:1);
  morph(v,`<h1>Follow ups</h1><p class="mut">Work with a date. Each one also shows in To do when its day comes.</p>${l.map(vTask).join('')||'<div class="empty">No follow ups with a date.</div>'}`)}
function vWork(v){const t=todayStr(),rems=S.rems.filter(r=>r.status!=='done'&&(!r.due_date||r.due_date<=t)).sort((a,b)=>(a.due_date||'9999')<(b.due_date||'9999')?-1:1),next=S.rems.filter(r=>r.status==='open'&&r.due_date>t).length,smp=samplePool().filter(x=>x.r.status==='withvendor').sort((a,b)=>(a.r.due_date||'9')<(b.r.due_date||'9')?-1:1);
  const late=vLate,todo=rems.map(vTask).join('');
  const sm=smp.map(x=>`<div class="item ${isLate(x)?'od':''}">${thumb(x.d)}<div class="tmain"><a href="#" data-act="open" data-id="${x.d.id}"><b>${esc(x.d.name)}</b></a><div>${esc(lineLabel(x.k,x.cs))} sample${x.r.round_no>1?` · try ${x.r.round_no}`:''}</div>${(x.r.changes||[]).length||x.r.note?`<div class="vchg">Change: ${esc([...(x.r.changes||[]),x.r.note].filter(Boolean).join(', '))}</div>`:''}<div class="mut">Send back by ${fmtD(x.r.due_date)||'—'}${late(x.r.due_date)}</div></div></div>`).join('');
  morph(v,`<h1>Hello ${esc(S.me.name)}</h1><p class="mut">${rems.length||smp.length?'This is what UVS needs from you. Tap a design to see its photo and notes.':'Nothing to do right now. New work from UVS will show up here.'}</p>
  ${smp.length?`<h2>Samples to make (${smp.length})</h2>${sm}`:''}${rems.length?`<h2>Tasks (${rems.length})</h2>${todo}`:''}${next?`<p><button class="sec" data-act="go" data-v="vfup">${plural(next,'follow-up')} coming later</button></p>`:''}`)}
function vDesigns(v){morph(v,`<h1>Designs</h1><div class="cards">${live().map(d=>`<div class="card click dcard" data-act="open" data-id="${d.id}">${thumb(d,'dth')}<div class="dci"><h3>${esc(d.name)}</h3><div class="mut">${esc([d.code,d.product,d.fabric].filter(Boolean).join(' · '))}</div><p>${stag(d.stages[0])}</p></div></div>`).join('')||'<div class="empty">No designs yet.</div>'}</div>`)}
function vDesign(v){const d=D(S.openId);if(!d){S.openId=null;return render()}const ev=S.events.filter(e=>e.saree_id===d.id);
  morph(v,`<p><button class="sec sm" data-act="back">← Back</button></p><div class="panel"><div class="dtop">${d.image_url?`<a class="cover" href="${esc(d.image_url)}" target="_blank" rel="noopener"><img src="${esc(d.image_url)}" alt=""/></a>`:''}<div class="dhead"><h1>${esc(d.name)}</h1><div class="mut">${esc([d.code,d.product,d.fabric].filter(Boolean).join(' · '))}</div><p style="margin:8px 0">${stag(d.stages[0])}</p></div></div></div>
  <div class="panel" style="margin-top:16px"><h2 class="ph2">Your samples</h2>${allLines(d).map(([k,cs])=>`<div class="line"><b>${esc(lineLabel(k,cs))}</b><div class="tl">${roundsOf(d,k,cs).slice().reverse().map(histRow).join('')}</div></div>`).join('')||'<p class="mut">No samples.</p>'}</div>
  <h2>Update history</h2><div class="tl">${ev.map(e=>evHTML(e,false).replace(/<button class="star"[^>]*>.*?<\/button>/,'')).join('')||'<div class="empty">No updates yet.</div>'}</div>`)}
function vProd(v){const mine=live();
  morph(v,`<div class="row sp"><h1>Production</h1><button data-act="vp-open">+ Add production</button></div>
  ${S.lines.map(l=>prodRow(l,['Planned','In production'].includes(l.status)?`<button class="sm ok" data-act="vp-done" data-id="${l.id}">✓ Mark done</button>`:'')).join('')||'<div class="empty">No production yet.</div>'}`)}
function vProdForm(){const ds=live();
  dlg('Add production',`<label for="vp-d">Which design</label><select id="vp-d">${ds.map(d=>`<option value="${d.id}">${esc(d.name)} ${esc(d.code||'')}</option>`).join('')}</select>
  <div class="two"><div><label for="vp-c">Colour</label><input id="vp-c"/></div><div><label for="vp-n">Pieces</label><input id="vp-n" type="number" min="1" inputmode="numeric"/></div></div><p class="mut">UVS will approve it.</p>`,'Send for approval',async()=>{
    const n=+$('vp-n').value;if(!$('vp-d').value)throw new Error('No design to pick');if(!n)throw new Error('Enter the number of pieces');
    const r=(await ins('production_lines',{saree_id:$('vp-d').value,vendor_id:S.me.vendor_id,vendor:S.me.name,quantity_pcs:n,colour:$('vp-c').value.trim()||null,status:'Proposed',added_by_vendor:true}))[0];S.lines.push(r)})}

const SPEC_ACT={
  'rem-confirm':el=>{const r=S.rems.find(x=>x.id===el.dataset.id);if(!r)return;r.status='done';saving(patch('reminders','id=eq.'+r.id,{status:'done',completed_by:S.me.user_id,completed_at:new Date().toISOString()})).catch(()=>{});const d=D(r.saree_id);if(d)logEv(d,{event_type:'status',body:'Follow-up confirmed done ('+remWho(r)+'): '+(r.note||'')});toast('Confirmed');render()},
  'rem-reopen':el=>{const r=S.rems.find(x=>x.id===el.dataset.id);if(!r)return;r.status='open';saving(patch('reminders','id=eq.'+r.id,{status:'open'})).catch(()=>{});toast('Sent back as not done');render()},
  'card-more':el=>{const d=D(el.dataset.id);if(!d)return;openModal(`<h2 style="margin-top:0">${esc(d.name)}</h2><div class="mlist"><button class="sec" data-act="open" data-id="${d.id}">Open design</button><button class="sec" data-act="sel-from" data-id="${d.id}">Select several…</button><button class="danger" data-act="trash-one" data-id="${d.id}">Move to Trash</button></div><div class="mfoot"><button class="sec" data-act="close-modal">Cancel</button></div>`)},
  'sel-from':el=>{closeModal();S.sel=new Set([el.dataset.id]);render()},
  'trash-one':el=>{closeModal();trashForm(D(el.dataset.id))},
  'sel-on':()=>{S.sel=new Set();render()},'sel-off':()=>{S.sel=null;render()},
  'sel-tog':el=>{const s=S.sel,id=el.dataset.id;s.has(id)?s.delete(id):s.add(id);render()},
  'sel-trash':()=>{const ids=[...S.sel];confirmBox(`Move ${plural(ids.length,'design')} to Trash?`,'You can restore them from Trash.','Move to Trash',async()=>{
    const at=new Date().toISOString();for(const id of ids){const d=D(id);await patchSaree(d,{deleted_at:at,deleted_by:S.me.user_id,delete_reason:'Bulk'}).catch(()=>{})}S.sel=null;toast(plural(ids.length,'design')+' moved to Trash');render()})},
  'nd-sale':el=>{const a=S.nd.sale,m=el.dataset.v;S.nd.sale=a.includes(m)?a.filter(x=>x!==m):[...a,m];drawNd()},
  'nd-method':el=>{const a=S.nd.method,m=el.dataset.v;S.nd.method=a.includes(m)?a.filter(x=>x!==m):[...a,m];drawNd()},
  'pl-st':el=>{const l=S.lines.find(x=>x.id===el.dataset.id);if(!l)return;l.status=el.dataset.v;saving(patch('production_lines','id=eq.'+l.id,{status:l.status})).catch(()=>{});const d=D(l.saree_id);if(d)logEv(d,{event_type:'status',body:`Production ${l.quantity_pcs} pcs: ${PST[l.status]||l.status}`});render()},
  'np-open':()=>newProd(),'np-save':()=>saveProd(),
  dt:el=>{S.dt=el.dataset.v;S.q='';render()},csv:()=>downloadCsv(),
  'dv-pick':el=>{S.dv=S.dv===el.dataset.v?'':el.dataset.v;lsSet('uvs_dv',S.dv);render()},
  fw:el=>{S.fw=el.dataset.v;render()},
  'ph-view':el=>{openModal(`<div class="phfull"><img src="${esc(el.dataset.v)}" alt=""/></div><div class="mfoot"><a class="btn sm" href="${esc(el.dataset.v)}" target="_blank" rel="noopener">Open original</a><button class="sec" data-act="close-modal">Close</button></div>`)},
  'np-all':()=>npFilter(true),
  'menu-trash':()=>{closeModal();S.openId=null;S.tab='designs';S.trash=true;$('view').innerHTML='';render()},
  'dv-clear':()=>{S.dv='';lsSet('uvs_dv','');render()},
  'vl-copy':el=>{navigator.clipboard&&navigator.clipboard.writeText(el.dataset.v).then(()=>toast('Copied'),()=>toast('Copy failed, select the link and copy it'))},
  'vl-add':async el=>{const p=$('vl-pin').value.trim();if(!/^\d{4,8}$/.test(p))return toast('PIN must be 4 to 8 digits');el.disabled=true;try{await rpc('add_vendor_login',{p_vendor_id:el.dataset.v,p_pin:p});toast('Login created');vlLink(el.dataset.v,p)}catch(e){el.disabled=false;toast(e.message)}},
  'vl-newpin':async el=>{const p=$('vl-pin').value.trim();if(!/^\d{4,8}$/.test(p))return toast('PIN must be 4 to 8 digits');el.disabled=true;try{await rpc('set_staff_pin',{p_user_id:el.dataset.id,p_pin:p});toast('New PIN saved');vlLink(el.dataset.v,p)}catch(e){el.disabled=false;toast(e.message)}},
  'vl-active':async el=>{const on=!!el.dataset.on;el.disabled=true;try{await rpc('set_staff_active',{p_user_id:el.dataset.id,p_active:on});toast(on?'Login switched on':'Login switched off');vlLink(el.dataset.v)}catch(e){el.disabled=false;toast(e.message)}},
  'vl-edit':el=>vlLink(el.dataset.v,'',true),'vl-cancel':el=>vlLink(el.dataset.v),
  'vf-done':async el=>{try{await rpc('vendor_followup_done',{p_id:el.dataset.id});const r=S.rems.find(x=>x.id===el.dataset.id);if(r)r.status='vendor_done';toast('Marked done. UVS will confirm.');render()}catch(e){toast(e.message)}},
  'vp-done':async el=>{try{await rpc('vendor_production_done',{p_id:el.dataset.id});const l=S.lines.find(x=>x.id===el.dataset.id);if(l)l.status='Done';toast('Marked done. UVS will confirm received.');render()}catch(e){toast(e.message)}},
  'vp-open':()=>vProdForm(),
};
function npFilter(all){const v=$('np-v').value,p=$('np-pick');if(!p)return;p.classList.toggle('hidden',!v||v==='__other');if(!v)return;S.npAll=!!all;let n=0;
  document.querySelectorAll('.npc').forEach(c=>{const ok=all||(c.dataset.vs||'').split(' ').includes(v);c.dataset.vok=ok?'1':'';c.style.display=ok?'':'none';if(ok)n++});
  $('np-lbl').textContent=all?'all designs · type pieces for each one you\'re starting':vname(v)+'\'s designs · type pieces for each one you\'re starting';
  $('np-none').innerHTML=all?'':(n?`<button class="sm sec" data-act="np-all">Show all designs</button>`:`No designs with ${esc(vname(v))} yet. <button class="sm sec" data-act="np-all">Show all designs</button>`)}
const SPEC_CHG={
  'np-v':()=>npFilter(false),
  dv:el=>{S.dv=el.value;lsSet('uvs_dv',S.dv);render()},
  'up-stage':el=>{S.up.stage=el.value;render()},
  'up-ra':el=>{if(el.value==='__new'){el.value='';S.up.ra='';const d=D(S.openId);dlg('New vendor','<label for="nv2">Name *</label><input id="nv2"/><label for="nv2p">Phone</label><input id="nv2p" type="tel"/>','Add',async()=>{const n=$('nv2').value.trim();if(!n)throw new Error('Enter a name');let x=V(vidByName(n));if(!x){x=(await saving(ins('vendors',{name:n,phone:$('nv2p').value.trim()||null})))[0];S.vendors.push(x)}S.up.ra='v:'+x.id})}},
  'nd-v':()=>drawNd(),
};

// Long lists render in pages so big data stays fast on phones.
const PAGE=60;let more={};
function capped(list,key,rowFn,size){const n=more[key]||size||PAGE;return list.slice(0,n).map(rowFn).join('')+(list.length>n?`<button class="sec wide" data-act="more-rows" data-v="${key}">Show ${Math.min(PAGE*2,list.length-n)} more of ${list.length-n}</button>`:'')}
SPEC_ACT['more-rows']=el=>{more[el.dataset.v]=(more[el.dataset.v]||PAGE)+PAGE*2;render()};

// ── DELETES (admin only) and custom makes ──
const customMakes=()=>[...new Set(S.mfrs.map(m=>m.category).filter(c=>!CL[c]))].sort();
function trashV(v){const l=S.designs.filter(d=>d.deleted_at);
  morph(v,`<p><button class="sec sm" data-act="go" data-v="designs">← Designs</button></p><div class="row sp"><h1>Trash</h1>${l.length&&isOwner()?'<button class="sm danger" data-act="trash-empty">Empty Trash</button>':''}</div>`+(l.length?l.map(d=>`<div class="item"><div><b>${esc(d.name)}</b> <span class="mut">${esc(d.code||'')}</span><div class="mut">Deleted ${when(d.deleted_at)} by ${esc(nm(d.deleted_by))}${d.delete_reason?' · '+esc(d.delete_reason):''}</div></div>
    <div class="tact"><button class="sm" data-act="restore" data-id="${d.id}">Restore</button>${isOwner()?`<button class="sm danger" data-act="d-forever" data-id="${d.id}">Delete forever</button>`:''}</div></div>`).join(''):'<div class="empty">Trash is empty.</div>'))}
async function hardDeleteDesigns(ids){for(const id of ids){await saving(del('sarees','id=eq.'+id))}
  const set=new Set(ids);S.designs=S.designs.filter(d=>!set.has(d.id));S.events=S.events.filter(e=>!set.has(e.saree_id));S.rems=S.rems.filter(r=>!set.has(r.saree_id));S.lines=S.lines.filter(l=>!set.has(l.saree_id));S.cways=S.cways.filter(w=>!set.has(w.saree_id))}
const sure=(title,text,ok,fn)=>confirmBox(title,text,ok,()=>Promise.resolve(fn()).then(()=>render()).catch(e=>toast('Could not delete: '+e.message)));
Object.assign(SPEC_ACT,{
  'vf-add':()=>{const i=$('vf-new'),t=i.value.trim();if(!t)return;if(t.length>40)return toast('Keep it under 40 letters');
    const ex=[...document.querySelectorAll('.vf-c')].find(x=>x.value.toLowerCase()===t.toLowerCase()||(CL[x.value]||'').toLowerCase()===t.toLowerCase());
    if(ex){ex.checked=true}else $('vf-makes').insertAdjacentHTML('beforeend',`<label class="pick"><input type="checkbox" class="vf-c" value="${esc(t)}" checked/>${esc(t)}</label>`);i.value=''},
  'ven-del':el=>{const id=el.dataset.v;sure('Delete '+vname(id)+'?','Their parts, samples, follow-ups and production stay, with no vendor set. Their login is switched off. This can\'t be undone.','Delete vendor',async()=>{await saving(rpc('delete_vendor',{p_id:id}));closeModal();await loadData();toast('Vendor deleted')})},
  'd-forever':el=>{const d=D(el.dataset.id);sure('Delete '+d.name+' forever?','Its parts, samples, history, follow-ups and production go too. This can\'t be undone.','Delete forever',async()=>{await hardDeleteDesigns([d.id]);toast('Deleted')})},
  'trash-empty':()=>{const ids=S.designs.filter(d=>d.deleted_at).map(d=>d.id);sure(`Delete ${plural(ids.length,'design')} forever?`,'Everything in Trash goes, with its history. This can\'t be undone.','Empty Trash',async()=>{await hardDeleteDesigns(ids);toast('Trash emptied')})},
  'part-del':el=>{const d=D(S.openId),k=el.dataset.k,n=roundsOf(d,k,'').length;sure('Remove '+CL[k]+'?',n?`Its ${plural(n,'sample round')} will be deleted too.`:'The part goes from this design.','Remove part',async()=>{
    if(n)await saving(del('sample_rounds',`saree_id=eq.${d.id}&componenttype=eq.${k}`));await saving(del('workstreams',`saree_id=eq.${d.id}&componenttype=eq.${k}`));
    d.rounds=d.rounds.filter(r=>r.componenttype!==k);delete d.ws[k];d._rc=null;logEv(d,{event_type:'status',body:'Part removed: '+CL[k]})})},
  'rd-del':el=>{const d=S.designs.find(x=>x.rounds.some(r=>r.id===el.dataset.id)),r=d&&d.rounds.find(x=>x.id===el.dataset.id);if(!r)return;
    sure(`Delete round ${r.round_no}?`,`${lineLabel(SK(r.componenttype),r.colour_scheme_id||'')} round ${r.round_no} with ${rv(r)||'no vendor'} will be removed.`,'Delete round',async()=>{await saving(del('sample_rounds','id=eq.'+r.id));d.rounds=d.rounds.filter(x=>x!==r);d._rc=null})},
  'rem-del':el=>{const r=S.rems.find(x=>x.id===el.dataset.id);if(!r)return;sure('Delete this follow-up?',r.note||'Follow up','Delete',async()=>{await saving(del('reminders','id=eq.'+r.id));S.rems=S.rems.filter(x=>x!==r)})},
  'pl-del':el=>{const l=S.lines.find(x=>x.id===el.dataset.id);if(!l)return;sure('Delete this production entry?',`${(D(l.saree_id)||{}).name||'Design'} · ${l.quantity_pcs} pcs`,'Delete',async()=>{await saving(del('production_lines','id=eq.'+l.id));S.lines=S.lines.filter(x=>x!==l)})},
  'ev-del':el=>{const e=S.events.find(x=>String(x.id)===el.dataset.id);if(!e)return;sure('Delete this update?',(e.body||'').slice(0,120),'Delete',async()=>{await saving(del('design_events','id=eq.'+e.id));S.events=S.events.filter(x=>x!==e)})},
  'cs-del':el=>{const s=S.schemes.find(x=>x.id===el.dataset.id);sure('Delete '+s.name+'?','Its samples on every design are deleted too.','Delete',async()=>{await saving(rpc('delete_colour_scheme',{p_id:s.id}));closeModal();await loadData();toast('Colour scheme deleted')})},
});

SPEC_ACT['vv-how']=el=>{S.visit.how=el.dataset.v;drawVisit()};
SPEC_ACT['sm-how']=el=>{grabSm();S.sm.how=el.dataset.v;drawSm()};
