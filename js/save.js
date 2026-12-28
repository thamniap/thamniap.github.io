/* ทำเนียบ · ระบบเซฟ (Save System): checkpoint รายปี localStorage และเซฟบนคลาวด์ผูกบัญชี */


/* ---- เซฟเกม ---- */
const SAVEK='pm_save';
function saveGame(kind,manual){ if(typeof localStorage==='undefined'||!G||!G.name||G.preElection&&G.year<1) return false; try{ const data=JSON.stringify({v:1,t:Date.now(),evIndex,yearTab,kind,G},(k,v)=>v instanceof Set?{__set:[...v]}:typeof v==='function'?undefined:v); localStorage.setItem(SAVEK,data); if(manual) toast(`💾 บันทึกแล้ว · ปีที่ ${G.year}`); return true; }catch(e){ if(manual) toast('💾 บันทึกไม่สำเร็จ พื้นที่เบราว์เซอร์อาจเต็ม'); return false; } }
function saveAt(o){ const g=o.G, n=(g.turnEvents||[]).length, i=o.evIndex||0; if(g.over) return 'ดูบทสรุป'; if(g.oppMode&&g.opp) return g.opp.phase==='review'?'ห้องยุทธศาสตร์ฝ่ายค้าน':g.opp.yHelp?`ลงพื้นที่เรื่องที่ ${g.opp.yHelp+1}`:'ฝ่ายค้าน'; if(o.kind==='term') return 'สรุปสมัย'; if(o.kind==='elec'||g.elecMode) return 'ช่วงเลือกตั้ง'; if(o.kind==='event') return `วาระที่ ${i+1}`; if(o.kind==='next') return i+1<n?`วาระที่ ${i+2}`:'พิจารณาครบแล้ว'; return ''; }
function saveInfo(){ try{ const raw=localStorage.getItem(SAVEK); if(!raw) return null; const o=JSON.parse(raw); if(!o.G||o.G.over&&o.kind!=='next') return null; return {name:o.G.name,year:o.G.year,t:o.t,at:saveAt(o)}; }catch(e){ return null; } }
/* b233: เซฟที่เคยเจอบั๊กทุนเป็น NaN จะเก็บค่าเป็น null · คืนเป็นค่ากลางเพื่อให้เล่นต่อได้ ค่าปกติไม่ถูกแตะ */
function saveRepair(g){ if(!g||!g.s) return g; const bad=v=>typeof v!=='number'||!isFinite(v); for(const k of KEYS) if(bad(g.s[k])) g.s[k]=50; if(bad(g.pc)) g.pc=0; if(bad(g.overreachTotal)) g.overreachTotal=0; /* b241: ชื่อรถไฟฟ้าหัวเมืองในบันทึกเก่าที่มี 2 ชื่อปนกัน */ (g.infra||[]).forEach(x=>{ if(x&&x.type==='city'&&x.cfg&&x.cfg.spec&&/\((?:รถรางไฟฟ้า \(Tram\)|โมโนเรล|รถไฟฟ้าขนาดใหญ่ \(Heavy Rail\))\)/.test(x.name||'')) x.name=infraName('city',x.id,x.cfg.spec)+((x.name.match(/ · [^·]*$/)||[''])[0]); }); return g; }
function loadGame(){ try{ const o=JSON.parse(localStorage.getItem(SAVEK),(k,v)=>v&&typeof v==='object'&&Array.isArray(v.__set)?new Set(v.__set):v); G=o.G; saveRepair(G); evIndex=o.evIndex||0; yearTab=o.yearTab||'sum'; document.querySelectorAll('.overlay').forEach(x=>x.remove());
  if(G.coalDue&&o.t) G.coalDue+=Date.now()-o.t; /* เวลาที่ปิดไว้ไม่นับเป็นเวลาเจรจา */
  const at=saveAt(o); loadGo(o); toast(`▶ กลับมาต่อที่ปีที่ ${G.year}${at?' · '+at:''}`); }catch(e){ console.error(e); toast('โหลดเซฟไม่สำเร็จ'); } }
