{
// ── CONFIG ───────────────────────────────────────────────────────────────────
const SB_URL='https://dwibbzunmhhnwxcwhexe.supabase.co';
const SB_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR3aWJienVubWhobnd4Y3doZXhlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM3NDk1MTQsImV4cCI6MjA4OTMyNTUxNH0.ZJctkMluI4vTyvPzChGN0fl9HN_uxaN2Ezp69_QWVo8';

// Parts by product. Sarees: saree, blouse, blouse embroidery. Suits: kurta / top, bottom, dupatta. Both: embroidery, printing, border / lace, jhalar / latkan.
// Products from the UVS spec. Parts follow the product group.
const PRODUCTS=['Saree','Blouse','Top and Dupatta','Semi stitch'],SALE=['Wholesale','Retail'];
const saleTags=d=>(d.sale_type||[]).map(x=>`<span class="tag sale">${esc(x)}</span>`).join(' ');
const PGROUP={'Saree':'saree','Blouse':'blouse','Top and Dupatta':'suit','Semi stitch':'suit','Suit':'suit'};
const METHODS=['Weaving','Printing','Embroidery'];
const COMPS=[{k:'mainsaree',l:'Saree',g:['saree']},{k:'kurta',l:'Top',g:['suit']},{k:'bottom',l:'Bottom',g:['suit']},{k:'dupatta',l:'Dupatta',g:['suit']},
  {k:'blouse',l:'Blouse',g:['saree','blouse']},{k:'embroidery',l:'Embroidery'},{k:'printing',l:'Printing'},{k:'border',l:'Border / lace'},{k:'jhalar',l:'Jhalar / latkan'},
  {k:'blouseembroidery',l:'Blouse embroidery',g:['saree','blouse']}];
const SUIT_KINDS=[];
const CL=Object.fromEntries(COMPS.map(c=>[c.k,c.l]));
const STATUS={onme:'With me',onvendor:'With vendor',done:'Done',hold:'Hold',notstarted:'Not started'};
const STAGES=['Design created','Sampling','Design Approval','Colourways','Production'];
const TYPES=['Top Dyed Weaving','Print','Weave','Embroidered','Other'];
const SOURCES=['Pure Reference','Modified from Pure','In-house'];
const LEGACY={blouse:'blouse_manufacturer',embroidery:'embroidery',jhalar:'jhalar',border:'lace_border',blouseembroidery:'blouse_embroidery',printing:'printing'};
const CHG=['Design change','Pallu change','Blouse change','Fabric change','Butta size change','Butta weaving change','Butta colour change','Colour share change','Butta cutting change','Border cutting change','New colour options','Other'];
const RST={withvendor:'With vendor',received:'Came back',approved:'Approved',rejected:'Needs changes'};
const CS_ST=['In development','Awaiting approval','Approved','Rejected'];

const S={session:null,me:null,people:{},designs:[],vendors:[],mfrs:[],events:[],rems:[],schemes:[],cways:[],runs:[],lines:[],
  mode:'owner',tab:'today',popen:new Set(),topen:new Set(),upOpen:false,visit:null,openId:null,q:'',fs:'All',fp:'All',trash:false,rg:7,uf:'all',rf:'all',tt:'all',sf:'Open',vf:'all',
  showAll:true,hist:new Set(),staffGroup:'urgency',sm:null,nd:null,up:null};

// ── HELPERS ──────────────────────────────────────────────────────────────────
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const todayStr=()=>ymd(new Date());
const addDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return ymd(d)};
const dayDiff=(a,b)=>Math.round((new Date(a+'T00:00:00')-new Date(b+'T00:00:00'))/86400000);
const fmtD=s=>s?new Date(s+'T00:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short'}):'';
const when=t=>new Date(t).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
const initials=n=>String(n||'?').trim().split(/\s+/).map(p=>p[0]).slice(0,2).join('').toUpperCase();
const nm=id=>(id&&S.people[id]&&S.people[id].name)||'Someone';
const isOwner=()=>S.me&&S.me.role==='owner';
const isVendor=()=>S.me&&S.me.role==='vendor';
const IMG_PH='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/></svg>';
const thumb=(d,cls='th')=>d&&d.image_url?`<img class="${cls}" src="${esc(d.image_url)}" alt="" loading="lazy"/>`:`<span class="${cls} ph">${IMG_PH}</span>`;
const PAL=[['#dbeafe','#1e40af'],['#dcfce7','#166534'],['#fef3c7','#854d0e'],['#f3e8ff','#6b21a8'],['#fee2e2','#991b1b'],['#ffedd5','#9a3412'],['#ccfbf1','#0f766e'],['#fce7f3','#9d174d'],['#e0e7ff','#3730a3'],['#e7e5e4','#44403c']];
function vcol(n){let h=0;for(const ch of String(n))h=(h*31+ch.charCodeAt(0))|0;return PAL[Math.abs(h)%PAL.length]}
const vtag=n=>n?`<span class="vn">${esc(n)}</span>`:'<span class="mut">No vendor</span>';
const STC={'Design created':'s1','Sampling':'s2','Design Approval':'s3','Colourways':'s4','Production':'s5','Design Approved':'s3','Done':'s5','Hold':'r'};
const stag=s=>`<span class="tag ${STC[s]||''}">${esc(s)}</span>`;
let toastT,toastUndo=null;
function toast(m,undo){const t=$('toast');toastUndo=undo||null;t.innerHTML=esc(m)+(undo?' <button class="toast-undo" data-act="undo">Undo</button>':'');
  t.classList.remove('hidden');clearTimeout(toastT);toastT=setTimeout(()=>{t.classList.add('hidden');toastUndo=null},undo?6000:2800)}