/* b251: กลับไปยังจุดที่ค้าง · event: วาระที่ยังไม่ตัดสิน · next: ตัดสินแล้ว ไปเรื่องถัดไป (ผลไม่ถูกสุ่มใหม่) · elec: ก่อนคาราวาน · term: สรุปสมัย */
function loadGo(o){ const k=o.kind, E=G.turnEvents||[];
  if(k==='next'){ window.scrollTo(0,0); return resNext(); }
  if(G.oppMode&&G.opp&&!G.elecMode){ const O=G.opp; renderYear(null); const j=(O.aud||[]).findIndex(A=>A.inv); if(O.phase==='review'&&j>=0) return renderOppInv(j); if(O.phase!=='review'&&O.yHelp){ const z=oppNextVisit(); if(z) return renderOppVisit(z); } return; }
  if(k==='event'&&evIndex<E.length) return renderEvent();
  if(k==='elec'&&G.elecMode){ document.documentElement.classList.add('elecmode'); $app.innerHTML=hud()+'<div class="sheet fade elecsheet"><div class="elechead"><h2>ช่วงเลือกตั้ง</h2></div></div>'; return elecOpen(!!G.elecMode.first); }
  if(k==='term') return renderTermReport(Math.floor((G.year-1)/4),{});
  return renderYear(null); }
/* b251: บันทึกทุกวาระ (ก่อนตัดสิน และทันทีหลังเห็นผล) · ขึ้นบัญชีคลาวด์ปีละครั้งเหมือนเดิม */

renderEnd=(function(prev){ return function(){ try{ localStorage.removeItem(SAVEK); }catch(e){} return prev(); }; })(renderEnd);
if(typeof document!=='undefined') document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-save]'); if(b){ e.stopPropagation(); saveGame(evIndex&&G.turnEvents&&document.querySelector('.ch')?'event':'year',true); } },true);
renderStart=(function(prev){ return function(){ const r=prev(); if(typeof document==='undefined') return r; const sb=document.getElementById('startBtn'); if(!sb) return r;
  const S=saveInfo(); if(S) sb.insertAdjacentHTML('afterend',`<p class="sechint savewarn">💾 มีบันทึกค้างอยู่: ${esc(S.name)} ปีที่ ${S.year}${S.at?' '+S.at:''} · ถ้าเริ่มใหม่ บันทึกนี้จะถูกทับ</p>`);
  const f=sb.onclick; if(f) sb.onclick=function(e){ const g0=G; const res=f.call(this,e); if(G&&G!==g0&&G.name){ try{ localStorage.removeItem(SAVEK); }catch(_){} try{ saveGame('year'); }catch(_){} } return res; };
  return r; }; })(renderStart); /* b186: เด้งเฉพาะเมื่อข้อมูลที่บันทึกเปลี่ยนจริง */
function ckToast(where){ try{ const sig=JSON.stringify(G); if(sig===_lastSaveSig) return; _lastSaveSig=sig; }catch(e){} toast(`💾 บันทึกอัตโนมัติ… ปีที่ ${G.year}${where?' · '+where:''}`,{cls:'auto save',ms:2200}); }
renderYear=(function(prev){ return function(d){ const r=prev(d); if(typeof document!=='undefined'&&G&&!G.over&&!G.preElection&&G.ckY!==G.year){ G.ckY=G.year; if(saveGame('year')){ ckToast(''); cloudPush(); } } return r; }; })(renderYear);
/* ---- 245) เซฟบนคลาวด์ผูกบัญชี Claude: เล่นต่อข้ามเบราว์เซอร์/อุปกรณ์ ---- */
let _cloud=null, _cloudTried=false;
async function cloudDb(){ if(_cloudTried) return _cloud; _cloudTried=true; try{ if(typeof window==='undefined'||!window.claude||!window.claude.use) return null; const db=await window.claude.use('db'), user=await window.claude.use('user'); if(!db||!user) return null; const id=await user.id(); if(!id) return null; _cloud={db,col:db.collection('data/users/'+id)}; }catch(e){ _cloud=null; } return _cloud; }
const CLOUD_CHUNK=180000;
async function cloudPush(){ try{ const C=await cloudDb(); if(!C) return; const raw=localStorage.getItem(SAVEK); if(!raw) return; const n=Math.ceil(raw.length/CLOUD_CHUNK);
  for(let i=0;i<n;i++) await C.col.doc('save_'+i).set({s:raw.slice(i*CLOUD_CHUNK,(i+1)*CLOUD_CHUNK)});
  await C.col.doc('save').set({n,t:Date.now(),name:G.name,year:G.year,len:raw.length}); G._cloudOk=true; toast(`☁️ ซิงก์ข้อมูลขึ้นบัญชีแล้ว ใช้ต่อจากเบราว์เซอร์อื่นได้`); }catch(e){ } }
async function cloudPull(){ const C=await cloudDb(); if(!C) return null; const m=await C.col.doc('save').get(); const meta=m&&(m.data?m.data():m); if(!meta||!meta.n) return null; let raw='';
  for(let i=0;i<meta.n;i++){ const d=await C.col.doc('save_'+i).get(); const v=d&&(d.data?d.data():d); raw+=(v&&v.s)||''; } if(raw.length!==meta.len) return null; return {meta,raw}; }
async function cloudMeta(){ try{ const C=await cloudDb(); if(!C) return null; const m=await C.col.doc('save').get(); const meta=m&&(m.data?m.data():m); return meta&&meta.n?meta:null; }catch(e){ return null; } }
renderStart=(function(prev){ return function(){ const r=prev(); if(typeof document==='undefined') return r; const sb=document.getElementById('startBtn'); if(!sb) return r;
  sb.insertAdjacentHTML('beforebegin','<div id="cloudBox" class="cloudbox"><small>☁️ กำลังตรวจเซฟบนบัญชี Claude…</small></div>');
  const box=document.getElementById('cloudBox'); const tm=setTimeout(()=>{ if(box&&box.isConnected&&!box.dataset.ok) box.innerHTML='<small>💾 บันทึกอัตโนมัติทุกวาระ ไว้ในเบราว์เซอร์นี้</small>'; },10500);
  cloudMeta().then(meta=>{ clearTimeout(tm); if(!box.isConnected) return; box.dataset.ok=1; const L=saveInfo();
    if(!meta){ box.innerHTML=_cloud?'<small>☁️ เชื่อมบัญชีแล้ว · เซฟต้นปีจะซิงก์ขึ้นคลาวด์อัตโนมัติ</small>':'<small>💾 บันทึกอัตโนมัติทุกวาระ ไว้ในเบราว์เซอร์นี้</small>'; return; }
    const newer=!L||meta.t>(L.t||0)+1000; box.innerHTML=`<button class="u-w100 btn ghost" id="cloudBtn">☁️ ดำเนินการต่อจากคลาวด์: ${esc(meta.name)} · ปีที่ ${meta.year}<br><small>เซฟเมื่อ ${new Date(meta.t).toLocaleString('th-TH')}${newer?' · ใหม่กว่าเซฟในเครื่องนี้':''}</small></button>`;
    document.getElementById('cloudBtn').onclick=async()=>{ const b=document.getElementById('cloudBtn'); b.disabled=true; b.textContent='☁️ กำลังโหลด…'; try{ const R=await cloudPull(); if(!R) throw 0; localStorage.setItem(SAVEK,R.raw); loadGame(); }catch(e){ toast('โหลดเซฟจากคลาวด์ไม่สำเร็จ ลองใหม่อีกครั้ง'); b.disabled=false; b.textContent='☁️ ลองโหลดอีกครั้ง'; } }; }).catch(()=>{});
  return r; }; })(renderStart);