function lsGet(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function lsSet(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}

// Patch only what changed, so typing, focus and images survive re-renders
function morph(el,html){const t=document.createElement(el.tagName);t.innerHTML=html;kids(el,t)}
function kids(a,b){const bn=[...b.childNodes];
  bn.forEach((y,i)=>{let x=a.childNodes[i];if(y.id&&(!x||x.id!==y.id)){const m=a.querySelector(':scope>#'+CSS.escape(y.id));if(m){a.insertBefore(m,x||null);x=m}}
    if(!x)a.appendChild(y.cloneNode(true));else node(x,y)});
  while(a.childNodes.length>bn.length)a.removeChild(a.lastChild)}
function node(x,y){
  if(x.nodeType!==y.nodeType||x.nodeName!==y.nodeName){x.replaceWith(y.cloneNode(true));return}
  if(x.nodeType!==1){if(x.nodeValue!==y.nodeValue)x.nodeValue=y.nodeValue;return}
  for(const at of [...x.attributes])if(!y.hasAttribute(at.name))x.removeAttribute(at.name);
  for(const at of [...y.attributes])if(x.getAttribute(at.name)!==at.value)x.setAttribute(at.name,at.value);
  const f=document.activeElement===x;
  if(x.tagName==='INPUT'){if(!f){if(x.type==='checkbox')x.checked=y.hasAttribute('checked');else if(x.type!=='file')x.value=y.getAttribute('value')||''}return}
  if(x.tagName==='TEXTAREA'){if(!f)x.value=y.textContent;return}
  kids(x,y);
  if(x.tagName==='SELECT'&&!f){const s=y.querySelector('option[selected]');x.value=s?(s.value||s.textContent):(x.options[0]?x.options[0].value:'')}
}

// ── API + AUTH ───────────────────────────────────────────────────────────────
function setSession(j){S.session={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:j.expires_at||Math.floor(Date.now()/1000)+(j.expires_in||3600),user_id:j.user&&j.user.id};lsSet('st_session',S.session)}
function jwtSub(t){try{return JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).sub}catch(e){return null}}
async function refreshSession(){
  if(!S.session||!S.session.refresh_token)return false;
  try{const r=await fetch(SB_URL+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:S.session.refresh_token})});
    if(!r.ok)return false;setSession(await r.json());return true}catch(e){return false}}
async function api(path,opts={},retried){
  if(S.session&&!retried&&Date.now()/1000>S.session.expires_at-60)await refreshSession();
  const h={apikey:SB_KEY,'Content-Type':'application/json',...(opts.headers||{})};
  h.Authorization='Bearer '+(S.session?S.session.access_token:SB_KEY);
  const r=await fetch(SB_URL+path,{...opts,headers:h});
  if(r.status===401&&S.session&&!retried){if(await refreshSession())return api(path,opts,true);signOut('Please sign in again.');throw new Error('Signed out')}
  if(!r.ok){let m='Error '+r.status;try{const j=await r.json();m=j.message||j.msg||j.error_description||j.error||m}catch(e){}throw new Error(m)}
  if(r.status===204)return null;const t=await r.text();return t?JSON.parse(t):null}
const rest=(t,q,o)=>api('/rest/v1/'+t+(q?'?'+q:''),o||{});
const rpc=(fn,args)=>api('/rest/v1/rpc/'+fn,{method:'POST',body:JSON.stringify(args||{})});
const ins=async(t,obj)=>{const r=await rest(t,'',{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify(obj)});return Array.isArray(r)?r:[r]};
const patch=(t,q,obj)=>rest(t,q,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify(obj)});
const del=(t,q)=>rest(t,q,{method:'DELETE',headers:{Prefer:'return=minimal'}});
async function doLogin(uid,pin){
  const email=await rpc('resolve_staff_login',{p_user_id:uid});
  if(!email)throw new Error('This login is switched off. Ask the owner.');
  const r=await fetch(SB_URL+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify({email,password:pin})});
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(r.status===400?'Wrong PIN. Try again.':(j.error_description||j.msg||'Sign-in failed ('+r.status+')'));
  setSession(j)}
async function signOut(msg){lsSet('uvs_cache',null);lsSet('uvs_me',null);
  const s=S.session;S.session=null;S.me=null;lsSet('st_session',null);
  if(s)fetch(SB_URL+'/auth/v1/logout',{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+s.access_token}}).catch(()=>{});
  closeModal();showAuth(msg)}