/* ---- b249 · ย้ายบันทึกด้วยรหัส: ใช้ข้ามเว็บ ข้ามเครื่อง และเข้าแอปบนหน้าจอโฮมที่มองไม่เห็นบันทึกของ Safari ---- */
const MOVEHD='TNP1.';
function moveKeys(){ const o={}; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(/^pm_/.test(k)) o[k]=localStorage.getItem(k); } return o; }
async function movePipe(bytes,S){ const st=new Blob([bytes]).stream().pipeThrough(S); return new Uint8Array(await new Response(st).arrayBuffer()); }
async function movePack(){ const u=await movePipe(new TextEncoder().encode(JSON.stringify({v:1,t:Date.now(),k:moveKeys()})),new CompressionStream('gzip')); let s=''; for(let i=0;i<u.length;i+=8192) s+=String.fromCharCode(...u.subarray(i,i+8192)); return MOVEHD+btoa(s); }
async function moveRead(code){ const c=String(code||'').replace(/\s+/g,''); if(!c.startsWith(MOVEHD)) throw new Error('head'); const b=atob(c.slice(MOVEHD.length)), u=Uint8Array.from(b,x=>x.charCodeAt(0)), o=JSON.parse(new TextDecoder().decode(await movePipe(u,new DecompressionStream('gzip')))); if(!o||o.v!==1||!o.k) throw new Error('shape');
  const k={}; for(const n in o.k) if(/^pm_/.test(n)&&typeof o.k[n]==='string') k[n]=o.k[n]; let sv=null; if(k[SAVEK]){ const g=JSON.parse(k[SAVEK]).G; if(!g||!g.s||typeof g.year!=='number') throw new Error('save'); sv={name:String(g.name||''),year:g.year}; } if(!Object.keys(k).length) throw new Error('empty'); return {k,sv,t:o.t}; }
/* เขียนทับให้ครบทั้งชุดหรือไม่เขียนเลย พื้นที่เต็มกลางทางต้องได้ของเดิมคืน */
function moveApply(R){ const old=moveKeys(); try{ Object.keys(old).forEach(k=>localStorage.removeItem(k)); for(const k in R.k) localStorage.setItem(k,R.k[k]); return true; }catch(e){ Object.keys(R.k).forEach(k=>localStorage.removeItem(k)); for(const k in old) localStorage.setItem(k,old[k]); return false; } }
function saveMoveModal(){ const o=document.createElement('div'), S=saveInfo(); o.className='overlay movov'; o.innerHTML=`<div class="sheet modal"><div class="memo-head"><div><small>ใช้ข้ามเครื่อง หรือย้ายเข้าแอปบนหน้าจอโฮม</small><h2>📲 ย้ายบันทึก</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
  <h3>ส่งบันทึกจากเครื่องนี้</h3><p class="sechint">${S?`บันทึกปัจจุบัน: ${esc(S.name)} ปีที่ ${S.year} รวมความสำเร็จและการตั้งค่า`:'ยังไม่มีรัฐบาลที่ค้างอยู่ รหัสจะมีเฉพาะความสำเร็จและการตั้งค่า'}</p>
  <button class="u-w100 btn cta" id="mvcopy" disabled>กำลังเตรียมรหัส…</button><textarea id="mvout" class="mvbox" readonly hidden aria-label="รหัสบันทึก"></textarea>
  <h3 class="u-mt10">รับบันทึกจากเครื่องอื่น</h3><textarea id="mvin" class="mvbox" placeholder="วางรหัสที่คัดลอกมา" aria-label="วางรหัสบันทึก" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea><p class="sechint" id="mvmsg" role="status"></p>
  <button class="u-w100 btn ghost" id="mvgo" disabled>ใช้บันทึกนี้</button></div>`;
  document.body.appendChild(o); const $=i=>o.querySelector('#'+i), cp=$('mvcopy'), out=$('mvout'), inp=$('mvin'), msg=$('mvmsg'), go=$('mvgo'); o.querySelector('[data-close]').onclick=()=>o.remove(); let code='', R=null, n=0;
  movePack().then(c=>{ code=c; cp.disabled=false; cp.textContent='คัดลอกรหัสบันทึก'; }).catch(()=>{ cp.textContent='เบราว์เซอร์นี้สร้างรหัสไม่ได้ ลองอัปเดตระบบก่อน'; });
  cp.onclick=async()=>{ let ok=false; try{ await navigator.clipboard.writeText(code); ok=true; }catch(e){} out.value=code; out.hidden=ok; if(!ok){ out.focus(); out.select(); try{ ok=document.execCommand('copy'); }catch(e){} } cp.textContent=ok?'✅ คัดลอกแล้ว เปิดอีกเครื่องแล้ววางได้เลย':'แตะค้างที่กล่องด้านล่าง แล้วเลือกคัดลอก'; };
  inp.oninput=async()=>{ const m=++n; R=null; go.disabled=true; if(!inp.value.trim()){ msg.textContent=''; return; } let x=null; try{ x=await moveRead(inp.value); }catch(e){} if(m!==n) return; if(!x){ msg.textContent='⚠️ รหัสไม่ครบหรือไม่ถูกต้อง คัดลอกใหม่ทั้งชุดแล้ววางอีกครั้ง'; return; }
    R=x; msg.textContent=`${x.sv?`พบบันทึก: ${x.sv.name} ปีที่ ${x.sv.year}`:'พบความสำเร็จและการตั้งค่า ไม่มีรัฐบาลที่ค้างอยู่'} · จะแทนที่ข้อมูลเดิมในเครื่องนี้ทั้งหมด${S?` รวมถึง ${S.name} ปีที่ ${S.year}`:''}`; go.disabled=false; };
  go.onclick=()=>{ if(!R) return; if(!moveApply(R)){ msg.textContent='⚠️ พื้นที่ในเครื่องไม่พอ บันทึกเดิมยังอยู่ครบ'; return; } o.remove(); renderStart(); toast('📲 รับบันทึกเรียบร้อย'); }; return o; }