// ── DATA ─────────────────────────────────────────────────────────────────────
async function loadData(){
  const opt=p=>p.catch(()=>[]);
  const [sar,ws,mf,sr,ev,rm,cs,cw,pr,pl,pp,vd]=await Promise.all([rest('sarees','select=*&order=created_at.desc.nullslast'),rest('workstreams','select=*'),rest('manufacturers','select=*&order=name.asc'),
    opt(rest('sample_rounds','select=*&order=round_no.asc')),opt(rest('design_events','select=*&order=created_at.desc&limit=2000')),opt(rest('reminders','select=*&order=due_date.asc')),
    opt(rest('colour_schemes','select=*&order=created_at.desc')),opt(rest('colourways','select=*')),opt(rest('production_runs','select=*&order=created_at.desc')),opt(rest('production_lines','select=*')),
    opt(rest('staff_members','select=user_id,name,role,is_active')),opt(rest('vendors','select=*&order=name.asc'))]);
  applyData([sar,ws,mf,sr,ev,rm,cs,cw,pr,pl,pp,vd]);
  try{const j=JSON.stringify({uid:S.me&&S.me.user_id,raw:[sar,ws,mf,sr,ev,rm,cs,cw,pr,pl,pp,vd]});if(j.length<3e6)localStorage.setItem('uvs_cache',j)}catch(e){}
}
function applyData([sar,ws,mf,sr,ev,rm,cs,cw,pr,pl,pp,vd]){
  const by={},rb={};(ws||[]).forEach(w=>{(by[w.saree_id]=by[w.saree_id]||{})[w.componenttype]=w});(sr||[]).forEach(r=>(rb[r.saree_id]=rb[r.saree_id]||[]).push(r));
  S.designs=(sar||[]).map(s=>prep({...s,ws:by[s.id]||{},rounds:rb[s.id]||[]}));
  S.vendors=vd||[];S.mfrs=mf||[];S.events=ev||[];S.rems=rm||[];S.schemes=cs||[];S.cways=cw||[];S.runs=pr||[];S.lines=pl||[];
  S.people=Object.fromEntries((pp||[]).map(p=>[p.user_id,p]));
}
function prep(d){d.product=d.product||'Saree';d.stages=(d.stage||'').split(',').map(x=>x.trim()).filter(Boolean);d.stageKey=d.stage||'';d.ws=d.ws||{};d.rounds=d.rounds||[];return d}
const live=()=>S.designs.filter(d=>!d.deleted_at);
let _dm=null,_da=null,_dn=-1;
const D=id=>{if(_da!==S.designs||_dn!==S.designs.length){_dm=new Map(S.designs.map(d=>[d.id,d]));_da=S.designs;_dn=S.designs.length}return _dm.get(id)};
const pgroup=d=>PGROUP[d.product]||'all';
const compsFor=d=>{const g=pgroup(d);return COMPS.filter(c=>!c.g||g==='all'||c.g.includes(g))};
const mainK=d=>{const g=pgroup(d);return g==='suit'?'kurta':g==='blouse'?'blouse':'mainsaree'};
// Vendors are single records; parts, samples and production lines point to them by id (names kept only as a fallback).
const V=id=>id&&S.vendors.find(v=>v.id===id);
const vname=id=>{const v=V(id);return v?v.name:''};
const vidByName=n=>{if(!n)return '';const v=S.vendors.find(x=>x.name.trim().toLowerCase()===String(n).trim().toLowerCase());return v?v.id:''};
const vendorIdOf=(d,k)=>{const w=d.ws[k];return (w&&w.vendor_id)||vidByName((w&&w.manufacturer)||(LEGACY[k]&&d[LEGACY[k]]))};
const vendorOf=(d,k)=>{const w=d.ws[k];return vname(w&&w.vendor_id)||(w&&w.manufacturer)||(LEGACY[k]&&d[LEGACY[k]])||''};
const rvId=r=>r.vendor_id||vidByName(r.vendor);
const rv=r=>vname(r.vendor_id)||r.vendor||'';
const MAKES=[['Weaving','Weaving'],['embroidery','Embroidery'],['printing','Printing'],['border','Border / lace'],['jhalar','Jhalar / latkan'],['blouseembroidery','Blouse embroidery']];
const catsOf=id=>S.mfrs.filter(m=>m.vendor_id===id).map(m=>m.category);
const statusOf=(d,k)=>{const w=d.ws[k];return w?w.status:''};
const isDone=d=>d.stages.includes('Done');
const sch=id=>S.schemes.find(s=>s.id===id);
function overall(st){if(st.includes('Done'))return'done';if(st.includes('Hold'))return'hold';if(st.includes('Production'))return'onvendor';return st.length?'onme':'notstarted'}
const lastActivity=d=>{const e=S.events.find(x=>x.saree_id===d.id);return e?e.created_at:(d.created_at||null)};

// ── SAVING ───────────────────────────────────────────────────────────────────
let pending=0;
async function saving(p){pending++;document.body.classList.add('is-saving');
  try{const r=await p;return r}catch(e){toast('Could not save: '+e.message);throw e}
  finally{pending--;if(!pending)document.body.classList.remove('is-saving')}}
function logEv(d,obj){obj={...obj,is_important:!!obj.star};delete obj.star;const row={saree_id:d.id,event_type:'update',...obj};
  const tmp={...row,id:'tmp'+Math.random(),created_at:new Date().toISOString(),created_by:S.me&&S.me.user_id,is_important:!!obj.is_important};S.events.unshift(tmp);
  return ins('design_events',row).then(r=>{Object.assign(tmp,r[0]);return tmp}).catch(e=>{S.events=S.events.filter(x=>x!==tmp);toast('History not saved: '+e.message);return null})}
async function patchSaree(d,obj){Object.assign(d,obj);
  return saving(patch('sarees','id=eq.'+d.id,obj))}
async function upsertWs(d,k,obj){
  d.ws[k]={saree_id:d.id,componenttype:k,status:'notstarted',iteration_count:1,...(d.ws[k]||{}),...obj};
  const rows=await saving(rest('workstreams','on_conflict=saree_id,componenttype',{method:'POST',body:JSON.stringify({saree_id:d.id,componenttype:k,...obj,updated_at:new Date().toISOString()}),headers:{Prefer:'resolution=merge-duplicates,return=representation'}}));
  const row=Array.isArray(rows)?rows[0]:rows;if(row)d.ws[k]={...d.ws[k],...row};return d.ws[k]}
function setPartDate(d,k,date){const r=lastRound(d,k,'');if(r&&r.status==='withvendor'&&date)updRound(d,r,{due_date:date}).catch(()=>{});return upsertWs(d,k,{next_action_date:date})}
function setSampleDate(d,k,cs,date){const r=lastRound(d,k,cs);if(!r)return Promise.resolve();const p=updRound(d,r,{due_date:date});if(k!=='design'&&date)upsertWs(d,k,{next_action_date:date}).catch(()=>{});return p}
const wsSnap=w=>({status:w.status||'notstarted',next_action_by:w.next_action_by||null,next_action_date:w.next_action_date||null,next_action_note:w.next_action_note||null,completed_date:w.completed_date||null});
// Status change. With me / With vendor and no date gets a follow-up 3 days out. Owner gets Undo.
function setStatus(d,k,st,opts={}){
  const w=d.ws[k]||{},prev=wsSnap(w),o={status:st,next_action_by:st==='onvendor'?'vendor':st==='onme'?'me':null};
  if(st==='done')o.completed_date=todayStr();else if(w.completed_date)o.completed_date=null;
  if((st==='onme'||st==='onvendor')&&!w.started_date)o.started_date=todayStr();
  let auto=false;if((st==='onme'||st==='onvendor')&&!w.next_action_date){o.next_action_date=addDays(3);auto=true}
  const p=upsertWs(d,k,o);
  const lr=lastRound(d,k,'');if(lr&&lr.status==='withvendor'&&(st==='onme'||st==='done'))updRound(d,lr,{status:'received',received_date:todayStr()}).catch(()=>{});
  logEv(d,{event_type:'status',body:`${CL[k]}: ${STATUS[prev.status]||prev.status} → ${STATUS[st]}`});
  if(!opts.quiet)toast(`${CL[k]} → ${STATUS[st]}`+(auto?` · follow up ${fmtD(o.next_action_date)}`:''),()=>upsertWs(d,k,prev).then(rerender).catch(()=>{}));
  return p}
// ── STAGE (worked out from the data) ─────────────────────────────────────────
// Production lines -> Production / Done; base full sample approved or every part done -> Design Approved;
// any sample or part with a vendor -> Sampling. Only Designing / CAD Stage, Hold and Done are set by hand,
// and a design never shows a stage lower than the one set by hand.
const FLOW=STAGES;
function autoStage(d){
  const ls=S.lines.filter(l=>l.saree_id===d.id);
  if(ls.length)return ls.every(l=>l.status==='Delivered')?['Done','All production delivered']:['Production','Production run with '+(vname(ls[0].vendor_id)||ls[0].vendor||'vendor')];
  const base=lastRound(d,'design','');if(base&&base.status==='approved')return['Design Approved','Full sample approved in round '+base.round_no];
  const used=compsFor(d).filter(c=>d.ws[c.k]&&d.ws[c.k].status!=='notstarted');
  if(used.length&&used.every(c=>d.ws[c.k].status==='done'))return['Design Approved','Every part is done'];
  if(d.rounds.length)return['Sampling','Samples are out'];
  if(Object.values(d.ws).some(w=>w.status==='onvendor'||w.status==='onme'))return['Sampling','Parts are with you or a vendor'];
  return[null,''];
}
function stageOf(d){const [a,why]=autoStage(d),m=d.manual_stage&&FLOW.includes(d.manual_stage)?d.manual_stage:null;
  const st=!a?(m||'Designing'):!m||FLOW.indexOf(a)>=FLOW.indexOf(m)?a:m;return{stage:st,why:st===a?why:(m?'Set by hand':''),auto:a}}
let stageReady=false;
function syncStages(){S.designs.forEach(d=>{const {stage,why}=stageOf(d),key=stage+(d.on_hold?',Hold':'');d.why=why;
    if(key!==d.stageKey){const old=d.stageKey;d.stageKey=key;d.stage=key;d.stages=key.split(',');
      if(!d.deleted_at){saving(patch('sarees','id=eq.'+d.id,{stage:key,current_status:overall(d.stages)})).catch(()=>{});
        if(stageReady&&old&&old.split(',')[0]!==stage)logEv(d,{event_type:'status',body:'Stage: '+stage+(why?' ('+why+')':''),is_important:true})}}});
  stageReady=true}