/* ---- b251 · จุดบันทึกระหว่างปี: อยู่ชั้นนอกสุด บันทึกหลังทุกระบบทำงานกับหน้านั้นเสร็จ ---- */
let _svPage='';
function saveMark(kind){ if(typeof document==='undefined'||!G||!G.name||!G.s) return; _svPage=kind; saveGame(kind); }
renderEvent=(function(prev){ return function(...a){ const y=G&&G.year, r=prev(...a); if(G&&!G.over&&G.year===y&&!G.oppMode&&(G.turnEvents||[])[evIndex]&&!document.getElementById('nx')) saveMark('event'); return r; }; })(renderEvent);
renderResult=(function(prev){ return function(...a){ const r=prev(...a); saveMark('next'); return r; }; })(renderResult);
renderCampaignResult=(function(prev){ return function(...a){ const r=prev(...a); saveMark('next'); return r; }; })(renderCampaignResult);
renderYear=(function(prev){ return function(...a){ const r=prev(...a); if(typeof document!=='undefined'&&G&&!G.over&&!G.preElection&&!G.elecMode&&document.getElementById('ytabs')) saveMark('year'); return r; }; })(renderYear);
renderTermReport=(function(prev){ return function(...a){ const r=prev(...a); if(G&&!G.over&&typeof document!=='undefined'&&document.getElementById('nx')) saveMark('term'); return r; }; })(renderTermReport);
/* สลับไปแอปอื่นตอนอยู่หน้าปี: เก็บสิ่งที่เพิ่งทำด้วย (หน้าอื่นมีจุดบันทึกของตัวเอง ไม่บันทึกกลางทาง) */
if(typeof document!=='undefined') document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='hidden'&&_svPage==='year'&&G&&!G.over&&!G.elecMode&&document.getElementById('ytabs')&&!document.querySelector('.overlay')) saveGame('year'); });