function setManualStage(d,s){patchSaree(d,{manual_stage:s}).catch(()=>{});render()}
function toggleHold(d){patchSaree(d,{on_hold:!d.on_hold}).catch(()=>{});logEv(d,{event_type:'status',body:d.on_hold?'Put on hold':'Resumed',is_important:true});render()}

// photos: long side 1400px, JPEG ~82%
function shrink(file){return new Promise(res=>{
  if(!/^image\/(jpeg|png|webp|heic|heif)/i.test(file.type))return res(file);
  const url=URL.createObjectURL(file),img=new Image();
  img.onload=()=>{const s=Math.min(1,1400/Math.max(img.width,img.height));
    if(s===1&&file.size<600000){URL.revokeObjectURL(url);return res(file)}
    const c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);
    c.toBlob(b=>res(b&&b.size<file.size?new File([b],'photo.jpg',{type:'image/jpeg'}):file),'image/jpeg',.82)};
  img.onerror=()=>{URL.revokeObjectURL(url);res(file)};img.src=url})}
const slug=s=>String(s||'design').replace(/[^a-z0-9]+/gi,'_').slice(0,36);
async function uploadBlob(blob,fn,type){
  await api('/storage/v1/object/design-images/'+encodeURIComponent(fn),{method:'POST',body:blob,headers:{'Content-Type':type,'x-upsert':'true'}});
  return SB_URL+'/storage/v1/object/public/design-images/'+encodeURIComponent(fn)}
async function uploadImage(file,name){file=await shrink(file);
  const ext=((file.name||'').split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg';
  return uploadBlob(file,slug(name)+'_'+Date.now()+'.'+ext,file.type||'image/jpeg')}
const voiceExt=t=>/mp4|aac/.test(t)?'m4a':/ogg/.test(t)?'ogg':'webm';

// ── VOICE NOTES (recorded audio) ─────────────────────────────────────────────
// REC holds the live recorder; target is the state object (update form or sample form) that receives the clip and text.
// While recording, the phone's own speech recognition writes down what is said; afterwards it is translated to English
// (MyMemory, free) and added to the note. The audio is kept too, so nothing is lost if the words come out wrong.
const VLANGS=[['hi-IN','Hindi'],['gu-IN','Gujarati'],['en-IN','English']];
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let REC=null;
const vlang=()=>'hi-IN'; // Hindi recogniser also picks up English words; everything is translated to English
async function toEnglish(text,lang){
  const src=lang.split('-')[0];if(!text||src==='en')return text;
  const parts=text.match(/[\s\S]{1,450}(?=\s|$)/g)||[text],out=[];
  for(const p of parts){const r=await fetch('https://api.mymemory.translated.net/get?q='+encodeURIComponent(p.trim())+'&langpair='+src+'|en');
    const j=await r.json(),t=j&&j.responseData&&j.responseData.translatedText;
    if(String(j.responseStatus)!=='200'||!t||/MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(t))throw new Error(j.responseDetails||'translation limit reached');out.push(t)}
  return out.join(' ')}
async function recToggle(target,redraw,grab){
  grab=grab||(()=>{});
  if(REC){REC.stopping=true;if(REC.rec)try{REC.rec.stop()}catch(e){}if(REC.mr.state==='recording')REC.mr.stop();return}
  if(!navigator.mediaDevices||!window.MediaRecorder||!window.isSecureContext)return toast('Voice notes need Chrome or Safari on the https link');
  try{const st=await navigator.mediaDevices.getUserMedia({audio:true}),mr=new MediaRecorder(st),ch=[],t0=Date.now(),lang=vlang();
    const R=REC={mr,t0,target,lang,finals:[],interim:'',srOk:!!SR,srErr:''};
    Object.assign(target,{transcript:'',english:'',tlang:lang,tstate:''});
    mr.ondataavailable=e=>e.data.size&&ch.push(e.data);
    mr.onstop=()=>{st.getTracks().forEach(x=>x.stop());clearInterval(R.tick);R.stopping=true;if(R.rec)try{R.rec.stop()}catch(e){}
      setTimeout(async()=>{REC=null;const tg=R.target;if(tg.dead)return;grab();
        const type=mr.mimeType||'audio/webm';tg.voice=new Blob(ch,{type});tg.voiceType=type;tg.secs=Math.round((Date.now()-t0)/1000);tg.voiceUrl=URL.createObjectURL(tg.voice);
        const said=(R.finals.join(' ')+' '+R.interim).replace(/\s+/g,' ').trim();tg.transcript=said;
        if(!said){tg.tstate=R.srOk?(R.srErr?'err':'none'):'nosupport';redraw();return}
        tg.tstate='translating';redraw();
        try{const en=await toEnglish(said,R.lang);if(tg.dead)return;grab();tg.english=en;tg.tstate='done';tg.note=(tg.note&&tg.note.trim()?tg.note.trim()+'\n':'')+said;tg.transcript=en&&en.toLowerCase()!==said.toLowerCase()?en:'';tg.tlang='translated'}
        catch(e){if(tg.dead)return;grab();tg.tstate='trfail';tg.transcript='';tg.note=(tg.note&&tg.note.trim()?tg.note.trim()+'\n':'')+said}
        redraw()},450)};
    mr.start();
    if(SR){const startSR=()=>{const r=new SR();r.lang=R.lang;r.continuous=true;r.interimResults=true;R.rec=r;
        r.onresult=e=>{let it='';for(let i=e.resultIndex;i<e.results.length;i++){const x=e.results[i];if(x.isFinal)R.finals.push(x[0].transcript);else it+=x[0].transcript}
          R.interim=it;const el=document.querySelector('.rec-live');if(el)el.textContent=(R.finals.join(' ')+' '+it).trim()||'Listening…'};
        r.onerror=e=>{if(e.error!=='no-speech'&&e.error!=='aborted')R.srErr=e.error};
        r.onend=()=>{if(R.interim){R.finals.push(R.interim);R.interim=''}if(!R.stopping&&!R.srErr&&mr.state==='recording')try{startSR()}catch(e){}};
        try{r.start()}catch(e){R.srErr='start'}};startSR()}
    redraw();
    R.tick=setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);document.querySelectorAll('.rec-t').forEach(e=>e.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0'));if(s>=180&&mr.state==='recording')mr.stop()},300);
  }catch(e){REC=null;toast(e.name==='NotAllowedError'?'Microphone is blocked. Allow it in your browser settings.':'Could not record: '+e.message)}}
function stopRec(){if(REC){REC.target.dead=true;REC.stopping=true;if(REC.rec)try{REC.rec.abort()}catch(e){}if(REC.mr.state==='recording')REC.mr.stop()}}
const TMSG={translating:'Translating to English…',done:'Added to the note in English. Check it and fix any words.',trfail:'Could not translate right now, so the words were added as spoken.',
  none:'No words were picked up. The audio is saved.',err:'This phone stopped writing down the words. The audio is saved.',nosupport:'This browser cannot write down speech. The audio is saved.'};
const voiceBtns=(t,clearAct,recAct)=>{const live=REC&&REC.target===t;
  if(t.voiceUrl)return `<div class="vbox"><div class="row"><audio controls src="${t.voiceUrl}"></audio><button class="sec sm" data-act="${clearAct}">Remove voice</button></div>
    ${t.transcript?`<div class="said"><b>In English:</b> ${esc(t.transcript)}</div>`:''}${t.tstate?`<div class="mut tstate ${t.tstate}">${TMSG[t.tstate]||''}</div>`:''}</div>`;
  return `<div class="vbox"><div class="row"><button class="sec ${live?'rec-on':''}" data-act="${recAct}">${live?'■ Stop <span class="rec-t">0:00</span>':'● Record voice note'}</button></div>
    ${live?`<div class="rec-live">${SR?'Listening…':'Recording (this browser cannot write down speech)'}</div>`:''}</div>`};
