/* ทำเนียบ · เครื่องยนต์เกม (Game Engine): กติกา การคำนวณ เลือกตั้ง งบ สภา รัฐประหาร เงื่อนไขจบเกม */

function errGet(){ try{ return JSON.parse(localStorage.getItem(ERRLOG_KEY)||'[]')||[]; }catch(e){ return []; } }
function errPut(L){ try{ localStorage.setItem(ERRLOG_KEY,JSON.stringify(L.slice(-30))); }catch(e){} }
function errCtx(){ const c={}; try{ c.y=(typeof G!=='undefined'&&G)?G.year:0; }catch(e){} try{ const ev=G.turnEvents&&G.turnEvents[evIndex]; if(ev) c.ev=String(ev.id||ev.title||'').slice(0,60); }catch(e){} try{ const sh=document.querySelector('#app > .sheet'); if(sh) c.scr=String(sh.className).split(' ').filter(x=>x&&x!=='sheet'&&x!=='fade').slice(0,2).join('.'); const ov=[...document.querySelectorAll('.overlay')].pop(); if(ov) c.ov=String(ov.className).replace('overlay','').trim().split(' ')[0]||''; }catch(e){} try{ c.tab=yearTab; }catch(e){} return c; }
function errStack(s){ return String(s||'').split('\n').slice(0,4).map(x=>x.trim().replace(/https?:\/\/\S*?\/([\w.-]+\.(?:js|html))(\?[^:\s)]*)?/g,'$1').slice(0,160)).filter(Boolean).join(' ‹ '); }
function errRec(kind,msg,stack){ try{ msg=String(msg||'').slice(0,220); if(!msg||/ResizeObserver loop|^Script error\.?$/.test(msg)) return;
  const st=errStack(stack), L=errGet(), sig=msg+'|'+st, ex=L.find(x=>x.m+'|'+x.s===sig);
  if(ex){ ex.n=(ex.n||1)+1; ex.t=Date.now(); } else L.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),t:Date.now(),b:ERR_BUILD,k:kind,m:msg,s:st,w:typeof innerWidth==='number'?innerWidth:0,...errCtx()});
  errPut(L); if(!ex) errFlush(); }catch(e){} }
async function errFlush(){ if(!_errDb||_errBusy||!_errUid) return; _errBusy=true; try{ const L=errGet(), fresh=L.filter(r=>!r.sent); if(fresh.length&&_errSent<8){ const ref=_errDb.doc('errlog/'+_errUid); let rows=[]; try{ const sn=await ref.get(); if(sn.exists&&sn.data()&&Array.isArray(sn.data().rows)) rows=sn.data().rows.slice(); }catch(e){}
  fresh.slice(0,8-_errSent).forEach(r=>{ const {sent,...row}=r; rows.push(row); r.sent=1; _errSent++; }); await ref.set({rows:rows.slice(-20),at:Date.now()}); errPut(L); } }catch(e){} _errBusy=false; }

function polls(){
  const sh={gov:0,old:0,con:0,popu:0,mil:0};
  REGIONS.forEach(R=>{ const r=regionShares(R.id,0); for(const k in r) sh[k]+=r[k]*R.seats/500; });
  return sh;
}
function seatsFrom(sh){
  const ids=['gov',...OPP], seats={}; let sum=0;
  const raw=ids.map(id=>({id, v:500*sh[id]/100}));
  raw.forEach(r=>{ seats[r.id]=Math.floor(r.v); sum+=seats[r.id]; });
  raw.sort((a,b)=>(b.v%1)-(a.v%1)).slice(0,500-sum).forEach(r=>seats[r.id]++);
  return seats;
}
function partyReact(ch){
  const apply = o => { for(const id in o){ if(!G.pty[id]) continue; const d=o[id];
    if(d.h) G.pty[id].h = clamp(G.pty[id].h + d.h); if(d.m) G.pty[id].m = Math.max(-12, Math.min(15, G.pty[id].m + d.m)); } };
  if(TAGREACT[ch.k]) apply(TAGREACT[ch.k]);
  if(ch.pty) apply(ch.pty);
}
function insertAfter(ev, nev){ const i=G.turnEvents.indexOf(ev); G.turnEvents.splice(i<0?G.turnEvents.length:i+1, 0, nev); }

function coalitionEvent(first){
  const gov=G.seats.gov, need=251;
  const cands = OPP.filter(id=>G.pty[id].h<80&&!((G.coalBan||{})[id]));
  const combos=[];
  cands.forEach(a=>{ if(gov+G.seats[a]>=need) combos.push([a]); });
  cands.forEach((a,i)=>cands.slice(i+1).forEach(b=>{ if(gov+G.seats[a]>=need||gov+G.seats[b]>=need) return; if(gov+G.seats[a]+G.seats[b]>=need) combos.push([a,b]); }));
  if(combos.length<3) cands.forEach((a,i)=>cands.slice(i+1).forEach((b,j)=>cands.slice(i+j+2).forEach(c=>{ const s2=gov+G.seats[a]+G.seats[b]; if(s2>=need||gov+G.seats[a]+G.seats[c]>=need||gov+G.seats[b]+G.seats[c]>=need) return; if(s2+G.seats[c]>=need) combos.push([a,b,c]); })));
  combos.sort((x,y)=>x.length-y.length || (G.seats[y[0]]-G.seats[x[0]]));
  const opts = combos.slice(0,4).map(cb=>{
    const fx={}; cb.forEach(id=>{ for(const k in DEMAND[id].fx) fx[k]=(fx[k]||0)+DEMAND[id].fx[k]; });
    const k = cb.includes('old')?'grey':cb.includes('mil')?'mil':cb.includes('con')?'royal':'populist';
    const seats = gov+cb.reduce((a,id)=>a+G.seats[id],0);
    return {t:`จับมือ ${cb.map(id=>PT[id].icon+' '+PT[id].name).join(' + ')} (${seats} เสียง) · เงื่อนไข: ${cb.map(id=>DEMAND[id].t).join(' / ')}`,k,pc:4*cb.length,coal:cb,fx,
      h:`รัฐบาลผสม ${seats} เสียงจัดตั้งสำเร็จ`,r:`${cb.map(id=>PT[id].name).join(' และ ')} เข้าร่วมรัฐบาล แต่พรรคร่วมจะคอยต่อรองตลอดสมัย ถ้าทำสิ่งที่พวกเขาเกลียดบ่อยๆ อาจถอนตัว`};
  });
  opts.push({t:`ซื้อตัว ส.ส. งูเห่าจากทุกพรรคให้พอ ${need} เสียง`,k:'grey',pc:0,cobra:true,fx:{cor:14,cash:-5,law:-6},h:'งูเห่าเลื้อยเต็มสภา!',r:'ได้เสียงข้างมากแบบเปราะบาง ทุกพรรคเกลียดท่านมากขึ้น',pty:{old:{h:6},con:{h:6},popu:{h:6},mil:{h:6}}});
  opts.push({t:`ตั้งรัฐบาลเสียงข้างน้อย (${gov} เสียง)`,k:'law',pc:0,coal:[],fx:{stab:-15},h:'รัฐบาลเสียงข้างน้อย!',r:'ทุกร่างกฎหมายต้องลุ้น และฝ่ายค้านพร้อมยื่นไม่ไว้วางใจทุกเมื่อ'});
  return {id:'coal'+G.year+Math.random(),cat:'จัดตั้งรัฐบาล',yr:first?'หลังเลือกตั้ง':'การเมืองในสภา',title:first?'จัดตั้งรัฐบาลผสม':'ต่อรองตั้งรัฐบาลผสม',
    d:`พรรคของท่านได้ ${gov} จาก 500 ที่นั่ง ยังไม่ถึง ${need} เสียงที่ต้องใช้ ต้องดึงพรรคอื่นมาร่วมรัฐบาล (พรรคที่โกรธท่านเกิน 80 จะไม่ยอมคุย)`,c:opts,system:true,coalUI:1};
}
function ncMaterial(){
  const seen=new Set(), out=[];
  OPP.filter(id=>!G.coalition.includes(id)).forEach(id=>attackable(id,99).forEach(l=>{ if(!seen.has(l.i)){ seen.add(l.i); out.push(l); } }));
  return out.sort((a,b)=>b.sev-a.sev||b.year-a.year);
}
function noconfEvent(){
  const cs=coalSeats(), mat=ncMaterial().slice(0,3);
  const list = mat.map(l=>`• ปี ${l.year} "${l.ev}": ${l.ch} → ${harmText(l.hs)}`).join('<br>');
  return {id:'nc'+G.year,cat:'ศึกในสภา',yr:'อภิปรายไม่ไว้วางใจ',title:'ฝ่ายค้านยื่นอภิปรายไม่ไว้วางใจ',system:true,noatk:true,html:true,
    d:`ฝ่ายค้านเปิดแฟ้มนโยบายของท่านที่ใช้โจมตี:<br>${list}<br>ตอนนี้ฝ่ายรัฐบาลมี ${cs} เสียงจาก 500 ${G.coalition.length?'แต่พรรคร่วมที่ไม่พอใจอาจแตกแถว ':''}ยิ่งนโยบายในแฟ้มสร้างความเดือดร้อนรุนแรง ยิ่งเสียคะแนนโหวต ถ้าแพ้มติ ท่านจะพ้นจากตำแหน่งทันที`,c:[
    {t:'ชี้แจงด้วยข้อมูลและผลงานอย่างตรงไปตรงมา (ยิ่งรัฐบาลโปร่งใสและรักษาสัญญา ยิ่งได้ผล)',k:'law',pc:10,nc:'speech',fx:{},h:'',r:''},
    {t:'แจกกล้วย ซื้อเสียง ส.ส. ฝ่ายค้าน',k:'grey',pc:0,nc:'buy',fx:{cor:10,cash:-3},h:'',r:''},
    {t:'ปรับ ครม. ยกเก้าอี้รัฐมนตรีเพิ่มให้พรรคร่วม',k:'tech',pc:6,nc:'deal',fx:{cor:2},h:'',r:''},
    {t:'ยุบสภาหนีการลงมติ',k:'law',pc:4,nc:'dissolve',fx:{stab:-4,law:1},h:'ยุบสภาก่อนลงมติ!',r:'ประเทศเข้าสู่การเลือกตั้งใหม่ทันที'}]};
}
function leaveEvent(id){
  return {id:'leave'+id+G.year,noatk:true,cat:'วิกฤตพรรคร่วม',yr:'การเมืองในสภา',title:`${PT[id].name} ขู่ถอนตัวจากรัฐบาล`,system:true,
    d:`${PT[id].icon} ${PT[id].name} (${G.seats[id]} ที่นั่ง) ไม่พอใจรัฐบาลอย่างหนัก ถ้าถอนตัว รัฐบาลจะเหลือ ${coalSeats()-G.seats[id]} เสียง`,c:[
    {t:'ยอมให้ถอนตัว',k:'law',pc:0,leave:id,fx:{stab:-8},h:`${PT[id].name} ถอนตัว!`,r:'รัฐบาลเสียงลดลง ฝ่ายค้านเริ่มนับเสียงอภิปรายไม่ไว้วางใจ'},
    {t:'ง้อด้วยกระทรวงเกรดเอและงบประมาณ',k:'deal',pc:0,fx:{cor:8,cash:-3},pty:{[id]:{h:-30}},h:'ง้อสำเร็จ พรรคร่วมได้กระทรวงใหม่',r:'อยู่ต่อได้ แต่ราคาแพงขึ้นทุกครั้ง'},
    {t:'ยุบสภา ให้ประชาชนตัดสินใหม่',k:'law',pc:6,snap:true,fx:{stab:-3},h:'ยุบสภา!',r:'การเลือกตั้งใหม่จะเกิดขึ้นทันที'}]};
}
function grpReact(ch){
  const ap=o=>{ for(const id in o) if(G.grp[id]!==undefined) G.grp[id]=clamp(G.grp[id]+o[id]); };
  if(TAGGRP[ch.k]&&!ch.noKgrp) ap(TAGGRP[ch.k]); if(ch.grp) ap(ch.grp);
}
/* b209: ฐานเสียงรายภาคแสดงผลเป็นระดับ 0–100 ทั้งรัฐบาลและฝ่ายค้าน (ค่าภายใน G.rp ยังเป็น −30…+30 เหมือนเดิม: 0 = 50)
   rpL = แปลงค่าดิบเป็น 0–100 · rp100 = ระดับของภาค · rpD = แปลงขนาดการเปลี่ยนแปลงให้อยู่ในหน่วยเดียวกัน (×100/60) */
function rpL(v){ return ((+v||0)+30)/60*100; }
function rp100(id){ return Math.round(rpL((G.rp||{})[id])); }
function rpD(n){ const v=+n||0; return Math.round(v*5/3); }

function applyRegion(reg){
  if(!reg) return {};
  const before={...G.rp};
  for(const r in reg){
    const v=reg[r]; G.rp[r]=Math.max(-30,Math.min(30,G.rp[r]+v));
    if(v>0){ G.focus[r]=(G.focus[r]||0)+1;
      const pen = Math.min(4, v*0.2 + 0.5*(G.focus[r]-1));
      REGIONS.forEach(o=>{ if(!(o.id in reg)) G.rp[o.id]=Math.max(-30,G.rp[o.id]-pen); }); }
  }
  return before;
}
function regionShares(r, bonus){
  const sh={};
  sh.gov = Math.max(3, Math.min(85, 9 + G.s.pop*0.4 + (G.s.stab-50)*0.05 + G.rp[r]*0.7 + (bonus||0)));
  const w={}; let tw=0;
  OPP.forEach(id=>{ w[id]=Math.max(1, (PT[id].base + G.pty[id].m) * REGSTR[id][r]); tw+=w[id]; });
  OPP.forEach(id=>{ sh[id]=(100-sh.gov)*w[id]/tw; });
  return sh;
}
function allocate(sh,total){
  const ids=['gov',...OPP], seats={}; let sum=0;
  const raw=ids.map(id=>({id, v:total*sh[id]/100}));
  raw.forEach(x=>{ seats[x.id]=Math.floor(x.v); sum+=seats[x.id]; });
  raw.sort((a,b)=>(b.v%1)-(a.v%1)).slice(0,total-sum).forEach(x=>seats[x.id]++);
  return seats;
}
function liveEvent(){ const e=pick(LIVE)(); e.id='live'+G.year+'_'+Math.floor(Math.random()*1e6); e.live=true; return markLegis(e); }
function computeHarm(before, after, gb, ga, reg, k){
  const h=[];
  const add=(key,amt)=>{ const H=HARM[key]; if(amt>=H.th) h.push({key, amt, w:amt/H.th}); };
  if(gb&&ga) ['farm','labor','env','youth','biz'].forEach(g=>add(g, (ga[g]||0)-(gb[g]||0)));
  add('cor', after.cor-before.cor);
  ['law','pop','cash','mil','intl','stab'].forEach(k2=>add(k2, before[k2]-after[k2]));
  if(reg) for(const r in reg) if(reg[r]<0) add('reg_'+r, -reg[r]);
  if(k==='gamble'||k==='traffic') h.push({key:'moral',amt:1,w:1.5});
  return h;
}

/* b234 · นโยบายหาเสียงที่ผ่านสภาหรือทำสำเร็จแล้ว ฝ่ายค้านและสื่อหยิบมาโจมตีว่า "รัฐบาลไม่ได้ทำ" ไม่ได้อีก (บันทึกเก่าในประวัติยังอยู่) */
function promLogDone(l){ if(!l) return false; const okP=id=>(G.everDone||[]).includes(id)||(G.promises||[]).some(p=>p.id===id&&p.done)||!!(G.promBillOk||{})[id];
  /* b235 · นโยบายที่ผลักดันสำเร็จแล้ว (รวมสำเร็จในปีเดียวกัน) ออกจากแฟ้มฝ่ายค้านทันที: ทั้งร่างที่เคยตกและร่างที่ผ่าน · ยกเว้นผ่านด้วยดีลสีเทา ซึ่งยังเป็นข้อหาทุจริตได้ */
  if(l.billOf) return l.k!=='grey'&&okP(l.billOf); if(l.k==='promise'){ const P=PROMISES.find(x=>x.n===l.ch); return !!P&&okP(P.id); } if(l.k!=='broken') return false; const m=String(l.ch||'').match(/^(?:ผิดสัญญา|ยังไม่ทำตามสัญญา):\s*(.+)$/); if(!m) return false; const n=m[1].trim(), P=PROMISES.find(x=>x.n===n); return !!P&&okP(P.id); }
function attackable(pid, years){
  const cares=CARES[pid];
  const out=[];
  G.log.forEach((l,i)=>{
    if(l.noatk || !l.harm || promLogDone(l) || l.year<G.year-years || G.attacked.has(i+':'+pid)) return;
    const hs=l.harm.filter(x=>cares.includes(x.key)); if(!hs.length) return;
    out.push({...l, i, hs, sev:hs.reduce((a,x)=>a+x.w,0)});
  });
  return out.sort((a,b)=>b.sev-a.sev || b.year-a.year);
}
/* b212 · Batch01-T9: ตัวเลือก "รับปากผ่านร่าง" ในวาระฝ่ายค้านเปิดศึก ผูกกับนโยบายที่ถูกโจมตีจริงเท่านั้น (จาก log ที่ถูกโจมตี) ไม่เดาร่างแรกในแฟ้ม */
function atkVowPromise(e,pend){ const L=e&&e.atkLog!=null?(G.log||[])[e.atkLog]:null;
  return (pend||[]).find(p=>{ const P=PRD[p.id]; if(!P) return false; if(L) return L.billOf===p.id||(P.links||[]).some(x=>String(x).split(':')[0]===L.evId)||String(L.ch||'').includes(P.n)||String(L.ev||'').includes(P.n); return String((e&&e.d)||'').includes(P.n); })||null; }
function attackEvent(pid){
  const it=attackable(pid,3)[0]; if(!it) return null;
  G.attacked.add(it.i+':'+pid);
  const P=PT[pid], sev=it.sev>=2.5;
  return {id:'atk'+pid+G.year+it.i,atkLog:it.i,cat:`ฝ่ายค้าน: ${P.type}`,yr:`ย้อนนโยบายปีที่ ${it.year}`,noatk:true,system:true,
   title:`${P.icon} ${P.name} เปิดศึกนโยบายของท่าน`,
   d:`จากเรื่อง "${it.ev}" ที่ท่านเลือก "${it.ch}" (ปีที่ ${it.year}) ซึ่งทำให้${harmText(it.hs)} ${P.name}${ANGLE[pid]}${sev?' ประเด็นนี้มีน้ำหนักมากเพราะผลกระทบรุนแรง':''}`,c:[
   {t:'ยืนยันนโยบาย ชี้แจงด้วยข้อมูลและผลลัพธ์จริง',k:'law',pc:8,p:sev?.35:.65,fx:{stab:3},pty:{[pid]:{h:-5}},h:'รัฐบาลชี้แจงจนฝ่ายค้านหมดประเด็น',r:'ข้อมูลชัดเจน ประชาชนส่วนใหญ่เข้าใจ',ff:{pop:-5,stab:-4},fpty:{[pid]:{h:5,m:2}},fh:'ชี้แจงไม่ขึ้น! ฝ่ายค้านได้แต้ม',fr:'โพลของพรรคฝ่ายค้านพุ่ง'},
   {t:'ยอมรับผลกระทบ เยียวยาผู้ที่เดือดร้อน',k:'tech',pc:4,fx:{cash:-4,pop:2},pty:{[pid]:{h:-15}},h:'รัฐบาลเยียวยาผู้ได้รับผลกระทบ',r:'ศึกสงบลง ผู้เดือดร้อนได้รับการดูแล'},
   DEALOPT[pid],
   {t:'ตอบโต้ด้วยการฟ้องคดีและไอโอ',k:'force',pc:4,fx:{law:-5},pty:{[pid]:{h:10}},h:'สงครามคดีความกับฝ่ายค้าน',r:'บรรยากาศการเมืองร้อนระอุ'}]};
}
function seededRng(seed){ let x=seed%2147483647; if(x<=0) x+=2147483646; return ()=>((x=x*16807%2147483647)-1)/2147483646; }
function electionSeats(bonus, deterministic){
  const rng = deterministic ? seededRng(G.year*7919+31) : Math.random;
  const ids=['gov',...OPP];
  const vote=Object.fromEntries(ids.map(k=>[k,0])), dist=Object.fromEntries(ids.map(k=>[k,0])), byReg={};
  REGIONS.forEach(R=>{
    const sh=regionShares(R.id,bonus), w={};
    ids.forEach(k=>{ vote[k]+=sh[k]*R.seats; });
    const rw=Object.fromEntries(ids.map(k=>[k,0]));
    for(let i=0;i<R.seats;i++){
      let best=null, bv=-1;
      ids.forEach(k=>{ const v=sh[k]*LOCAL[k]*(0.6+rng()*0.8); if(v>bv){bv=v;best=k;} });
      rw[best]++; dist[best]++;
    }
    byReg[R.id]=rw;
  });
  // บัญชีรายชื่อ 100 ที่นั่ง: คะแนนรวมทั้งประเทศ ÷ 100 = คะแนนต่อ 1 ที่นั่ง แล้วจัดสรรด้วยเศษเหลือมากที่สุด
  const tv=ids.reduce((a,k)=>a+vote[k],0), quota=tv/100, list={}; let used=0;
  const rem=ids.map(k=>{ list[k]=Math.floor(vote[k]/quota); used+=list[k]; return {k, r:vote[k]/quota-list[k]}; });
  rem.sort((a,b)=>b.r-a.r).slice(0,100-used).forEach(x=>list[x.k]++);
  const tot=Object.fromEntries(ids.map(k=>[k,dist[k]+list[k]]));
  const pct=Object.fromEntries(ids.map(k=>[k,vote[k]/tv*100]));
  return {tot, byReg, dist, list, pct};
}
function legTxt(L){ return Object.entries(L||{}).map(([k,v])=>`${k==='birth'?'👶':STATS[k].i}${v>0?'+':''}${v}`).join(' '); }
function promiseTrigger(key){
  const done=[];
  (G.promises||[]).filter(p=>!p.done && PRD[p.id].links.includes(key)).forEach(p=>{ fulfillPromise(p.id,true); done.push(PRD[p.id]); });
  if(done.length) G.flash=`✅ ทำตามสัญญาหาเสียงแล้ว: ${done.map(P=>P.icon+' '+P.n).join(', ')} · ได้ผลถาวรทุกปี`;
  return done;
}
function runLegacy(){
  const out={};
  (G.legacy||[]).forEach(id=>{ const L=PLEG[id]||(PRD[id]&&PRD[id].leg); if(!L) return; for(const k in L){ if(k==='birth'){ G.soc.birth=Math.min(100,G.soc.birth+L[k]); continue; } G.s[k]=clamp(G.s[k]+L[k]); out[k]=(out[k]||0)+L[k]; } });
  if(G.s.cor<5) G.s.cor=5;
  return out;
}
function minFx(c,post){ const o={}; const F=POSTFX[post]||{}; for(const k in F) o[k]=Math.round(F[k]*(c.sk-3)*10)/10; if(c.sc>=.25) o.cor=(o.cor||0)+.8; return o; }
function cabFxTotal(){ const t={}; POSTS.forEach(P=>{ const c=G.cab[P.id]; if(!c) return; const o=minFx(c,P.id); for(const k in o) t[k]=(t[k]||0)+o[k]; }); return t; }
function facDemandEvent(){
  const low=FACS.filter(f=>G.fac[f.id]<45); if(!low.length) return null;
  const f=pick(low), posts=POSTS.filter(P=>G.cab[P.id]&&G.cab[P.id].from!==f.id).sort((a,b)=>G.cab[a.id].sk-G.cab[b.id].sk);
  const P=posts[0]||POSTS[0], cur=G.cab[P.id], cand=mkCand(f.id); cand.sk=Math.max(1,Math.min(cand.sk,3));
  return {id:'facd'+f.id+G.year,cat:'การเมืองในพรรค',yr:`${f.i} ${f.n} (ความพอใจ ${Math.round(G.fac[f.id])})`,raw:true,system:true,noatk:true,
   title:`${f.n}ทวงเก้าอี้ ${P.n} ขู่ไม่ยกมือให้กฎหมายของรัฐบาล`,
   d:`แกนนำมุ้งยื่นชื่อ ${cand.name} (ฝีมือ ${'★'.repeat(cand.sk)}${'☆'.repeat(5-cand.sk)}) มาแทน ${cur.name} (ฝีมือ ${'★'.repeat(cur.sk)}${'☆'.repeat(5-cur.sk)}) ถ้ามุ้งนี้ความพอใจต่ำกว่า 35 ส.ส.ครึ่งมุ้งจะโหวตสวน ทำให้กฎหมายผ่านยากและเสี่ยงแพ้มติไม่ไว้วางใจ`,c:[
   {t:`ให้เก้าอี้ ${P.n} ตามที่ขอ (${cur.name} ${'★'.repeat(cur.sk)}${'☆'.repeat(5-cur.sk)} ออก · ${cand.name} ${'★'.repeat(cand.sk)}${'☆'.repeat(5-cand.sk)} เข้า)`,k:'deal',pc:2,fx:{},facSwap:{post:P.id,cand},fac:{[f.id]:22},h:`${cand.name} นั่ง ${P.n}`,r:`มุ้งพอใจ แต่ฝีมือรัฐมนตรีใหม่จะส่งผลต่องานกระทรวงทุกปี`},
   {t:`ให้ตำแหน่งรองนายกฯ และประธานกรรมาธิการแทน (${cur.name} ${'★'.repeat(cur.sk)}${'☆'.repeat(5-cur.sk)} อยู่ต่อ)`,k:'deal',pc:4,fx:{cor:2},fac:{[f.id]:12},h:'แจกตำแหน่งปลอบใจ',r:'มุ้งพอใจบางส่วน แต่ภาพการแบ่งเค้กชัดขึ้น'},
   {t:`ปฏิเสธ รัฐมนตรีต้องมาจากความสามารถ (${cur.name} ${'★'.repeat(cur.sk)}${'☆'.repeat(5-cur.sk)} อยู่ต่อ)`,k:'law',pc:0,fx:{stab:-2},fac:{[f.id]:-10},h:'นายกฯ ไม่ยอมให้มุ้งต่อรอง',r:'ภาพนายกฯ ดูเด็ดขาด แต่มุ้งนี้เริ่มคุยกับฝ่ายค้าน'}]};
}
/* ===================== การคลังระยะยาว ===================== */
function agingCost(){ return Math.round(0.22*G.year*10)/10; }
function legacyCash(){ return (G.legacy||[]).reduce((a,id)=>a+((PLEG[id]||{}).cash||0),0); }
function fiscalNet(){
  const s=G.s, tf=taxFlow();
  return Math.round((tf.net + (s.eco-50)/10 + 0.5 - G.missions.length - G.projects.length - 0.4*(G.provs||[]).length - agingCost() + legacyCash() + yearBonus('cash'))*10)/10;
}
function fiscalYearsLeft(){ const n=fiscalNet(); if(n>=0) return null; let c=G.s.cash, y=0, a=0; while(c>0 && y<20){ y++; c+= n - 0.22*y; } return y; }

function campaignEvent(first){
  return {id:'camp'+G.year+(first?'f':''),cat:'หาเสียงเลือกตั้ง',yr:first?'ก่อนเข้าทำเนียบ':'ก่อนการเลือกตั้ง',title:'ประกาศนโยบายหาเสียง',campaign:true,system:true,noatk:true,c:[]};
}
function campaignBonus(sel){
  const t = G.trust/60;
  return sel.length*1.2*t;
}
function makePromises(sel){
  const t=G.trust/60;
  sel.forEach(id=>{ const P=PRD[id]; if(!P||(G.promises||[]).some(p=>p.id===id)) return; /* b213: ไม่มีสัญญาซ้ำที่ยังเปิดอยู่ */
    const im=ideoPromiseMult(id)*genderMult(id); const reg={}; for(const r in P.camp) reg[r]=Math.round(P.camp[r]*t*im); applyRegion(reg); if(ideoPromiseMult(id)<1 && G.ideo!=='prag') G.trust=Math.max(0,G.trust-3);
    if(P.grp) grpReact({grp:P.grp}); if(P.pty) partyReact({pty:P.pty}); if(P.senM&&G.sen) G.sen.mood=Math.max(-40,G.sen.mood+P.senM); if(P.trustHit) G.trust=Math.max(0,G.trust-P.trustHit); if(P.coup) G.coupHeat=(G.coupHeat||0)+P.coup; if(P.rj) bumpRegion(P.rj);
    G.promises.push({id, made:G.year, done:false, warned:false});
    if(id==='notax') G.taxUpTerm=false;
  });
  G.campBonus = campaignBonus(sel);
  G.log.push({year:G.year, ev:'นโยบายหาเสียง', ch:sel.map(id=>PRD[id].n).join(', ')||'ไม่ให้สัญญาใด', k:'campaign', ok:true, noatk:true});
}
function fulfillPromise(id, viaChoice){
  const pr=G.promises.find(p=>p.id===id && !p.done); if(!pr) return null;
  const P=PRD[id], before={...G.s};
  if(!viaChoice){
    const pcost=Math.round(P.cost.pc*seatMult());
    if(G.pc<pcost) return null;
    G.pc-=pcost;
    if(Math.random()>passChance()){ G.s.stab=clamp(G.s.stab-3); G.flash=`🏛️ สภาตีตกร่าง "${P.n}" เพราะเสียงรัฐบาลไม่พอ ทุนการเมืองที่ใช้ไปสูญเปล่า ลองใหม่ได้ปีหน้า หรือหาเสียงในสภาเพิ่ม`; G.promTry=G.promTry||{}; G.promTry[id]=G.year; return null; }
    G.s.cash=clamp(G.s.cash-P.cost.cash);
    for(const k in P.fx) G.s[k]=clamp(G.s[k]+P.fx[k]);
  }
  if(P.fgrp) grpReact({grp:P.fgrp}); if(P.fpty) partyReact({pty:P.fpty});
  const reg={}; for(const r in P.camp) reg[r]=Math.ceil(P.camp[r]/2); applyRegion(reg);
  pr.done=true; G.trust=clamp(G.trust+5); ach(`ทำตามสัญญาหาเสียง: ${P.n}`);
  (G.legacy=G.legacy||[]).includes(id)||G.legacy.push(id); (G.everDone=G.everDone||[]).includes(id)||G.everDone.push(id);
  G.log.push({year:G.year, ev:'ทำตามสัญญาหาเสียง', ch:P.n, k:'promise', ok:true, noatk:!!viaChoice, harm: viaChoice?[]:computeHarm(before, G.s, null, null, null, 'promise')});
  return {before, after:{...G.s}};
}
/* b213: สถานะสัญญาหาเสียง: promised → submitted (ยื่นร่าง/ลองผลักดันแล้ว) → completed (ทำสำเร็จ) · ปิดสมัยแล้วไม่ทำ = abandoned · หาเสียงไว้ตอนเป็นฝ่ายค้าน = opp */
function promStatus(p){ if(!p) return 'promised'; if(p.done) return 'completed'; if((G.promBill||{})[p.id]>=p.made||(G.promTry||{})[p.id]>=p.made) return 'submitted'; return 'promised'; }
const PROMST={promised:'ประกาศแล้ว ยังไม่เริ่ม',submitted:'ยื่นร่าง/ผลักดันแล้ว ยังไม่สำเร็จ',completed:'ทำสำเร็จแล้ว',abandoned:'ไม่ได้ทำจนจบสมัย (ผิดสัญญา)',opp:'ยังไม่ได้ทำ เพราะเป็นฝ่ายค้าน (ไม่นับผิดสัญญา)'};
function checkPromiseLinks(ev, ch){
  const idx = ev.c ? ev.c.indexOf(ch) : -1, key = ev.id+':'+idx, key2 = String(ev.id).replace(/_\d+$/,'')+':'+idx;
  const done=[];
  G.promises.filter(p=>!p.done).forEach(p=>{ if(PRD[p.id].links.includes(key)||PRD[p.id].links.includes(key2)){ fulfillPromise(p.id,true); done.push(PRD[p.id]); } });
  return done;
}
function promiseReview(){
  // เรียกตอนเลือกตั้ง: ตรวจสัญญาของสมัยที่ผ่านมา
  /* b213: สัญญาที่ให้ไว้ตอนแพ้เลือกตั้ง/เป็นฝ่ายค้าน ไม่มีอำนาจรัฐจะทำ จึงไม่นับว่าทำสำเร็จ (รวม notax อัตโนมัติ) และไม่นับผิดสัญญา · บันทึกสถานะไว้ในประวัติ */
  if(G.oppElec){ const L=(G.promises||[]).filter(p=>!p.done); (G.promHist=G.promHist||[]).push(...(G.promises||[]).map(p=>({id:p.id,made:p.made,end:G.year,st:p.done?'completed':'opp'}))); G.promOpp=L.map(p=>p.id); G.promises=[]; return {kept:[],broken:[],bonus:0,opp:L}; }
  const kept=[], broken=[];
  G.promises.forEach(p=>{ if(PRD[p.id].auto && p.id==='notax'){ p.done=!G.taxUpTerm; if(p.done){ (G.legacy=G.legacy||[]).includes('notax')||G.legacy.push('notax'); (G.everDone=G.everDone||[]).push('notax'); } } if(p.done) kept.push(p); else broken.push(p); });
  broken.forEach(p=>{ const P=PRD[p.id];
    G.s.pop=clamp(G.s.pop-4); G.trust=clamp(G.trust-12);
    const reg={}; for(const r in P.camp) reg[r]=-Math.round(P.camp[r]*1.2); applyRegion(reg);
    if(P.grp) grpReact({grp:Object.fromEntries(Object.entries(P.grp).map(([k,v])=>[k,-v*1.5]))});
    G.log.push({year:G.year, ev:'สัญญาหาเสียงปี '+p.made, ch:'ผิดสัญญา: '+P.n, k:'broken', ok:false, harm:[{key:'broken',amt:1,w:2}]}); ach(`ผิดสัญญาหาเสียง: ${P.n}`, false);
  });
  kept.forEach(()=>{ G.trust=clamp(G.trust+4); }); G.kept+=kept.length; G.broken+=broken.length;
  (G.promHist=G.promHist||[]).push(...kept.map(p=>({id:p.id,made:p.made,end:G.year,st:'completed'})),...broken.map(p=>({id:p.id,made:p.made,end:G.year,st:'abandoned'})));
  G.promises=[];
  return {kept, broken, bonus: kept.length*1.5 - broken.length*1.5};
}


function campaignConfirm(ev, sel){
  const before={...G.s}, rb={...G.rp};
  const rev = G.promises.length || G.year>1 ? promiseReview() : {kept:[],broken:[],bonus:0};
  makePromises(sel); G.revBonus = rev.bonus;
  G.used.add(ev.id);
  return {rev, sel, before, after:{...G.s}, rBefore:rb, rAfter:{...G.rp}};
}
function setFest(id, lv){
  const old=G.festSel[id]||0; if(old===lv) return;
  const oc=FLV[old].cost, nc=FLV[lv].cost;
  if(G.pc + oc.pc < nc.pc) return;
  G.pc=pcClamp(G.pc + oc.pc - nc.pc); G.s.cash = clamp(G.s.cash + oc.cash - nc.cash);
  G.festSel[id]=lv; if(lv===2) promiseTrigger('fest:2'); checkCollapse();
}
function festSlump(){ return G.s.eco<50?Math.min(1.8,1+(50-G.s.eco)/30):1; }
function runFestivals(){
  const out=[]; const slump=festSlump();
  FESTS.forEach(F=>{
    const lv=G.festSel[F.id]||0; if(!lv) return;
    const L=FLV[lv]; let m=L.m;
    const streak=(G.festHist[F.id]||0); if(streak>=2) m*=0.75;             // จัดใหญ่ทุกปี ความตื่นเต้นลดลง
    if(G.s.stab<30) m*=0.6;                                                 // บ้านเมืองไม่สงบ คนไม่กล้าเที่ยว
    const before={...G.s};
    for(const k in F.gain) G.s[k]=clamp(G.s[k]+F.gain[k]*m*(k==='eco'?slump:1.5)); if(slump>1) G.s.cash=clamp(G.s.cash+Math.round(L.m*(slump-1)*2));
    const reg={}; for(const r in F.reg) reg[r]=Math.round(F.reg[r]*L.m); applyRegion(reg);
    let inc=null;
    if(F.risk && Math.random() < F.risk.p*(lv===2?1.5:1)*(G.s.stab<40?1.5:1)){
      inc=F.risk.t; for(const k in F.risk.fx) G.s[k]=clamp(G.s[k]+F.risk.fx[k]); if(F.risk.grp) grpReact({grp:F.risk.grp});
    }
    G.festHist[F.id]=streak+1;
    out.push({F, lv, inc, before, after:{...G.s}, tired:streak>=2, slump:slump>1?slump:0});
  });
  FESTS.forEach(F=>{ if(!G.festSel[F.id]) G.festHist[F.id]=0; });
  try{ const g=G.festGo; if(g&&g.y===G.year){ const fid=festPFid(FESTP[g.i]); if(fid&&G.festSel[fid]) g.merged=fid; } }catch(e){}
  G.festSel={};
  return out;
}
function gigSites(n,nonBkk){ const ids=Object.keys(SITES).filter(id=>!nonBkk||SITES[id].r!=='bkk'); return shuffle(ids).slice(0,n); }
function gigReq(g,id){ const need=g.size>=3?70:g.size===2?55:40, rd=siteReady(id), pf=Math.max(.05,Math.min(.75,(need-rd)/60+.08)); return `ความพร้อม ${rd} / งานนี้ต้องการ ${need} ${rd>=need?'✅':'⚠️'} · โอกาสพลาด ${Math.round(pf*100)}%`; }
function royalEvent(){
  const R=pick(ROYALACT), tight=G.s.cash<30, b=R.base;
  const full={cash:-b,...R.full}; if(tight){ full.pop=(full.pop||0)-4; }
  const mid={cash:-Math.ceil(b/2)}; for(const k in R.full) mid[k]=Math.round(R.full[k]/2);
  const e={id:'royal'+G.year+'_'+Math.floor(Math.random()*1e6),cat:'ราชสำนัก',yr:'สถานการณ์ · กิจกรรมและงบประมาณ',title:`${R.icon} ${R.title}`,system:true,
   d:R.d+(tight?' ขณะนี้เงินคลังตึงตัว การใช้งบสูงอาจถูกมองว่าไม่เหมาะกับช่วงเศรษฐกิจฝืดเคือง':''),c:[
   {t:'อุดหนุนเต็มที่ตามที่เสนอ จัดอย่างสมพระเกียรติ',k:'royal',pc:2,fx:full,reg:R.reg,grp:R.grp,pty:{con:{h:-6,m:-.5},mil:{h:-3},old:{h:-2}},h:'จัดงานอย่างยิ่งใหญ่สมพระเกียรติ',r:tight?'งานงดงาม แต่มีเสียงวิจารณ์เรื่องงบในช่วงเศรษฐกิจฝืดเคือง':'งานงดงาม ฝ่ายอนุรักษ์นิยมชื่นชมรัฐบาล'},
   {t:'อุดหนุนตามสมควร พร้อมเปิดเผยรายละเอียดงบ',k:'tech',pc:4,fx:mid,pty:{con:{h:-1}},h:'จัดงานสมพระเกียรติ งบประมาณโปร่งใส',r:'ผ่านไปอย่างเรียบร้อย ไม่มีข้อครหา'},
   {t:'ไม่อุดหนุนเพิ่มจากงบปกติ ให้หน่วยงานบริหารงบเดิม',k:'law',pc:8,fx:{stab:-3,pop:-1},grp:(R.cut&&R.cut.grp)||{},pty:{con:{h:8,m:1},mil:{h:5},old:{h:3}},h:'รัฐบาลไม่เพิ่มงบให้',r:'ประหยัดงบได้ แต่ฝ่ายอนุรักษ์นิยมและพรรคทหารไม่พอใจรัฐบาลอย่างมาก'}]};
  return markLegis(e);
}

/* ===================== ผลงานเด่นสำหรับทำเนียบนายก ===================== */
function ach(t, good){ G.ach.push({year:G.year, t, good:good!==false}); }
function milRoyEvent(){
  return {id:'milroy'+G.year,cat:'ดุลอำนาจ',yr:'กองทัพกับสถาบัน',title:'กองทัพประกาศตนเป็นผู้พิทักษ์สถาบัน',system:true,
   d:`ผู้บัญชาการเหล่าทัพออกแถลงการณ์ร่วมว่ากองทัพพร้อมปกป้องสถาบันจากผู้ไม่หวังดีทุกรูปแบบ นักวิชาการเตือนว่าในประวัติศาสตร์ไทย การอ้างสถาบันเคยถูกใช้เป็นเหตุผลในการรัฐประหารหลายครั้ง (ความใกล้ชิดตอนนี้ ${Math.round(G.milRoy)}/100)`,c:[
   {t:'สนับสนุนบทบาทนี้ของกองทัพเต็มที่',k:'royal',pc:2,fx:{mil:5,stab:2},pty:{con:{h:-5},mil:{h:-6}},mr:8,h:'รัฐบาลหนุนกองทัพปกป้องสถาบัน',r:'ความสัมพันธ์กับกองทัพราบรื่น แต่ดุลอำนาจเอียงไปทางกองทัพมากขึ้น'},
   {t:'ยืนยันหลักกองทัพอยู่ใต้รัฐบาลพลเรือน ปรับย้ายนายทหารที่เล่นการเมือง',k:'law',pc:14,fx:{mil:-6,law:4,stab:-2},pty:{mil:{h:12},con:{h:4}},mr:-14,h:'ปรับย้ายนายทหารการเมืองครั้งใหญ่',r:'ดุลอำนาจกลับมาที่รัฐบาลพลเรือน แต่ความตึงเครียดกับกองทัพพุ่ง'},
   {t:'ตั้งสภากลาโหมร่วมพลเรือน–ทหาร กำหนดบทบาทให้ชัด',k:'tech',pc:7,fx:{law:2},pty:{mil:{h:3}},mr:-6,h:'สภากลาโหมพลเรือน–ทหาร',r:'ค่อยๆ ลดความใกล้ชิดลงอย่างนุ่มนวล'}]};
}
function budgetCost(){ return allMinis().reduce((a,m)=>a+BLV[G.bud[m.id]||0].cash,0); }
function runBudget(){
  const before={...G.s}; const s=G.s;
  s.cash = clamp(s.cash + budgetCost());
  allMinis().forEach(m=>{
    const lv=G.bud[m.id]||0;
    if(m.soc && lv) for(const k in m.soc) G.soc[k]=Math.max(0,Math.min(100,G.soc[k]+m.soc[k]*lv));
    G.dev[m.id] = Math.max(0,Math.min(100, G.dev[m.id] + lv*4*bureauMult() + (50-G.dev[m.id])*0.06));
    const L=(G.dev[m.id]-50)/20;
    for(const k in m.now) s[k]=clamp(s[k]+m.now[k]*lv);
    for(const k in m.long) s[k]=clamp(s[k]+m.long[k]*L);
    if(m.cor && lv>0) s.cor=clamp(s.cor+m.cor*lv);
    if(m.pcg) G.pc=pcClamp(G.pc+m.pcg*lv);
    if(m.grp && lv) grpReact({grp:Object.fromEntries(Object.entries(m.grp).map(([k,v])=>[k,v*lv]))});
    if(m.pty && lv) partyReact({pty:Object.fromEntries(Object.entries(m.pty).map(([id,o])=>[id,{h:o.h*lv}]))});
    if(m.reg && lv>0){ for(const r in m.reg) G.rp[r]=Math.max(-30,Math.min(30,G.rp[r]+m.reg[r]*lv)); }
    if(m.mr) G.milRoy=Math.max(0,Math.min(100,G.milRoy+m.mr*lv));
  });
  allMinis().forEach(m=>{ if((G.bud[m.id]||0)>=1) promiseTrigger('bud:'+m.id); });
  return {before, after:{...G.s}, cost:budgetCost()};
}
function treatyEvent(){
  const pool=TREATIES.filter(t=>!G.treaty[t.id]); if(!pool.length) return null;
  const T=pick(pool); const al=(T.al&&T.al[G.align])||{};
  const yfx={...T.yes}; for(const k in al) yfx[k]=(yfx[k]||0)+al[k];
  const half=Object.fromEntries(Object.entries(T.yes).map(([k,v])=>[k,Math.round(v/3)]));
  return markLegis({raw:true,id:'trt_'+T.id,cat:'สนธิสัญญา',yr:'สถานการณ์ · การตัดสินใจระหว่างประเทศ',title:`📑 ${T.n}`,trt:T.id,
   d:T.d,c:[
   {t:'ลงนามและให้สัตยาบัน ผูกพันเต็มรูปแบบ',k:'law',pc:12,fx:yfx,grp:T.ygrp,pty:T.ypty,reg:T.yreg,mr:T.ymr,tr:'ratify',h:'ไทยให้สัตยาบันแล้ว',r:'ได้รับการยอมรับในเวทีโลก พร้อมพันธะที่ต้องปฏิบัติจริง'},
   {t:'ลงนาม แต่ยังไม่ให้สัตยาบัน (ศึกษาเพิ่มเติม)',k:'tech',pc:4,fx:half,tr:'sign',h:'ไทยลงนาม แต่ยังไม่ให้สัตยาบัน',r:'ได้ภาพลักษณ์บางส่วนโดยยังไม่ต้องผูกพัน'},
   {t:'ไม่ลงนาม',k:'nation',pc:0,fx:T.no,grp:T.ngrp,tr:'no',h:'ไทยปฏิเสธการเข้าร่วม',r:'ไม่มีพันธะเพิ่ม แต่บางประเทศตั้งคำถาม'}]});
}
function heritageEvent(){
  const pool=HERIT.filter(h=>!G.herDone.includes(h.n)); if(!pool.length) return null;
  const H=pick(pool), R=RG[H.r];
  return {id:'her'+G.year+'_'+Math.floor(Math.random()*1e6),cat:'มรดกโลก',yr:`สถานการณ์ · เอาใจ${R.n}`,title:`🏆 ผลักดัน "${H.n}" เป็น${H.t}`,her:H,system:true,
   d:`คนใน${R.n}รวมตัวเรียกร้องให้รัฐผลักดัน "${H.n}" ขึ้นทะเบียนเป็น${H.t} โอกาสสำเร็จขึ้นกับงบกระทรวงการท่องเที่ยวและกีฬา งบกระทรวงวัฒนธรรม และภาพลักษณ์ของประเทศ (ตอนนี้ประมาณ ${Math.round(herChance(2)*100)}% ถ้าทุ่มงบเต็มที่)`,c:[
   {t:'ทุ่มงบจัดทำเอกสาร ล็อบบี้ และพัฒนาพื้นที่เต็มที่',k:'tech',pc:6,hp:2,fx:{cash:-5},rj:{[H.r]:3},h:'',r:''},
   {t:'ผลักดันตามขั้นตอนปกติ',k:'tech',pc:3,hp:1,fx:{cash:-2},rj:{[H.r]:1},h:'',r:''},
   {t:'ยังไม่ผลักดันตอนนี้',k:'tech',pc:0,hp:0,fx:{},rj:{[H.r]:-3},h:`ยังไม่ผลักดัน "${H.n}"`,r:`คนใน${R.n}ผิดหวัง`}]};
}
function herChance(hp){
  const lv=(G.bud.tour||0)+(G.bud.cul||0), dv=((G.dev.tour||50)+(G.dev.cul||50))/2;
  return Math.max(.05,Math.min(.92, (hp===2?.35:.18) + lv*.07 + (dv-50)/200 + (G.s.img-50)/150));
}
function alignEvent(first){
  const opts = Object.entries(ALIGN).filter(([k])=>first||k!==G.align).map(([k,A])=>({t:`${A.i} ${A.n}`,k:k==='neutral'?'tech':'foreign',pc:first?0:10,fx:first?{}:{intl:-3,stab:-1},align:k,
    h:`รัฐบาลประกาศจุดยืน: ${A.n}`,r:`จุดแข็ง: ${A.s} · จุดอ่อน: ${A.w}`}));
  return {id:'align'+G.year+(first?'f':''),cat:'จุดยืนต่างประเทศ',yr:first?'นโยบายต่างประเทศของรัฐบาลใหม่':'โอกาสเปลี่ยนจุดยืน',title:first?'รัฐบาลของท่านจะยืนข้างใคร':'ทบทวนจุดยืนระหว่างประเทศ',system:true,
   d:first?'จุดยืนนี้จะเป็นจุดแข็งและจุดอ่อนด้านการลงทุนและการค้าตลอดสมัย และจะเปลี่ยนได้ก็ต่อเมื่อโลกผันผวนจนเปิดโอกาส':'สถานการณ์โลกเปลี่ยน ท่านมีโอกาสเปลี่ยนจุดยืน แต่การเปลี่ยนข้างจะทำให้ความเชื่อมั่นสะดุดชั่วคราว',c:first?opts:[{t:`คงจุดยืนเดิม (${ALIGN[G.align].n})`,k:'tech',pc:0,fx:{},h:'รัฐบาลยืนยันจุดยืนเดิม',r:'ความต่อเนื่องคือจุดแข็ง'},...opts]};
}
function worldEvent(){
  const W=pick(WORLD), f=W.fx[G.align]||{};
  for(const k in f) G.s[k]=clamp(G.s[k]+f[k]);
  const e=alignEvent(false);
  e.id='world'+G.year; e.cat='โลกผันผวน'; e.title=`🌐 ${W.t}`;
  e.d=`${W.d} ผลกระทบต่อไทยภายใต้จุดยืน "${ALIGN[G.align].n}": ${Object.entries(f).map(([k,v])=>`${STATS[k].n} ${v>0?'+':''}${v}`).join(', ')||'ไม่มาก'} · ${e.d}`;
  return e;
}
function voices(){
  const s=G.s, g=G.grp, rp=G.rp, v=[], T=G.tags||{};
  const force=(T.force||0), grey=(T.grey||0)+(T.gamble||0)+(T.traffic||0), milT=(T.mil||0), broken=G.broken||0;
  // tier: 2 ดีมาก 1 ดี 0 กลาง -1 แย่ -2 เละ
  const tier=(x,a,b,w)=>x>=a?1:x<=w?-2:x<=b?-1:0;
  const say=(icon,who,score,[good,mid,bad,worst])=>{ const t=tier(...score); v.push({icon,who,t:t===1?good:t===0?mid:t===-1?bad:worst,neg:t<0}); };
  say('🌾','ชาวนาอีสาน',[rp.isan-(g.farm-40)/5-broken*2,5,-6,-14],[
   '"สมัยนี้ราคาข้าวพอไหว รัฐไม่ลืมคนอีสาน"','"ก็พออยู่ได้ แต่หนี้ ธ.ก.ส. ยังท่วมหัว"',
   '"หาเสียงมาแล้วก็หายไป อีสานถูกทิ้งเหมือนเดิม"',
   broken?`"สัญญาไว้ ${broken} ข้อ ทำไม่ได้สักข้อ มาขอคะแนนอีสานทีไรพูดเพราะทุกที พอได้เก้าอี้ก็ลืมทางกลับบ้านเรา คราวหน้าอย่ามาให้เห็นหน้า"`:'"ลูกหลานต้องไปขายแรงในกรุงหมด หมู่บ้านเหลือแต่คนแก่กับหนี้ รัฐบาลนี้เห็นอีสานเป็นแค่ฐานเสียง ไม่ใช่คน"'] );
  say('🌆','มนุษย์เงินเดือนกรุงเทพฯ',[(s.eco-50)+rp.bkk-(g.env-50)/3,10,-8,-20],[
   '"เศรษฐกิจดี เงินเดือนขึ้น รถติดน้อยลง"','"เหนื่อยเหมือนเดิม แต่ยังมีงานทำ"',
   '"ค่าครองชีพแพง ฝุ่นก็หนัก ทำงานแทบตายเก็บเงินไม่ได้"',
   '"สูดฝุ่นทุกเช้า จ่ายภาษีทุกเดือน แลกกับรถติดสามชั่วโมงและประกันสังคมที่ไม่รู้จะเหลือถึงตอนแก่ไหม ภาษีเราไปอยู่ไหนหมด ถามจริง"'] );
  say('🏭','นักธุรกิจและนักลงทุน',[(s.eco-50)-(s.cor-45)-(g.biz-40)/3,8,-10,-25],[
   '"ไทยกลับมาน่าลงทุนอีกครั้ง"','"ทำธุรกิจได้ แต่ต้องรู้จักคนให้ถูก"',
   '"กฎเยอะ คอร์รัปชันแพง ย้ายฐานไปเวียดนามดีกว่า"',
   s.cor>=65?`"ใบอนุญาตทุกใบมีราคา ทุกขั้นตอนมีซองขาว รัฐบาลนี้ไม่ได้บริหารประเทศ แต่เปิดแผงขายประเทศ ปิดโรงงานย้ายไปเวียดนามแล้ว ไม่คิดจะกลับมา"`:'"เศรษฐกิจพังขนาดนี้ยังกล้าออกมาพูดว่าดีขึ้น ผมเลิกจ้างคนไปสามร้อยคน ใครจะรับผิดชอบชีวิตพวกเขา"'] );
  say('🎓','คนรุ่นใหม่และนักศึกษา',[(s.law-50)-(g.youth-40)/2-force*3,8,-8,-22],[
   '"ประเทศนี้ยังมีอนาคต เสรีภาพดีขึ้นจริง"','"ดีขึ้นบ้าง แต่ยังไม่พอ"',
   '"อยากย้ายประเทศ ที่นี่ไม่มีที่ยืนให้คนรุ่นเรา"',
   force>=2?`"เพื่อนเราโดนรถฉีดน้ำ โดนคดี โดนตามถึงบ้าน รัฐบาลนี้กลัวคนเห็นต่างมากกว่ากลัวประเทศพัง ประวัติศาสตร์จะจำชื่อท่านไว้ข้างคนที่เคยสั่งยิงประชาชน"`:'"พวกคุณเป็นไดโนเสาร์ที่ไม่ยอมสูญพันธุ์ ขังอนาคตของคนทั้งรุ่นไว้กับความกลัวของตัวเอง เราจะนับถอยหลังวันที่ท่านลงจากเก้าอี้"'] );
  say('🛕','ฝ่ายอนุรักษ์นิยม',[50-G.pty.con.h+(s.stab-50)/2,15,-15,-35],[
   '"บ้านเมืองสงบ ขนบธรรมเนียมได้รับการดูแล"','"ยังพอรับได้ ตราบใดที่ไม่แตะสิ่งสำคัญ"',
   '"รัฐบาลนี้ไม่เคารพสิ่งที่คนไทยยึดถือ"',
   '"ปล่อยให้พวกชังชาติเหยียบย่ำทุกสิ่งที่บรรพบุรุษสร้างมา นี่ไม่ใช่รัฐบาลของคนไทย แต่เป็นรัฐบาลที่พาชาติไปสู่ความวิบัติ"'] );
  say('🎖️','นายทหาร',[s.mil-G.pty.mil.h/2,25,-5,-20],[
   '"ความมั่นคงแข็งแรง กองทัพได้รับเกียรติ"','"รอดูท่าทีรัฐบาลต่อไป"',
   '"นักการเมืองพาชาติไปสู่ความวุ่นวาย"',
   '"บ้านเมืองระส่ำขนาดนี้ ถ้ารัฐบาลพลเรือนคุมไม่อยู่ ก็อย่ามาโทษถ้าวันหนึ่งรถถังต้องออกมาทำหน้าที่แทน"'] );
  say('👷','แรงงานโรงงาน',[50-g.labor+(s.pop-50)/2,15,-10,-25],[
   '"ค่าแรงขึ้นจริง มีสวัสดิการดีขึ้น"','"ทำโอทีต่อไป ไม่รู้จะทำอะไรได้"',
   '"ค่าแรงไม่พอกิน โรงงานปิดแล้วไม่มีใครช่วย"',
   '"นายกฯ กินข้าวมื้อละหลายพัน คนงานอย่างเรากินมาม่าครึ่งซองแบ่งลูก โรงงานปิดหนีไปข้ามคืน เงินชดเชยสักบาทยังไม่ได้ รัฐบาลอยู่ข้างนายทุนมาตลอด"'] );
  say('🌴','ชาวใต้',[rp.south,5,-6,-14],[
   '"ใต้ได้รับการดูแลมากกว่าที่เคย"','"ก็เหมือนทุกรัฐบาล"',
   '"รัฐบาลนี้ไม่เคยลงมาดูใต้จริงจัง"',
   '"ยางกิโลละไม่กี่สิบบาท ระเบิดยังดังในชายแดนใต้ นายกฯ ลงมาถ่ายรูปครั้งเดียวแล้วบินกลับ ใต้ไม่ใช่ประเทศไทยในสายตารัฐบาลนี้หรือ"'] );
  say('📰','นักข่าวและสื่อมวลชน',[(s.law-50)-(grey*2)-(G.press!==undefined?(50-G.press)/3:0),8,-8,-22],[
   '"รัฐบาลตอบคำถามสื่อตรงไปตรงมา ตรวจสอบได้"','"เข้าถึงข้อมูลได้บ้าง แต่ยังมีเรื่องที่ปิดไว้"',
   '"นายกฯ หนีคำถาม ตอบไม่ตรง และชอบโทษสื่อ"',
   grey>=3?`"ทุกครั้งที่ขุดข่าวทุจริต เราได้หมายศาลกลับมาแทนคำตอบ รัฐบาลนี้ไม่ได้กลัวความผิด แต่กลัวคนรู้ว่าผิด"`:'"แถลงข่าวทีไรเหมือนดูละครหลังข่าว พูดเยอะ ทำน้อย ตอบไม่ตรงคำถามสักข้อ"'] );
  say('👵','ผู้สูงอายุ',[(s.pop-50)+(s.cash-50)/3+(G.soc?0:0),8,-8,-20],[
   '"เบี้ยยังชีพพอใช้ หมอดูแลดี อยู่อย่างไม่ต้องกังวล"','"ก็อยู่ไปวันๆ เบี้ยยังชีพพอซื้อข้าว"',
   '"ยาแพง เบี้ยยังชีพไม่พอ ลูกหลานก็ไม่มีเงินส่งมาให้"',
   '"ทำงานมาทั้งชีวิต เสียภาษีมาตลอด แก่มาต้องเก็บขวดขาย ถ้ารัฐบาลนี้ยังอยู่ ไม่รู้จะมีชีวิตอยู่ถึงวันได้เห็นบ้านเมืองดีขึ้นไหม"'] );
  say('🌏','สื่อต่างชาติ',[(s.intl-50)+(s.img-50)/2+(s.law-50)/2,15,-10,-30],[
   '"ไทยคือดาวรุ่งของอาเซียน"','"ไทยยังเป็นประเทศที่น่าสนใจแต่คาดเดายาก"',
   '"ไทยกำลังถอยหลัง ทั้งประชาธิปไตยและเศรษฐกิจ"',
   '"สยามเมืองยิ้มเหลือแต่ในโปสเตอร์ท่องเที่ยว ไทยกลายเป็นคนป่วยแห่งอาเซียนที่ถูกเพื่อนบ้านแซงหน้าทีละประเทศ"'] );
  const avgRel = NEIGH.reduce((a,n)=>a+G.rel[n.id],0)/NEIGH.length;
  say('🤝','ชาวกัมพูชาและเพื่อนบ้าน',[avgRel,60,38,25],[
   '"ไทยเป็นเพื่อนบ้านที่ให้เกียรติเรา"','"ก็เป็นเพื่อนบ้านกันต่อไป"',
   '"รัฐบาลไทยดูถูกเพื่อนบ้าน"',
   '"ไทยชอบทำตัวเป็นพี่ใหญ่ แต่ที่จริงคือคนที่ปิดด่านใส่หน้าเรา คนงานเราสร้างตึกให้ไทยแต่ถูกไล่จับเหมือนอาชญากร"'] );
  return v;
}
function termReport(termNo, final, snap){
  const T=snap||G.termStart||{s:G.s,ach:0,log:0,di:devIndex(),kept:0,broken:0};
  const achs=G.ach.slice(T.ach);
  const good=achs.filter(a=>a.good).map(a=>a.t), bad=achs.filter(a=>!a.good).map(a=>a.t);
  const deltas=KEYS.map(k=>({k,d:G.s[k]-T.s[k]})).map(x=>({...x, score:x.k==='cor'?-x.d:x.d}));
  deltas.filter(x=>x.score>=8).sort((a,b)=>b.score-a.score).slice(0,3).forEach(x=>good.push(`${STATS[x.k].i} ${STATS[x.k].n}${x.k==='cor'?'ลดลง':'เพิ่มขึ้น'} ${Math.abs(x.d)} แต้ม`));
  deltas.filter(x=>x.score<=-8).sort((a,b)=>a.score-b.score).slice(0,3).forEach(x=>bad.push(`${STATS[x.k].i} ${STATS[x.k].n}${x.k==='cor'?'เพิ่มขึ้น':'ลดลง'} ${Math.abs(x.d)} แต้ม`));
  const termLog=G.log.slice(T.log).filter(l=>l.harm&&l.harm.length).sort((a,b)=>b.harm.reduce((x,y)=>x+y.w,0)-a.harm.reduce((x,y)=>x+y.w,0));
  termLog.slice(0,2).forEach(l=>bad.push(`ปี ${l.year}: ${l.ch} (${harmText(l.harm)})`));
  const tg={}; G.log.slice(T.log).forEach(l=>{ if(TAGS[l.k]) tg[l.k]=(tg[l.k]||0)+1; });
  const top=Object.entries(tg).sort((a,b)=>b[1]-a[1])[0];
  const di=devIndex(), X=wayState(), dc=devCrit(), dn=dc.filter(c=>c[4]).length;
  return `<div class="report"><div class="plaque"><small>ทำเนียบนายกรัฐมนตรี</small><h2>${esc(G.name)}</h2><div class="pterm">${final?'สรุปตลอดการดำรงตำแหน่ง':'สมัยที่ '+termNo} · ปี ${T.year||1}–${Math.min(G.year-(final?0:1),TOTAL_YEARS)}</div>${top?`<div class="nick">ฉายา "${STYLE[top[0]]}"</div>`:''}</div>
   <h3>🏆 ผลงานเด่น</h3>${good.length?`<ul class="rlist good">${good.slice(0,7).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p class="sechint">สมัยนี้ยังไม่มีผลงานที่โดดเด่นเป็นพิเศษ</p>'}
   <h3>🧭 ทิศทางของประเทศ</h3>
   <div class="verdict"><b>${X.W.i} ${X.lv?X.W.n:'ยังไม่เห็นแนวทาง'}</b><span>${wayDots(X.lv)}${X.lv?' '+WAYLV[X.lv]:''}${X.sec?` · รองลงมา ${X.sec.i} ${X.sec.n}`:''}</span></div>${X.lv?`<div class="waymk">${wayMkRows(X.W)}</div><p class="waycost">แลกกับ: ${X.W.cost}</p>`:''}
   <p class="sechint">🏁 อันดับในกลุ่มคู่แข่งการพัฒนา (ไทย เวียดนาม มาเลเซีย สิงคโปร์ อินโดนีเซีย ฟิลิปปินส์): อันดับ ${rivalRank()} จาก 6</p>
   <div class="indstrip">${[['GDP โต',G.ind.gdp+'%'],['เงินเฟ้อ',G.ind.inf+'%'],['ว่างงาน',G.ind.unemp+'%'],['คนจน',G.ind.pov+'%'],['หนี้/GDP',G.ind.debt+'%']].map(([n,v])=>`<div><small>${n}</small><b>${v}</b></div>`).join('')}</div>
   <p class="sechint">🇹🇭 ตอนจบพิเศษ ประเทศพัฒนาแล้ว: ผ่าน ${dn}/${dc.length} ข้อ · ดัชนีการพัฒนา ${T.di} → ${di}</p>
   <h3>🕳️ จุดที่ติดหล่ม</h3>${bad.length?`<ul class="rlist bad">${bad.slice(0,6).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p class="sechint">ไม่มีเรื่องที่สร้างความเสียหายรุนแรง</p>'}
   <h3>🗣️ เสียงจากประชาชนแต่ละกลุ่ม</h3><div class="voices">${voices().map(v=>`<div class="voice ${v.neg?'neg':''}"><span>${v.icon}</span><div><small>${v.who}</small><p>${esc(v.t)}</p></div></div>`).join('')}</div></div>`;
}
function bigVenue(){ const has=id=>G.pDone[id]&&G.pDone[id].q>=0; return has('stadium')||has('entertainment'); }
function gigEvent(){
  const g=gigPick(), fee=4+g.size*3, needMega=g.size===3||g.street, ok=!needMega||bigVenue();
  const c=[
   {t:'จ่ายเงินอุดหนุน แลกสิทธิ์จัดแสดงในไทยประเทศเดียวในภูมิภาค',k:'foreign',pc:4,cc:'excl',fx:{cash:-fee},h:'',r:''},
   {t:'อำนวยความสะดวกด้านวีซ่า การเดินทาง และความปลอดภัย',k:'tech',pc:4,cc:'help',fx:{cash:-2},h:'',r:''},
   {t:'ปล่อยให้เอกชนจัดเอง',k:'tech',pc:0,cc:'none',fx:{},h:'',r:''},
   {t:'ให้บริษัทของคนใกล้ชิดรัฐบาลได้สิทธิ์จัดงาน',k:'grey',pc:0,cc:'crony',fx:{cor:6},h:'',r:''}];
  if(!ok){
    c.unshift({t:g.street?'สัญญาปิดถนนและสร้างสนามแข่งชั่วคราวกลางเมืองให้ทัน':'สัญญาสร้างสนามชั่วคราวระดับโลกให้ทันวันแสดง',k:'tech',pc:6,cc:'help',venue:'build',fx:{cash:-12},h:'',r:''});
    gigSites(2).forEach(id=>c.unshift({t:`สัญญาจัดที่${SITES[id].n} (${RG[SITES[id].r].n}) เร่งปรับปรุงสนามให้ทัน · ${gigReq(g,id)}`,k:'tech',pc:5,cc:'help',site:id,fx:{cash:-6},h:'',r:''}));
  }
  if(ok){ const sid=gigSites(1,true)[0]; if(sid) c.splice(1,0,{t:`สนับสนุนให้ไปจัดที่${SITES[sid].n} กระจายรายได้สู่${RG[SITES[sid].r].n} · ${gigReq(g,sid)}`,k:'tech',pc:5,cc:'help',site:sid,fx:{cash:-4},h:'',r:''}); }
  return {id:'gig'+G.year+'_'+Math.floor(Math.random()*1e6),cat:'อีเวนต์ระดับโลก',yr:'สถานการณ์ · โอกาสทองของการท่องเที่ยว',title:`${g.icon} ${g.n} ขอจัดที่ไทย`,gig:g,system:true,
   d:`${g.d} ผู้จัดประเมินศักยภาพของไทยมาแล้ว: ${ok?'ไทยมีสนามและโครงสร้างพื้นฐานรองรับได้เต็มรูปแบบ':'ไทยยังไม่มีสถานที่ขนาดที่งานนี้ต้องการ ผู้จัดจะลดขนาดงานลง เว้นแต่รัฐจะสัญญาว่าจะจัดหาหรือสร้างสถานที่ให้'} งานจะถูกยกเลิกก็ต่อเมื่อรัฐทำตามสัญญาเรื่องสถานที่ไม่ได้ หรือเกิดภัยธรรมชาติ`,c};
}
function resolveGig(ev, ch){
  const g=ev.gig, s=G.s;
  const needMega=g.size===3||g.street, venueOK=!needMega||bigVenue();
  let venueFail=false, venueNote='';
  if(ch.site){ const need=g.size>=3?70:g.size===2?55:40, rd=siteReady(ch.site); const pFail=Math.max(.05,Math.min(.75,(need-rd)/60+.08));
    venueFail=Math.random()<pFail; venueNote=venueFail?`${SITES[ch.site].n}ปรับปรุงสนามไม่ทัน (ความพร้อม ${rd}/${need})`:`${SITES[ch.site].n}พร้อมรับงาน ฐานเสียง${RG[SITES[ch.site].r].n} +7`;
    if(!venueFail){ bumpRegion({[SITES[ch.site].r]:4}); G.ready[ch.site]=Math.min(100,rd+3); } else bumpRegion({[SITES[ch.site].r]:-2}); }
  else if(ch.venue){
    const pFail = ch.venue==='build' ? Math.max(.15,.45-(s.stab-50)/200-(s.cash-50)/250) : Math.max(.08,.25-(s.stab-50)/250);
    venueFail = Math.random()<Math.max(.05,pFail-(G._gigBoost||0));
    venueNote = venueFail ? (ch.venue==='build'?'สนามที่สัญญาว่าจะสร้างไม่เสร็จทันวันงาน':'รัฐหาสถานที่ตามที่สัญญาไว้ไม่ได้') : (ch.venue==='build'?'สร้างสนามชั่วคราวทันกำหนด':'ปรับปรุงสนามเดิมได้ทัน');
  }
  const natEv = G.turnEvents.find(e=>NATCATS.includes(e.cat)&&!/อนาคต|เตือน|ใน \d+ ปี|ระยะยาว|ศึกษา/.test((e.title||'')+' '+(e.yr||''))&&/ท่วม|พายุ|แผ่นดินไหว|สึนามิ|ไฟป่า|ภัย|ฝุ่น|หมอกควัน|โรคระบาด|แล้ง|ดินถล่ม/.test((e.title||'')+' '+(e.cat||'')));
  const storm = !natEv && g.outdoor && Math.random()<.1;
  const natFail = !!natEv || storm;
  const oppMax=Math.max(0,...OPP.filter(id=>!G.coalition.includes(id)).map(id=>G.pty[id].h));
  const tense = (100-s.stab)/2 + oppMax/3 > 55;
  const fac = `สถานที่ ${venueFail?'❌ '+venueNote:ch.venue?'✅ '+venueNote:venueOK?'✅ รองรับได้':'⚠️ ลดขนาดงานตามสนามที่มี'} · ธรรมชาติ ${natFail?'❌ '+(natEv?natEv.title:'พายุฝนกระหน่ำ'):'✅ ปกติ'} · บรรยากาศการเมือง ${tense?'⚠️ ตึงเครียด คนมาน้อยลง':'✅ ปกติ'}`;
  if(venueFail || natFail){
    const fx={img:-3*g.size,pop:-2}; if(venueFail){ fx.img-=3; fx.intl=-2; }
    for(const k in fx) G.s[k]=clamp(G.s[k]+fx[k]);
    ach(`${g.n} ถูกยกเลิก${venueFail?' เพราะรัฐทำตามสัญญาเรื่องสถานที่ไม่ได้':''}`, false);
    return {h:`${g.n}: ยกเลิก!`, r:`${venueFail?'รัฐทำตามสัญญาไม่ได้ ผู้จัดย้ายไปประเทศเพื่อนบ้าน และไทยเสียความน่าเชื่อถือ':'ภัยธรรมชาติทำให้ต้องยกเลิก'}${ch.cc==='excl'?' เงินอุดหนุนบางส่วนเรียกคืนไม่ได้':''} · ${fac}`};
  }
  let mult = {excl:1.6,help:1,none:.6,crony:.8}[ch.cc];
  if(needMega && !venueOK && !ch.venue) mult*=.6;
  if(tense) mult*=.75;
  const fx={pop:Math.round(2*g.size*mult),img:Math.round(3*g.size*mult),eco:Math.round(g.size*mult),intl:Math.round(g.size*mult/2)};
  for(const k in fx) G.s[k]=clamp(G.s[k]+fx[k]); applyRegion({bkk:Math.round(2*mult)});
  if(mult>=1) ach(`จัด${g.n}สำเร็จ`);
  return {h:`${g.n}: จัดสำเร็จ!${needMega&&!venueOK&&!ch.venue?' (ลดขนาดงาน)':''}`, r:`${ch.cc==='excl'?'สิทธิ์จัดในไทยประเทศเดียวทำให้แฟนทั้งภูมิภาคบินมา ':''}เศรษฐกิจท่องเที่ยวคึกคัก · ${fac}`};
}

function coupEvent(){
  const e=coupEventBase();
  if(G.milRoy>=70){ e.title='รถถังออกมาพร้อมประกาศ "ปกป้องสถาบัน"'; e.d='กองกำลังหลายหน่วยเคลื่อนเข้ากรุงเทพฯ แกนนำอ้างว่ารัฐบาลไม่อาจปกป้องสถาบันได้ ความใกล้ชิดระหว่างกองทัพกับสถาบันที่สะสมมาทำให้พวกเขาเชื่อว่ามีความชอบธรรม'+(G.antiCoup?' แต่รัฐธรรมนูญระบุว่าการยึดอำนาจคือกบฏ':''); }
  else if(G.antiCoup) e.d+=' แต่รัฐธรรมนูญที่ท่านแก้ไว้ระบุว่าการยึดอำนาจทุกกรณีคือกบฏแผ่นดิน';
  return e;
}
function bumpRegion(reg){ for(const r in reg) G.rp[r]=Math.max(-30,Math.min(30,G.rp[r]+reg[r])); }
function taxFlow(){
  const mult = G.soc.base/40;
  const rev = TAXES.reduce((a,T)=>a+T.rev[G.tax[T.id]],0);
  const revAdj = rev>0 ? rev*mult*Math.max(.6,Math.min(1.4,.7+G.s.eco*.006)) : rev;
  const inc = INCENT.reduce((a,I)=>a+I.cost[G.inc[I.id]],0);
  const baseRev = (G.soc.base-40)/15;
  return {rev:Math.round(revAdj*10)/10, base:Math.round(baseRev*10)/10, inc, bud:budgetCost(), net:Math.round((revAdj+baseRev-inc+budgetCost())*10)/10};
}
function runTax(){
  const s=G.s, f=taxFlow(); let harsh=0;
  s.cash = clamp(s.cash + f.rev + f.base - f.inc);
  TAXES.forEach(T=>{ const lv=G.tax[T.id]; if(lv===3) harsh++;
    for(const k in T.fx[lv]) s[k]=clamp(s[k]+T.fx[lv][k]);
    if(T.grp&&T.grp[lv]) grpReact({grp:T.grp[lv]}); if(T.pty&&T.pty[lv]) partyReact({pty:T.pty[lv]}); });
  INCENT.forEach(I=>{ const lv=G.inc[I.id];
    if(I.fx&&I.fx[lv]) for(const k in I.fx[lv]) s[k]=clamp(s[k]+I.fx[lv][k]);
    if(I.grp&&I.grp[lv]) grpReact({grp:I.grp[lv]}); if(I.rj&&I.rj[lv]) bumpRegion(I.rj[lv]);
    if(I.soc) for(const k in I.soc) G.soc[k]+=I.soc[k][lv]; });
  const so=G.soc;
  so.birth += (s.eco-50)/50 + (so.home-45)/60 + (so.marry-40)/80 - 1;
  so.marry += (s.eco-50)/50 - .8;
  so.home  += (s.eco-50)/40 - .5 - (G.tax.vat===3?1:0);
  so.base  += (s.law-50)/50 - .5 - harsh*1.5;
  for(const k in so) so[k]=Math.max(0,Math.min(100,so[k]));
  s.pop = clamp(s.pop + (so.birth-35)/50 + (so.home-45)/60);
  s.eco = clamp(s.eco + (so.birth-35)/90);
  s.stab = clamp(s.stab + (so.marry-40)/80 + (so.home-45)/70);
  return {f, harsh};
}
/* b223c · รูปแบบกฎหมายของการปรับภาษีในแท็บงบ (เดิมทุกครั้งต้องลงมติในสภา)
   VAT: ประมวลรัษฎากร ม.80 กำหนด 10% ลดด้วย พ.ร.ฎ. ได้ · เกิน 10% ต้องแก้ประมวลรัษฎากร (พ.ร.บ.)
   เงินได้บุคคล/นิติบุคคล/ที่ดินและมรดก: ลดหรือคงอัตราด้วย พ.ร.ฎ. · ขึ้นเกินอัตราตามกฎหมายต้องออก พ.ร.บ.
   ภาษีบาป (สรรพสามิต): อัตราออกเป็นกฎกระทรวงภายใต้เพดาน พ.ร.บ.ภาษีสรรพสามิต 2560 */
function taxForm(id,lv){ if(id==='sin') return 'ministry'; if(id==='vat') return lv>=3?'act':'royal'; return lv>=2?'act':'royal'; }
/* b237 · ร่าง พ.ร.บ. ที่เสนอจากปุ่ม (ขึ้นภาษีเกินอัตรากฎหมาย · ตั้งกระทรวง · กฎหมายกู้เงินรถไฟความเร็วสูง) ต้องผ่านทั้ง 2 สภาเหมือนร่างในวาระ (รธน. ม.136–138)
   สภาผู้แทนฯ ลงมติก่อน → เข้าคิว ส.ว. นับถอยหลัง → เห็นชอบแล้วจึงมีผลจริง (actApply) · ข้อมูลในคิวเป็นค่าธรรมดา เซฟ/โหลดได้ */
function senWait(kind,id){ return !!(G.senQ||[]).find(q=>q.act&&q.act[0]===kind&&q.act[1]===id); }
function senGate(n,act){ if(G._actOk) return 'go'; const o=G._senSkip; G._senSkip=true; let p; try{ p=passChance(); } finally{ G._senSkip=o; } if(Math.random()>p) return 'fail'; if(!G.sen||G.sen.type==='none') return 'go';
  const v=senVetoP({t:n,k:act[0]==='tax'?'tech':'law'}), q={n,act,p:v,fx:{},bn:(SENBIAS[G.sen.type]||{}).n,until:Date.now()+30000}; if(typeof document==='undefined'){ senResolve(q,true); return 'done'; }
  (G.senQ=G.senQ||[]).push(q); senQBar(); G.flash=`🏛️ สภาผู้แทนฯ ผ่าน${n}แล้ว · รอ ส.ว. พิจารณา (โอกาสยับยั้ง ~${Math.round(v*100)}%) เห็นชอบแล้วจึงมีผล`; return 'wait'; }
function actApply(q){ const [k,id,x]=q.act; G._actOk=1; try{ if(k==='tax') setTax('tax',id,x); else if(k==='min') createMinistry(id); else if(k==='hsr'){ if(q.fraud) G._fraudNext=true; buildInfra('hsr',id,x); } } finally{ G._actOk=0; } }
function legOdds(c){ const o=G._senSkip; G._senSkip=true; let h; try{ h=passChance(); } finally{ G._senSkip=o; } const v=G.sen&&G.sen.type!=='none'?senVetoP(c||{}):0; return {h:Math.round(h*100),v:Math.round(v*100),t:Math.round(h*(1-v)*100),tx:`สภาผู้แทนฯ ผ่าน ~${Math.round(h*100)}%${v?` · ส.ว. ยับยั้ง ~${Math.round(v*100)}%`:''}`}; }
function setTax(kind, id, lv){
  const cur = kind==='tax'?G.tax[id]:G.inc[id]; if(cur===lv) return;
  const def = kind==='tax'?TAXES.find(t=>t.id===id):INCENT.find(t=>t.id===id);
  const up = kind==='tax' ? lv>cur : lv<cur;
  const pc = kind==='tax' ? Math.round((lv===3?10:up?6:3) * seatMult()) : 2;
  if(kind==='tax'&&!G._actOk&&senWait('tax',id)){ G.flash=`⏳ ร่าง พ.ร.บ.แก้ไข${def.n}อยู่ระหว่าง ส.ว. พิจารณา รอผลก่อน`; return; }
  if(!G._actOk&&G.pc<pc){ G.flash=`ทุนการเมืองไม่พอ (ต้องใช้ 🎖️${pc} มีอยู่ ${G.pc})`; return; }
  if(!G._actOk) G.pc-=pc;
  const tf=kind==='tax'?taxForm(id,lv):null;
  if(tf==='act'){ const g=senGate(`ร่าง พ.ร.บ.แก้ไข${def.n} (${def.lv[lv]})`,['tax',id,lv]); if(g==='fail'){ G.s.stab=clamp(G.s.stab-2); G.flash=`🏛️ สภาตีตกร่าง พ.ร.บ.แก้ไข${def.n} ทุนการเมืองที่ใช้ไปสูญเปล่า`; } if(g!=='go') return; }
  if(kind==='tax') G.tax[id]=lv; else G.inc[id]=lv;
  const name = kind==='tax' ? def.lv[lv] : (def.lvn?def.lvn[lv]:INCLV[lv]);
  const harm=[];
  if(kind==='tax' && lv===3) harm.push({key:'pop',amt:5,w:2});
  else if(kind==='tax' && up && (id==='vat'||id==='pit')) harm.push({key:'pop',amt:5,w:1});
  if(kind==='tax' && id==='cit' && lv===3) harm.push({key:'biz',amt:8,w:1.5});
  if(kind==='inc' && id==='formal' && lv===2) harm.push({key:'labor',amt:6,w:1});
  G.log.push({year:G.year, ev:'นโยบายภาษี', ch:`${def.n}: ${name}`, k:up&&kind==='tax'?'tech':'populist', ok:true, harm});
  G.flash= kind==='tax' ? (tf==='act'?`✅ สภาผ่านร่าง พ.ร.บ.แก้ไข${def.n}: ${name} มีผลตั้งแต่ปีงบประมาณนี้`:tf==='ministry'?`✅ ครม. เห็นชอบร่างกฎกระทรวงอัตรา${def.n}: ${name} (ไม่ต้องผ่านสภา)`:`✅ ครม. ออกพระราชกฤษฎีกา${def.n}: ${name} (ไม่ต้องผ่านสภา)`) : `✅ ครม.ออกพระราชกฤษฎีกา${def.n}: ${name}`;
  if(kind==='tax' && up){ G.taxUpTerm=true; if((G.promises||[]).some(p=>p.id==='notax'&&!p.done)) G.flash+=' · ⚠️ ท่านสัญญาไว้ว่าจะไม่ขึ้นภาษี เลือกตั้งครั้งหน้าจะถูกนับว่าผิดสัญญา'; }
  if(kind==='inc'){ const fl=G.flash; if(promiseTrigger('inc:'+id+':'+lv).length) G.flash=fl+' · '+G.flash; }
}
function allMinis(){ return MINIS.concat(G.newMin.map(id=>NEWMIN.find(m=>m.id===id))); }
function createMinistry(id){
  if(G.newMin.length>=MAXNEWMIN || G.newMin.includes(id)) return;
  const M=NEWMIN.find(m=>m.id===id); const pc=Math.round(15*seatMult());
  if(!G._actOk&&senWait('min',id)){ G.flash=`⏳ ร่างตั้ง${M.n}อยู่ระหว่าง ส.ว. พิจารณา รอผลก่อน`; return; }
  if(!G._actOk&&G.pc<pc){ G.flash=`ทุนการเมืองไม่พอตั้งกระทรวงใหม่ (ต้องใช้ 🎖️${pc})`; return; }
  if(!G._actOk) G.pc-=pc;
  { const g=senGate(`ร่าง พ.ร.บ.ปรับปรุงกระทรวง (ตั้ง${M.n})`,['min',id]); if(g==='fail'){ G.s.stab=clamp(G.s.stab-2); G.flash=`🏛️ สภาตีตกร่าง พ.ร.บ.ปรับปรุงกระทรวง (${M.n})`; } if(g!=='go') return; }
  G.s.cash=clamp(G.s.cash-6); G.newMin.push(id); G.dev[id]=45; G.bud[id]=1;
  ach(`ตั้ง${M.n}`);
  G.log.push({year:G.year, ev:'ปรับโครงสร้างราชการ', ch:`ตั้ง${M.n}`, k:'tech', ok:true, harm:[]});
  G.flash=`✅ ตั้ง${M.n}สำเร็จ ตั้งงบเริ่มต้นไว้ที่ "เพิ่ม" ปรับได้ในแท็บงบ`;
  const fl=G.flash; if(promiseTrigger('nm:'+id).length) G.flash=fl+' · '+G.flash;
}
function mkCand(from){
  const pre = from==='mil'?'พล.อ. ':from==='pro'?'ดร. ':'';
  const sk = from==='pro'?rnd(4,5):from==='mil'?3:OPP.includes(from)?rnd(1,4):rnd(2,4);
  const sc = from==='pro'?.05:from==='mil'?.1:OPP.includes(from)?.25+Math.random()*.15:.12+Math.random()*.15;
  return {name:pre+pick(FN)+' '+pick(LN), from, sk, sc:Math.round(sc*100)/100};
}
function candidates(post){
  const out=[mkCand('pro'), mkCand(pick(['house','cap','young']))];
  if(G.coalition.length) out.push(mkCand(pick(G.coalition)));
  out.push(mkCand(post==='def'||post==='moi'?'mil':pick(['house','cap','young'])));
  return out;
}
function initCabinet(){ G.cab={}; POSTS.forEach((P,i)=>{ G.cab[P.id]=mkCand(['house','cap','young','house','cap','house','young','house'][i]); }); }
function quotaNeed(id){ return G.seats[id]>=80?2:1; }
function setMinister(post, cand){
  const old=G.cab[post];
  if(old){ if(FAC[old.from]) G.fac[old.from]=Math.max(0,G.fac[old.from]-8); if(OPP.includes(old.from)) G.pty[old.from].h=clamp(G.pty[old.from].h+8); }
  G.cab[post]=cand;
  if(FAC[cand.from]) G.fac[cand.from]=Math.min(100,G.fac[cand.from]+6); if(OPP.includes(cand.from)) G.pty[cand.from].h=clamp(G.pty[cand.from].h-6);
  G.log.push({year:G.year, ev:'ปรับ ครม.', ch:`แต่งตั้ง ${cand.name} (${FROMN[cand.from]}) เป็น${POSTS.find(p=>p.id===post).n}`, k:'tech', ok:true, harm:[]});
}
function runCabinet(){
  const out=[];
  POSTS.forEach(P=>{ const c=G.cab[P.id]; if(!c) return;
    const mf=minFx(c,P.id); for(const k in mf) G.s[k]=clamp(G.s[k]+mf[k]);
    if(G.dev[P.id]!==undefined) G.dev[P.id]=Math.max(0,Math.min(100,G.dev[P.id]+(c.sk-3)*2.5*bureauMult()));
    if(Math.random()<c.sc*.45) G.scandalQ.push({post:P.id, name:c.name});
  });
  // โควตาพรรคร่วม
  G.coalition.forEach(id=>{ const have=POSTS.filter(P=>G.cab[P.id]&&G.cab[P.id].from===id).length; if(have<quotaNeed(id)) G.pty[id].h=clamp(G.pty[id].h+7); });
  return out;
}
function scandalEvent(sq){
  const c=G.cab[sq.post]; if(!c||c.name!==sq.name) return null; const P=POSTS.find(p=>p.id===sq.post);
  const truth=Math.random()<.6, clue=(Math.random()<.75)===truth; const ev0=clue?pick(['สตง. พบเอกสารการโอนเงินจริง','พยานหลายคนให้การสอดคล้องกัน','ผู้รับเหมายอมรับกับสื่อแล้ว']):pick(['คลิปเสียงยังไม่มีใครพิสูจน์ว่าตัดต่อหรือไม่','ผู้แฉเป็นคนของพรรคฝ่ายค้าน','เอกสารที่ปล่อยออกมามีจุดผิดสังเกต']);
  const kind=pick(['รับสินบนจากผู้รับเหมา','ให้ญาติได้สัมปทาน','ใช้รถหลวงไปงานส่วนตัว','มีคลิปเสียงสั่งการเอื้อพวกพ้อง','ถือหุ้นบริษัทที่ทำสัญญากับกระทรวง']);
  return {id:'scd'+G.year+sq.post,cat:'รัฐมนตรีอื้อฉาว',yr:'การเมืองใน ครม.',system:true,title:`${P.n} ${c.name} ถูกแฉ${kind}`,
   d:`${c.name} จาก${FROMN[c.from]}ถูกสื่อแฉว่า${kind} ฝ่ายค้านเตรียมใช้เป็นแฟ้มอภิปราย · 🔎 หลักฐานตอนนี้: ${ev0} (📏 ความแม่นของหลักฐาน: หลักฐานลักษณะนี้มักพิสูจน์ได้ว่าจริงราว 75% อีกราว 25% เป็นข่าวปลอม ภาพตัดต่อ หรือเข้าใจผิด ถ้าอยากรู้แน่ ให้ตั้งกรรมการสอบก่อน)`,c:[
   {t:'ตั้งกรรมการสอบข้อเท็จจริงอิสระก่อนตัดสินใจ (ใช้เวลา 30 วัน)',k:'law',pc:3,fx:truth?{law:3,cor:-2,img:1}:{img:2,law:1},...(truth?{sack:sq.post}:{noKgrp:1,grp:{},...(G.fac&&c.from in G.fac?{fac:{[c.from]:4}}:{})}),h:truth?`ผลสอบชี้ ${c.name} ผิดจริง ถูกปลดตามระบบ`:`ผลสอบชี้ ${c.name} ถูกใส่ร้าย`,r:truth?'คนชมว่านายกฯ ไม่ด่วนตัดสินแต่ไม่อุ้มคนผิด':`ฝ่ายค้านเสียหน้า ${c.name}ได้ทำงานต่อและขอบคุณที่นายกฯ ให้ความเป็นธรรม${G.fac&&c.from in G.fac?' ('+FROMN[c.from]+'พอใจ)':''} คนชมว่านายกฯ ใช้เหตุผล`},
   {t:'ปลดออกทันที แต่งตั้งมืออาชีพแทน',k:'law',pc:5,fx:truth?{law:3,cor:-2}:{law:1,img:-1},sack:sq.post,h:'นายกฯ ปลดรัฐมนตรีฟ้าผ่า',r:`กลุ่มที่ส่ง${c.name}มาไม่พอใจ แต่ประชาชนชื่นชม${truth?'':' · แต่ภายหลังพบว่าถูกใส่ร้าย คนวิจารณ์ว่านายกฯ ด่วนตัดสิน'}`},
   {t:'ให้ลาออก แล้วตั้งคนจากโควตาเดิมแทน',k:'tech',pc:3,fx:{cor:-1},swap:sq.post,h:'รัฐมนตรีลาออก โควตาเดิมส่งคนใหม่',r:'จบเรื่องแบบไม่เสียเพื่อน'},
   {t:'ปกป้องรัฐมนตรี ยืนยันว่าเป็นการกลั่นแกล้งทางการเมือง',k:truth?'grey':'law',pc:0,fx:truth?{cor:6,pop:-4}:{pop:1,stab:1},h:truth?'นายกฯ อุ้มรัฐมนตรีอื้อฉาว':'นายกฯ ยืนข้างรัฐมนตรี และข้อเท็จจริงพิสูจน์ว่าถูกใส่ร้าย',r:truth?'กลุ่มที่สนับสนุนพอใจ แต่ความนิยมของรัฐบาลลดลง · ความจริงจะหลุดออกมาภายหลัง':'คนชมว่านายกฯ ไม่ทิ้งลูกน้องตามกระแส'}]};
}

/* ===================== 2. หนี้สาธารณะ ===================== */
function rating(){ const d=G.debt; return d<45?'A-':d<55?'BBB+':d<65?'BBB':d<75?'BBB-':d<85?'BB+':'B'; }
function borrow(){
  const pc=Math.round(6*seatMult()); if(G.pc<pc){ G.flash=`ทุนการเมืองไม่พอออก พ.ร.ก.กู้เงิน (ต้องใช้ 🎖️${pc})`; return; }
  G.pc-=pc; G.s.cash=clamp(G.s.cash+15); G.debt+=5; G.borrowY=G.year;
  G.log.push({year:G.year, ev:'การคลัง', ch:'ออก พ.ร.ก.กู้เงิน', k:'tech', ok:true, harm:G.debt>65?[{key:'cash',amt:10,w:1.5}]:[]});
  G.flash=`💳 ออก พ.ร.ก.กู้เงินแล้ว เงินคลัง +15 หนี้สาธารณะเพิ่มเป็น ${Math.round(G.debt)}% ของ GDP`;
}
function repay(){ if(G.s.cash<40) return; G.s.cash=clamp(G.s.cash-12); G.debt=Math.max(20,G.debt-4); G.flash=`💳 ชำระหนี้ก่อนกำหนด หนี้สาธารณะเหลือ ${Math.round(G.debt)}% ของ GDP`; }
function runDebt(){
  const s=G.s; s.cash=clamp(s.cash - G.debt*.03); G.debt=Math.max(20, G.debt - (s.eco-50)/40 + .3);
  if(G.debt>70){ s.intl=clamp(s.intl-1.5); s.eco=clamp(s.eco-1); }
  if(G.debt>=100) G.over='debt';
}

/* ===================== 3. ร่าง พ.ร.บ.งบประมาณ ===================== */
function budgetLoad(){ return allMinis().reduce((a,m)=>a+Math.max(0,G.bud[m.id]||0),0); }
function bbChance(mod){ return Math.max(.05,Math.min(.99, passChance()+.08-Math.max(0,budgetLoad()-4)*.03+(mod||0))); }
function budgetBillEvent(){
  return {id:'bb'+G.year,cat:'ร่าง พ.ร.บ.งบประมาณ',yr:`ปีงบประมาณที่ ${G.year}`,system:true,noatk:true,title:'สภาพิจารณาร่าง พ.ร.บ.งบประมาณรายจ่ายประจำปี',
   d:`${budgetLoad()?`งบที่ท่านจัดไว้มีกระทรวงที่ขอเพิ่มรวม ${budgetLoad()} ระดับ`:'งบที่ท่านจัดไว้เป็นระดับปกติทุกกระทรวง ไม่มีกระทรวงขอเพิ่ม'} ถ้างบไม่ผ่านสภา รัฐบาลจะต้องใช้งบปีก่อน และตกอยู่ในวิกฤตความชอบธรรม โอกาสผ่านถ้ายื่นตามเดิม ≈ ${Math.round(bbChance(0)*100)}%`,c:[
   {t:'ยื่นร่างตามที่จัดไว้',k:'law',pc:3,bb:0,fx:{},h:'',r:''},
   {t:'ตัดงบที่ทุ่มลง แลกเสียงสนับสนุนจากฝ่ายค้านบางส่วน',k:'tech',pc:4,bb:.15,trim:true,fx:{},pty:{old:{h:-3},con:{h:-3}},h:'',r:''},
   {t:'จัดงบลงพื้นที่ให้ ส.ส. ทุกพรรค (งบแปรญัตติ)',k:'deal',pc:0,bb:.22,fx:{cor:5,cash:-3},h:'',r:''}]};
}
function bbChanceFor(c){ if(c.bb2==='same'&&G.budDraft){ const b=G.bud; G.bud={...G.budDraft}; const p=bbChance(.1); G.bud=b; return p; } if(c.bb2) return bbChance(0); if(c.trim){ const b=G.bud; G.bud={...b}; allMinis().forEach(m=>{ if(G.bud[m.id]===2) G.bud[m.id]=1; }); const p=bbChance(c.bb); G.bud=b; return p; } return bbChance(c.bb||0); }
function budgetFailEvent(){
  return {id:'bbf'+G.year,cat:'วิกฤตงบประมาณ',yr:'งบไม่ผ่านสภา',system:true,noatk:true,title:'งบประมาณไม่ผ่านสภา!',
   d:'ตามธรรมเนียมการเมือง เมื่อร่างงบประมาณไม่ผ่าน รัฐบาลต้องแสดงความรับผิดชอบ ตอนนี้ราชการใช้งบปีก่อนไปพลางๆ',c:[
   {t:'ยุบสภา คืนอำนาจให้ประชาชน',k:'law',pc:4,snap:true,fx:{stab:-3},h:'ยุบสภาหลังงบไม่ผ่าน',r:'ประเทศเข้าสู่การเลือกตั้งใหม่'},
   {t:'ยื่นร่างใหม่เป็นงบระดับปกติทุกกระทรวง (ตัดส่วนที่ขอเพิ่มทิ้งทั้งหมด)',k:'tech',pc:4,bb2:'normal',fx:{},h:'',r:''},
   {t:'ยื่นร่างเดิมที่จัดไว้อีกครั้ง พร้อมล็อบบี้ ส.ส. เพิ่ม (โอกาสผ่านสภา +10%)',k:'tech',pc:10,bb2:'same',fx:{},h:'',r:''}]};
}
function facReact(k){ FACS.forEach(f=>{ if(f.likes.includes(k)) G.fac[f.id]=Math.min(100,G.fac[f.id]+2); if(f.hates.includes(k)) G.fac[f.id]=Math.max(0,G.fac[f.id]-1.5); }); }
function runFactions(){
  FACS.forEach(f=>{ const posts=POSTS.filter(P=>G.cab[P.id]&&G.cab[P.id].from===f.id).length, exp=(facExp()[f.id]||0);
    G.fac[f.id]=Math.max(0,Math.min(100, G.fac[f.id] + (posts-exp)*4 + (45-G.fac[f.id])*.1)); });
}
function facRebelSeats(){ return FACS.reduce((a,f)=>a+(G.fac[f.id]<35?G.seats.gov*G.facShare[f.id]*.5:0),0); }
function rebelEvent(fid){
  const f=FAC[fid], seats=Math.round(G.seats.gov*G.facShare[fid]);
  const own=POSTS.filter(P=>G.cab[P.id]&&G.cab[P.id].from!==fid&&!G.coalition.includes(G.cab[P.id].from)).sort((a,b)=>G.cab[a.id].sk-G.cab[b.id].sk)[0], DM=FACDEMAND[fid];
  const cand=own?{...mkCand(fid),type:'party',bio:FROMN[fid]}:null; if(cand) cand.sk=Math.max(1,Math.min(4,cand.sk));
  return {id:'reb'+fid+G.year,cat:'การเมืองในพรรค',yr:'ศึกในบ้าน',system:true,noatk:true,title:`${f.i} ${f.n} ขู่แยกตัวไปซบพรรคอื่น`,
   d:`${f.n} (${seats} ที่นั่ง) ยื่นข้อเรียกร้อง: ${DM.n} หรือขอเก้าอี้รัฐมนตรีเพิ่ม · ไม่พอใจที่ไม่ได้รับการดูแล ถ้าแยกตัว ส.ส.ราว ${Math.round(seats*.6)} คนจะย้ายไปอยู่กับฝ่ายค้าน`,c:[
   {t:own?`ปรับ ครม. ยกเก้าอี้${own.n}ให้มุ้งนี้ (${G.cab[own.id].name} ${'★'.repeat(G.cab[own.id].sk)}${'☆'.repeat(5-G.cab[own.id].sk)} ออก · ${cand.name} ${'★'.repeat(cand.sk)}${'☆'.repeat(5-cand.sk)} เข้า มีผลทันที)`:'ปรับ ครม. ให้เก้าอี้รัฐมนตรีเพิ่ม',k:'deal',pc:3,fx:{cor:3},fac:{[fid]:28},...(own?{facSeat:{post:own.id,cand}}:{}),h:'ปรับ ครม. ดับไฟในพรรค',r:'มุ้งกลับมาสงบ แต่ได้รัฐมนตรีที่ไม่ได้เลือกเพราะฝีมือ'},
   {t:`ทำนโยบายที่มุ้งนี้ต้องการ: ${DM.n}${own?` (${own.n} ${G.cab[own.id].name} ${'★'.repeat(G.cab[own.id].sk)}${'☆'.repeat(5-G.cab[own.id].sk)} อยู่ต่อ)`:''}`,k:DM.k,pc:8,fx:DM.fx,...(DM.tax?{tax:DM.tax}:{}),...(DM.rj?{rj:DM.rj}:{}),...(DM.pty?{pty:DM.pty}:{}),fac:{[fid]:22},h:`นายกฯ ตามใจ${f.n}: ${DM.n}`,r:'ประคองพรรคไว้ได้ และนโยบายมีผลทันที'},
   {t:`ปล่อยไป ไม่ยอมถูกขู่${own?` (${own.n} ${G.cab[own.id].name} ${'★'.repeat(G.cab[own.id].sk)}${'☆'.repeat(5-G.cab[own.id].sk)} อยู่ต่อ)`:''}`,k:'law',pc:0,fx:{stab:-5},defect:fid,h:`${f.n} แยกตัว! งูเห่าย้ายขั้วกลางสภา`,r:'รัฐบาลเสียงหายไปกลางสมัย'}]};
}
function defect(fid){
  const lost=Math.round(G.seats.gov*G.facShare[fid]*.6); G.seats.gov-=lost;
  let r=lost; OPP.forEach((id,i)=>{ const t=i===OPP.length-1?r:Math.round(lost/OPP.length); G.seats[id]+=t; r-=t; });
  G.facShare[fid]*=.4; G.fac[fid]=50; ach(`${FAC[fid].n} แยกตัวออกจากพรรค ${lost} ที่นั่ง`, false);
}
function heirEvent(){
  const opts=FACS.map(f=>({t:`${mkCand(f.id).name} จาก${f.n}`,k:f.id==='young'?'law':f.id==='cap'?'tech':'populist',pc:4,fac:{[f.id]:15},fx:{law:-1},heir:`${f.n}`,h:'ประกาศทายาททางการเมือง',r:`${f.n}ดีใจ มุ้งอื่นเริ่มวางแผนของตัวเอง`}));
  opts.push({t:'ไม่ตั้งทายาท ให้สมาชิกพรรคเลือกกันเองอย่างเป็นประชาธิปไตย',k:'law',pc:4,fx:{law:2},heir:'การเลือกตั้งภายในพรรค',h:'พรรคจะเลือกหัวหน้าคนใหม่เอง',r:'สร้างบรรทัดฐานประชาธิปไตยภายในพรรค'});
  return {id:'heir',cat:'การเมืองในพรรค',yr:'ก่อนหมดวาระ',system:true,noatk:true,title:'เลือกทายาททางการเมือง',d:'ใกล้หมดวาระ 4 สมัยแล้ว พรรครอให้ท่านประกาศว่าใครในพรรคจะสืบทอดการนำพรรคต่อจากท่าน',c:opts};
}
function runMedia(){
  const s=G.s, m=G.media;
  if(m==='open'){ G.pc=pcClamp(G.pc-2); G.trust=clamp(G.trust+1); G.press=Math.min(100,G.press+2); s.pop=clamp(s.pop+.5); }
  if(m==='show'){ s.pop=clamp(s.pop+1); s.img=clamp(s.img-.3); }
  if(m==='io'){ s.pop=clamp(s.pop+1.5); G.press=Math.max(0,G.press-4); s.law=clamp(s.law-.5); grpReact({grp:{youth:2}}); if(Math.random()<.2) G.ioLeak=true; }
  if(m==='quiet') s.pop=clamp(s.pop-.5);
  G.press += (60-G.press)*.03;
}
function ioLeakEvent(){
  return {id:'ioleak'+G.year,cat:'สื่อ',yr:'ปฏิบัติการข่าวสาร',title:'แฉ! ปฏิบัติการไอโอของรัฐบาล',
   d:'แพลตฟอร์มโซเชียลประกาศปิดบัญชีปลอมหลายพันบัญชีที่เชื่อมโยงกับหน่วยงานรัฐ สื่อต่างประเทศรายงานใหญ่',c:[
   {t:'ยอมรับ ยุติปฏิบัติการ เปลี่ยนเป็นการสื่อสารแบบเปิด',k:'law',pc:6,fx:{pop:-3,law:2},media:'open',h:'รัฐบาลยอมรับและยุติไอโอ',r:'เจ็บแต่จบ'},
   {t:'ปฏิเสธ อ้างว่าเป็นหน่วยงานอื่นทำ',k:'grey',pc:0,fx:{pop:-6,intl:-3,law:-3},grp:{youth:6},h:'"รัฐบาลไม่เกี่ยว"',r:'ไม่มีใครเชื่อ'}]};
}
function fakeNewsEvent(){
  const topic=pick(['วัคซีนอันตราย','ธนาคารจะล้ม ให้รีบถอนเงิน','รัฐบาลจะยึดที่ดินชาวบ้าน','น้ำท่วมใหญ่จะมาในสัปดาห์หน้า','นายกฯ ป่วยหนัก']);
  return {id:'fake'+G.year+'_'+Math.floor(Math.random()*1e6),cat:'สื่อ',yr:'สถานการณ์ · ข่าวปลอม',title:`ข่าวปลอม "${topic}" ระบาด`,
   d:'ข่าวปลอมถูกแชร์หลายล้านครั้งในไม่กี่ชั่วโมง ประชาชนบางส่วนตื่นตระหนก',c:[
   {t:'ชี้แจงด้วยข้อมูลทันที ผ่านทุกช่องทาง',k:'tech',pc:3,fx:{pop:1},h:'รัฐบาลชี้แจงเร็ว ข่าวปลอมฝ่อ',r:'ระบบสื่อสารของรัฐทำงานได้ดี'},
   {t:'ใช้ พ.ร.บ.คอมพิวเตอร์ฯ ดำเนินคดีผู้แชร์',k:'force',pc:4,fx:{law:-4},grp:{youth:5},press:-5,h:'จับผู้แชร์ข่าวปลอมหลายร้อยคน',r:'ข่าวเงียบลง แต่คนกลัวที่จะพูด'},
   {t:'ปล่อยไป เดี๋ยวก็ซา',k:'tech',pc:0,fx:{pop:-3,stab:-2},h:'ข่าวปลอมลุกลาม',r:'ความตื่นตระหนกบานปลาย'}]};
}

/* ===================== 7. ลงพื้นที่และ ครม.สัญจร ===================== */
function visitAgenda(r,big){ const e=regionVisitEvent(r,big); if(e && G.turnEvents){ G.turnEvents.push(e); } }
function visit(r, big){
  if(G.visit.year!==G.year) G.visit={year:G.year,used:0,big:false};
  G.visit.log=G.visit.log||[]; const n0=(G.turnEvents||[]).length;
  if(big){ if(G.visit.big){ G.flash='⚠️ ครม.สัญจรได้ปีละ 1 ครั้ง ปีนี้ใช้แล้ว'; return; } if(G.pc<3){ G.flash=whyPC(3); return; }
    G.visit.big=true; G.pc-=3; G.s.cash=clamp(G.s.cash-3*secM()); bumpRegion({[r]:3}); G.s.eco=clamp(G.s.eco+1); G.bureau=Math.min(100,(G.bureau??50)+1);
    let sites=0; Object.keys(SITES).filter(id=>SITES[id].r===r).forEach(id=>{ G.ready=G.ready||{}; G.ready[id]=Math.min(100,(siteReady(id)||0)+5); sites++; });
    G.flash=''; visitAgenda(r,true); const e=(G.turnEvents||[]).length>n0?G.turnEvents[G.turnEvents.length-1]:null; G.visit.log.push({r,big:true,ev:e?e.title:null,rp:3});
    G.flash=`✅ 🚐 ครม.สัญจร${RG[r].n}เสร็จแล้ว · ฐานเสียง +5 · อนุมัติโครงการในพื้นที่ เศรษฐกิจ +1${sites?` · เมืองเจ้าภาพในภาคพร้อมขึ้น +5 (${sites} เมือง)`:''} · ราชการประสานงานดีขึ้น · ใช้ 🎖️3 💸3${e?` · ชาวบ้านยื่น "${e.title}" เข้าแฟ้มวาระ`:''}`; }
  else { if(G.visit.used>=2){ G.flash='⚠️ ลงพื้นที่ได้ปีละ 2 ครั้ง ปีนี้ใช้ครบแล้ว'; return; } if(G.pc<1){ G.flash=whyPC(1); return; }
    G.visit.used++; G.pc-=1; G.s.cash=clamp(G.s.cash-1*secM()); let rp=4, inc=null;
    const risk=(r==='south'?.04:.01)*secM(); if(Math.random()<risk){ G.s.stab=clamp(G.s.stab-3); G.s.pop=clamp(G.s.pop+3); rp+=2; inc='🚨 มีเหตุระเบิดใกล้จุดที่นายกฯ ลงพื้นที่ ท่านปลอดภัย แต่ทั้งประเทศตกใจ (เสถียรภาพ −3 ความนิยม +3)'; }
    else { const I=VINC.find(x=>Math.random()<x.p); if(I){ for(const k in I.fx) G.s[k]=clamp(G.s[k]+I.fx[k]); rp+=I.rp; inc=I.t; } }
    bumpRegion({[r]:rp}); G.flash=''; visitAgenda(r,false); const e=(G.turnEvents||[]).length>n0?G.turnEvents[G.turnEvents.length-1]:null; G.visit.log.push({r,big:false,ev:e?e.title:null,rp});
    G.flash=`✅ 👟 ลงพื้นที่${RG[r].n}เสร็จแล้ว · ฐานเสียง +${rpD(rp)} · ใช้ 🎖️1 💸1 (รปภ.)${inc?' · '+inc:''}${e?` · ชาวบ้านยื่น "${e.title}" เข้าแฟ้มวาระ`:''}`; }
}

/* ===================== 8. ระบบราชการ ===================== */
function bureauMult(){ return .6 + G.bureau/125; }
function secEvent(){
  return {id:'sec'+G.year,cat:'ระบบราชการ',yr:'การแต่งตั้งประจำปี',system:true,title:'แต่งตั้งปลัดกระทรวงและอธิบดี',
   d:`ตำแหน่งระดับสูงของข้าราชการว่างหลายสิบตำแหน่ง ใครได้นั่งจะกำหนดว่านโยบายของท่านจะเกิดขึ้นจริงหรือไม่ (ประสิทธิภาพราชการตอนนี้ ${Math.round(G.bureau)})`,c:[
   {t:'คัดเลือกตามผลงานและความสามารถ',k:'law',pc:8,bur:6,fx:{},fac:{house:-6},h:'แต่งตั้งข้าราชการตามคุณธรรม',r:'ข้าราชการมีกำลังใจ นโยบายเดินเร็วขึ้น'},
   {t:'ตามอาวุโส ไม่ทำให้ใครเสียหน้า',k:'tech',pc:2,bur:1,fx:{},h:'แต่งตั้งตามอาวุโส',r:'ราบรื่น แต่ไม่มีอะไรเปลี่ยน'},
   {t:'วางคนของพรรคและคนที่ภักดีต่อรัฐบาล',k:'grey',pc:0,bur:-5,fx:{cor:3},fac:{house:8,cap:4},h:'ปลัดสายการเมืองยึดกระทรวง',r:'สั่งได้ทันใจ แต่ระบบคุณธรรมพัง'}]};
}
function guiltChance(){
  const greys=G.log.filter(l=>['grey','traffic','gamble'].includes(l.k)).length;
  return Math.max(.05, Math.min(.85, .1 + (G.s.cor-40)/100 + greys*.03));
}
function ethicsEvent(){
  const pool=ETHICS.filter(e=>!G.ethDone.includes(e.id)); if(!pool.length) return null; const E=pick(pool); G.ethDone.push(E.id);
  const guilty = Math.random()<guiltChance();
  const indepOK = Math.max(.4, Math.min(.97, .55 + G.s.law/150));     // องค์กรอิสระที่น่าเชื่อถือจะตัดสินตามหลักฐาน
  const press = G.press/100;                                          // สื่อเสรีขุดคุ้ยเก่ง โกหกยาก
  const truth = guilty
    ? `ความจริงที่มีแต่ท่านรู้: ท่านทำจริง (เกิดจากประวัติการเลือกดีลสีเทาและคอร์รัปชันในรัฐบาลของท่าน)`
    : `ความจริงที่มีแต่ท่านรู้: ท่านไม่ได้ทำ เป็นการใส่ร้ายหรือเข้าใจผิด`;
  const c = guilty ? [
    {t:E.a+' และยอมรับความผิดพลาด',k:'law',pc:6,fx:{pop:-4,law:2},trustG:4,h:'นายกฯ ยอมรับและแก้ไข',r:'เจ็บ แต่ความซื่อตรงทำให้เรื่องไม่บานปลาย เรื่องนี้ยังค้างอยู่ 1 เรื่อง'},
    {t:E.b,k:'grey',pc:0,p:Math.max(.15,.65-press*.45),fx:{cor:3},h:'เรื่องเงียบลง',r:'รอดตัวไปครั้งนี้ (ยิ่งสื่อเสรี ยิ่งโกหกยาก)',ff:{pop:-6,cor:4,law:-3},strikeF:2,trustF:-12,fh:'สื่อขุดเจอหลักฐาน! ผู้ร้องยื่นศาล',fr:'คำแก้ตัวพัง ความน่าเชื่อถือดิ่ง'},
    {t:'ใช้อำนาจกดดันองค์กรอิสระให้เรื่องเงียบ',k:'force',pc:4,p:Math.max(.2,.85-G.s.law/120),fx:{law:-6,cor:4},grp:{indep:10},h:'องค์กรอิสระไม่รับเรื่อง',r:'รอดตัว แต่ระบบตรวจสอบพัง',ff:{law:-6,pop:-5},strikeF:2,fh:'แฉ! นายกฯ แทรกแซงองค์กรอิสระ',fr:'กลายเป็นเรื่องใหญ่กว่าเดิม'}
  ] : [
    {t:'ยื่นหลักฐานทั้งหมดให้ ป.ป.ช. ตรวจสอบอย่างเปิดเผย',k:'law',pc:5,p:indepOK,fx:{pop:2,law:1},trustG:4,h:'ป.ป.ช. ยืนยันนายกฯ บริสุทธิ์',r:'ความโปร่งใสกลายเป็นจุดแข็ง',ff:{pop:-3},strikeF:1,unjust:1,fh:'องค์กรอิสระชี้มูลทั้งที่หลักฐานอ่อน',fr:`องค์กรอิสระที่ถูกการเมืองแทรกแซงตัดสินไม่เป็นธรรม (โอกาสถูกตัดสินอย่างเป็นธรรมขึ้นกับระดับนิติธรรม ${G.s.law})`},
    {t:'ฟ้องหมิ่นประมาทผู้กล่าวหา',k:'force',pc:3,p:.75,fx:{law:-2},press:-3,grp:{youth:3},h:'ศาลสั่งผู้กล่าวหาขอโทษ',r:'ชนะคดี แต่ถูกมองว่าฟ้องปิดปาก',ff:{pop:-3},fh:'คดีลากยาว ข่าวลือยิ่งแพร่',fr:'คนเริ่มเชื่อข่าวลือมากขึ้น'},
    {t:'เพิกเฉย ไม่ชี้แจง เพราะไม่ได้ทำ',k:'tech',pc:0,p:.6,fx:{},h:'ข่าวเงียบไปเอง',r:'คนลืมไปในไม่กี่สัปดาห์',ff:{pop:-4},strikeF:1,unjust:1,fh:'ความเงียบถูกตีความว่ายอมรับ',fr:'ฝ่ายค้านยื่นเรื่องต่อ ป.ป.ช. แทน'}
  ];
  return {id:'eth_'+E.id,cat:'จริยธรรมนายกฯ',yr:'ผลประโยชน์ทับซ้อน',system:true,noatk:!guilty,title:`⚖️ ${E.t}`,d:`${E.d}<br>🔒 ${truth}`,html:true,guilty,c};
}
function courtOustEvent(){
  const p=Math.max(.15,Math.min(.95,.7-G.strikes*.12+(G.s.law-50)/300+(G.unjust||0)*.12));
  return {id:'oust'+G.year,cat:'ศาลรัฐธรรมนูญ',yr:'คดีจริยธรรมร้ายแรง',system:true,noatk:true,title:'ศาลรับคำร้องให้นายกฯ พ้นตำแหน่ง',
   d:`จากเรื่องจริยธรรมที่สะสม ${G.strikes} เรื่อง ผู้ร้องยื่นศาลรัฐธรรมนูญให้วินิจฉัยว่าท่านขาดคุณสมบัติ ถ้าแพ้ ท่านจะพ้นตำแหน่งทันที (โอกาสรอดประมาณ ${Math.round(p*100)}%)`,c:[
   {t:'สู้คดีตามกระบวนการ ยอมรับคำวินิจฉัย',k:'law',pc:6,p:p,fx:{law:3},h:'ศาลยกคำร้อง นายกฯ ไปต่อ',r:'รอดอย่างเฉียดฉิว แต่ต้องระวังเรื่องจริยธรรมต่อไป',ff:{END:'ousted'},fh:'ศาลสั่งพ้นตำแหน่ง!',fr:'จบเส้นทางนายกฯ ด้วยคดีจริยธรรม'},
   {t:'ปลุกมวลชนกดดันศาล',k:'force',pc:4,p:p+.08,fx:{law:-8,stab:-6},h:'ศาลยกคำร้องท่ามกลางแรงกดดัน',r:'รอด แต่ระบบตุลาการบอบช้ำ',ff:{END:'ousted'},fh:'ศาลสั่งพ้นตำแหน่ง!',fr:'แรงกดดันไม่ได้ผล'}]};
}

/* ===================== 10. ตัวเลขเศรษฐกิจจริง ===================== */
function calcInd(prevEco){
  const s=G.s, d=s.eco-(prevEco===undefined?s.eco:prevEco);
  G.ind = {
    gdp: Math.round((1.8 + (s.eco-50)/14 + d*.35)*10)/10,
    inf: Math.round((1.5 + (G.tax?(G.tax.vat-1)*.8:0) + (s.cash<20?1:0) + (G.debt>70?.6:0) + (Math.random()-.5))*10)/10,
    unemp: Math.round(Math.max(.5, 1.2 + (50-s.eco)/14 - (typeof hdCut==='function'?hdCut():0))*10)/10,
    pov: Math.round(Math.max(2, 6.5 + (50-s.pop)/8 - (s.eco-50)/12 - ((G.soc?G.soc.home:45)-45)/20)*10)/10,
    debt: Math.round(G.debt)
  };
}
function relAdd(o){ if(!o) return; for(const k in o) if(G.rel[k]!==undefined) G.rel[k]=Math.max(0,Math.min(100,G.rel[k]+o[k])); }
function runNeigh(){
  const s=G.s;
  if(G.cult==='nation'){ s.pop=clamp(s.pop+.5); relAdd({kh:-2}); s.img=clamp(s.img-.2); }
  if(G.cult==='shared'){ relAdd({kh:2,la:1}); s.img=clamp(s.img+.3); s.pop=clamp(s.pop-.3); }
  if(G.cult==='soft'){ s.img=clamp(s.img+.6); s.cash=clamp(s.cash-1); relAdd({kh:.5}); }
  REGCOOP.forEach(R=>{ if(G.coop.includes(R.id)){ if(R.yb) for(const k in R.yb) s[k]=clamp(s[k]+R.yb[k]); if(R.yrel) relAdd(R.yrel); } });
  NEIGH.forEach(n=>{ s.eco=clamp(s.eco+(G.rel[n.id]-50)/250); G.rel[n.id]+=(50-G.rel[n.id])*.04; });
}
function khDispEvent(){
  const pool=KHDISP.filter(x=>!G.khDone.includes(x.id)); if(!pool.length) return null; const X=pick(pool); G.khDone.push(X.id);
  return {id:'khd_'+X.id,raw:true,cat:'ไทย–กัมพูชา · วัฒนธรรม',yr:X.yr,title:`🇹🇭🇰🇭 ${X.t}`,d:X.d+` (นโยบายวัฒนธรรมตอนนี้: ${CULT[G.cult].i} ${CULT[G.cult].n} · ความสัมพันธ์กับกัมพูชา ${Math.round(G.rel.kh)})`,c:X.c.map(c=>({...c}))};
}
function khClashEvent(){
  return {id:'khclash'+G.year,cat:'ไทย–กัมพูชา · ชายแดน',yr:'ความสัมพันธ์ตกต่ำ',system:true,title:'ปะทะชายแดนไทย–กัมพูชารอบใหม่',
   d:`ความสัมพันธ์ที่ตกต่ำ (${Math.round(G.rel.kh)}/100) ทำให้เกิดการยิงปะทะตามแนวชายแดน ชาวบ้านต้องอพยพหลายหมื่นคน`,c:[
   {t:'ตอบโต้ทางทหารเต็มกำลัง',k:'mil',pc:3,fx:{mil:4,pop:4,eco:-3,intl:-3},rel:{kh:-10},mr:2,reg:{east:-2,isan:-2},h:'ไทยตอบโต้! ปืนใหญ่คำรามแนวชายแดน',r:'กระแสรักชาติพุ่ง การค้าชายแดนหยุดชะงัก'},
   {t:'หยุดยิงผ่านอาเซียน และตั้งผู้สังเกตการณ์',k:'foreign',pc:8,fx:{intl:4,pop:-3},rel:{kh:10},h:'อาเซียนเป็นตัวกลางหยุดยิง',r:'สันติภาพกลับมา ฝ่ายชาตินิยมไม่พอใจ'},
   {t:'ปิดด่านทุกจุด ตัดการค้า',k:'nation',pc:2,fx:{eco:-4,pop:2},rel:{kh:-6},reg:{east:-3},h:'ปิดด่านไทย–กัมพูชาทั้งหมด',r:'พ่อค้าชายแดนสองฝั่งเดือดร้อน'}]};
}
/* ===================== คู่แข่งในภูมิภาค: เวียดนาม ===================== */
function thaiComp(){
  const s=G.s, dv=['mhe','moe','ind','des'].reduce((a,k)=>a+(G.dev[k]||50),0)/4;
  return Math.round(.4*s.eco + .2*s.intl + .2*dv + .2*(100-s.cor));
}
function rivalRank(){ const t=thaiComp(); return 1+RIVALS.filter(r=>G.rival[r.id]>t).length; }
function rivalFx(){
  const t0=thaiComp(), rk=rivalRank(); let eco=0;
  RIVALS.forEach(r=>{ eco+=r.w*Math.max(-.7,Math.min(.4,(t0-G.rival[r.id])/25)); });
  const img = rk>=4?-.6:rk<=2?.4:0, intl = rk<=2?.3:rk>=5?-.4:0;
  return {eco:Math.round(eco*10)/10, img, intl, rk, gig: rk<=2?.55:rk>=4?.3:.45};
}
function runRival(){
  const t0=thaiComp(); G.rivalNews=[];
  const fx=rivalFx(); G.s.img=clamp(G.s.img+fx.img); G.s.intl=clamp(G.s.intl+fx.intl);
  RIVALS.forEach(r=>{
    G.rival[r.id]=Math.min(97, G.rival[r.id] + r.g[0] + Math.random()*(r.g[1]-r.g[0]) + (G.rel[r.id]!==undefined?(G.rel[r.id]-50)/200:0));
    const gap=t0-G.rival[r.id];
    G.s.eco=clamp(G.s.eco + r.w*Math.max(-.7,Math.min(.4,gap/25)));
    const key=r.id+'_'+(gap>0?'ahead':'behind'), was=G.passed.includes(r.id);
    if(gap>0 && !was){ G.passed.push(r.id); if(G.year>1){ ach(`ไทยแซง${r.n}ด้านความสามารถในการแข่งขัน`); G.rivalNews.push(`✅ ไทยแซง ${r.i} ${r.n}`); } }
    if(gap<=0 && was){ G.passed=G.passed.filter(x=>x!==r.id); ach(`${r.n}แซงไทยด้านความสามารถในการแข่งขัน`, false); G.rivalNews.push(`❌ ${r.i}${r.n}แซงไทย`); }
  });
}
function rivalEvent(){
  const t=thaiComp(); const ahead=RIVALS.filter(r=>G.rival[r.id]>t+3); if(!ahead.length) return null;
  const R=pick(ahead), E=pick(R.edges), sector=pick(E.sec);
  const c=[
   {t:'แข่งด้วยสิทธิประโยชน์ BOI และที่ดินราคาพิเศษ',k:'foreign',pc:4,fx:{cash:-6,eco:2},rival:3,h:'ไทยทุ่มสิทธิประโยชน์ดึงทุนคืน',r:'ได้ทุนบางส่วนกลับมา แต่ต้องจ่ายแพง'},
   {t:'ยกระดับทักษะแรงงานและปลดล็อกกฎระเบียบที่ล่าช้า',k:'tech',pc:10,fx:{cash:-3,law:1},rival:5,bur:3,h:'ไทยปฏิรูปเพื่อแข่งระยะยาว',r:'ไม่ได้ผลทันที แต่ไทยจะแข่งได้ดีขึ้นในอนาคต'}];
  if(E.ctr) c.push({...E.ctr, t:'🎯 '+E.ctr.t});
  c.push({t:`จับมือ${R.n}แบ่งห่วงโซ่การผลิต แทนการแข่งกันเอง`,k:'foreign',pc:6,fx:{eco:1,intl:2},rel:G.rel[R.id]!==undefined?{[R.id]:6}:{},rival:1,h:`ไทย–${R.n}ร่วมห่วงโซ่อุปทาน`,r:'ได้ส่วนแบ่งเล็กลง แต่พัฒนาไปพร้อมกัน'});
  c.push({t:'ยอมรับ เน้นอุตสาหกรรมที่ไทยถนัดแทน',k:'tech',pc:0,fx:{eco:-2},h:`ไทยเสียโครงการให้${R.n}`,r:'ช่องว่างกับคู่แข่งกว้างขึ้น'});
  return {id:'rv'+R.id+G.year,cat:'คู่แข่งการพัฒนา',yr:`การแข่งขันดึงทุนกับ${R.n}`,system:true,title:`${R.i} ${sector}เลือก${R.n}แทนไทย`,rv:R.id,
   d:`นักลงทุนให้เหตุผลว่า${R.n}มีจุดแข็งเรื่อง "${E.n}" (ความสามารถในการแข่งขัน ไทย ${t} · ${R.n} ${Math.round(G.rival[R.id])})${E.ctr?' ตัวเลือกที่มี 🎯 คือการแก้ตรงจุดแข็งนี้':''}`,c};
}
function coopStatus(R){ if(G.coop.includes(R.id)) return 'done'; if(R.need==='notNation' && G.cult==='nation') return 'blocked'; if(G.pc<R.cost.pc) return 'nopc'; return 'ok'; }
function startCoop(id){
  const R=REGCOOP.find(r=>r.id===id); if(coopStatus(R)!=='ok') return;
  G.pc-=R.cost.pc; G.s.cash=clamp(G.s.cash-R.cost.cash); G.coop.push(id); relAdd(R.rel);
  if(R.fx) for(const k in R.fx) G.s[k]=clamp(G.s[k]+R.fx[k]);
  const al=R.al&&R.al[G.align]; if(al) for(const k in al) G.s[k]=clamp(G.s[k]+al[k]);
  if(R.grp) grpReact({grp:R.grp}); if(R.pty) partyReact({pty:R.pty}); if(R.reg) bumpRegion(R.reg);
  if(R.rv) for(const k in R.rv) G.rival[k]+=R.rv[k];
  ach(`เริ่ม${R.n}`); G.log.push({year:G.year, ev:'ความร่วมมือในภูมิภาค', ch:R.n, k:'foreign', ok:true, harm:[]});
  G.flash=`🤝 เริ่ม${R.n}`; checkCollapse();
}
function markLegis(e){ if(!e||!e.c) return e; e.c.forEach(c=>{ if(c.legis===undefined){ c.legis = LEGIS_K.includes(c.k) && baseCost(c)>=6; c._la=1; } }); return e; }
// อำนาจในสภา: ยิ่งเสียงรัฐบาลมาก ยิ่งผลักดันกฎหมายง่ายและถูก
function effSeats(){ return G.seats ? coalSeats() - G.coalition.reduce((a,id)=>a+(G.pty[id].h>65?G.seats[id]*0.5:0),0) - (G.fac?facRebelSeats():0) : 300; }
function seatMult(){ const e=effSeats(); return e>=375?0.7: e>=300?0.85: e>=251?1: 1.35; }
/* b213: ป้ายสถานะรัฐบาลอิงเลขที่นั่งจริงของฝ่ายรัฐบาล (เกินครึ่ง 250) · ความเปราะบางจากพรรคร่วมไม่พอใจหรือมุ้งแตกแถวแยกแสดงต่างหาก (houseRisk) ไม่ปนกับป้าย */
function seatClass(n){ return n>=375?'เสียงข้างมากเด็ดขาด':n>=300?'เสียงข้างมากมั่นคง':n>=271?'เสียงข้างมาก':n>=251?'เสียงปริ่มน้ำ':'รัฐบาลเสียงข้างน้อย'; }
function houseLabel(){ if(G.preElection) return 'โพลก่อนเลือกตั้ง'; return seatClass(G.seats?coalSeats():300); }
function houseRisk(){ if(G.preElection||!G.seats) return ''; const c=coalSeats(), e=Math.round(effSeats()); if(c-e<10) return ''; const sour=(G.coalition||[]).filter(id=>G.pty[id]&&G.pty[id].h>65).length, reb=G.fac?Math.round(facRebelSeats()):0;
  return `⚠️ เสียงที่ไว้ใจได้จริงราว ${e} จาก ${c}${sour?` · พรรคร่วมไม่พอใจ ${sour} พรรค`:''}${reb?` · ส.ส. มุ้งที่อาจแตกแถว ${reb}`:''}${e<251?' · ถ้าแตกแถวพร้อมกันอาจแพ้โหวต':''}`; }

function electionEvent(snap, first){
  const sh=polls();
  const pl=['gov',...OPP].map(id=>`${PT[id].icon}${PT[id].name} ${Math.round(sh[id])}%`).join(' · ');
  const ev = {id:'election'+G.year+(snap?'s':'')+(first?'f':''),cat:'การเลือกตั้ง',yr:first?'การเลือกตั้งทั่วไป':snap?'เลือกตั้งก่อนกำหนด':'ครบสมัย 4 ปี',title:first?'วันเลือกตั้งที่พาท่านเข้าทำเนียบ':snap?'เลือกตั้งใหม่หลังยุบสภา':'ศึกเลือกตั้งใหญ่',system:true,
   d:`ระบบเลือกตั้งแบบไทย: ส.ส.แบ่งเขต 400 ที่นั่ง (ใครได้คะแนนสูงสุดในเขตชนะ) และบัญชีรายชื่อ 100 ที่นั่ง (แบ่งตามสัดส่วนคะแนนทั้งประเทศ) ต้องได้ 251 จาก 500 ที่นั่งเพื่อตั้งรัฐบาลพรรคเดียว โพลล่าสุด: ${pl}`,c:[
    {t:'เลือกตั้งอย่างบริสุทธิ์ยุติธรรม แล้วแต่ประชาชนตัดสิน',k:'law',pc:6,elec:0,fx:{stab:4,law:6,intl:5},h:'',r:''},
    {t:'อัดฉีดหัวคะแนน ซื้อเสียงทุกเขต',k:'grey',elec:8,fx:{cor:15,cash:-8,law:-10},h:'',r:''},
    {t:'เคาะประตูทุกเขต ส.ส. และอาสาสมัครลงพื้นที่ถึงบ้าน',k:'tech',pc:8,elec:3,fx:{pop:2,cash:-2},h:'',r:''},
    {t:'ทุ่มโฆษณาโซเชียลและอินฟลูเอนเซอร์',k:'tech',pc:4,elec:Math.round(Math.max(0,(55-G.grp.youth)/8)+1),fx:{cash:-4},h:'',r:''},
    {t:`ดีเบตทุกเวที ขายผลงานรัฐบาล (ได้ผลตามผลงานจริง)`,k:'law',pc:5,elec:Math.round((G.s.eco+G.s.pop+G.s.law-150)/12),fx:{img:1},h:'',r:''},
    {t:'ดูดบ้านใหญ่และ ส.ส. คู่แข่งย้ายเข้าพรรค',k:'deal',pc:6,elec:5,fx:{cor:5,cash:-4},fac:{house:8,young:-6},h:'',r:''},
    {t:'ปล่อยไอโอโจมตีคู่แข่ง',k:'grey',pc:2,elec:4,p:.6,fx:{law:-3,cor:2},ff:{law:-6,pop:-8,img:-4},press:-4,h:'',r:'',fh:'',fr:''},
    ...(G.evote?[{t:'📱 สั่งทีมไอทีแทรกแซงระบบเลือกตั้งดิจิทัล ปรับคะแนนบางเขต',k:'grey',pc:4,elec:12,p:Math.max(.15,.75-(G.evShield||0)*.3-G.s.law/250),fx:{cor:6,law:-6},ff:{law:-20,intl:-15,pop:-15,stab:-10,cor:8},failStrike:1,h:'',r:'',fh:'',fr:''},
      {t:'📱 ล็อกระบบป้องกันการแทรกแซงเข้มงวด ให้ผู้สังเกตการณ์นานาชาติตรวจทุกขั้น',k:'law',pc:8,elec:2,fx:{law:6,intl:6,stab:3,cash:-3},set:{evShield:1},h:'',r:''}]:[]),
    {t:'ใช้กลไกรัฐ ข้าราชการ และวุฒิสภาช่วยหาเสียง',k:'mil',elec:5,fx:{law:-12,pop:-6,mil:5},pty:{mil:{h:-8}},h:'',r:''},
    {t:'เลื่อนเลือกตั้ง อ้างความมั่นคงและสถานการณ์พิเศษ',k:'royal',fx:{law:-20,pop:-15,intl:-10,mil:5,stab:-5},pty:{old:{h:5},con:{h:-3},popu:{h:15},mil:{h:-5}},h:'เลื่อนเลือกตั้งไม่มีกำหนด!',r:'สภาเดิมทำหน้าที่ต่อ ชาวโลกจับตา ฝ่ายค้านโกรธจัด'}]};
  if(first) ev.c = ev.c.filter(c=>!/กลไกรัฐ|เลื่อนเลือกตั้ง|📱/.test(c.t));
  return ev;
}
function coupEventBase(){
  return {id:'coup'+G.year,cat:'วิกฤตอำนาจ',yr:'2490 / 2549 / 2557',title:'รถถังเคลื่อนออกจากกรม',d:'มีรายงานว่ากองกำลังหลายหน่วยเคลื่อนพลเข้ากรุงเทพฯ ผู้บัญชาการเหล่าทัพไม่รับสายท่าน ทุกนาทีมีความหมาย',coup:true,c:[
    {t:'เอาใจกองทัพ: ขึ้นงบ ซื้ออาวุธ เลื่อนยศตามโผทหาร',k:'mil',pc:10,fx:{mil:22,cash:-12,law:-5},h:'วิกฤตจบที่โต๊ะอาหาร',r:'กองทัพพอใจ — ครั้งนี้'},
    {t:'ปลุกประชาชนออกมาปกป้องรัฐบาลจากการเลือกตั้ง',k:'law',pc:15,p:'pop',fx:{law:10,pop:5,mil:8,stab:5},h:'ประชาชนนับแสนขวางรถถัง!',r:'กองทัพถอยกลับกรมกอง',ff:{END:'coup'},fh:'รัฐประหาร!',fr:'ประชาชนออกมาไม่มากพอ'},
    {t:'ปลด ผบ.ทบ. แบบสายฟ้าแลบ',k:'force',pc:12,p:.35,fx:{mil:15,law:5,stab:3},h:'ปลด ผบ.ทบ. สำเร็จ! ขั้วอำนาจใหม่ในกองทัพ',r:'ท่านได้คนของตัวเองคุมกองทัพ',ff:{END:'coup'},fh:'รัฐประหาร!',fr:'คำสั่งปลดไม่ทันการณ์'},
    {t:'ยุบสภาทันที คืนอำนาจก่อนถูกยึด',k:'law',pc:8,p:.7,fx:{stab:8,law:5,pop:-3,mil:10},h:'ยุบสภา! ทหารไม่มีข้ออ้าง',r:'เดิมพันว่ากองทัพจะไม่กล้ายึดอำนาจจากรัฐบาลรักษาการ',ff:{END:'coup'},fh:'รัฐประหาร!',fr:'กองทัพเคลื่อนพลต่อแม้จะยุบสภาแล้ว'}]};
}
function stageEvent(m){
  const M=MD[m.id], st=M.stages[m.stage];
  return {...st, id:m.id+'_s'+m.stage, cat:`ภารกิจใหญ่ ${M.icon} ${M.title}`, yr:`ขั้นที่ ${m.stage+1}/${M.stages.length}`, mission:m.id};
}

function projEvent(p){
  const P=PD[p.id];
  return {...P.mid, id:p.id+'_mid', cat:`โครงการชาติ ${P.icon} ${P.title}`, yr:`ระหว่างก่อสร้าง · เสร็จปีที่ ${p.start+P.years}`, project:p.id};
}
function provCand(){
  const used=G.provs.map(p=>p.n).concat((G.provQ||[]).map(q=>q.c&&q.c.n)).concat(G._provY&&G._provY.y===G.year?G._provY.n:[]); /* b167: กันอำเภอเดิมโผล่ซ้ำในปีเดียว */
  const pool=[]; for(const r in PROV_CAND) PROV_CAND[r].forEach(c=>{ if(!used.includes(c.n)) pool.push({...c,r}); });
  return pool.length?pick(pool):null;
}
function provEvent(c, again){
  c=c||provCand(); if(!c) return null;
  if(!G._provY||G._provY.y!==G.year) G._provY={y:G.year,n:[]}; if(G._provY.n.includes(c.n)) return null; G._provY.n.push(c.n);
  const R=RG[c.r], prev=G.provs.length?` หลังจากรัฐบาลเพิ่งตั้งจังหวัด${G.provs[G.provs.length-1].name} หลายอำเภอบอกว่า "ทำไมเราไม่ได้บ้าง"`:'';
  const total=77+G.provs.length;
  return {id:'prov_'+c.n+'_'+G.year,cat:'ม็อบและข้อเรียกร้อง 📣',yr:`${R.icon} ${R.n} · ข้อเรียกร้องแยกจังหวัด`,raw:true,
   title:again?`ชาว${c.n}กลับมาทวง ขอแยกเป็นจังหวัดอีกครั้ง`:`ชาว${c.n}ชุมนุมขอแยกจาก${c.from} ตั้งเป็นจังหวัดใหม่`,
   d:`${c.why}${prev} ตอนนี้ไทยมี ${total} จังหวัด การตั้งจังหวัดใหม่ต้องออกเป็น พ.ร.บ. ผ่านสภา และต้องมีงบสร้างศาลากลางและอัตราข้าราชการใหม่ทั้งชุด${again?' ครั้งนี้คนมามากกว่าเดิมเพราะรู้สึกว่ารัฐบาลซื้อเวลา':''}`,c:[
   {t:`ยื่นร่าง พ.ร.บ.ตั้งจังหวัด${c.n} เข้าสภา`,k:'populist',legis:true,pc:12,fx:{cash:-6,pop:1,stab:1},reg:{[c.r]:3},grp:{indep:2},prov:{n:c.n,from:c.from,r:c.r},h:`สภาผ่าน พ.ร.บ.ตั้งจังหวัดที่ ${total+1}`,r:`ชาว${c.n}จุดพลุฉลอง แต่คนใน${c.from}ไม่พอใจที่เสียพื้นที่และรายได้ คะแนนทั้งภาคจึงขึ้นไม่มาก และจังหวัดใหม่ต้องใช้งบตั้งต้นทุกปี อำเภออื่นที่อยากแยกบ้างกำลังจับตา`},
   {t:'ตั้งคณะกรรมการศึกษาความเหมาะสม 2 ปี',k:'law',pc:4,fx:{stab:1},reg:{[c.r]:1},provDelay:c,h:'รัฐบาลตั้งกรรมการศึกษาการแยกจังหวัด',r:'ม็อบสลายตัว แต่ทุกคนรู้ว่าอีก 2 ปีเรื่องนี้จะกลับมา'},
   {t:`ไม่แยกจังหวัด แต่ตั้งศาลากลางสาขาและให้งบตรงถึงอำเภอ${c.n}`,k:'tech',pc:6,fx:{cash:-4,stab:1},reg:{[c.r]:1},bur:2,h:`ศูนย์ราชการสาขาที่${c.n}`,r:'คนในพื้นที่ติดต่อราชการง่ายขึ้น แกนนำบางส่วนยังไม่พอใจ แต่ส่วนใหญ่รับได้'},
   {t:'ปฏิเสธ ชี้ว่าจังหวัดใหม่เพิ่มภาระงบข้าราชการ',k:'law',pc:0,fx:{pop:-1},provDelay:c,provWait:3,h:'รัฐบาลปัดตกข้อเรียกร้องแยกจังหวัด',r:`ชาว${c.n}ผิดหวัง แต่คนส่วนใหญ่ใน${c.from}และ${R.n}ไม่ได้อยากให้แยกอยู่แล้ว ฐานเสียงทั้งภาคจึงไม่กระทบ แกนนำประกาศว่าจะกลับมาใหม่`}]};
}
function provBudgetEvent(i){
  const P=G.provs[i]; if(!P) return null; const R=RG[P.r];
  return {id:'provb_'+i+'_'+G.year,cat:'ม็อบและข้อเรียกร้อง 📣',yr:`${R.icon} ${R.n} · จังหวัดใหม่`,raw:true,title:`จังหวัด${P.name}ทวงงบศาลากลาง โรงพยาบาลศูนย์ และสนามบิน`,
   d:`ผ่านมาหนึ่งปี จังหวัด${P.name}ยังใช้อาคารเช่าเป็นศาลากลาง ไม่มีโรงพยาบาลศูนย์ และข้าราชการยังโอนมาไม่ครบ ชาวบ้านบอกว่า "แยกแล้วแต่ไม่ได้อะไร" ขณะที่${P.from}ก็ขอเงินชดเชยรายได้ที่หายไป`,c:[
   {t:'ทุ่มงบตั้งต้นครบชุด ทั้งศาลากลาง โรงพยาบาล และถนน',k:'populist',pc:6,fx:{cash:-8,pop:2,eco:1},reg:{[P.r]:5},h:`จังหวัด${P.name}ได้งบตั้งต้นครบ`,r:'จังหวัดใหม่เดินหน้าได้จริง แต่ภาคอื่นเริ่มถามหางบแบบเดียวกัน'},
   {t:'ทยอยให้งบตามแผน 5 ปี',k:'law',pc:3,fx:{cash:-3},reg:{[P.r]:1},h:'งบจังหวัดใหม่แบบทยอยจ่าย',r:'ช้าแต่ไม่หนักคลัง คนในพื้นที่บ่นแต่รอได้'},
   {t:'ให้จังหวัดหารายได้เองจากภาษีท้องถิ่น',k:'tech',pc:2,fx:{pop:-1},reg:{[P.r]:-2},h:`จังหวัด${P.name}ถูกปล่อยให้ดิ้นเอง`,r:'ผู้ว่าฯ คนแรกลาออกกลางคัน ชาวบ้านรู้สึกถูกหลอก'}]};
}
function protestEvent(){
  G.protDone=G.protDone||{};
  const pool=[{id:'prov',w:.9+.4*(G.provDemand||0)},...PROTESTS].filter(p=>!(G.protDone[p.id]>G.year-3));
  if(!pool.length) return null;
  const pw=p=>p.w*seenW(['pr_'+p.id,p.id]); let tot=pool.reduce((a,p)=>a+pw(p),0), r=Math.random()*tot; const P=pool.find(p=>(r-=pw(p))<=0)||pool[0];
  G.protDone[P.id]=G.year;
  if(P.id==='prov') return provEvent();
  const e=P.ev(); e.id='pr_'+P.id+'_'+G.year; e.raw=true;
  if(P.id==='gender' && G.gender==='q'){ e.d+=' ชุมชนจับตาว่านายกฯ ที่เป็น LGBTQ+ จะยืนข้างพวกเขาหรือไม่';
    e.c[0]={...e.c[0],fx:{...e.c[0].fx,intl:5,img:5},trustG:4,r:e.c[0].r+' ชุมชน LGBTQ+ ทั่วโลกยกย่องนายกฯ'};
    e.c[2]={...e.c[2],fx:{...e.c[2].fx,pop:-3},trustF:0,trustG:-8,r:'ชุมชน LGBTQ+ รู้สึกถูกทรยศโดยคนของตัวเอง ฐานเสียงคนรุ่นใหม่หายไปมาก',grp:{youth:12}}; }
  if(P.id==='gender' && G.gender==='f') e.c[0]={...e.c[0],fx:{...e.c[0].fx,img:4}};
  if(P.id==='elder' && G.gender==='f') e.c[1]={...e.c[1],fx:{...e.c[1].fx,pop:3},r:e.c[1].r+' ผู้หญิงสูงวัยที่ไม่มีบำนาญได้ประโยชน์มากที่สุด'};
  return e;
}
function protestTurn(core){
  (G.provQ||[]).filter(q=>q.due<=G.year).forEach(q=>{ const e=q.type==='budget'?provBudgetEvent(q.i):provEvent(q.c,true); if(e) core.push(e); });
  G.provQ=(G.provQ||[]).filter(q=>q.due>G.year);
  if(G.year>1 && Math.random()<0.5){ const e=protestEvent(); if(e) core.push(e); }
  if(G.year>1 && G.provDemand && Math.random()<0.12*G.provDemand && !(G.protDone.prov>=G.year)){ G.protDone.prov=G.year; const e=provEvent(); if(e) core.push(e); }
}
function cleanName(t){ return String(t||'').replace(/[<>&"'`]/g,'').replace(/^จังหวัด/,'').trim().slice(0,20); }

/* ===================== เลขาธิการและที่ปรึกษานายกฯ ===================== */
function advIssues(){
  const s=G.s, out=[], sev=(v,w,c)=>v<=c?'crit':v<=w?'warn':null;
  const add=(id,lv,icon,t,why,rec,acts)=>{ if(lv) out.push({id,lv,icon,t,why,rec,acts}); };
  add('cash',sev(s.cash,28,15),'🏦',`เงินคลังเหลือ ${s.cash}`,'ถ้าถึง 0 รัฐล้มละลายทันที ข้าราชการจะไม่ได้เงินเดือน',0,[
   {t:'ออก พ.ร.ก.กู้เงินฉุกเฉิน',k:'tech',run:'borrow',note:'เงินคลัง +15 · หนี้เพิ่ม'},
   {t:'ชะลอโครงการลงทุนภาครัฐที่ยังไม่เริ่ม',k:'tech',pc:4,fx:{cash:6,eco:-2},note:''},
   {t:'โยกเงินกองทุนรัฐวิสาหกิจและประกันสังคมมาโปะคลังเงียบๆ',k:'shady',pc:2,fx:{cash:12,cor:3},grey:{p:.6,h:'แฉ! รัฐบาลล้วงเงินกองทุนประกันสังคมมาโปะคลัง',fx:{pop:-5,img:-4,intl:-4,law:-3},grp:{labor:12}}}]);
  add('eco',sev(s.eco,28,16),'📈',`เศรษฐกิจทรุดเหลือ ${s.eco}`,'ถ้าถึง 0 ธุรกิจล้มทั้งระบบ',0,[
   {t:'อัดฉีดกระตุ้นเศรษฐกิจและเร่งเบิกจ่ายงบ',k:'populist',pc:6,fx:{cash:-8,eco:5}},
   {t:'ลดค่าธรรมเนียมและเปิดฟรีวีซ่าดึงนักท่องเที่ยว',k:'tech',pc:4,fx:{eco:3,img:1,cash:-2}},
   {t:'ปล่อยทุนสีเทาเข้าประเทศ ไม่ตรวจที่มาเงินลงทุน',k:'grey',pc:2,fx:{eco:6,cor:4},grey:{p:.5,h:'FATF จับตาไทยเป็นแหล่งฟอกเงิน ทุนสีเทาถูกแฉ',fx:{intl:-6,law:-3,img:-3}}}]);
  add('pop',sev(s.pop,28,15),'❤️',`ความนิยมเหลือ ${s.pop}`,'ถ้าถึง 0 ประชาชนลุกฮือขับไล่ และพรรคร่วมจะเริ่มถอย',0,[
   {t:'นายกฯ ลงพื้นที่ ยอมรับข้อผิดพลาด และปรับนโยบายที่คนเดือดร้อน',k:'law',pc:8,fx:{pop:5,stab:1}},
   {t:'แจกเงินเยียวยาทันที',k:'populist',pc:3,fx:{cash:-8,pop:6}},
   {t:'จ้างไอโอปั่นกระแสบนโซเชียล',k:'grey',pc:2,fx:{pop:6,cor:1},grey:{p:.5,io:true}}]);
  add('stab',sev(s.stab,28,15),'🏛️',`เสถียรภาพเหลือ ${s.stab}`,'ถ้าถึง 0 บ้านเมืองจลาจล และกองทัพมีข้ออ้างยึดอำนาจ',0,[
   {t:'ตั้งโต๊ะเจรจาแกนนำม็อบและพรรคร่วมทุกฝ่าย',k:'law',pc:8,fx:{stab:5}},
   {t:'ประกาศ พ.ร.ก.ฉุกเฉิน ห้ามชุมนุม',k:'force',pc:3,fx:{stab:7,law:-4,intl:-2},grp:{youth:8,indep:4}},
   {t:'จ่ายกล้วยพรรคร่วมและ ส.ส. ให้นิ่ง',k:'grey',pc:0,fx:{stab:5,cor:4,cash:-3},coalH:-10,grey:{p:.5,h:'คลิปเสียงจ่ายกล้วย ส.ส. หลุดว่อนโซเชียล',fx:{law:-4,pop:-5,stab:-3}}}]);
  const coupHot = s.mil<=30 || G.milRoy>=70 || G.pty.mil.h>=85;
  add('mil',coupHot?(s.mil<=20||G.milRoy>=80?'crit':'warn'):null,'🪖',`มีสัญญาณรัฐประหาร (แรงหนุนกองทัพ ${s.mil})`,'สายข่าวรายงานว่ามีการเคลื่อนกำลังและนายทหารนัดประชุมลับ',1,[
   {t:'เพิ่มงบกลาโหม และให้ ผบ.ทบ. ร่วมวงตัดสินใจ',k:'mil',pc:3,fx:{mil:8,cash:-4,law:-1}},
   {t:'วางคนสนิทคุมกำลังสำคัญในกรุงเทพฯ',k:'mil',pc:8,fx:{mil:3},loyal:2},
   {t:'แบ่งสัมปทานและเก้าอี้บอร์ดรัฐวิสาหกิจให้นายพล',k:'grey',pc:2,fx:{mil:10,cor:5},grey:{p:.5,h:'แฉบัญชีนายพลนั่งบอร์ดรัฐวิสาหกิจรับเบี้ยประชุม',fx:{law:-4,pop:-4,img:-2}}}]);
  add('cor',s.cor>=82?'crit':s.cor>=70?'warn':null,'🕳️',`คอร์รัปชันสูงถึง ${s.cor}`,'ถ้าถึง 100 รัฐล้มเหลว และวาระทุจริตจะเข้ามาทุกปี ทางยั่งยืนคือตั้งกระทรวงธรรมาภิบาลในแท็บงบ (ลดเองทุกปี) หรือทำสัญญาปราบคอร์รัปชันให้สำเร็จ (−3 ทุกปี)',0,[
   {t:'ให้ ป.ป.ช. สอบทุกกระทรวงและปลดคนผิด',k:'law',pc:10,fx:{cor:-8,stab:-2,law:2},pty:{old:{h:8}}},
   {t:'ตั้งระบบจัดซื้อจัดจ้างแบบเปิดเผยออนไลน์',k:'tech',pc:6,fx:{cor:-4,cash:-2},bur:3},
   {t:'ซื้อสื่อและฟ้องปิดปากนักข่าว ไม่ให้ข่าวทุจริตออก',k:'grey',pc:2,fx:{pop:2,img:2,cor:2},press:-10,grey:{p:.6,h:'นักข่าวต่างประเทศแฉเครือข่ายซื้อสื่อของรัฐบาล',fx:{intl:-4,law:-4,pop:-4}}}]);
  add('intl',sev(s.intl,28,15),'🌏',`ความเชื่อมั่นโลกเหลือ ${s.intl}`,'ถ้าถึง 0 ไทยจะถูกคว่ำบาตร',0,[
   {t:'ส่ง รมว.ต่างประเทศทัวร์ชี้แจง และเชิญทูตเข้าพบ',k:'foreign',pc:6,fx:{intl:5,cash:-2}},
   {t:'ให้สัตยาบันอนุสัญญาสิทธิมนุษยชนที่ค้างไว้',k:'law',pc:8,fx:{intl:6,law:2},pty:{con:{h:3},mil:{h:3}}},
   {t:'จ้างบริษัทล็อบบี้ในวอชิงตันและบรัสเซลส์ด้วยงบลับ',k:'grey',pc:2,fx:{intl:6,cor:3},grey:{p:.4,h:'สื่อนอกเปิดสัญญาจ้างล็อบบี้ยิสต์ด้วยงบลับของไทย',fx:{intl:-7,pop:-2}}}]);
  if(G.year%4!==0 && G.coalition!==undefined){ const margin=coalSeats()-250, mat=ncMaterial().length;
    add('noconf',(margin<40&&mat>=2)?(margin<15?'crit':'warn'):null,'⚔️',`ฝ่ายค้านเตรียมยื่นไม่ไว้วางใจ (เสียงเกินครึ่ง ${margin})`,`ฝ่ายค้านมีแฟ้มโจมตี ${mat} เรื่อง ถ้าแพ้มติ ท่านพ้นตำแหน่งทันที`,0,[
     {t:'ปรับ ครม. ให้โควตาพรรคร่วมเพิ่ม',k:'law',pc:8,fx:{stab:1},coalH:-12},
     {t:'แถลงชี้แจงทุกแฟ้มต่อสาธารณะก่อนอภิปราย',k:'law',pc:6,fx:{pop:2,law:1},oppH:-6},
     {t:'ดูดงูเห่าจากฝ่ายค้าน 15 เสียง',k:'grey',pc:2,fx:{cor:4},cobra:15,grey:{p:.5,h:'แฉ! ดีลซื้อตัวงูเห่าคนละหลายสิบล้าน',fx:{law:-4,pop:-5},strike:1}}]); }
  add('debt',G.debt>=90?'crit':G.debt>=78?'warn':null,'💳',`หนี้สาธารณะ ${Math.round(G.debt)}% ของ GDP`,'ถ้าถึง 100% เครดิตประเทศถูกลด เกิดวิกฤตหนี้',0,[
   {t:'แผนการคลังระยะกลาง ชำระหนี้ก่อนกำหนด',k:'tech',run:'repay',need:'cash40',note:'ต้องมีเงินคลัง 40 ขึ้นไป'},
   {t:'ขายหุ้นรัฐวิสาหกิจบางส่วน',k:'tech',pc:8,fx:{cash:4},debt:-6,grp:{labor:6}},
   {t:'ตกแต่งบัญชี ย้ายหนี้ไปซ่อนไว้ในรัฐวิสาหกิจ',k:'grey',pc:2,fx:{cor:3},debt:-12,grey:{p:.6,h:'IMF พบหนี้ซ่อนในรัฐวิสาหกิจ อันดับเครดิตไทยถูกลด',fx:{intl:-6,eco:-3},debt:18}}]);
  return out.sort((a,b)=>(a.lv==='crit'?0:1)-(b.lv==='crit'?0:1));
}
function advDone(id){ return (G.advDone||{})[id]===G.year; }
function advAct(id,i){
  const I=advIssues().find(x=>x.id===id); if(!I || advDone(id)) return; const A=I.acts[i];
  if(A.run==='borrow'){ const pc0=G.pc; borrow(); if(G.pc===pc0) return; }
  else if(A.run==='repay'){ if(G.s.cash<40){ G.flash='เงินคลังไม่ถึง 40 ชำระหนี้ก่อนกำหนดไม่ได้'; return; } repay(); }
  else {
    const pc=A.pc||0; if(G.pc<pc){ G.flash=`ทุนการเมืองไม่พอ (ต้องใช้ 🎖️${pc} มีอยู่ ${G.pc})`; return; }
    G.pc-=pc; for(const k in A.fx) G.s[k]=clamp(G.s[k]+A.fx[k]);
    if(A.grp) grpReact({grp:A.grp}); if(A.pty) partyReact({pty:A.pty}); partyReact({k:A.k});
    if(A.coalH) G.coalition.forEach(c=>G.pty[c].h=clamp(G.pty[c].h+A.coalH));
    if(A.oppH) OPP.filter(o=>!G.coalition.includes(o)).forEach(o=>G.pty[o].h=clamp(G.pty[o].h+A.oppH));
    if(A.loyal) G.loyal=G.year+A.loyal; if(A.bur) G.bureau=Math.min(100,G.bureau+A.bur); if(A.press) G.press=Math.max(0,Math.min(100,G.press+A.press));
    if(A.debt) G.debt=Math.max(20,G.debt+A.debt);
    if(A.cobra){ let need=A.cobra; OPP.filter(o=>!G.coalition.includes(o)).sort((a,b)=>G.seats[b]-G.seats[a]).forEach(o=>{ const t=Math.min(need,Math.max(0,G.seats[o]-5)); G.seats[o]-=t; G.seats.gov+=t; need-=t; }); }
    G.tags[A.k]=(G.tags[A.k]||0)+1; ideoApply({k:A.k});
    G.log.push({year:G.year, ev:'แฟ้มด่วนจากเลขาฯ', ch:A.t, k:A.k, ok:true, harm:[]});
    if(A.grey && Math.random()<A.grey.p){ if(A.grey.io) G.ioLeak=true; else (G.advQ=G.advQ||[]).push({due:G.year+1+(Math.random()<.5?1:0), t:A.t, ...A.grey}); }
    G.flash = A.grey ? `🤫 ${A.t} · เรื่องนี้อาจรั่วออกมาภายหลัง` : `✅ ${A.t}`;
  }
  (G.advDone=G.advDone||{})[id]=G.year; checkCollapse();
}
function advLeakEvent(q){
  return {id:'leak_'+G.year+'_'+Math.random().toString(36).slice(2,6),cat:'แฟ้มลับรั่ว 🤫',yr:'ผลจากทางออกสีเทาที่เลขาฯ เสนอ',raw:true,title:q.h,
   d:`เรื่องที่ท่านเคยทำเงียบๆ คือ "${q.t}" ถูกเปิดโปง ฝ่ายค้านและองค์กรอิสระรับเรื่องแล้ว`,c:[
   {t:'ยอมรับ ขอโทษ และลงโทษคนที่เกี่ยวข้อง',k:'law',pc:6,fx:Object.fromEntries(Object.entries(q.fx).map(([k,v])=>[k,Math.round(v/2)])),trustG:3,h:'นายกฯ ยอมรับผิดและขอโทษ',r:'เสียหายแต่จบเร็ว ความน่าเชื่อถือบางส่วนกลับมา'},
   {t:'ปฏิเสธ อ้างว่าเป็นข่าวปลอม',k:'grey',pc:2,p:.45,fx:{cor:2},ff:{...q.fx,cor:3},fh:'หลักฐานชิ้นใหม่ถูกเปิดเผย ซ้ำเติมรัฐบาลหนักกว่าเดิม',strikeF:q.strike||1,trustF:-10,h:'กระแสเงียบลง ไม่มีหลักฐานเพิ่ม',r:'รอดไปได้ครั้งนี้ แต่องค์กรอิสระยังเก็บแฟ้มไว้'},
   {t:'โยนความผิดให้เลขาฯ และที่ปรึกษา ปลดออกทั้งชุด',k:'law',pc:4,fx:{...Object.fromEntries(Object.entries(q.fx).map(([k,v])=>[k,Math.round(v*0.7)])),stab:-1},h:'ทีมที่ปรึกษาถูกปลดยกชุด',r:'สื่อบางส่วนซื้อคำอธิบาย แต่คนในรัฐบาลเริ่มไม่ไว้ใจท่าน'}]};
}
function advTurn(core){
  const due=(G.advQ||[]).filter(q=>q.due<=G.year); G.advQ=(G.advQ||[]).filter(q=>q.due>G.year);
  due.forEach(q=>{ const e=advLeakEvent(q); if(q.grp) e.c.forEach(c=>c.grp=q.grp); if(q.debt) e.c.forEach(c=>c.debtX=q.debt); core.push(e); });
}
function advReminder(d){
  const L=advIssues().filter(I=>I.lv==='crit' && !advDone(I.id));
  const o=document.createElement('div'); o.className='overlay';
  o.innerHTML=`<div class="sheet modal"><div class="memo-head"><div><small>เลขาธิการนายกรัฐมนตรี</small><h2>🚨 แทงเรื่องด่วนที่สุด</h2></div></div>
   <p>ท่านครับ ก่อนเปิดแฟ้มวาระ มี ${L.length} เรื่องที่อาจทำให้รัฐบาลหรือประเทศล่ม</p>
   <div class="alerts">${L.map(I=>`<div class="al bad">${I.icon} ${esc(I.t)}<br><small>${esc(I.why)}</small></div>`).join('')}</div>
   <div class="row"><button class="u-f1 btn ghost" data-k="skip">รับทราบ ข้ามไป</button><button class="u-f1 btn red" data-k="go">ดูแฟ้มด่วน</button></div></div>`;
  document.body.appendChild(o);
  o.querySelector('[data-k=skip]').onclick=()=>{ o.remove(); G.advSeen=G.year; document.getElementById('nx').click(); };
  o.querySelector('[data-k=go]').onclick=()=>{ o.remove(); G.advSeen=G.year; yearTab='sum'; renderYear(d); const a=document.querySelector('.adv'); if(a) window.scrollTo({top:a.getBoundingClientRect().top+window.scrollY-200}); };
}
function advWhisper(ev){
  const s=G.s, crit=[];
  if(s.cash<=15) crit.push(`คลังเหลือ ${s.cash}`); if(s.eco<=16) crit.push(`เศรษฐกิจ ${s.eco}`); if(s.pop<=15) crit.push(`ความนิยม ${s.pop}`);
  if(s.stab<=15) crit.push(`เสถียรภาพ ${s.stab}`); if(s.intl<=15) crit.push(`ความเชื่อมั่นโลก ${s.intl}`); if(s.cor>=85) crit.push(`คอร์รัปชัน ${s.cor}`); if(s.mil<=20) crit.push(`กองทัพ ${s.mil}`);
  return crit.length?`<div class="whisper">🗂️ ${secN()} กระซิบ: "ท่านครับ ${crit.join(' · ')} ระวังตัวเลือกที่มีป้าย ⚠️"</div>`:'';
}
function choiceDanger(c){
  const fx=c.fx||{}, s=G.s, w=[];
  ['eco','cash','stab','pop','intl'].forEach(k=>{ if(fx[k]<0 && s[k]+fx[k]<=0) w.push(`${STATS[k].n}จะหมด`); });
  if(fx.cor>0 && s.cor+fx.cor>=100) w.push('คอร์รัปชันจะเต็ม');
  if(fx.mil<0 && s.mil+fx.mil<=20) w.push('กองทัพอาจยึดอำนาจ');
  return w.length?`<span class="tag danger">⚠️ ${w.join(', ')}</span>`:'';
}
function applyGender(g){
  const D=GENDERS[g]||GENDERS.m; G.gender=g in GENDERS?g:'m';
  for(const k in D.fx) G.s[k]=clamp(G.s[k]+D.fx[k]);
  partyReact({pty:D.pty}); grpReact({grp:D.grp}); if(D.reg) bumpRegion(D.reg);
}
function genderEvent(){
  const L=GENDEV[G.gender||'m']; const e=pick(L)();
  return {...e,id:'gen_'+G.year,cat:'แรงกดดันทางสังคม',yr:`ประเด็นเรื่องเพศของนายกฯ (${GENDERS[G.gender||'m'].n})`,raw:true};
}
function applyIdeo(id){
  const D=IDEO[id]||IDEO.prag; G.ideo=id in IDEO?id:'prag'; G.ideoYr={ok:0,bad:0}; G.ideoBreak=0; G.ideoOk=0;
  for(const k in D.fx) G.s[k]=clamp(G.s[k]+D.fx[k]);
  if(D.grp) grpReact({grp:D.grp}); if(D.pty) partyReact({pty:D.pty}); if(D.reg) bumpRegion(D.reg);
}
function ideoFit(k){ const D=IDEO[G.ideo]; if(!D) return 0; return D.like.includes(k)?1:D.dis.includes(k)?-1:0; }
function ideoTag(c){ const f=ideoFit(c.k); const ext=f<0&&(IDEO[G.ideo].ext||[]).includes(c.k); return f>0?`<span class="tag ideo ok">${IDEO[G.ideo].i} ตรงอุดมการณ์</span>`:f<0?`<span class="tag ideo bad">${IDEO[G.ideo].i} ${ext?'ขัดอุดมการณ์รุนแรง ×2':'ขัดอุดมการณ์'}</span>`:''; }
function ideoApply(ch){
  const f=ideoFit(ch.k); if(!f) return '';
  G.ideoYr=G.ideoYr||{ok:0,bad:0};
  if(f>0){ G.ideoYr.ok++; G.ideoOk=(G.ideoOk||0)+1; G.trust=Math.min(100,G.trust+1); return ''; }
  const D=IDEO[G.ideo], w=(D.ext||[]).includes(ch.k)?2:1; G.ideoYr.bad+=w; G.ideoBreak=(G.ideoBreak||0)+1; G.trust=Math.max(0,G.trust-(w===2?3:1));
  if(D.anger.grp) grpReact({grp:D.anger.grp}); if(D.anger.pty) partyReact({pty:D.anger.pty});
  return ` ฐานเสียง${D.base}ไม่พอใจที่ท่านขัดอุดมการณ์${D.n}ของตัวเอง`;
}
function ideoYearEnd(){
  const D=IDEO[G.ideo]; if(!D || !D.like.length) { G.ideoYr={ok:0,bad:0}; return; }
  const Y=G.ideoYr||{ok:0,bad:0};
  if(Y.bad>=5) G.ideoRev=G.year+1;
  else if(Y.ok>=3 && Y.bad<=1){ G.trust=Math.min(100,G.trust+3); G.pc=pcClamp(G.pc+4); G.ideoBonus=G.year; }
  G.ideoYr={ok:0,bad:0};
}
function ideoRevoltEvent(){
  const D=IDEO[G.ideo];
  return {id:'ideo'+G.year,cat:'อุดมการณ์',yr:`ฐานเสียง${D.base}`,raw:true,system:true,title:`ฐานเสียง${D.base}ประกาศว่านายกฯ ทรยศอุดมการณ์${D.n}`,
   d:`ปีที่แล้วท่านตัดสินใจขัดกับอุดมการณ์ที่หาเสียงไว้หลายครั้ง แกนนำฐานเสียงออกแถลงการณ์ว่า "เราไม่ได้เลือกคนนี้มาเพื่อทำแบบนี้"`,c:[
   {t:`ขอโทษ และประกาศกลับสู่จุดยืน${D.n}`,k:'law',pc:6,fx:{pop:2},trustG:4,h:'นายกฯ ประกาศกลับสู่จุดยืนเดิม',r:'ฐานเสียงให้โอกาสอีกครั้ง แต่จะจับตาทุกการตัดสินใจ'},
   {t:'อธิบายว่าเป็นความจำเป็นของการบริหารประเทศ',k:'tech',pc:2,fx:{pop:-2},trustG:-3,h:'นายกฯ อ้างความจำเป็น',r:'ฐานเสียงบางส่วนเข้าใจ บางส่วนเดินจากไป'},
   {t:'ประกาศเปลี่ยนเป็นสายกลาง ไม่ยึดติดอุดมการณ์อีกต่อไป',k:'tech',pc:0,fx:{pop:-4,stab:1},trustG:-8,setIdeo:'prag',h:'นายกฯ ประกาศทิ้งอุดมการณ์เดิม',r:'ไม่มีข้อผูกมัดอีกต่อไป แต่ถูกมองว่าไม่มีจุดยืน และฐานเสียงเดิมหายไปจำนวนมาก'}]};
}
function ideoPromiseMult(id){ const D=IDEO[G.ideo]; if(!D) return 1; if(G.ideo==='prag') return .9; return D.pl.includes(id)?1.3:D.pd.includes(id)?.6:1; }
function siteReady(id){ G.ready=G.ready||{}; if(G.ready[id]===undefined) G.ready[id]=SITES[id].b; return Math.round(G.ready[id]); }
function hostDue(item){ const M=MD[item]; if(M) return G.year+M.stages.length-1; const P=PD[item]; return G.year+P.years; }
function sitePace(id,item,due){ const need=HOSTREQ[item], gap=need-siteReady(id), yrs=Math.max(1,due-G.year); return gap<=0?0:Math.ceil(gap/yrs); }
function assignSite(item, site){
  const S=SITES[site]; (G.hosts=G.hosts||[]).push({item, site, due:hostDue(item), need:HOSTREQ[item], from:G.year});
  bumpRegion({[S.r]:5}); applyRegion && 0;
  G.log.push({year:G.year, ev:'เลือกพื้นที่จัดงาน', ch:`${HOSTN[item]} ที่${S.n}`, k:'tech', ok:true, harm:[]});
}
function hostOf(item){ return (G.hosts||[]).find(h=>h.item===item && !h.closed); }
function accelSite(site, big){
  const cost = big?{pc:6,cash:8,v:16}:{pc:3,cash:4,v:8};
  G.accel=G.accel||{}; if(G.accel[site]===G.year){ G.flash='เร่งพัฒนาเมืองนี้ไปแล้วปีนี้ ทำได้ปีละ 1 ครั้งต่อเมือง'; return; }
  if(G.pc<cost.pc){ G.flash=whyPC(cost.pc); return; }
  G.pc-=cost.pc; G.s.cash=clamp(G.s.cash-cost.cash); G.ready[site]=Math.min(100,siteReady(site)+cost.v); G.accel[site]=G.year;
  bumpRegion({[SITES[site].r]:big?2:1}); G.s.eco=clamp(G.s.eco+(big?1:.5));
  G.flash=`🏗️ เร่งพัฒนา${SITES[site].n} ความพร้อม +${cost.v} (ตอนนี้ ${siteReady(site)})`;
}
function siteGrowth(id){
  const has=x=>G.pDone[x]&&G.pDone[x].q>=0, motLv=(G.bud&&G.bud.mot)||0, r=SITES[id].r;
  const inf=(G.infra||[]).filter(x=>x.done&&x.regs.includes(r)), infV=inf.reduce((a,x)=>a+(x.type==='mway'?1:1.5),0);
  const parts=[['ฐาน',1,true],['รถไฟความเร็วสูง มอเตอร์เวย์ หรือรถไฟฟ้าหัวเมืองที่เปิดในภาคนี้',infV||1.5,infV>0,'inv'],['งบคมนาคม "เพิ่ม/ทุ่ม"',Math.max(0,motLv)*1.5||1.5,motLv>0,'bud'],['สนามบินขยายเสร็จ',1.5,has('airport'),'inv',!['bkk','east','south','north'].includes(r)],['มอเตอร์เวย์เสร็จ',1,has('expressway'),'inv'],['รถไฟฟ้าเสร็จ',1.5,has('transit'),'inv',r!=='bkk']];
  const P=parts.filter(p=>!p[4]); return {total:P.filter(p=>p[2]).reduce((a,p)=>a+p[1],0), parts:P};
}
function runSites(){ G.ready=G.ready||{}; for(const id in SITES){ G.ready[id]=Math.min(100,siteReady(id)+siteGrowth(id).total); } }
function hostCheck(item){
  const h=hostOf(item); if(!h) return {lv:'ok'};
  h.closed=true; const rd=siteReady(h.site), gap=h.need-rd, S=SITES[h.site];
  if(gap<=0){ bumpRegion({[S.r]:5}); const qr=hostQualityResult(h); return {lv:qr.lv==='bad'?'down':'ok', note:`${S.n}พร้อมเต็มที่ (${rd}/${h.need}) ฐานเสียง${RG[S.r].n} +8${qr.note}`}; }
  if(gap<=15){ G.s.img=clamp(G.s.img-3); const qr=hostQualityResult(h); return {lv:'down', note:`${S.n}พร้อมไม่ครบ (${rd}/${h.need}) ต้องลดสเกลงาน${qr.note}`}; }
  if(Math.random()<.6){ G.s.cash=clamp(G.s.cash-6); G.s.intl=clamp(G.s.intl-4); bumpRegion({[S.r]:-6}); return {lv:'cancel', note:`${S.n}ไม่พร้อม (${rd}/${h.need}) ผู้จัดยกเลิกสิทธิ์และเรียกค่าเสียหาย`}; }
  G.s.cash=clamp(G.s.cash-8); G.s.law=clamp(G.s.law-2); bumpRegion({[S.r]:-3}); hostQualityResult(h); return {lv:'sue', note:`${S.n}ไม่พร้อม (${rd}/${h.need}) จัดได้แบบทุลักทุเล ถูกผู้รับเหมาและคู่สัญญาฟ้องร้อง`};
}
function takeLoan(lid, pi){
  const L=LENDERS.find(x=>x.id===lid), P=L.pk[pi]; G.loans=G.loans||[];
  if(G.loans.some(x=>x.lid===lid && !x.closed)){ G.flash='ยังมีเงินกู้จากแหล่งนี้ค้างอยู่'; return; }
  const pc=4; if(G.pc<pc){ G.flash=whyPC(pc); return; }
  G.pc-=pc; G.s.cash=clamp(G.s.cash+P.cash); G.debt+=P.cash*.25; for(const k in L.take) G.s[k]=clamp(G.s[k]+L.take[k]);
  G.loans.push({lid, pi, cash:P.cash, due:G.year+P.yrs, c:P.c.slice(), from:G.year});
  if(lid==='china' && G.align!=='cn'){ G.s.intl=clamp(G.s.intl-1); }
  ach(`กู้เงินจาก${L.n} ${P.cash} หน่วย`); G.log.push({year:G.year, ev:'แหล่งเงินกู้', ch:`กู้${L.n} (${P.n})`, k:lid==='china'?'foreign':'tech', ok:true, harm:lid==='imf'?[{key:'pop',amt:5,w:1.5}]:[]});
  const autoDone=P.c.map(c=>LAUTO[c]&&LAUTO[c]()).filter(Boolean);
  G.flash=`💵 ได้เงินกู้จาก${L.n} +${P.cash} เงินคลัง${autoDone.length?' · ⚡ '+autoDone.join(' · '):''}${P.c.some(c=>!LAUTO[c])?` · เงื่อนไขที่เหลือต้องทำภายในปีที่ ${G.year+P.yrs}`:''}`;
}
function runLoans(){
  const out=[];
  (G.loans||[]).filter(x=>!x.closed).forEach(x=>{ const L=LENDERS.find(l=>l.id===x.lid);
    const allOk=x.c.every(k=>LCOND[k].ok());
    if(allOk){ x.closed='win'; for(const k in L.win) G.s[k]=clamp(G.s[k]+L.win[k]); ach(`ทำตามเงื่อนไขเงินกู้${L.n}ได้ครบ`); out.push(`✅ ทำตามเงื่อนไขเงินกู้${L.n}ครบ`); }
    else if(G.year>=x.due){ x.closed='fail'; for(const k in L.fail) G.s[k]=clamp(G.s[k]+L.fail[k]); G.debt+=4; ach(`ผิดเงื่อนไขเงินกู้${L.n}`, false); out.push(`❌ ผิดเงื่อนไขเงินกู้${L.n}`); }
  });
  return out;
}
function regionVisitEvent(r, big){
  const L=REGEV[r]; if(!L) return null; const used=(G.regEvUsed=G.regEvUsed||{}); const pool=L.filter(x=>used[x[0]]!==G.year); const X=pick(pool.length?pool:L); used[X[0]]=G.year;
  const R=RG[r], force = X[3].includes('ทหาร');
  const c=[
   {t:X[2],k:'tech',pc:5,fx:{cash:-6,eco:1,pop:1},reg:{[r]:6},h:`${R.n}: ${X[2]}`,r:`คนในพื้นที่เห็นว่ารัฐบาลลงมาฟังจริงและแก้จริง แต่ภาคอื่นจะเริ่มขอบ้าง`},
   {t:X[3],k:force?'force':'populist',pc:2,fx:{cash:-2},reg:{[r]:2},h:`${R.n}: ${X[3]}`,r:'ช่วยได้เฉพาะหน้า ปัญหาจะกลับมาอีก'},
   {t:'รับเรื่องไว้ศึกษา',k:'tech',pc:0,fx:{},reg:{[r]:-2},h:'นายกฯ รับเรื่องไว้',r:`ชาว${R.n}บอกว่า "มาถ่ายรูปแล้วก็ไป"`}];
  if(big) c.unshift({t:`ครม.สัญจรอนุมัติงบก้อนใหญ่ แก้ปัญหานี้ทั้งภาค`,k:'populist',pc:3,fx:{cash:-10,eco:2,pop:2},reg:{[r]:10},h:`ครม.สัญจร${R.n}อนุมัติงบแก้${X[0]}`,r:'ทั้งภาคตื่นเต้น ส.ส.ในพื้นที่ได้หน้า แต่คลังรับภาระหนัก'});
  return {id:'rv_'+r+'_'+G.year+'_'+(big?'b':'s'),cat:big?'ครม.สัญจร 🚐':'ลงพื้นที่ 👟',yr:`${R.icon} ${R.n} · ชาวบ้านยื่นเรื่องต่อนายกฯ`,raw:true,system:true,title:`${R.n}: ${X[0]}`,d:X[1],c};
}
function visitRec(){
  const W={bkk:65,central:50,east:30,north:62,isan:133,south:60};
  const used = G.visit&&G.visit.year===G.year ? G.visit.used : 0;
  if(used>=2) return null;
  const r=Object.keys(W).sort((a,b)=>(G.rp[a]-W[a]/20)-(G.rp[b]-W[b]/20))[0];
  return {tab:'pol',sec:'🚐',el:`[data-visit="${r}"]:not([data-big])`,i:'🚐',t:`ลงพื้นที่${RG[r].n} ฐานเสียงตอนนี้ ${rp100(r)}/100 มี ${W[r]} เขตเลือกตั้ง ${G.year%4===0?'ปีนี้มีเลือกตั้ง ':''}จะมีวาระของภาคนั้นให้ตัดสินใจเพิ่มในปีนี้`};
}
/* ===================== ร่าง พ.ร.บ.งบ แบบหลายสถานการณ์ ===================== */
function budgetBillGate(){
  if(G.year<2 || G.bbDone===G.year) return null; G.bbDone=G.year;
  const pr=bbChance(0);
  if(pr>=.85){ G.log.push({year:G.year, ev:'ร่าง พ.ร.บ.งบประมาณ', ch:`ผ่านสภาสามวาระรวด (${Math.round(pr*100)}%)`, k:'law', ok:true, noatk:true}); return {pass:true, pr}; }
  const V=[bbV1,bbV2,bbV3,bbV4].filter(f=>f!==G.bbLast); const f=pick(V); G.bbLast=f; return {ev:f(pr)};
}
function bbBase(title,d){ return {id:'bb'+G.year,cat:'ร่าง พ.ร.บ.งบประมาณ',yr:`ปีงบประมาณที่ ${G.year} · โอกาสผ่าน ${Math.round(bbChance(0)*100)}%`,system:true,noatk:true,raw:true,title,d}; }
function bbV1(){ return {...bbBase('กรรมาธิการงบฯ ขอแปรญัตติ ส.ส. ทุกพรรคอยากได้งบลงพื้นที่',(budgetLoad()?'งบที่ท่านจัดมีกระทรวงขอเพิ่มรวม '+budgetLoad()+' ระดับ ':'งบที่ท่านจัดเป็นระดับปกติทุกกระทรวง ')+'ส.ส. บางส่วนบอกว่าจะยกมือให้ ถ้าได้งบถนนและสะพานในเขตตัวเอง'),c:[
   {t:'ยื่นร่างตามที่จัดไว้',k:'law',pc:3,bb:0,fx:{},h:'',r:''},
   {t:'ตัดงบที่ทุ่มลง แลกเสียงสนับสนุนจากฝ่ายค้านบางส่วน',k:'tech',pc:4,bb:.15,trim:true,fx:{},pty:{old:{h:-3},con:{h:-3}},h:'',r:''},
   {t:'จัดงบลงพื้นที่ให้ ส.ส. ทุกพรรค (งบแปรญัตติ)',k:'deal',pc:0,bb:.22,fx:{cor:5,cash:-3},h:'',r:''}]}; }
function bbV2(){ return {...bbBase('ฝ่ายค้านขู่คว่ำงบ ถ้าไม่ตัดงบซื้ออาวุธ','ฝ่ายค้านเปิดเอกสารงบจัดซื้อเรือดำน้ำและรถถังรุ่นใหม่ ประชาชนในโซเชียลถามว่าทำไมไม่เอาเงินไปทำโรงพยาบาล'),c:[
   {t:'ตัดงบกลาโหมลงหนึ่งระดับ ย้ายไปสาธารณสุข',k:'law',pc:4,bb:.2,fx:{pop:2,mil:-4},pty:{mil:{h:8}},mr:-2,budShift:['def','moph'],h:'',r:''},
   {t:'ยืนยันงบกลาโหม อ้างความมั่นคงชายแดน',k:'mil',pc:3,bb:-.05,fx:{mil:3},h:'',r:''},
   {t:'แลกเสียงด้วยตำแหน่งกรรมาธิการให้ ส.ส. ฝ่ายค้าน',k:'grey',pc:0,bb:.18,fx:{cor:3},h:'',r:''}]}; }
function bbV3(){ const id=G.coalition[0]; const nm=id?PT[id].name:'พรรคร่วม';
  return {...bbBase(`${nm}ขู่ไม่โหวตงบ ถ้ากระทรวงที่ตัวเองคุมไม่ได้งบเพิ่ม`,'แกนนำพรรคร่วมบอกว่า "เราไม่ได้มาร่วมรัฐบาลเพื่อเป็นไม้ประดับ"'),c:[
   {t:'เพิ่มงบให้กระทรวงของพรรคร่วม',k:'populist',pc:2,bb:.2,fx:{cash:-4},coalH:-12,h:'',r:''},
   {t:'ปฏิเสธ ยื่นร่างตามเดิม',k:'law',pc:3,bb:-.08,fx:{},coalH:6,h:'',r:''},
   {t:'ให้เก้าอี้รัฐมนตรีช่วยแทนงบ',k:'grey',pc:2,bb:.12,fx:{cor:2},coalH:-8,h:'',r:''}]}; }
function bbV4(){ return {...bbBase('สำนักงบประมาณเตือน ร่างงบขาดดุลเกินเพดานกฎหมายวินัยการเงินการคลัง','ถ้ายื่นแบบนี้ ศาลรัฐธรรมนูญอาจถูกยื่นตีความ และอันดับเครดิตอาจถูกทบทวน'),c:[
   {t:'ตัดงบที่ทุ่มทั้งหมดลงเหลือแค่เพิ่ม',k:'tech',pc:3,bb:.18,trim:true,fx:{},h:'',r:''},
   {t:'ยื่นตามเดิม แล้วออกพันธบัตรมาโปะ',k:'tech',pc:3,bb:0,fx:{cash:4},debtAdd:4,h:'',r:''},
   {t:'ใช้ช่องโหว่ย้ายรายจ่ายไปไว้ในรัฐวิสาหกิจ',k:'grey',pc:0,bb:.1,fx:{cor:4},debtAdd:3,h:'',r:''}]}; }
/* ===================== โผทหาร ตำรวจ แบบหลายสถานการณ์ ===================== */
function gen(){ return pick(FN)+' '+pick(LN); }
function reshuffleEvent(){
  const V=[rsArmy,rsPolice,rsTicket,rsNavy,rsAir,rsPromo].filter(f=>f!==G.rsLast); const f=pick(V); G.rsLast=f._orig||f; return f();
}
function rsBase(t,d){ return {id:'osb'+G.year,cat:'โผทหารและตำรวจ',yr:'การแต่งตั้งประจำปี (ตุลาคม)',system:true,raw:true,title:t,d}; }
function rsArmy(){ const a=gen(),b=gen(),c=gen();
  return {...rsBase('ผบ.ทบ. เกษียณ ใครจะคุมกำลังรบในกรุงเทพฯ',`ตัวเต็งสามคน: พล.อ.${a} สายอาวุโส ใกล้ชิดผู้ใหญ่ในกองทัพ · พล.อ.${b} สายวิชาการ ประกาศยึดรัฐธรรมนูญ · พล.อ.${c} เพื่อนร่วมรุ่นที่ท่านไว้ใจ (ความใกล้ชิดกองทัพและวังตอนนี้ ${Math.round(G.milRoy)})`),c:[
   {t:`แต่งตั้ง พล.อ.${a} ตามอาวุโส`,k:'mil',pc:2,fx:{mil:4},pty:{mil:{h:-5}},mr:4,h:`พล.อ.${a} นั่ง ผบ.ทบ.`,r:'กองทัพพอใจ แต่รัฐบาลคุมกองทัพไม่ได้จริง'},
   {t:`แต่งตั้ง พล.อ.${b} สายรัฐธรรมนูญ`,k:'law',pc:10,fx:{mil:-3,law:3},pty:{mil:{h:6}},mr:-8,loyal:1,bur:2,h:`พล.อ.${b} ผบ.ทบ. สายรัฐธรรมนูญ`,r:'ดุลอำนาจกลับมาที่รัฐบาลพลเรือน แต่นายทหารสายเก่าไม่พอใจ'},
   {t:`วาง พล.อ.${c} เพื่อนร่วมรุ่น`,k:'grey',pc:4,fx:{cor:3,law:-2},mr:1,loyal:2,h:`พล.อ.${c} คนสนิทนายกฯ คุมกองทัพ`,r:'ไม่มีใครกล้ายึดอำนาจท่าน 2 ปี แต่ระบบคุณธรรมในกองทัพพัง'}]}; }
function rsPolice(){ const a=gen(),b=gen();
  return {...rsBase('เลือก ผบ.ตร. คนใหม่ ท่ามกลางข่าวส่วยและบ่อนออนไลน์',`พล.ต.อ.${a} มือปราบยาเสพติดและบ่อนพนันออนไลน์ แต่ไม่ยอมใคร · พล.ต.อ.${b} อาวุโสสูงสุด คนในวงการบอกว่ารู้จักทุกบ่อน`),c:[
   {t:`แต่งตั้ง พล.ต.อ.${a} มือปราบ`,k:'law',pc:8,fx:{law:4,cor:-4,stab:-1},grp:{indep:-4},h:`พล.ต.อ.${a} ประกาศกวาดล้างบ่อนและส่วย`,r:'ตำรวจรากหญ้าเริ่มกลัว เครือข่ายส่วยสะเทือน แต่ผู้มีอิทธิพลในพรรคร่วมบางคนไม่พอใจ',coalH:4},
   {t:`แต่งตั้ง พล.ต.อ.${b} ตามอาวุโส`,k:'tech',pc:2,fx:{cor:2},h:`พล.ต.อ.${b} นั่ง ผบ.ตร.`,r:'ไม่มีแรงกระเพื่อม ทุกอย่างเหมือนเดิม รวมถึงส่วย'},
   {t:'เปิดให้ตำรวจทั่วประเทศโหวตเลือกและตั้งกรรมการอิสระ',k:'law',pc:12,fx:{law:6,cor:-3},bur:3,grp:{youth:-4},h:'ปฏิรูปการแต่งตั้ง ผบ.ตร.',r:'เป็นครั้งแรกที่การเมืองไม่ได้เลือก ผบ.ตร. นักวิชาการชื่นชม'}]}; }
function rsTicket(){ const a=gen();
  return {...rsBase('แฉ "ตั๋วช้าง" ซื้อขายตำแหน่งในโผตำรวจและทหาร',`เอกสารหลุดระบุราคาตำแหน่งผู้กำกับและผู้การจังหวัด มีชื่อ พล.ต.ท.${a} เป็นนายหน้า`),c:[
   {t:'ตั้งกรรมการอิสระสอบทั้งโผ และยกเลิกการแต่งตั้งที่มีปัญหา',k:'law',pc:9,fx:{law:4,cor:-5,stab:-2},bur:-2,h:'สอบตั๋วช้างทั้งระบบ',r:'โผล่าช้าหลายเดือน แต่ประชาชนเห็นว่ารัฐบาลเอาจริง'},
   {t:`ย้าย พล.ต.ท.${a} เข้ากรุ ปิดเรื่องให้เร็ว`,k:'tech',pc:3,fx:{cor:1},h:'ย้ายเข้ากรุ จบ',r:'สื่อบอกว่าเป็นแค่แพะ'},
   {t:'ปฏิเสธว่าไม่มีจริง',k:'grey',pc:0,p:.55,fx:{},ff:{cor:6,law:-4,pop:-4},fh:'หลักฐานชุดที่สองถูกเปิดเผย ซ้ำเติมรัฐบาล',h:'เรื่องเงียบลง',r:'รอดไปได้ แต่ตั๋วช้างยังอยู่'}]}; }
function rsNavy(){
  return {...rsBase('ผบ.ทร. ขอเดินหน้าซื้อเรือดำน้ำและเรือรบลำใหม่ ก่อนรับโผ','กองทัพเรือบอกว่าทะเลอันดามันและอ่าวไทยเสี่ยงขึ้น ฝ่ายค้านบอกว่าเรือดำน้ำลำเดิมยังไม่มีเครื่องยนต์'),c:[
   {t:'อนุมัติ แลกกับความภักดีของทัพเรือ',k:'mil',pc:3,fx:{cash:-6,mil:6},pty:{mil:{h:-6}},mr:2,h:'อนุมัติจัดซื้อเรือรบใหม่',r:'ทัพเรือพอใจ ฝ่ายค้านได้กระสุนใหม่'},
   {t:'ชะลอไว้ เอาเงินไปซื้อเรือตรวจการณ์ประมงและกู้ภัย',k:'law',pc:6,fx:{cash:-2,mil:-2,pop:2},pty:{mil:{h:5}},h:'เปลี่ยนเรือดำน้ำเป็นเรือกู้ภัย',r:'ชาวประมงชอบ ทัพเรือไม่พอใจ'},
   {t:'อนุมัติผ่านบริษัทนายหน้าของคนใกล้ชิด',k:'grey',pc:0,fx:{cash:-6,mil:5,cor:6},h:'ค่าคอมมิชชันเรือรบ',r:'ทุกคนได้ส่วนแบ่ง ยกเว้นประชาชน'}]}; }
function statChance(k){ const v=G.s[k];
  if(k==='cor') return Math.max(0,Math.min(.95,(v-38)/45));
  return Math.max(0,Math.min(.45,(40-v)/40*.6)); }
function statEvent(k){
  G.stUsed=G.stUsed||{};
  const pool=STEV[k].filter(e=>!(G.stUsed[e.id]>G.year-4)); if(!pool.length) return null;
  const E=pick(pool); G.stUsed[E.id]=G.year;
  return {...E, id:'st_'+E.id+'_'+G.year, cat:k==='cor'?'คอร์รัปชัน 🕳️':'สภาพประเทศ', yr:`เกิดเพราะ ${STATS[k].i} ${STNAME[k]} (${G.s[k]})`, raw:true, title:E.t};
}
function statTurn(core){
  if(G.year<2) return;
  if(Math.random()<statChance('cor')){ const e=statEvent('cor'); if(e) core.push(e); }
  if(G.s.cor>=72 && Math.random()<statChance('cor')-.3){ const e=statEvent('cor'); if(e) core.push(e); }
  const lows=['eco','stab','law','intl','pop','img'].filter(k=>Math.random()<statChance(k));
  if(lows.length){ const k=lows.sort((a,b)=>G.s[a]-G.s[b])[0]; const e=statEvent(k); if(e && !minHandles(k,e.title)) core.push(e); }
}
function partyQueue(){ const q=[]; G.coalition.forEach(id=>{ for(let i=0;i<quotaNeed(id);i++) q.push(id); }); const F=FACS.slice().sort((a,b)=>G.fac[a.id]-G.fac[b.id]).map(f=>f.id); let i=0; while(q.length<POSTS.length){ q.push(F[i%F.length]); i++; } return q; }
function cabCands(post, partyFrom){
  partyFrom = partyFrom || partyQueue()[POSTS.findIndex(P=>P.id===post)];
  const close={name:gen(),from:'house',sk:rnd(1,3),sc:Math.round((.28+Math.random()*.15)*100)/100,type:'close',bio:pick(['เพื่อนสนิทสมัยเรียนของนายกฯ','อดีตเลขาส่วนตัวของนายกฯ','นายทุนที่ช่วยหาเสียง','ญาติของแกนนำพรรค'])};
  const party={...mkCand(partyFrom),type:'party',bio:`${FROMN[partyFrom]}`}; party.sk=Math.max(2,Math.min(4,party.sk));
  const E=EXPERT[post]||['ดร. ','ผู้เชี่ยวชาญ']; const expert={name:E[0]+gen(),from:post==='def'?'mil':'pro',sk:rnd(4,5),sc:.05,type:'expert',bio:E[1]};
  return {close,party,expert};
}
function cabRecSel(){
  const q=partyQueue(), sel={}; const have=id=>POSTS.filter(P=>G.cab[P.id]&&G.cab[P.id].from===id).length; const give={};
  POSTS.forEach((P,i)=>{ const c=G.cab[P.id], qp=q[i]; sel[P.id]='keep';
    if(G.coalition.includes(qp) && have(qp)+(give[qp]||0)<quotaNeed(qp) && c.from!==qp){ sel[P.id]='party'; give[qp]=(give[qp]||0)+1; }
    else if(c.sk<=2) sel[P.id]='expert';
    else if(FAC[qp] && G.fac[qp]<45 && c.from!==qp && c.sk<=3){ sel[P.id]='party'; } });
  let cost=()=>POSTS.reduce((a,P)=>a+CTYPE[sel[P.id]].pc,0);
  for(const P of POSTS.slice().reverse()){ if(cost()<=G.pc) break; if(sel[P.id]==='expert') sel[P.id]='keep'; }
  return sel;
}
function cabForm(onDone, title, canClose){
  G.cabCands = G.cabCands&&G.cabCands.y===G.year&&G.cabCands.n===G.seats.gov+G.coalition.join() ? G.cabCands : {y:G.year,n:G.seats.gov+G.coalition.join(),c:(()=>{ const q=partyQueue(); return Object.fromEntries(POSTS.map((P,i)=>[P.id,cabCands(P.id,q[i])])); })()};
  const first=!G.firstCab; cabSel = cabSel || (first||G.secDead?Object.fromEntries(POSTS.map(P=>[P.id,first?'party':'keep'])):secCabPick());
  const o=document.createElement('div'); o.className='overlay cabform';
  const pick_=(post,t)=>t==='keep'?G.cab[post]:G.cabCands.c[post][t];
  const draw=()=>{
    let pc=0,pop=0; const fxT={};
    POSTS.forEach(P=>{ const t=cabSel[P.id]; pc+=(first&&t==='party')?0:CTYPE[t].pc; pop+=CTYPE[t].pop; const c=pick_(P.id,t); const f=minFx(c,P.id); for(const k in f) fxT[k]=(fxT[k]||0)+f[k]; });
    const quota = G.coalition.map(id=>{ const have=POSTS.filter(P=>pick_(P.id,cabSel[P.id]).from===id).length, need=quotaNeed(id); return `<span class="d ${have<need?'bad':'good'}">${PT[id].icon} โควตา${PT[id].name} ${have}/${need}</span>`; }).join('');
    const short = pc>G.pc;
    o.innerHTML=`<div class="sheet modal cabsheet"><div class="memo-head"><div><small>${title||'จัดคณะรัฐมนตรี'}</small><h2>👔 เลือกรัฐมนตรี 8 กระทรวงหลัก</h2></div>${canClose?'<button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button>':''}</div>
     ${first?'<p class="sechint">นี่คือคณะรัฐมนตรีชุดแรกของท่าน เลือกเองได้ทุกตำแหน่ง ครั้งต่อไปจะคงชุดนี้ไว้จนกว่าท่านจะปรับ</p>':''}
     <div class="cabquick">${first?'':'<button class="lvb" data-all="keep">📌 คงเดิมทั้งหมด</button>'}${(first||G.secDead||!secReady())?'':'<button class="lvb secpick" data-secpick="1">👩‍💼 ให้เลขาฯ เลือกแบบคุ้มทุน: โควตาครบ ใช้มืออาชีพเฉพาะที่เก่งกว่า 2 ดาวขึ้นไป</button>'}<button class="lvb" data-all="party">🏛️ โควตาทั้งหมด</button><button class="lvb" data-all="expert">🎓 มืออาชีพทั้งหมด</button></div>
     <div class="cablegend">${['close','party','expert'].map(t=>`<span>${CTYPE[t].i} <b>${CTYPE[t].n}</b> 🎖️${CTYPE[t].pc} · ${CTYPE[t].d}</span>`).join('')}</div>
     ${POSTS.map(P=>{ const cur=G.cab[P.id]; return `<div class="cabpost"><div class="ptop"><b>${P.n}</b><small>${Object.entries(POSTFX[P.id]).map(([k])=>STATS[k].i+STATS[k].n).join(' ')}</small></div>
       <div class="cabchips">${(first?['close','party','expert']:['keep','close','party','expert']).map(t=>{ const c=pick_(P.id,t); return `<button class="cchip ${cabSel[P.id]===t?'on':''} t-${t}" data-post="${P.id}" data-t="${t}"><span>${CTYPE[t].i} ${CTYPE[t].n} · 🎖️${first&&t==='party'?0:CTYPE[t].pc}</span><b>${'★'.repeat(c.sk)}${'☆'.repeat(5-c.sk)}</b><small>${esc(c.name)}${c.bio?' · '+esc(c.bio):' · '+FROMN[c.from]}</small></button>`; }).join('')}</div></div>`; }).join('')}
     <div class="cabsum"><div>ใช้ทุน <b class="${short?'noq':''}">🎖️${pc}</b> / มี ${G.pc} · ${Math.round(pop*10)?`❤️ ความนิยม ${pop>0?'+':'−'}${Math.abs(pop)} · `:''}ผลต่อปี ${Object.entries(fxT).filter(([,v])=>Math.round(v*10)).map(([k,v])=>`${STATS[k].i}${v>0?'+':'−'}${Math.round(Math.abs(v)*10)/10}`).join(' ')||'—'}</div><div class="deltas">${quota}</div>
     <button class="u-w100 btn red" id="cabok">${short?'🔒 ทุนไม่พอ ลองเลือกคนเดิมบางตำแหน่ง':'✅ ยืนยันคณะรัฐมนตรี'}</button></div></div>`;
    /* b241: หน้าจัด ครม. เลื่อนที่ชั้น .overlay และทุกครั้งที่แตะจะวาดใหม่ทั้งหน้า จึงยึดการ์ดที่แตะไว้ตำแหน่งเดิมบนจอ (เดิมเก็บค่าเลื่อนผิดชั้น และเลื่อนข้ามไปตำแหน่งถัดไปเอง) */
    o.querySelectorAll('[data-post]').forEach(b=>b.onclick=()=>{ cabSel[b.dataset.post]=b.dataset.t; const q=`.cchip[data-post="${b.dataset.post}"][data-t="${b.dataset.t}"]`, y=b.getBoundingClientRect().top; const hold=()=>{ const n=o.querySelector(q); if(n) o.scrollTop+=n.getBoundingClientRect().top-y; }; draw(); hold(); /* ชิปและป้ายเสี่ยงเติมเข้ามาทีหลัง ความสูงด้านบนจึงเปลี่ยน: แก้ตำแหน่งก่อนวาดจอทุกครั้งจนนิ่ง หรือจนผู้เล่นเลื่อนเอง */ if(typeof ResizeObserver!=='undefined'){ const R=new ResizeObserver(hold), off=()=>R.disconnect(); R.observe(o.querySelector('.sheet')); setTimeout(off,500); ['touchmove','wheel'].forEach(t=>o.addEventListener(t,off,{once:true,passive:true})); } });
    o.querySelectorAll('[data-all]').forEach(b=>b.onclick=()=>{ POSTS.forEach(P=>cabSel[P.id]=b.dataset.all); draw(); });
    const spk=o.querySelector('[data-secpick]'); if(spk) spk.onclick=()=>{ cabSel=secCabPick(); draw(); };
    const cl=o.querySelector('[data-close]'); if(cl) cl.onclick=()=>{ cabSel=null; o.remove(); };
    o.querySelector('#cabok').onclick=()=>{ if(short){ toast(`🔒 ${whyPC(pc)}`); return; }
      let changed=0, close=0, exp=0;
      POSTS.forEach(P=>{ const t=cabSel[P.id]; if(t==='keep') return; const c=pick_(P.id,t); setMinister(P.id,{...c}); changed++; if(t==='close') close++; if(t==='expert') exp++; });
      G.pc=pcClamp(G.pc-pc); G.s.pop=clamp(G.s.pop+pop); G.s.cor=clamp(G.s.cor+close); if(exp>=4) G.s.intl=clamp(G.s.intl+2);
      if(changed) ach(`จัด ครม.: มืออาชีพ ${exp} · คนใกล้ชิด ${close} · โควตา ${changed-exp-close}`);
      G.firstCab=true; G.cabCands=null; cabSel=null; o.remove(); G.flash=changed?`✅ ตั้ง ครม. ใหม่ ${changed} ตำแหน่ง`:'✅ คง ครม. ชุดเดิม'; if(onDone) onDone(); };
  };
  draw(); document.body.appendChild(o);
}
function bestMin(k){ const L=(STATPOST[k]||[]).map(id=>({id,c:G.cab[id]})).filter(x=>x.c); return L.sort((a,b)=>b.c.sk-a.c.sk)[0]; }
function minHandles(k, title){
  const M=bestMin(k); if(!M || M.c.sk<4) return false;
  if(Math.random() > (M.c.sk===5?.7:.45)) return false;
  G.s[k]=clamp(G.s[k]+3); const P=POSTS.find(p=>p.id===M.id);
  (G.minLog=G.minLog||[]).push(`${P.n} ${M.c.name} (${'★'.repeat(M.c.sk)}${'☆'.repeat(5-M.c.sk)}) จัดการเรื่อง "${title}" ให้เองแล้ว ${STATS[k].i}+3`);
  return true;
}
function cutObjection(){
  if(G.year<2 || G.cutDone===G.year) return null;
  const P=POSTS.find(P=>G.bud[P.id]===-1 && G.cab[P.id] && G.s[POSTSTAT[P.id]]<40); if(!P) return null;
  G.cutDone=G.year; const c=G.cab[P.id], k=POSTSTAT[P.id], m=allMinis().find(x=>x.id===P.id);
  return {id:'cut_'+P.id+'_'+G.year,cat:'รัฐมนตรีค้านในสภา',yr:`${P.n} ${c.name} (${'★'.repeat(c.sk)}${'☆'.repeat(5-c.sk)}) · ${STATS[k].i}${STATS[k].n} ${G.s[k]}`,raw:true,system:true,noatk:true,
   title:`${P.n} ลุกขึ้นค้านการตัดงบกระทรวงของตัวเองกลางสภา`,
   d:`"${CUTWHY[P.id]}" สื่อพาดหัวว่ารัฐบาลแตกกันเอง ฝ่ายค้านเตรียมหยิบไปขยาย`,c:[
   {t:`คืนงบ${m?m.n:''}เป็นระดับคงเดิม`,k:'law',pc:2,fx:{},budSet:[P.id,0],h:'นายกฯ ยอมคืนงบ',r:'รัฐมนตรีพอใจ ภาพความขัดแย้งจบเร็ว'},
   {t:'ยืนยันตัดงบ ทุกกระทรวงต้องรัดเข็มขัด',k:'tech',pc:3,fx:{[k]:-2,stab:-1},minQuit:c.type==='expert'||c.from==='pro'?P.id:null,fac:FAC[c.from]?{[c.from]:-6}:undefined,h:'นายกฯ ยืนยันตัดงบ',r:c.type==='expert'||c.from==='pro'?`${c.name} ประกาศลาออก เพราะทำงานต่อไม่ได้ เก้าอี้ตกเป็นของคนใกล้ชิดที่ฝีมือน้อยกว่า`:'รัฐมนตรีจำใจรับ แต่มุ้งที่ส่งมาไม่พอใจ'},
   {t:'ปลดรัฐมนตรี ตั้งคนที่ยอมทำตาม',k:'grey',pc:2,fx:{cor:2,pop:-1},minQuit:P.id,h:`ปลด ${c.name}`,r:'ได้คนที่ไม่ค้าน แต่ฝีมือต่ำกว่า และสื่อมองว่านายกฯ ไม่ฟังเสียงทักท้วง'}]};
}
function mgOk(){ return (G.milGov??40)>=60 && G.milRoy<=55; }
function doMG(id){
  const A=MGACT.find(x=>x.id===id); G.mgDone=G.mgDone||{};
  if(G.mgDone[id]===G.year){ G.flash='ทำเรื่องนี้ไปแล้วปีนี้'; return; }
  if(G.pc<A.pc){ G.flash=whyPC(A.pc); return; }
  G.pc-=A.pc; G.s.cash=clamp(G.s.cash-A.cash); G.milGov=Math.min(100,(G.milGov??40)+A.mg); for(const k in A.fx) G.s[k]=clamp(G.s[k]+A.fx[k]);
  if(A.mr) G.milRoy=Math.max(0,G.milRoy+A.mr); G.mgDone[id]=G.year; ideoApply({k:A.k});
  const pf=promiseTrigger('mg:'+id);
  G.flash=`✅ ${A.n} · กองทัพใกล้ชิดรัฐบาล ${Math.round(G.milGov)}`;
}
function doRRef(id){
  const R=RREF.find(x=>x.id===id); G.rref=G.rref||[];
  if(G.rref.includes(id)) return;
  const pc=Math.round(R.pc*seatMult()); if(G.pc<pc){ G.flash=whyPC(pc); return; }
  G.pc-=pc;
  if(Math.random()>passChance('charter')){ G.s.stab=clamp(G.s.stab-2); G.flash=`🏛️ ร่าง "${R.n}" ไม่ผ่าน · ${senS()<.5?'วุฒิสภาคว่ำ':'เสียงในสภาไม่พอ'}`; return; }
  const mg=G.milGov??40, gap=Math.max(0,R.need-mg);
  for(const k in R.fx) G.s[k]=clamp(G.s[k]+R.fx[k]); if(R.grp) grpReact({grp:R.grp}); if(R.pty) partyReact({pty:R.pty});
  G.milRoy=Math.max(0,G.milRoy+R.mr); G.rref.push(id); ideoApply({k:'law'});
  ach(`ปฏิรูปให้สถาบันทรงพระเกียรติอย่างเหมาะสม: ${R.n}`);
  G.log.push({year:G.year, ev:'ปฏิรูปสถาบัน', ch:R.n, k:'law', ok:true, harm:[{key:'con',amt:8,w:1}]});
  if(gap>0){ G.coupHeat=(G.coupHeat||0)+gap/40; G.flash=`⚠️ ผ่านสภาแล้ว แต่กองทัพยังไม่ใกล้ชิดรัฐบาลพอ (${Math.round(mg)}/${R.need}) นายทหารสายแข็งเริ่มเคลื่อนไหว เสี่ยงรัฐประหารปีหน้า`; }
  else G.flash=`✅ ผ่านสภา: ${R.n} · กองทัพยืนข้างรัฐบาล ไม่มีแรงต้านจากในค่าย`;
  if((G.rref||[]).includes(id)) promiseTrigger('rref:'+id);
}
function runMilGov(){ G.milGov=(G.milGov??40)+((40-(G.milGov??40))*0.05) - (G.s.mil<35?2:0) + (G.loyal>=G.year?2:0); G.milGov=Math.max(0,Math.min(100,G.milGov)); if(G.coupHeat) G.coupHeat=Math.max(0,G.coupHeat-.25); }


/* ===================== เลือกตั้งออนไลน์ ===================== */
function evoteParts(){ const des=(G.dev&&G.dev.des)||50, b=G.bureau||50, ai=G.newMin.includes('nai');
  return [['ฐานเริ่มต้น',40,true,null,''],
   ['ระดับพัฒนากระทรวงดิจิทัล',Math.round((des-50)/60*100),des>=60,'bud|💰',`ตอนนี้ ${Math.round(des)} · ตั้งงบกระทรวงดิจิทัลเป็น "เพิ่ม/ทุ่ม" ทุกปี +1 ระดับพัฒนา = +1.7%`],
   ['ประสิทธิภาพระบบราชการ',Math.round((b-50)/150*100),b>=60,'cab|🏢',`ตอนนี้ ${Math.round(b)} · ปฏิรูปราชการและเลือกรัฐมนตรีมืออาชีพ`],
   ['มีกระทรวงปัญญาประดิษฐ์และเทคโนโลยีอนาคต',ai?12:0,ai,'bud|➕',ai?'ตั้งแล้ว':'ตั้งได้ในแท็บงบ ส่วนตั้งกระทรวงใหม่ +12%']]; }
function evoteChance(){ return Math.max(.2,Math.min(.95,evoteParts().reduce((a,p)=>a+p[1],0)/100)); }
function doEvote(){
  if(G.evote) return; if(G.evoteTry===G.year){ G.flash='ทดสอบไปแล้วปีนี้ ลองใหม่ปีหน้า'; return; }
  const pc=Math.round(14*seatMult()); if(G.pc<pc){ G.flash=whyPC(pc); return; }
  G.pc-=pc; G.evoteTry=G.year;
  if(Math.random()>passChance('charter')){ G.s.stab=clamp(G.s.stab-2); G.flash='🏛️ สภาตีตกร่างกฎหมายเลือกตั้งออนไลน์'; return; }
  G.s.cash=clamp(G.s.cash-6);
  if(Math.random()<evoteChance()){ G.evote=true; G.s.law=clamp(G.s.law+3); G.s.intl=clamp(G.s.intl+3); grpReact({grp:{youth:-6}}); ach('ไทยเลือกตั้งออนไลน์ได้สำเร็จ ไม่ต้องไปคูหา');
    G.log.push({year:G.year, ev:'ปฏิรูปการเลือกตั้ง', ch:'ระบบเลือกตั้งออนไลน์ใช้งานได้จริง', k:'tech', ok:true, harm:[]}); promiseTrigger('evote');
    G.flash='✅ ทดสอบระบบเลือกตั้งออนไลน์ผ่าน ใช้ได้ตั้งแต่การเลือกตั้งครั้งหน้า'; }
  else { G.trust=Math.max(0,G.trust-6); G.s.stab=clamp(G.s.stab-3); G.s.law=clamp(G.s.law-2); ach('ระบบเลือกตั้งออนไลน์ล่มวันทดสอบ',false);
    G.log.push({year:G.year, ev:'ปฏิรูปการเลือกตั้ง', ch:'ระบบล่มวันทดสอบ ถูกโจมตีทางไซเบอร์', k:'tech', ok:false, harm:[{key:'law',amt:2,w:1}]});
    G.flash='⚠️ ระบบเลือกตั้งออนไลน์ล่มวันทดสอบ ถูกโจมตีทางไซเบอร์ ความน่าเชื่อถือลดลง ลองใหม่ได้ปีหน้า'; }
}
function statInfo(k){
  const v=G.s[k], o=document.createElement('div'); o.className='overlay';
  const H=STATHOW[k]||{}; const lastD = G.lastYearDelta&&G.lastYearDelta[k];
  o.innerHTML=`<div class="sheet modal"><div class="memo-head"><div><small>ค่าสถานะ</small><h2>${STATS[k].i} ${STATS[k].n} ${v}</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
   <p>${GLOSS[k]||''}</p>
   ${lastD!==undefined?`<p class="sechint">ปีที่แล้วเปลี่ยน ${lastD>0?'+':''}${lastD}</p>`:''}
   <div class="al ${k==='cor'?'bad':'ok'}">⬆️ <b>${k==='cor'?'เพิ่มขึ้นเพราะ':'เพิ่มได้จาก'}</b> ${H.up||''}</div>
   <div class="al ${k==='cor'?'ok':'bad'}">⬇️ <b>${k==='cor'?'ลดได้จาก':'ลดลงเพราะ'}</b> ${H.down||''}</div>
   ${(()=>{ const X=wayState(), m=X.lv?wayMarks(X.W).find(m=>m.k===k):null; return m?`<p class="sechint">🧭 ตัวชี้ผลของแนว${X.W.n}: ${m.c==='≥'?'ควรได้':'ไม่เกิน'} ${m.t} ${m.ok?'✅':''}</p>`:''; })()}
   ${H.tab&&!G.preElection?`<button class="u-w100 btn red" data-sgo="${H.tab}">ไปที่แท็บ${STAB[H.tab]} →</button>`:''}</div>`;
  document.body.appendChild(o);
  o.addEventListener('click',e=>{ if(e.target===o||e.target.dataset.close) o.remove(); });
  const g=o.querySelector('[data-sgo]'); if(g) g.onclick=()=>{ o.remove(); if(document.getElementById('ytabs')){ yearTab=g.dataset.sgo; const t=document.querySelector(`[data-tab=${g.dataset.sgo}]`); if(t) t.click(); else { uiAll=true; renderYear(null); } } else toast('เปิดแท็บนี้ได้ตอนต้นปีถัดไป'); };
}
function tipOnce(key){ let seen={}; try{ seen=JSON.parse(localStorage.getItem('pm_tips')||'{}'); }catch(e){} if(seen[key]) return ''; return `<div class="tip" data-tip="${key}">${TIPS[key]}<button data-tipx="${key}">เข้าใจแล้ว</button></div>`; }
function emOpt(a,tier,E,M,good){ const A=EMARC[a], R={[E.r]:0}, o={t:pick(A.v),k:A.k,pc:A.pc,_a:a,_tier:tier,fx:{...A.fx},reg:R};
  if(a==='cover'){ return Object.assign(o,{p:.4,fx:{stab:1,cor:2},ff:{pop:-8,intl:-4,law:-3},fh:'ตัวเลขจริงหลุด สังคมโกรธที่รัฐบาลปิดข่าว',h:A.h,r:'สถานการณ์ดูสงบ แต่ญาติผู้เสียหายเริ่มตั้งคำถาม'}); }
  if(a==='del') tier=good?Math.max(tier,1):Math.min(tier,0);   /* มอบรัฐมนตรี: ขึ้นกับฝีมือรัฐมนตรี */
  if(A.cash) o.fx.cash=A.cash;
  const add=(f,x)=>Object.entries(x).forEach(([k,v])=>f[k]=(f[k]||0)+v);
  if(tier===2){ add(o.fx,{stab:3,pop:3}); R[E.r]=5; o.h=A.h; o.r=`วิธีนี้ตรงกับลักษณะของเหตุการณ์ การช่วยเหลือได้ผลเร็ว${good&&a!=='intl'?` ${M.name} รู้งานจริง ทุกหน่วยประสานกันได้ดี`:''}`; o.p=.92; o.ff={pop:-1}; }
  else if(tier===1){ add(o.fx,{stab:1,pop:1}); R[E.r]=2; o.h=A.h; o.r='การช่วยเหลือเดินหน้าได้ แต่บางจุดยังติดขัด'; o.p=.8; o.ff={pop:-2,stab:-1}; }
  else { add(o.fx,{stab:-1,pop:-2}); R[E.r]=-3; o.h=A.h; o.r='วิธีนี้ไม่เหมาะกับสถานการณ์ การช่วยเหลือล่าช้า สื่อตั้งคำถามว่ารัฐบาลอ่านสถานการณ์ผิด'; }
  if(o.p){ o.fh=`${A.h} แต่สถานการณ์หน้างานไม่เป็นใจ`; o.fr='การช่วยเหลือสะดุด ผู้เสียหายบางส่วนรอนานเกินไป'; }
  return o; }
function emergencyEvent(){
  G.emUsed=G.emUsed||{}; const pool=EMERG.filter(e=>!(G.emUsed[e.id]>G.year-6)); if(!pool.length) return null;
  const E=pick(pool); G.emUsed[E.id]=G.year;
  const M=G.cab[E.p], good=M&&M.sk>=4, R=RG[E.r], F=EMFIT[E.id]||{best:['cmd'],bad:['del']};
  const sh=a=>a.slice().sort(()=>Math.random()-.5);
  const best=pick(F.best), bad=pick(F.bad.filter(x=>x!==best));
  const rest=sh(Object.keys(EMARC).filter(a=>a!=='cover'&&a!==best&&a!==bad));
  const pickA=[best,bad, Math.random()<.5?'cover':rest.shift(), rest.shift()];
  const tierOf=a=>F.best.includes(a)?2:F.bad.includes(a)?0:1;
  const c=sh(pickA).map(a=>emOpt(a,tierOf(a),E,M,good));
  return {id:'em_'+E.id+'_'+G.year,cat:'🚨 วาระฉุกเฉินแห่งชาติ',yr:`${R.icon} ${R.n} · ${E.yr}`,raw:true,system:true,urgent:30,title:E.t,
   d:E.d+(good?` (${POSTS.find(x=>x.id===E.p).n}ของท่านฝีมือดี ช่วยให้การบัญชาการได้ผลขึ้น)`:''),c,
   late:{t:'ไม่ได้สั่งการทันเวลา',k:'tech',pc:0,fx:{pop:-6,stab:-4,intl:-2},reg:{[E.r]:-6},h:'นายกฯ สั่งการล่าช้า ทุกหน่วยรอคำสั่ง',r:'ความเสียหายลุกลาม สื่อทั้งประเทศพาดหัวว่ารัฐบาลเป็นอัมพาต'}};
}
function hostQuality(h, model, est){
  const M=HMODEL[model||h.model||'ppp'], rd=est?Math.min(100,siteReady(h.site)+siteGrowth(h.site).total*Math.max(0,h.due-G.year)):siteReady(h.site), post={olympic:'moi',worldcup:'moi',expo:'moc',asean:'mfa',stadium:'mot',entertainment:'moc',landmark:'mot',skyscraper:'mot',monument:'moi'}[h.item]||'mot';
  const sk=(G.cab[post]||{sk:3}).sk;
  const parts=[['พื้นฐาน',55],[est?'ความพร้อมของเมืองเทียบเกณฑ์ (คาดการณ์ ณ วันงาน)':'ความพร้อมของเมืองเทียบเกณฑ์',Math.round(Math.max(-20,Math.min(15,(rd-h.need)*.8)))],['ประสิทธิภาพราชการ',Math.round((G.bureau-50)*.3)],[`ฝีมือรัฐมนตรีที่ดูแล (${'★'.repeat(sk)})`,(sk-3)*5],['รูปแบบการลงทุน',M.q]];
  return {q:parts.reduce((a,p)=>a+p[1],0), parts};
}
function leakChance(h, model, q){
  const M=HMODEL[model||h.model]; if(!M||!M.skim) return 0;
  const p=.08+.14*M.skim+((G.press??50)-50)/250+(q<45?.25:0)-(G.loyal>=G.year?.05:0)+((G.grp&&G.grp.indep||40)-40)/300;
  return Math.max(.05,Math.min(.85,p));
}
function applyModel(item, model){
  const h=hostOf(item); if(!h) return; const M=HMODEL[model]; h.model=model; h.skimCash=M.skim?M.cash:0;
  G.s.cash=clamp(G.s.cash+M.cash); if(M.reg!==1) bumpRegion({[SITES[h.site].r]:-2});
  if(M.skim){ G.s.cor=clamp(G.s.cor+2*M.skim); G.tags.grey=(G.tags.grey||0)+1; G.log.push({year:G.year, ev:'รูปแบบการลงทุน', ch:`${HOSTN[item]}: ${M.n}`, k:'grey', ok:true, harm:[]}); }
  G.flash=`${M.skim?'💰':'✅'} ${HOSTN[item]} ที่${SITES[h.site].n}: ${M.n}${M.cash>0?` · เงินเข้าคลัง +${M.cash}`:''}`;
}
function hostQualityResult(h){
  const Q=hostQuality(h), q=Q.q+Math.round(rand(-8,8)); const lv=q>=60?'good':q>=45?'ok':'bad'; const S=SITES[h.site];
  let note=` · คุณภาพงาน ${q} ${lv==='good'?'✅ ดี':lv==='ok'?'⚠️ พอใช้':'❌ ต่ำกว่ามาตรฐาน'}`;
  if(lv==='good'){ G.s.img=clamp(G.s.img+3); bumpRegion({[S.r]:3}); }
  if(lv==='bad'){ G.s.img=clamp(G.s.img-4); G.s.pop=clamp(G.s.pop-3); }
  if(h.model==='ppp'||String(h.model).startsWith('skim')) G.pppShare=(G.pppShare||0)+.5;
  const lk=leakChance(h,h.model,q);
  if(lk && Math.random()<lk){ (G.advQ=G.advQ||[]).push({due:G.year+1, t:`หักเงินจากเอกชนในโครงการ${HOSTN[h.item]}เข้าคลัง`, h:`แฉ! รัฐบาลหักหัวคิวโครงการ${HOSTN[h.item]} ${lv==='bad'?'จนงานออกมาต่ำกว่ามาตรฐาน':''}`, fx:{pop:-5,intl:-3,cash:-Math.round(h.skimCash*1.5),law:-2}, strike:1}); note+=' · 🔎 สื่อเริ่มขุดเรื่องการเงินของโครงการ'; }
  return {lv, note};
}
function hsrFit(km,spd){ spd=+spd; if(km<300) return spd===160?1:spd===250?.85:.5; if(km<=700) return spd===250?1:spd===320?.9:.55; return spd===320?1:spd===250?.8:.4; }
function hsrCalc(rt,tech,spd){
  const R=HSR_ROUTES[rt], T=HSR_TECH[tech], S=HSR_SPD[spd], disc=(T.disc[G.align]||1), fit=hsrFit(R.km,spd);
  const cash=Math.round(R.km/40*T.f*disc*S.f), pc=Math.round(12*seatMult()), yrs=Math.ceil(R.km/250)+2;
  const val=R.dem*fit*T.q;
  const yb={eco:Math.round(val*R.km/450*10)/10, cash:Math.round((val*.9-.45-(tech==='cn'?.15:0))*10)/10, img:.4};
  return {cash,pc,yrs,fit,disc,yb};
}
function infraHas(type,id){ return (G.infra||[]).some(x=>x.type===type&&x.id===id); }
function infraYB(k){ return (G.infra||[]).filter(x=>x.done).reduce((a,x)=>a+(x.yb[k]||0),0); }
function buildInfra(type,id,cfg){
  G.infra=G.infra||[];
  let cost, yrs, yb, name, regs;
  cfg=cfg||{}; if(type==='hsr'){ const c=hsrCalc(id,cfg.tech,cfg.spd); cost={cash:c.cash,pc:c.pc}; yrs=c.yrs; yb=c.yb; name=`รถไฟความเร็วสูง${HSR_ROUTES[id].n} (${HSR_TECH[cfg.tech].n} · ${cfg.spd} กม./ชม.)`; regs=HSR_ROUTES[id].reg; }
  else { const D=(type==='mway'?MWAYS:CITYRAIL)[id]; cost={cash:D.cash,pc:Math.round(6*seatMult())}; yrs=type==='mway'?2:3; name=D.n; regs=[D.r]; var SPx=cfg.spec&&INFSPEC[type][cfg.spec];
    yb= type==='mway'?{eco:Math.round(D.dem*.7*10)/10,cash:Math.round((D.dem-.6)*.6*10)/10}:{eco:Math.round(D.dem*.5*10)/10,pop:.3,img:D.r==='south'&&id==='hkt'?.4:0,cash:Math.round((D.dem-.75)*.8*10)/10}; }
  if(type!=='hsr'&&cfg.spec){ const D=(type==='mway'?MWAYS:CITYRAIL)[id], f=specFit(type,D,cfg.spec); cost.cash=Math.round(cost.cash*SPx.cost); for(const k in yb) if(yb[k]>0) yb[k]=Math.round(yb[k]*SPx.ret*f.m*10)/10; name=infraName(type,id,cfg.spec); }
  const AM=applyInfraModel(cost,yb,cfg.model); cost=AM.c; yb=AM.y; const MM=AM.M;
  if(type==='hsr'&&!G._actOk&&senWait('hsr',id)){ G.flash='⏳ กฎหมายกู้เงินสร้างเส้นทางนี้อยู่ระหว่าง ส.ว. พิจารณา รอผลก่อน'; return false; }
  if(!G._actOk&&G.pc<cost.pc){ G.flash=whyPC(cost.pc); return false; }
  if(type==='hsr'&&!G._actOk){ G.pc-=cost.pc; const n0=(G.infra||[]).length, g=senGate(`กฎหมายกู้เงินสร้างรถไฟความเร็วสูง${HSR_ROUTES[id].n}`,['hsr',id,cfg]); if(g==='fail'){ G.s.stab=clamp(G.s.stab-2); G.flash='🏛️ สภาไม่ผ่านกฎหมายกู้เงินสร้างรถไฟความเร็วสูง'; } if(g==='done') return G.infra.length>n0; if(g==='wait'&&G._fraudCur){ G.senQ[G.senQ.length-1].fraud=1; } if(g!=='go') return false; }
  if(type!=='hsr') G.pc-=cost.pc; G.s.cash=clamp(G.s.cash-cost.cash); const regPaid=G._infraRegPaid===type+':'+id; G._infraRegPaid=null; regs.forEach(r=>bumpRegion({[r]:(regPaid?0:(type==='hsr'?4:5))+MM.rp})); for(const k in MM.fx) G.s[k]=clamp(G.s[k]+MM.fx[k]);
  G.infra.push({type,id,cfg,name:name+(cfg.model&&cfg.model!=='state'?` · ${MM.n}`:''),yb,regs,done:false,at:G.year+yrs});
  G.log.push({year:G.year, ev:'โครงข่ายคมนาคม', ch:`เริ่มสร้าง${name}`, k:'tech', ok:true, harm:[]});
  if(type==='hsr' && cfg.tech==='cn' && G.align!=='china') G.s.intl=clamp(G.s.intl-1);
  promiseTrigger('infra:'+type); G.flash=`🚧 เริ่มสร้าง${name} เสร็จปีที่ ${G.year+yrs} · ${regs.map(r=>RG[r].icon+RG[r].n).join(' ')} ฐานเสียงขึ้น`;
  return true;
}
function runInfra(){
  const out=[];
  (G.infra||[]).filter(x=>!x.done && G.year>=x.at).forEach(x=>{ x.done=true; x.regs.forEach(r=>bumpRegion({[r]:3})); G.s.img=clamp(G.s.img+2); ach(`เปิดใช้${x.name}`); out.push(x.name); });
  (G.infra||[]).filter(x=>x.done).forEach(x=>{ for(const k in x.yb){ if(!x.yb[k]) continue; G.s[k]=clamp(G.s[k]+x.yb[k]); } x.regs.forEach(r=>bumpRegion({[r]:.3})); });
  return out;
}
function infraEvent(){
  const pool=Object.entries(CITYRAIL).filter(([id])=>!infraHas('city',id)); const pm=Object.entries(MWAYS).filter(([id])=>!infraHas('mway',id));
  const useCity=Math.random()<.5&&pool.length>=2, L=shuffle(useCity?pool:pm).slice(0,3); if(L.length<2) return null;
  const type=useCity?'city':'mway', pc=Math.round(6*seatMult());
  return {id:'inf_'+type+'_'+G.year,cat:'วาระคมนาคม',yr:`${type==='city'?'รถไฟฟ้าหัวเมือง':'มอเตอร์เวย์'} · งบประมาณมีพอสร้างได้ 1 โครงการปีนี้`,raw:true,system:true,
   title:type==='city'?'หลายจังหวัดยื่นขอรถไฟฟ้าเป็นของตัวเอง เลือกได้ปีนี้ 1 เมือง':'ส.ส. หลายภาคแย่งกันขอมอเตอร์เวย์สายใหม่ เลือกได้ปีนี้ 1 สาย',
   d:'เมืองที่ได้จะเพิ่มฐานเสียงภาคนั้นทันที และได้ผลตอบแทนทุกปีหลังสร้างเสร็จ ภาคที่ไม่ได้อาจน้อยใจ ถ้าคนใช้น้อย จะขาดทุนทุกปี',
   c:[...L.map(([id,x])=>({t:`สร้าง${x.n} (${RG[x.r].n} · คนใช้${x.dem>=1?'มาก':x.dem>=.75?'ปานกลาง':'น้อย'})`,k:'tech',pc:0,fx:{},infra:[type,id],reg:{...Object.fromEntries(L.filter(([j,y])=>j!==id&&y.r!==x.r).map(([j,y])=>[y.r,-1])),[x.r]:5},envyEx:Object.keys(RG),h:`อนุมัติ${x.n}`,r:`${RG[x.r].n}ดีใจ ฐานเสียงภาคนี้ขึ้น ภาคที่ไม่ได้รอปีหน้า`})),
     {t:'ยังไม่ลงทุน เก็บเงินไว้ก่อน',k:'tech',pc:0,fx:{},h:'รัฐบาลชะลอการลงทุนคมนาคม',r:'ทุกจังหวัดผิดหวังเท่าๆ กัน'}]};
}
/* รายงานจากรัฐมนตรี: แจ้งให้รับทราบ ไม่ต้องตัดสินใจ */
function minReport(){
  const L=G.minLog||[]; if(!L.length || G.minRepShown===G.year) return; G.minRepShown=G.year;
  const d=document.createElement('div'); d.className='minrep';
  d.innerHTML=`<div class="mrh">👔 รายงานจากรัฐมนตรี <small>แจ้งให้ทราบ ไม่ต้องตัดสินใจ</small><span class="tx">✕</span></div>${L.map(x=>`<div class="mri">✅ ${esc(x)}</div>`).join('')}<i class="tbar"></i>`;
  const ms=5000+L.length*2500; d.querySelector('.tbar').style.animationDuration=ms+'ms';
  const kill=()=>{ d.classList.add('out'); setTimeout(()=>d.remove(),400); }; d.onclick=kill; document.body.appendChild(d); setTimeout(kill,ms);
}
function termReb(){ TERMKEYS=Object.keys(TERMS).sort((a,b)=>b.length-a.length); TERMRE=new RegExp(TERMKEYS.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')); }
function hearMajor(ev){ if(ev.mission||ev.project) return true; if(!HEARCAT.test(ev.cat||'') || /วิกฤต|ระบาด/.test(ev.title||'')) return false; const C=ev.c||[]; const pop=Math.max(0,...C.map(c=>Math.abs((c.fx||{}).pop||0))), grp=Math.max(0,...C.flatMap(c=>Object.values(c.grp||{}).map(Math.abs))), reg=Math.max(0,...C.flatMap(c=>Object.values(c.reg||{}).map(Math.abs))); return pop>=10||grp>=15||reg>=8; }
function hearOk(ev){ return !ev.urgent && !ev.system && !ev.campaign && !ev.coup && hearMajor(ev); }
/* b223 · 3.2: ประชาพิจารณ์ = ใช้ทุน 2 เพื่อลดผลเสียครึ่งหนึ่ง เฉพาะความนิยมที่ลดและความไม่พอใจของกลุ่มที่เพิ่ม (applyHearing) · ไม่เปลี่ยนโอกาสสำเร็จ เงิน หรือค่าอื่น
   ข้อความบอกผลจริงของตัวเลือกที่เลือก ถ้าตัวเลือกไม่มีผลเสียสองอย่างนี้ บอกตรงๆ ว่าไม่ช่วย */
function hearHint(C){ const base='ฟังเสียงคนที่ได้รับผลกระทบก่อนตัดสิน ถ้าตัวเลือกทำให้ความนิยมลดหรือกลุ่มไม่พอใจ ผลเสียส่วนนั้นจะเหลือครึ่งเดียว แต่ไม่ช่วยให้สำเร็จง่ายขึ้น และไม่ลดค่าใช้จ่ายหรือผลด้านอื่น';
  if(!C) return base+' · เลือกตัวเลือกก่อนเพื่อดูว่าคุ้มไหม'; const pop=(C.fx&&C.fx.pop<0)?C.fx.pop:0, G2=Object.entries(C.grp||{}).filter(([k,v])=>v>0&&GROUPS.some(g=>g.id===k));
  if(!pop&&!G2.length) return 'ตัวเลือกนี้ไม่ทำให้ความนิยมลดหรือกลุ่มไหนไม่พอใจ ทำประชาพิจารณ์ก็ไม่ได้อะไรเพิ่ม ';
  const L=[]; if(pop) L.push(`ความนิยม ${pop} เหลือ −${Math.floor(-pop/2)}`); G2.forEach(([k,v])=>{ const g=GROUPS.find(x=>x.id===k); L.push(`${g.icon} ${g.name}ไม่พอใจ +${v} เหลือ +${v-Math.floor(v/2)}`); });
  return 'ถ้าทำประชาพิจารณ์: '+L.join(' · ')+' · ถ้าผลจริงออกมาแย่กว่านี้ ก็ลดครึ่งเช่นกัน'; }
function applyHearing(res, g0){
  const dp=res.after.pop-res.before.pop; if(dp<0) G.s.pop=clamp(G.s.pop+Math.ceil(-dp/2));
  for(const k in G.grp){ const dg=G.grp[k]-(g0[k]||0); if(dg>0) G.grp[k]-=Math.floor(dg/2); }
  res.after={...G.s}; if(res.gAfter) res.gAfter={...G.grp}; res.hear=true;
}
function tripsThisTerm(){ const t0=Math.floor((G.year-1)/4)*4+1; return (G.trips||[]).filter(x=>x.y>=t0); }
function tense(C){ return C.nb && (G.rel[C.id]??50)<40; }
function tripChance(C,cond){ return Math.max(.05,Math.min(.95, tripChance0(C,cond)+((G.conn||{})[C.id]||0)-blocCool(C.bloc)/80+(G._tmod||0))); }
function tripChance0(C,cond){
  const s=G.s, mfa=G.cab&&G.cab.mfa?G.cab.mfa.sk:3;
  if(C.nb){ const r=G.rel[C.id]??50; return Math.max(.12,Math.min(.9,.22+r/180+s.img/400+s.intl/500+(mfa-3)*.05)); }
  let p=.25+s.img/250+s.intl/300+(mfa-3)*.04+(G.align===C.bloc?.15:0)-((G.align==='china'&&C.bloc==='us')||(G.align==='us'&&C.bloc==='china')?.12:0)+(cond==='no'?-.1:cond?.12:0);
  if(G.gender==='q' && C.id==='sa') p-=.1;
  return Math.max(.1,Math.min(.92,p));
}
/* b257 · เงื่อนไขของประเทศเจ้าบ้านเป็นการตัดสินใจจริง (ผู้เล่นขอ): ต้องเลือกรับหรือไม่รับก่อนออกเดินทาง
   รับ (true) = โอกาส +12% ได้ผล ×1.5 แต่ผูกพัน 3 ปี: ทำได้ ความเชื่อมั่นโลก +2 และไปครั้งหน้าง่ายขึ้น 10% · ผิดคำ = โทษตามข้อตกลง และไปครั้งหน้ายากขึ้น 20%
   ไม่รับ ('no') = โอกาส −10% ได้ข้อตกลงครึ่งเดียว ไม่มีข้อผูกพัน · ค่าอื่น (undefined/false) = ประเทศที่ไม่มีเงื่อนไข ค่าฐานเดิม */
function condMult(c){ return c==='no'?.5:c?1.5:1; }
function condNow(K){ if(!K) return {ok:true,t:''}; if(K.fn){ const ok=!!K.fn(); return {ok,t:ok?'ตอนนี้ทำได้อยู่':'ตอนนี้ยังไม่ผ่าน'}; } const v=Math.round(G.s[K.k]), ok=K.le!==undefined?v<=K.le:v>=K.ge; return {ok,t:`${STATS[K.k].i} ${STATS[K.k].n}ตอนนี้ ${v} ${K.le!==undefined?`ต้องไม่เกิน ${K.le}`:`ต้องถึง ${K.ge}`}`}; }
function connAdd(id,v){ G.conn=G.conn||{}; G.conn[id]=Math.max(-.4,Math.min(.4,Math.round(((G.conn[id]||0)+v)*100)/100)); }
function tripCost(C){ return {pc:8, cash:3+(C&&tense(C)?6:0)+(C?Math.round(blocCool(C.bloc)/6):0)}; }
function doTrip(gid,cid,cond,di,mod,sec,miniTxt){
  const C=TRIPC.find(x=>x.id===cid), Gl=TRIPG[gid], c=tripCost(C);
  if((G.trips||[]).some(x=>x.y===G.year)){ G.flash='⚠️ ปีนี้เดินทางไปต่างประเทศแล้ว'; return false; }
  if(G.pc<c.pc){ G.flash=whyPC(c.pc); return false; }
  sec=sec||'std'; G.pc-=c.pc; G.s.cash=clamp(G.s.cash-c.cash-secCash(sec)); G.trips=G.trips||[];
  const AS=rollAssassin(C,gid,sec); if(AS&&AS.dead){ G.trips.push({y:G.year,c:cid,g:gid,ok:false}); return true; }
  const pr=Math.max(.05,Math.min(.95,tripChance(C,cond)+(mod||0))), ok=Math.random()<pr;
  G.trips.push({y:G.year,c:cid,g:gid,ok});
  if(C.nb){
    const D=C.deals[di||0], hot=C.hot(), m=hot?1.5:1;
    if(ok){ for(const k in D.give) G.s[k]=clamp(G.s[k]+D.give[k]); for(const k in D.get) G.s[k]=clamp(G.s[k]+Math.round(D.get[k]*m)); relAdd({[cid]:D.rel}); for(const k in Gl.fx) G.s[k]=clamp(G.s[k]+Gl.fx[k]);
      ach(`ข้อตกลงไทย–${C.n}: ${D.n}`);
      G.flash=`🤝 เยือน${C.n}สำเร็จ ตกลง "${D.n}"${hot?' · ปัญหาที่กำลังร้อนคลี่คลาย ได้ผล ×1.5':''} · ${Object.entries(D.get).map(([k,v])=>STATS[k].i+'+'+Math.round(v*m)).join(' ')} · ความสัมพันธ์ +${D.rel}`;
    } else { relAdd({[cid]:tense(C)?-4:-1}); G.s.img=clamp(G.s.img-1); G.flash=`🤝 เยือน${C.n} แต่ตกลงกันไม่ได้ (โอกาส ${Math.round(pr*100)}%) ${tense(C)?'บรรยากาศยิ่งตึงเครียด ':''}ภาพลักษณ์ −1`; }
  } else {
    const mult=condMult(C.cond?cond:0);
    if(ok){ for(const k in Gl.fx) G.s[k]=clamp(G.s[k]+Math.round(Gl.fx[k]*mult)); G.s.intl=clamp(G.s.intl+1);
      if(cond===true&&C.cond){ (G.tripConds=G.tripConds||[]).push({c:cid,due:G.year+3,done:false}); }
      ach(`เยือน${C.n}สำเร็จ: ${Gl.n}`);
      G.flash=`✈️ เยือน${C.n}สำเร็จ ได้ข้อตกลงด้าน${Gl.n} ${Object.entries(Gl.fx).map(([k,v])=>STATS[k].i+'+'+Math.round(v*mult)).join(' ')}${cond==='no'&&C.cond?' · ไม่รับเงื่อนไข จึงได้ข้อตกลงครึ่งเดียว':cond&&C.cond?` · รับปากไว้แล้ว ต้องทำตามเงื่อนไขภายในปีที่ ${G.year+3}`:''}`;
    } else { G.s.img=clamp(G.s.img-1); G.flash=`✈️ เยือน${C.n} แต่กลับมามือเปล่า อีกฝ่ายยังไม่มั่นใจในไทย (โอกาส ${Math.round(pr*100)}%) ภาพลักษณ์ −1 · ลองใหม่ปีหน้าได้`; }
  }
  if(miniTxt) G.flash+=` · ${miniTxt}`; if(AS&&AS.hurt) G.flash=AS.t+' · '+G.flash;
  G.log.push({year:G.year, ev:'เยือนต่างประเทศ', ch:`เยือน${C.n}: ${Gl.n}`, k:'foreign', ok, harm:[]});
  promiseTrigger('trip'); if(C.nb) promiseTrigger('trip:nb');
  return true;
}
function runTrips(){
  const out=[];
  (G.tripConds||[]).filter(x=>!x.done && G.year>=x.due).forEach(x=>{ const C=TRIPC.find(c=>c.id===x.c), K=C.cond; x.done=true;
    const ok=K.fn?K.fn():K.le!==undefined?G.s[K.k]<=K.le:G.s[K.k]>=K.ge;
    if(ok){ G.s.intl=clamp(G.s.intl+2); connAdd(C.id,.1); out.push(`✅ ทำตามที่รับปาก${C.n}ไว้ครบ ความเชื่อมั่นโลก +2 · เจรจาครั้งหน้าง่ายขึ้น 10%`); }
    else { for(const k in K.pen) G.s[k]=clamp(G.s[k]+K.pen[k]); connAdd(C.id,-.2); out.push(`⚠️ ผิดคำที่รับปาก${C.n}ไว้ ข้อตกลงถูกระงับ ${Object.entries(K.pen).map(([k,v])=>STATS[k].i+v).join(' ')} · เจรจาครั้งหน้ายากขึ้น 20%`); } });
  if(G.year>4 && G.year%4===1){ const t0=G.year-4; if(!(G.trips||[]).some(x=>x.y>=t0&&x.y<G.year)){ G.noTripStreak=(G.noTripStreak||0)+1; const n=G.noTripStreak, d=3*n; G.s.intl=clamp(G.s.intl-d); out.push(`⚠️ สมัยที่แล้วนายกฯ ไม่เคยเยือนต่างประเทศเลย (ติดต่อกัน ${n} สมัย) ต่างชาติมองว่าไทยปิดตัว ความเชื่อมั่นโลก −${d} (×${n})`); } else G.noTripStreak=0; }
  return out;
}
function tripCountryOf(ev,ch){ for(const txt of [ch.t,ev.title,ev.d]) for(const [re,id] of TRIPRE) if(re.test(txt||'')) return id; return null; }
function addTripChoice(ev){
  if(ev.system||ev.urgent||ev.campaign||!ev.c||ev.c.some(c=>c.trip)||/ราชพิธี|พระศพ|ราชวงศ์|ราชสำนัก|ไว้อาลัย/.test((ev.cat||'')+' '+(ev.title||''))) return;
  const i=ev.c.findIndex(c=>c.k==='foreign'); if(i<0) return; const ch=ev.c[i], cid=tripCountryOf(ev,ch); if(!cid) return; const rev=typeof tripVisited==='function'&&tripVisited(cid);
  const C=TRIPC.find(x=>x.id===cid), fx={}, ff={img:-1};
  for(const k in (ch.fx||{})){ const v=ch.fx[k]; const good=k==='cor'?v<0:v>0; fx[k]=good?Math.round(v*1.4):v; ff[k]=(ff[k]||0)+(good?Math.round(v*.4):v); }
  fx.intl=(fx.intl||0)+1;
  ev.c.splice(i+1,0,{...ch, t:`✈️ นายกฯ บินไปเจรจาเองที่ ${C.i} ${C.n}`, fx, ff, p:undefined, legis:false, trip:{c:cid,g:C.nb?'nb':'trade',rev}, rel:ch.rel?Object.fromEntries(Object.entries(ch.rel).map(([k,v])=>[k,v>0?Math.round(v*1.5):v])):(C.nb?{[cid]:6}:undefined),
    h:`นายกฯ บินเยือน${C.n} ปิดดีลด้วยตัวเอง`, r:rev?`การไปเจรจาด้วยตัวเองทำให้อีกฝ่ายยอมมากกว่าที่คาด ได้ผลมากกว่าส่งทูตไปราว 40% (เคยเยือนแล้ว ครั้งนี้บินไปคุยสั้นๆ ไม่นับเป็นการเยือน)`:`การไปเจรจาด้วยตัวเองทำให้อีกฝ่ายยอมมากกว่าที่คาด ได้ผลมากกว่าส่งทูตไปราว 40% และนับเป็นการเยือนต่างประเทศของปีนี้`,
    fh:`นายกฯ บินไป${C.n} แต่กลับมามือเปล่า`, fr:'อีกฝ่ายยังไม่มั่นใจในไทย ได้ข้อตกลงแค่บางส่วน และเสียหน้าในสื่อ'});
}

function tripPenaltyNext(){ return 3*((G.noTripStreak||0)+1); }
function tripRule(){ const n=(G.noTripStreak||0)+1; return `📏 กติกา: ทั้งสมัยไม่เดินทางเลย ความเชื่อมั่นโลกลด 3 × จำนวนสมัยที่ไม่ไปติดต่อกัน (สมัยแรก −3, สองสมัยติด −6, สามสมัยติด −9, สี่สมัยติด −12) ถ้าไปแม้ครั้งเดียว ตัวคูณกลับไปเริ่มที่ ×1 ใหม่ · ${tripsThisTerm().length?'✅ สมัยนี้เดินทางแล้ว ปลอดภัย':`⏳ ถ้าสมัยนี้ไม่ไปเลย จะเสีย −${3*n} (×${n})`}`; }
function raudOk(){ const R=G.rref||[]; return R.includes('budget') && R.length>=2; }
function doRAud(id){
  const A=RAUD.find(x=>x.id===id); G.raud=G.raud||[]; if(G.raud.includes(id)||!raudOk()) return;
  const pc=Math.round(A.pc*seatMult()); if(G.pc<pc){ G.flash=whyPC(pc); return; }
  G.pc-=pc; if(Math.random()>passChance('charter')){ G.flash=`🏛️ ร่าง "${A.n}" ไม่ผ่าน · ${senS()<.5?'วุฒิสภาคว่ำ':'เสียงในสภาไม่พอ'}`; return; }
  for(const k in A.fx) G.s[k]=clamp(G.s[k]+A.fx[k]); partyReact({pty:{con:{h:4}}}); G.raud.push(id); promiseTrigger('raud'); ideoApply({k:'law'});
  ach(`ความโปร่งใส: ${A.n}`); G.flash=`✅ ${A.n} · ${Object.entries(A.fx).map(([k,v])=>STATS[k].i+(v>0?'+':'')+v).join(' ')}`;
}
function genderMult(id){ return (GAFF[G.gender]||[]).includes(id)?1.15:1; }
function promOrder(L){
  const sc=P=>{ const im=ideoPromiseMult(P.id); return (im>1?2:im<1?-2:0)+(genderMult(P.id)>1?1:0); };
  const seed=G.year*7+(G.name||'').length; const rnd=x=>{ let h=seed; for(const ch of x) h=(h*31+ch.charCodeAt(0))%9973; return h/9973; };
  return L.slice().sort((a,b)=>(sc(b)-sc(a))||(rnd(a.id)-rnd(b.id)));
}
/* โอกาสข่าวหลุดต่อปี = ค่าตั้งต้นของเรื่อง × สื่อเสรี × ความโกรธของฝ่ายค้าน × ความเก่าของเรื่อง */
function leakFactors(r){ const press=G.press??50, opp=Math.max(0,...OPP.map(id=>(G.pty[id]||{}).h||0)), age=Math.max(0,G.year-r.y-1);
  return {press:.6+press/125, opp:1+Math.max(0,opp-50)/100, age:Math.max(.3,1-age*.12)}; }
function leakP(r){ const f=leakFactors(r); return Math.min(.9,r.p*f.press*f.opp*f.age*(MEDIALEAK[G.media]||{p:1}).p); }
function ssmLegal(){ return !!(G.ssm || (G.promises||[]).some(p=>p.id==='marriage'&&p.done) || (G.everDone||[]).includes('marriage')); }
function pickPMemo(){
  const p=PL(); const L=PMEMO.filter(m=>m.g.includes(G.gender||'m') && !p.seen.includes(m.id) && m.cond(p));
  if(!L.length) return null; const pr=L.filter(m=>/_marry0?$/.test(m.id)); return pr.length&&Math.random()<.6?pr[0]:L[Math.floor(Math.random()*L.length)];
}
function SEC(){ const s=G.sec||{}; const g=SECG[s.g]?s.g:'f'; return {...SECG[g], g, name:(s.name||SECG[g].def)}; }
function secN(){ try{ return SEC().name||'เลขาฯ'; }catch(e){ return 'เลขาฯ'; } } /* b223 · 5.2: ชื่อเลขาฯ ในบทพูดและการชี้นำส่วนตัว · บริบทงานทางการยังใช้ "เลขาฯ" */
function secTitle(){ const S=SEC(); return `${S.name} · เลขาฯ ส่วนตัว`; }
function pmGroupTxt(c){ const out=[];
  for(const k in c.grp||{}){ const v=c.grp[k]; if(!v||!GR[k]) continue; out.push(`<span class="d ${v<0?'good':'bad'}">${GR[k].icon} ${GR[k].name} ${v<0?'พอใจขึ้น':'ไม่พอใจ'}</span>`); }
  for(const k in c.pty||{}){ const v=c.pty[k].h; if(!v) continue; out.push(`<span class="d ${v<0?'good':'bad'}">${PT[k]?PT[k].icon:'🏛️'} ฐานเสียง${PTYN[k]||k} ${v<0?'พอใจขึ้น':'ไม่พอใจ'}</span>`); }
  return out.join(''); }
function maybePersonal(next){
  const p=PL();
  if(G.over || G.preElection || G.elecMode || p.lastY===G.year || G.year<1 || evIndex<1 || Math.random()>.42) return next();
  const M=pickPMemo(); if(!M) return next();
  p.lastY=G.year; p.seen.push(M.id);
  const o=document.createElement('div'); o.className='overlay';
  let sel=null;
  const ico=PMICON[M.id.replace(/0$/,'')]||'🗂️';
  o.innerHTML=`<div class="sheet modal pmemo"><div class="pmhead"><span class="pmav">${SEC().i}</span><div><b>${secTitle()}</b><small>แฟ้มลับ เฉพาะนายกฯ 🤫 ไม่ต้องผ่าน ครม.</small></div></div>
   <div class="pmbubble">${sx(pick(PMOPEN))}</div>
   <div class="pmcard"><div class="pmico">${ico}</div><h2>${esc(M.t)}</h2><p>${esc(M.d)}</p></div>
   <div class="pmq">${sx('ท่านจะเอาไงดี{kq} 👇')}</div><div class="pmopts">${M.c.map((c,i)=>`<button class="pmo ${c.secret?'sec':''}" data-pi="${i}"><span class="pmn">${'กขคงจฉช'[i]}</span>${esc(c.t)}${c.secret?`<small>🤫 ทำแบบลับ (สาธารณะไม่รู้): ไม่มีผลต่อภาพลักษณ์ตอนนี้ แต่ถ้าข่าวหลุดจะเสียหายหนัก (โอกาสหลุดปีละราว ${Math.round(leakP({p:c.leak.p,y:G.year})*100)}%)</small>`:c.leak?`<small>👀 สังคมเห็นทันที และอาจกลายเป็นข่าวใหญ่ภายหลัง (ปีละราว ${Math.round(leakP({p:c.leak.p,y:G.year})*100)}%)</small>`:'<small>👀 สังคมเห็นทันที มีผลต่อภาพลักษณ์ตอนนี้เลย</small>'}</button>`).join('')}</div>
   <button class="u-w100 btn pmbtn" id="pmok" disabled>✅ ยืนยันการตัดสินใจ</button></div>`;
  document.body.appendChild(o);
  o.querySelectorAll('[data-pi]').forEach(b=>b.onclick=()=>{ sel=+b.dataset.pi; o.querySelectorAll('[data-pi]').forEach(x=>x.classList.toggle('on',x===b)); o.querySelector('#pmok').disabled=false; });
  o.querySelector('#pmok').onclick=()=>{ if(sel===null) return; const c=M.c[sel], b4={...G.s};
    for(const k in c.fx||{}) G.s[k]=clamp(G.s[k]+c.fx[k]); if(c.pty) partyReact({pty:c.pty}); if(c.grp) grpReact({grp:c.grp}); if(c.set) Object.assign(p,c.set); const _pd=memoPress(c); if(c.pc) G.pc=pcClamp(G.pc+c.pc); if(c.stress) stressAdd(c.stress);
    if(c.leak) p.risk.push({...c.leak, id:M.id, y:G.year});
    if(c.pushSSM){ if(!(G.promises||[]).some(x=>x.id==='marriage')) G.promises.push({id:'marriage',made:G.year,done:false}); const me=MAIN.find(e=>e.id==='marriage'); if(me && !G.turnEvents.some(e=>e.id==='marriage')) G.turnEvents.push(me); }
    const di=(G.s.img-b4.img)+(G.s.pop-b4.pop), face=c.secret?'🤫':di>0?'🎉':di<0?'😬':'🙂', line=sx(c.secret?pick(PMSEC):di>0?pick(PMGOOD):di<0?pick(PMBAD):'"ก็ไม่เลว{k} เรื่องนี้ผ่านไปแบบเงียบๆ"');
    o.querySelector('.sheet').innerHTML=`<div class="pmhead"><span class="pmav">${SEC().i}</span><div><b>${secTitle()}</b><small>ปิดแฟ้มเรียบร้อย</small></div></div><div class="pmface">${face}</div><div class="pmbubble">${line}</div><div class="pmcard"><h2>${esc(c.t)}</h2><p>${esc(c.r)}</p></div><div class="dlabel">ผลต่อประเทศและภาพลักษณ์</div><div class="deltas">${deltaChips(b4,G.s)}</div>${pmGroupTxt(c)?`<div class="dlabel">ผลต่อความนิยมของแต่ละกลุ่ม</div><div class="deltas gdeltas">${pmGroupTxt(c)}</div>`:''}${c.leak?`<p class="sechint">🤫 ${secTitle()}: "${sx(c.secret?'เรื่องนี้{me}เก็บให้แล้ว{k}':'เรื่องนี้คนเห็นแล้ว แต่รายละเอียด{me}กันไว้ให้')} โอกาสที่จะมีคนเอาไปปล่อยตอนนี้ราวปีละ ${Math.round(leakP({p:c.leak.p,y:G.year})*100)}% ยิ่งสื่อเสรีและฝ่ายค้านโกรธเรามาก ยิ่งหลุดง่าย ยิ่งเรื่องเก่ายิ่งเงียบ และถ้าผ่านไป 6 ปีจะ${sx('ไม่มีใครสนใจแล้ว{k}')}"</p>`:''}<button class="u-w100 btn pmbtn" id="pmx">☕ ขอบใจนะ กลับไปทำงานต่อ →</button>`;
    if(_pd){ const pc_=o.querySelector('.pmcard'); if(pc_) pc_.insertAdjacentHTML('beforeend',`<p class="u-mt6 sechint">📰 ความสัมพันธ์กับสื่อ ${_pd>0?'+':''}${_pd} (สื่อติดตามเรื่องส่วนตัวนายกฯ ตลอด)</p>`); }
    o.querySelector('#pmx').onclick=()=>{ o.remove(); checkCollapse(); if(G.over) return renderEnd(); next(); };
  };
}
function doPRDC(id){ const p=PL(), L=p.last, A=PRDC.find(x=>x.id===id); if(!L||L.done||L.y!==G.year) return; if(G.pc<A.pc){ G.flash=whyPC(A.pc); return; }
  G.pc-=A.pc; G.s.img=clamp(G.s.img+Math.round(L.img*A.back)); G.s.pop=clamp(G.s.pop+Math.round(L.pop*A.back)); for(const k in A.fx) G.s[k]=clamp(G.s[k]+A.fx[k]); G.press=Math.max(0,Math.min(100,(G.press??50)+A.press)); if(A.grp) grpReact({grp:A.grp}); if(id==='apology') G.trust=clamp((G.trust??50)+2); if(A.io) G.ioLeak=true; L.done=true;
  G.flash=`${A.i} ${A.n} · ได้ภาพลักษณ์คืน +${Math.round(L.img*A.back)} ความนิยม +${Math.round(L.pop*A.back)}`; }
function runPersonal(){
  const p=PL(), out=[];
  p.risk=p.risk.filter(r=>{ if(G.year<=r.y) return true; if(Math.random()<leakP(r)){ const dm=(MEDIALEAK[G.media]||{dmg:1}).dmg*(G.secDead?1.3:1), b4={...G.s}; if(r.lite){ for(const k in r.fx) G.s[k]=clamp(G.s[k]+r.fx[k]); out.push(`🔮 ${r.h} · เรื่องขำๆ ไม่กระทบการทำงาน · ${Object.entries(r.fx).map(([k,v])=>STATS[k].i+(v>0?'+':'')+v).join(' ')}`); return false; } r.fx=Object.fromEntries(Object.entries(r.fx).map(([k,v])=>[k,v<0?Math.round(v*dm):v])); for(const k in r.fx) G.s[k]=clamp(G.s[k]+r.fx[k]);
      p.last={y:G.year,h:r.h,img:Math.max(0,b4.img-G.s.img),pop:Math.max(0,b4.pop-G.s.pop),done:false}; if(r.pty) partyReact({pty:r.pty}); if(r.grp) grpReact({grp:r.grp}); if(r.strike) G.strikes+=r.strike;
      out.push(`📸 ${r.h}${dm!==1?` (กลยุทธ์สื่อ${MEDIA[G.media].n}: ความเสียหาย ×${Math.round(dm*100)/100})`:''} · ${Object.entries(r.fx).map(([k,v])=>STATS[k].i+(v>0?'+':'')+v).join(' ')}${r.strike?' · ⚖️ ถูกนับเป็นเรื่องจริยธรรม':''}`); if(!r.lite) G.log.push({year:G.year,ev:'เรื่องส่วนตัวนายกฯ หลุด',ch:r.h,k:'grey',ok:false,harm:[]}); return false; }
    return G.year-r.y<6; });
  return out;
}
/* ===================== ภาษีแก้วาระ ===================== */
function applyTaxSet(kind,id,lv){
  const def=kind==='tax'?TAXES.find(t=>t.id===id):INCENT.find(t=>t.id===id); if(!def) return '';
  if(kind==='tax'){ const up=lv>G.tax[id]; G.tax[id]=lv; if(up){ G.taxUpTerm=true; } } else G.inc[id]=lv;
  const name=kind==='tax'?def.lv[lv]:(def.lvn?def.lvn[lv]:INCLV[lv]);
  if(kind==='inc') promiseTrigger('inc:'+id+':'+lv);
  return `${def.i} ${def.n} ปรับเป็น "${name}" แล้วในแท็บงบ`;
}
function taxEvent(){ const L=TAXEV.filter(e=>e.cond()&&!(G.taxEvDone||[]).includes(e.id)); if(!L.length) return null; const E=L[Math.floor(Math.random()*L.length)]; (G.taxEvDone=G.taxEvDone||[]).push(E.id); return {...E,id:E.id+'_'+G.year,cat:'การคลัง: แก้ด้วยนโยบายภาษี',yr:'วาระที่แก้ได้ด้วยภาษี',raw:true,c:E.c.map(c=>({...c}))}; }
function runWorldRivals(){
  const out=[]; G.rivStuck=G.rivStuck||{};
  RIVALS.forEach(r=>{ if(G.rivStuck[r.id]&&G.year<=G.rivStuck[r.id]){ G.rival[r.id]=Math.max(30,G.rival[r.id]-(r.g[0]+r.g[1])/2*.7); }
    if(Math.random()<.2){ const E=RWE[r.id][Math.floor(Math.random()*RWE[r.id].length)]; const t=thaiComp(), b4=G.rival[r.id]>t; G.rival[r.id]=Math.max(30,Math.min(97,G.rival[r.id]+E.d)); if(E.stuck) G.rivStuck[r.id]=G.year+E.stuck;
      const now=G.rival[r.id]>t; out.push(`${E.d>0?'📈':'📉'} ${r.i} ${E.t}${E.stuck?` (ชะลอไป ${E.stuck} ปี)`:''}${!b4&&now?` · ⚠️ ${r.n}แซงไทยแล้ว`:b4&&!now?` · ✅ ไทยแซง${r.n}`:''}`); } });
  return out;
}
/* ===================== ผลเลือกตั้งมาจากอะไร ===================== */
function elecParts(ch, evb){ const tot=REGIONS.reduce((a,R)=>a+R.seats,0), rpAvg=REGIONS.reduce((a,R)=>a+G.rp[R.id]*R.seats,0)/tot;
  return [['คะแนนฐานของพรรค',9],['ความนิยม ❤️ '+G.s.pop+' × 0.4',G.s.pop*.4],['เสถียรภาพ',(G.s.stab-50)*.05],['ฐานเสียงภูมิภาคเฉลี่ย',rpAvg*.7],['นโยบายหาเสียงที่ประกาศ',G.campBonus],['ผลงานตามสัญญาสมัยก่อน',G.revBonus],['กลยุทธ์เลือกตั้งที่เลือก',ch.elec||0],['เลือกตั้งออนไลน์',evb||0]].map(([n,v])=>[n,Math.round(v*10)/10]); }
function elecTier(n){ return n>=320?['🏆 ชนะถล่มทลาย','ได้ 320 ที่นั่งขึ้นไป']:n>=251?['✅ ชนะเด็ดขาด','251–319 ตั้งรัฐบาลพรรคเดียวได้']:n>=180?['🤝 ได้เสียงพอสมควร','180–250 ต้องหาพรรคร่วม']:['📉 ได้เสียงน้อย','ต่ำกว่า 180 ตั้งรัฐบาลยาก']; }
/* ===================== ชื่อ-นามสกุลนายกฯ ===================== */
function validName(v){ return !nameErr(v); }
function nameErr(v){ const t=(v||'').trim(); if(!t) return '⚠️ กรอกชื่อและนามสกุลของนายกฯ เป็นภาษาไทย เช่น "นานนท์ ใจดี"'; if(/[^\u0E00-\u0E7F\s]/.test(t)) return '⚠️ ใช้ตัวอักษรภาษาไทยเท่านั้น ห้ามมีภาษาอังกฤษ ตัวเลข หรือสัญลักษณ์'; const p=t.split(/\s+/).filter(Boolean); if(p.length<2) return '⚠️ ต้องมีทั้งชื่อและนามสกุล เว้นวรรค 1 ครั้งระหว่างชื่อกับนามสกุล เช่น "นานนท์ ใจดี"'; if(p.length>3) return '⚠️ ใส่แค่ชื่อและนามสกุล ไม่ต้องมีคำนำหน้าหรือชื่อกลางหลายคำ'; if(p.some(x=>x.length<2)) return '⚠️ ชื่อและนามสกุลต้องยาวอย่างน้อย 2 ตัวอักษร'; return ''; }
function initSenate(){ const ks=['junta','guild','elected']; const w=[.4,.4,.2]; let r=Math.random(), k=ks[0]; for(let i=0;i<3;i++){ if(r<w[i]){ k=ks[i]; break; } r-=w[i]; } G.sen={type:k,mood:0,weak:false,reform:null}; }
function senS(){ if(!G.sen) initSenate(); const t=G.sen.type, s=G.s; let v;
  if(t==='junta') v=.42+(G.milGov-40)/120+((G.ideo==='sec'||G.ideo==='con')?.15:G.ideo==='lib'?-.15:0)-(G.align==='us'?.03:0);
  else if(t==='guild') v=.5+((G.fac&&G.fac.house)?(G.fac.house-50)/200:0)+(s.cor-40)/400;
  else v=.45+(s.pop-50)/150+(s.law-50)/200-(s.cor-40)/200;
  return Math.max(.12,Math.min(.95,v+G.sen.mood/100)); }
function senFactor(kind){ if(G.sen&&G.sen.type==='none') return 1; const s=senS(); if(kind==='charter') return G.sen.weak?.5+.5*s:Math.min(1,s*1.15); return G.sen.weak?1:.88+.12*s; }
function houseChance(){ return Math.max(0.35, Math.min(1, 0.8 + (effSeats()-250)/250)); }
function passChance(kind){ return Math.max(.12, Math.min(1, houseChance()*senFactor(kind))); }
function passWhy(kind){ const out=[], e=Math.round(effSeats());
  out.push(`🏛️ สภาผู้แทนฯ: เสียงที่เชื่อถือได้ ${e}/500 → โอกาสผ่านสภาล่าง ${Math.round(houseChance()*100)}%`);
  const reb=G.coalition.filter(id=>G.pty[id].h>65); if(reb.length) out.push(`🤝 พรรคร่วมที่โกรธจัดอาจโหวตสวน: ${reb.map(id=>PT[id].name).join(', ')}`);
  if(G.fac){ const fr=FACS.filter(f=>G.fac[f.id]<35); if(fr.length) out.push(`🧩 มุ้งในพรรคที่ไม่พอใจ: ${fr.map(f=>f.n).join(', ')}`); }
  const S=SENT[G.sen.type]; out.push(`${S.i} วุฒิสภา (${S.n}) สนับสนุน ${Math.round(senS()*100)}% → ${kind==='charter'?'ร่างแก้รัฐธรรมนูญต้องได้เสียง ส.ว. ด้วย':'ถ้าไม่เห็นด้วยจะยับยั้งร่างได้'} (โอกาสผ่านชั้นวุฒิสภา ${Math.round(senFactor(kind)*100)}%)`);
  return out; }
function doSenRef(id){ const A=SENREF.find(x=>x.id===id); if(G.sen.reform) return; const pc=Math.round(A.pc*seatMult()); if(G.pc<pc){ G.flash=whyPC(pc); return; }
  G.pc-=pc; const p=passChance('charter')*(A.hard||1); if(Math.random()>p){ G.s.stab=clamp(G.s.stab-3); G.sen.mood-=5; G.flash=`🏛️ ร่างแก้รัฐธรรมนูญ "${A.n}" ไม่ผ่าน (โอกาส ${Math.round(p*100)}%) ${senS()<.5?'ส.ว. ส่วนใหญ่โหวตคว่ำ':'เสียงในสภาไม่พอ'}`; return; }
  for(const k in A.fx) G.s[k]=clamp(G.s[k]+A.fx[k]); partyReact({pty:A.pty}); grpReact({grp:A.grp});
  if(id==='elect'){ G.sen.reform='elect'; G.sen.next=G.year+1; } else if(id==='abolish'){ G.sen.reform='abolish'; G.sen.type='none'; G.sen.mood=0; } else { G.sen.weak=true; G.sen.reform='weak'; }
  promiseTrigger('senref:'+id);
  ach(`ปฏิรูปวุฒิสภา: ${A.n}`); G.flash=`✅ ผ่านแล้ว! ${A.n}${id==='elect'?' · เลือกตั้ง ส.ว. ชุดใหม่ปีหน้า':''}`; }
function runSenate(){ if(!G.sen) initSenate(); if(G.sen.reform==='elect' && G.sen.next===G.year){ G.sen.type='elected'; G.sen.mood=0; return ['🗳️ เลือกตั้ง ส.ว. ชุดใหม่เสร็จแล้ว ส.ว. มาจากประชาชนโดยตรงต่อจากนี้']; } G.sen.mood*=.7; return []; }
function senateEvent(){ const S=SENT[G.sen.type], E=pick(SENEV);
  return {id:'sen_'+G.year,cat:'วุฒิสภา',yr:`${S.i} ${S.n} · ที่มา: ${S.o} · ความชอบธรรม ${S.legit}/100 · สนับสนุนรัฐบาล ${Math.round(senS()*100)}%`,raw:true,title:E.t,d:E.d+` (${S.d})`,c:E.c.map(c=>({...c}))}; }
function confText(b){ const D=b.dataset||{}; /* b215 · B04-T4: ข้อความยืนยันบอกให้ชัดว่าจะเกิดอะไร */
  if(D.capd&&ORGS[D.capd]){ const O=ORGS[D.capd]; return {title:`🕳️ ส่งคนของรัฐบาลเข้าไปยึด${O.n}`,rest:[`ใช้ 🎖️${capCost()} · นิติธรรม −4 · ความเชื่อมั่นโลก −2 · คอร์รัปชัน +3 · องค์กรอิสระกดดัน +8`,`ได้ผลถาวร: ${CAPFX[D.capd]}`,'เสี่ยงข่าวรั่ว 25% (ภาพลักษณ์ −4 ความนิยม −3) · ทุกองค์กรที่ยึดเพิ่มความเสี่ยงรัฐล้มเหลว']}; }
  if(D.corsw!==undefined){ const pc=Math.round(8*seatMult()); return {title:'🧹 ปฏิบัติการกวาดล้างทุจริตทั่วประเทศ',rest:[`ใช้ 🎖️${pc} · 💸2 · คอร์รัปชัน −${G.s.cor>=70?5:3} · เสถียรภาพ −1`,'พรรคร่วมไม่พอใจ +4 · เสี่ยง 20% คนในพรรคร่วมได้รับผลกระทบ (พรรคร่วมโกรธเพิ่ม ความนิยม −2)']}; }
  if(D.eproc!==undefined){ const pc=Math.round(14*seatMult()); return {title:'🖥️ ระบบจัดซื้อจัดจ้างออนไลน์และข้อตกลงคุณธรรม',rest:[`ใช้ 🎖️${pc} · 💸5 ครั้งเดียว`,'คอร์รัปชันลดลงเองปีละ 1 ตลอดไป · กลุ่มธุรกิจที่เคยได้งานพิเศษไม่พอใจ']}; }
  if(D.cap10){ const A=CAPACT.find(x=>x.id===D.cap10); if(A) return {title:`${A.i} ${A.n}`,rest:[`ใช้ 🎖️${A.pc} · 💸${A.cash}`,...[...b.querySelectorAll('small')].map(x=>x.textContent.trim()).filter(Boolean).slice(0,1)]}; }
  const t=b.querySelector('b'); const title=(t?t.textContent:b.textContent.split('\n')[0]).trim();
  const rest=[...b.querySelectorAll('.mini,small,.cost,span:not(.gi)')].map(x=>x.textContent.trim()).filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).slice(0,4);
  return {title:title||b.textContent.trim().slice(0,60), rest}; }
function confExtra(b){
  if(b.dataset.loan){ const L=LENDERS.find(x=>x.id===b.dataset.loan), P=L&&L.pk[+b.dataset.lp]; if(P){ const auto=P.c.filter(c=>LAUTO[c]), later=P.c.filter(c=>!LAUTO[c]); return `${auto.length?`<p class="okq">⚡ เงื่อนไขที่นายกฯ ทำได้เอง จะทำให้ทันทีหลังยืนยัน: ${auto.map(c=>LCOND[c].n).join(' · ')}</p>`:''}${later.length?`<p class="noq">📋 เงื่อนไขที่ต้องทำให้ได้ภายในปีที่ ${G.year+P.yrs}: ${later.map(c=>LCOND[c].n).join(' · ')}</p>`:''}`; } }
  if(b.dataset.tx||b.dataset.ic) return '<p class="sechint">ภาษีแก้กฎหมายต้องผ่านสภา ส่วนมาตรการลดหย่อนออกเป็นพระราชกฤษฎีกาได้ทันที</p>';
  if(b.dataset.cb) return '<p class="sechint">🆘 ทางพลิกสถานการณ์เลือกได้ปีละ 1 ทาง ยืนยันแล้วทางอื่นจะปิดจนถึงปีหน้า</p>';
  return ''; }
function polEvMap(){ if(_POLEV) return _POLEV; _POLEV={}; PROMISES.forEach(P=>(P.links||[]).forEach(l=>{ const id=l.split(':')[0]; if(POLGATE.includes(id)&&MAIN.some(m=>m.id===id)) (_POLEV[id]=_POLEV[id]||[]).push(P.id); })); return _POLEV; }
function policyWhy(id){ const M=polEvMap()[id]; if(!M) return null;
  const mine=G.promises.find(p=>M.includes(p.id)); if(mine) return `📜 ตามที่ท่านหาเสียงไว้: ${PRD[mine.id].n}`;
  const ev=MAIN.find(m=>m.id===id); const ptn=G.coalition.find(pid=>COALWANT[pid] && ev && ev.c[0] && ev.c[0].k===COALWANT[pid]);
  if(ptn) return `🤝 ${PT[ptn].name} พรรคร่วมรัฐบาลทวงนโยบายที่ตกลงกันตอนตั้งรัฐบาล`;
  return false; }
function tripRisk(C,goal){ let r=.003; if(C.nb&&(G.rel[C.id]??50)<40) r=.03; if(C.id==='mm') r=Math.max(r,.025); if(goal==='war') r=.08; return r; }
function tripMini(C,done){
  const pool=(TMINI[C.id]||[]).concat(GENMINI), M=pool[Math.floor(Math.random()*pool.length)];
  const o=document.createElement('div'); o.className='overlay';
  o.innerHTML=`<div class="sheet modal pmemo"><div class="pmhead"><span class="pmav">${C.i}</span><div><b>ระหว่างเยือน${C.n}</b><small>เรื่องเล็กๆ ที่อาจช่วยหรือทำให้การเจรจาสะดุด</small></div></div><div class="pmcard"><h2>${esc(M.t)}</h2></div><div class="pmopts">${M.c.map((c,i)=>`<button class="pmo" data-mi="${i}"><span class="pmn">${'กขคงจฉช'[i]}</span>${esc(c.t)}<span class="ofx">${fxKx('img',c.img||0)}${dirChip('🤝','โอกาสเจรจา',c.mod||0,.05)}</span></button>`).join('')}</div></div>`;
  document.body.appendChild(o);
  o.querySelectorAll('[data-mi]').forEach(b=>b.onclick=()=>{ const c=M.c[+b.dataset.mi]; G.s.img=clamp(G.s.img+(c.img||0)); ['intl','eco','law','stab'].forEach(k=>{ if(c[k]) G.s[k]=clamp(G.s[k]+c[k]); }); o.remove(); done(c.mod||0, `${M.t}: ${c.t}`); });
}
function rollAssassin(C,goal,sec){
  const r=tripRisk(C,goal)*SECLV[sec].m; if(Math.random()>=r) return null;
  if(Math.random()<.5){ G.s.stab=clamp(G.s.stab-6); G.s.pop=clamp(G.s.pop+6); G.pc=Math.max(0,G.pc-10); return {hurt:true, t:`🚨 มีคนร้ายลอบยิงขบวนนายกฯ ที่${C.n} ท่านได้รับบาดเจ็บ ต้องพักรักษาตัว คนทั้งประเทศส่งกำลังใจ (ความนิยม +6 เสถียรภาพ −6 ทุนการเมือง −10)`}; }
  G.over='assassin'; G.assassinAt=C.n; G.diedAt={k:'trip',n:C.n}; return {dead:true};
}
function summitEvent(){ const E=SUMMITS[Math.floor(Math.random()*SUMMITS.length)]; return {id:'summit_'+G.year,cat:'รัฐพิธีระดับโลก',yr:'นายกฯ เดินทางไปร่วมประชุม เลือกได้ 1 ทาง ผลใหญ่',raw:true,title:E.t,d:E.d,c:E.c.map(c=>({...c}))}; }

/* ===================== ความร่วมมือระดับภูมิภาคผ่านวาระ ===================== */
function coopEvent(){ const L=REGCOOP.filter(R=>coopStatus(R)!=='done'&&coopStatus(R)!=='blocked'); if(!L.length) return null; const R=L[Math.floor(Math.random()*L.length)];
  return {id:'coopev_'+G.year,cat:'ความร่วมมือระดับภูมิภาค',yr:'เพื่อนบ้านเสนอมาที่โต๊ะนายกฯ',raw:true,title:`เพื่อนบ้านเสนอ: ${R.n}`,d:R.d,c:[
   {t:`ตอบรับและลงนามทันที (🎖️${R.cost.pc} 💸${R.cost.cash})`,k:'foreign',pc:0,fx:{},coop:R.id,h:`ไทยลงนาม${R.n}`,r:'เริ่มความร่วมมือทันที ไม่ต้องไปตั้งค่าเพิ่ม'},
   {t:'ขอศึกษาก่อน ยังไม่ผูกมัด',k:'nation',pc:0,fx:{intl:-1},h:'ไทยขอเวลาศึกษา',r:'เพื่อนบ้านผิดหวังเล็กน้อย ทำทีหลังได้ในแท็บการเมือง'}]}; }
function royalCeremonyEvent(){ const E=RCER[(G.rcerN||0)%RCER.length===0?Math.floor(Math.random()*RCER.length):Math.floor(Math.random()*RCER.length)];
  const funeral=/พระศพ/.test(E.t);
  return {id:'rcer'+G.year,cat:'ราชพิธีต่างประเทศ',yr:'โอกาสพิเศษ',raw:true,title:E.t,d:E.d,c:[
  {t:funeral?'ร่วมคณะผู้แทนพระองค์ แต่งกายไว้ทุกข์ตามพระราชประเพณีอย่างสมพระเกียรติ':'ร่วมคณะผู้แทนพระองค์ ปฏิบัติตามพระราชพิธีครบถ้วน',k:'royal',pc:3,fx:{intl:5,img:4,stab:2},pty:{con:{h:-5}},h:'นายกฯ ร่วมคณะผู้แทนพระองค์',r:'ความสัมพันธ์สองประเทศแน่นแฟ้นขึ้นมาก'},
  {t:funeral?'ร่วมพิธีอย่างสำรวม และพบผู้นำที่มาไว้อาลัยนอกรอบอย่างเหมาะสม':'ร่วมพิธี และใช้โอกาสพบผู้นำอีกหลายประเทศที่มาร่วมงาน',k:'foreign',pc:5,fx:{intl:6,img:funeral?2:3,eco:2},pty:{con:{h:funeral?0:-2}},h:'นายกฯ ร่วมราชพิธีและพบผู้นำนอกรอบ',r:funeral?'ได้ความเห็นใจและมิตรภาพ แต่บางสื่อมองว่าไม่ควรคุยงานในงานไว้อาลัย':'ได้ทั้งเกียรติและดีลการค้า'},
  {t:'ขอให้รองนายกฯ ไปแทน เพราะติดภารกิจในประเทศ',k:'nation',pc:0,fx:{intl:-2,img:-2,stab:1},pty:{con:{h:4}},h:'รองนายกฯ ร่วมพิธีแทน',r:'ฝ่ายอนุรักษ์นิยมไม่พอใจที่นายกฯ ไม่ไปเอง'}]}; }
function senateLegacyEvent(){ const S=SENT[G.sen.type];
  const D={junta:'ส.ว. ชุดนี้ถูกแต่งตั้งตั้งแต่สมัยรัฐบาลทหาร และยังอยู่ในวาระไปอีกหลายปี เคยร่วมเลือกนายกฯ และคว่ำร่างแก้รัฐธรรมนูญมาแล้วหลายครั้ง',guild:'ส.ว. ชุดนี้มาจากการเลือกกันเองตามกลุ่มอาชีพในสมัยรัฐบาลก่อน กกต. ยังสอบสวนข้อกล่าวหาว่ามีการจัดตั้งและฮั้วเลือกค้างอยู่',elected:'ส.ว. ชุดนี้มาจากการเลือกตั้งโดยตรงที่รัฐบาลก่อนแก้รัฐธรรมนูญไว้ ประชาชนคาดหวังให้ตรวจสอบรัฐบาลอย่างเข้มข้น'}[G.sen.type];
  return {id:'leg_sen',cat:'มรดกจากรัฐบาลก่อน',yr:`${S.i} ${S.n} ${S.seats} คน · ความชอบธรรม ${S.legit}/100`,raw:true,title:`รัฐบาลก่อนทิ้ง ${S.n} ไว้ให้ท่านทำงานด้วย`,d:`${D} · ${S.d}`,c:[
   {t:'เข้าพบประธานวุฒิสภา สร้างความสัมพันธ์ตั้งแต่วันแรก',k:'law',pc:2,fx:{stab:1},sen:12,h:'นายกฯ ใหม่เข้าพบประธานวุฒิสภา',r:'ส.ว. เปิดใจทำงานกับรัฐบาลมากขึ้น'},
   {t:G.sen.type==='elected'?'ประกาศจะทำงานอย่างโปร่งใสให้ ส.ว. ตรวจสอบได้เต็มที่':'ประกาศว่าจะแก้รัฐธรรมนูญเปลี่ยนที่มา ส.ว.',k:'law',pc:1,fx:{img:2},sen:G.sen.type==='elected'?8:-12,grp:{youth:-4},h:'นายกฯ ประกาศจุดยืนต่อวุฒิสภา',r:G.sen.type==='elected'?'ส.ว. พอใจ':'คนรุ่นใหม่ชอบ แต่ ส.ว. ตั้งป้อมทันที'},
   {t:'ไม่ทำอะไร ปล่อยตามกลไกปกติ',k:'idle',pc:0,fx:{},h:'รัฐบาลใหม่ยังไม่แตะวุฒิสภา',r:'ความสัมพันธ์ขึ้นกับผลงานต่อจากนี้'}]}; }
function legacyEvents(){ const L=shuffle(LEGS.slice()).slice(0,3); G.legItems=L.map(x=>x.id);
  return [senateLegacyEvent(),...L.map(E=>({id:'leg_'+E.id,cat:'มรดกจากรัฐบาลก่อน',yr:'งานที่รัฐบาลก่อนสัญญาหรือทำค้างไว้ · ทำต่อหรือไม่',raw:true,title:E.t,d:E.d,c:E.c.map(c=>({...c}))}))]; }
function legacyHsr(){ if(infraHas('hsr','nk')) return; const c=hsrCalc('nk','cn',250); G.infra=G.infra||[]; G.infra.push({type:'hsr',id:'nk',cfg:{tech:'cn',spd:250},name:`รถไฟความเร็วสูง${HSR_ROUTES.nk.n} (จีน · 250 กม./ชม. ต่อจากรัฐบาลก่อน)`,yb:c.yb,regs:HSR_ROUTES.nk.reg,done:false,at:G.year+3}); bumpRegion({isan:3}); }
function custRead(name, cat){
  const t=(name||'').toLowerCase().trim();
  const letters=(t.match(/[ก-๙a-z]/g)||[]).length;
  const junk = t.length<4 || letters/Math.max(1,t.length)<.5 || /([^\d\s])\1{3,}/.test(t);
  const score={}; Object.entries(CUSTKW).forEach(([k,L])=>{ score[k]=L.reduce((a,w)=>a+(t.includes(w)?(w.length>=6?2:1):0),0); });
  const spec=CUSTSPEC.filter(s=>s.re.test(t)); spec.forEach(s=>{ score[s.cat]=(score[s.cat]||0)+3; });
  const best=Object.entries(score).sort((a,b)=>(b[1]-a[1])||((b[0]===cat)-(a[0]===cat)))[0]; const detected=best[1]>0?best[0]:null;
  const verb=/(สร้าง|เพิ่ม|ลด|ยกเลิก|ฟรี|ทุก|ให้|พัฒนา|ส่งเสริม|ปฏิรูป|แก้|ขยาย|จัด|ตั้ง|แจก|เปิด|ปิด|ห้าม|คุ้มครอง|อุดหนุน|ปลดล็อก|ยุบ|ขึ้น|ปราบ|ผลักดัน)/.test(t);
  const nothing=!detected&&!spec.length&&!verb, junk2=nothing&&(/^[a-z\s]+$/.test(t)||t.length<8||!/[ะาิีึืุูเแโใไำั็่้๊๋]/.test(t));
  const clarity=(junk||junk2)?'junk':(detected||spec.length)?'clear':'vague';
  const mismatch=!!detected && detected!==cat && (score[cat]||0)*2<score[detected];
  const ws=Object.values(CUSTKW).flat().filter(w=>w.length>=3&&t.includes(w));
  const same=PROMISES.filter(P=>!P.custom&&!(G.everDone||[]).includes(P.id)).map(P=>({P,n:ws.filter(w=>P.n.toLowerCase().includes(w)).length})).filter(x=>x.n>=2||(x.n>=1&&ws.length===1&&ws[0].length>=5)).sort((a,b)=>b.n-a.n)[0];
  return {clarity, detected, mismatch, spec, same:same?same.P:null, mult: clarity==='vague'?.5 : mismatch?.6 : 1};
}
function custBuild(d){ const T=CUSTT[d.cat], m=CUSTS[d.sc].m, rd=custRead(d.name,d.cat), sc=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,Math.round(v*m*10)/10])), r=x=>Math.max(1,Math.round(x));
  const camp=Object.fromEntries(Object.entries(T.camp).map(([k,v])=>[k,Math.max(rd.mult<1?0:1,Math.round(v*m*rd.mult*(d.reg===k?2:d.reg?.8:1)))]));
  const id='my_'+G.year, fx=Object.fromEntries(Object.entries(T.fx).map(([k,v])=>[k,Math.round(v*m)])), grp={...(T.grp||{})}, pty={}; let senM=0;
  let coup=0; const rj={}; rd.spec.forEach(S=>{ coup+=S.coup||0; for(const k in S.rj||{}) rj[k]=(rj[k]||0)+S.rj[k]; for(const k in S.fx) fx[k]=(fx[k]||0)+S.fx[k]; for(const k in S.grp||{}) grp[k]=(grp[k]||0)+S.grp[k]; for(const k in S.pty||{}) pty[k]={h:((pty[k]||{}).h||0)+S.pty[k].h}; senM+=S.sen||0; });
  let lg=sc(T.leg), trustHit=0; if(rd.clarity==='vague'){ for(const k in fx) fx[k]=Math.round(fx[k]*.5); lg=Object.fromEntries(Object.entries(lg).map(([k,v])=>[k,Math.round(v*.5*10)/10])); trustHit=2; }
  if(rd.mismatch && rd.detected){ const T2=CUSTT[rd.detected]; for(const k in fx) fx[k]=Math.round(fx[k]*.5); for(const k in T2.fx) fx[k]=(fx[k]||0)+Math.round(T2.fx[k]*m*.7); }
  return {id,icon:'✍️',n:d.name,custom:true,camp,cost:{pc:r(T.cost.pc*m),cash:r(T.cost.cash*m)},fx,leg:lg,trustHit,grp,pty,senM,coup,rj,rd,...(()=>{ const L=rd.spec.find(S=>S.link); return L?{links:[L.link],nobtn:true,how:L.how,tab:L.tab}:{links:[],how:'กดเสนอร่างเข้าสภาในแท็บนโยบาย',tab:'pol'}; })()}; }
function promEl(id){ const P=PRD[id]; return PROMEL[id] || (P&&P.el) || (P&&P.links&&P.links.map(l=>LINKEL[l]).find(Boolean)) || null; }
function goEl(sel){ if(!sel) return false; const all=[...document.querySelectorAll(sel)]; const el=all.find(e=>!e.classList.contains('cant')&&!e.disabled&&!e.classList.contains('sel'))||all[0]; if(!el) return false; let p=el.parentElement; while(p){ if(p.tagName==='DETAILS'&&!p.open){ p.open=true; p.dispatchEvent(new Event('toggle')); } p=p.parentElement; }
  setTimeout(()=>{ const t=el.closest('.mcard,.opt,.prow,button,.cchip')||el; scrollShow(el); t.classList.add('flashme'); setTimeout(()=>t.classList.remove('flashme'),2400); },80); return true; }
function applyInfraModel(cost,yb,m){ const M=INFRAM[m||'state']; const c={...cost,cash:Math.round(cost.cash*M.cost)}; const y={...yb}; if(y.cash!==undefined){ y.cash=y.cash>=0?Math.round(y.cash*M.ret*10)/10:Math.round(y.cash*M.loss*10)/10; } if(M.fee) y.cash=Math.round(((y.cash||0)+M.fee)*10)/10; return {c,y,M}; }
function tourStep(C){ const L=LANDMK[C.id]||'เดินเล่นย่านเมืองเก่า', pl=typeof secClose==='function'&&secClose()?0:Math.min(.7,.25+((G.press??50)/250)); return {free:true,t:`🗺️ บ่ายนี้ตารางว่าง ทีมงานกระซิบว่าแอบไป${L}ได้นะ`,c:[
  {t:'แอบไปเที่ยวเงียบๆ ไม่บอกสื่อ',tour:'secret',img:0,mod:.04,pros:['😌 ความเครียด −8','🎖️ ทุนการเมือง +3','💞 สนิทกับเจ้าภาพมากขึ้น'],cons:[`🎲 โอกาสถูกถ่ายภาพ ${Math.round(pl*100)}% (ภาพลักษณ์ −2 ความนิยม −2)`]},
  {t:'ไปแบบเปิดเผย ไลฟ์ชวนคนประเทศนี้มาเที่ยวไทย',tour:'open',img:1,mod:.03,eco:1,pros:['📈 เศรษฐกิจ +1 (นักท่องเที่ยว)','🌟 ภาพลักษณ์ +1','💞 สนิทกับเจ้าภาพมากขึ้น'],cons:['❤️ ความนิยม −1 (ถูกว่าเที่ยวด้วยภาษี)']},
  {t:'ไม่ไป อยู่โรงแรมเตรียมเอกสารเจรจาต่อ',tour:'no',img:0,mod:.06,pros:['🤝 โอกาสเจรจาเพิ่มมาก'],cons:['😵 ความเครียด +5','🌡️ ห้องเจรจาตึงขึ้น']}]}; }
function tripRun(C,goal,baseP,done){
  const own=(TMINI[C.id]||[]).slice(), gen=[...GENMINI,...TRIPGEN2], big=BIGMINI;
  const n=3+(Math.random()<.5?1:0), steps=[];
  shuffle(own).slice(0,2).forEach(x=>steps.push(x));
  if(Math.random()<.35) steps.push(pick(big));
  shuffle(gen).forEach(x=>{ if(steps.length<n-1 && !steps.includes(x)) steps.push(x); });
  const ordered=shuffle(steps).slice(0,n-1); if(goal!=='war') ordered.splice(1+Math.floor(Math.random()*(ordered.length)),0,tourStep(C)); else ordered.push(pick(gen));
  let mod=0, lines=[], i=0, sneak=false, relx=0, mood=0, tn=tripTn0(C);
  const o=document.createElement('div'); o.className='overlay tripov';
  const weather=pick(['☀️','🌤️','⛅','🌙']);
  const draw=()=>{ const M=ordered[i], cur=Math.max(.05,Math.min(.95,baseP+mod+tnMod(tn)));
    o.innerHTML=`<div class="sheet modal tripsheet">
     <div class="bpass"><div><small>บัตรขึ้นเครื่อง · ภารกิจเยือน</small><b>✈️ 🇹🇭 ไทย → ${C.i} ${C.n}</b><small>${TRIPG[goal].i} ${TRIPG[goal].n}</small></div><div class="bday"><small>วันที่</small><b>${i+1}/${ordered.length}</b><span>${weather}</span></div></div>
     <div class="itin">${ordered.map((x,k)=>`<span class="${k<i?'done':k===i?'now':''}">${x.free?'🗺️':k<i?'✓':'•'}</span>`).join('<i></i>')}</div>
     <div class="tmood"><span>🤝 โอกาสเจรจา <b>${tripOddsTxt(cur)}</b></span></div>${tnBar(tn)}
     <div class="postcard ${M.free?'free':''}"><div class="stamp">${C.i}</div><h2>${esc(M.t)}</h2></div>
     <div class="tripopts">${M.c.map((c,k)=>`<button class="topt ${c.tour==='secret'?'sneak':''}" data-mi="${k}"><b>${esc(c.t)}</b>${c.pros||c.cons?`<div class="asmt">${c.pros&&c.pros.length?`<div class="pros">👍 ${c.pros.join(' · ')}</div>`:''}${c.cons&&c.cons.length?`<div class="cons">👎 ${c.cons.join(' · ')}</div>`:''}</div>`:`<span class="ofx">${fxKx('img',c.img||0)}${dirChip('🤝','โอกาสเจรจา',c.mod||0,.05)}${tnChip(c)}</span>`}</button>`).join('')}</div></div>`;
    o.querySelectorAll('[data-mi]').forEach(b=>b.onclick=()=>{ const c=M.c[+b.dataset.mi]; G.s.img=clamp(G.s.img+(c.img||0)); ['intl','eco','law','stab','pop','cash'].forEach(k=>{ if(c[k]) G.s[k]=clamp(G.s[k]+c[k]); }); mod+=c.mod||0; tn=Math.max(0,Math.min(100,tn+Math.round(tnOf(c)*(.7+Math.random()*.6))));
      if(c.tour==='secret'){ sneak=true; G.pc=pcClamp(G.pc+3); relx+=5; mood=1; try{ stressAdd(-8); }catch(e){} }
      else if(c.tour==='open'){ G.s.pop=clamp(G.s.pop-1); relx+=4; mood=1; }
      else if(c.tour==='no'){ mood=-1; try{ stressAdd(5); }catch(e){} }
      lines.push(`${M.free?'🗺️':'📍'} ${M.t.replace(/^[^ก-๙A-Za-z]+/,'')}: ${c.t}`); i++;
      if(i>=ordered.length){
        if(relx){ if(C.nb) relAdd({[C.id]:relx}); else G.s.intl=clamp(G.s.intl+Math.round(relx/4)); lines.push(`💞 ความสัมพันธ์กับ${C.n}ดีขึ้นจากการใช้เวลานอกรอบ`); }
        if(sneak){ const pl=secClose()?0:Math.min(.7,.25+(G.press??50)/250); if(Math.random()<pl){ G.s.img=clamp(G.s.img-2); G.s.pop=clamp(G.s.pop-2); lines.push(`📸 ปาปารัซซีจับภาพนายกฯ ${LANDMK[C.id]||'เที่ยว'} โซเชียลถล่มว่า "ไปเจรจาหรือไปอู้" ภาพลักษณ์ −2 ความนิยม −2`); } else lines.push('🤫 แอบเที่ยวรอดสายตาสื่อ ไม่มีใครรู้'); }
        lines.push(`🌡️ ความตึงเครียดในห้องเจรจาจบที่ ${Math.round(tn)} → โอกาสเจรจา${tripModTxt(tnMod(tn))} · ความเครียดนายกฯ +${4+Math.round(tn/12)}`); mod+=tnMod(tn); stressAdd(4+Math.round(tn/12));
        const finP=Math.max(.05,Math.min(.95,baseP+mod));
        o.innerHTML=`<div class="sheet modal tripsheet"><div class="postcard big"><div class="stamp">${C.i}</div><small>สรุปการเยือน${C.n}</small><h2>ภารกิจครบทุกขั้นแล้ว</h2><p class="pres">โอกาสเจรจาสุดท้าย: ${tripOddsTxt(finP)}</p></div>
         <div class="dlabel">🧳 สิ่งที่เกิดขึ้นในการเยือนครั้งนี้</div><ul class="tlog">${lines.map(l=>`<li>${esc(l)}</li>`).join('')}</ul>
         <p class="sechint">ผลการเจรจาจะประกาศเมื่อกลับถึงไทย</p><button class="u-w100 btn tripbtn" id="tfly">✈️ บินกลับไทย →</button></div>`;
        o.querySelector('#tfly').onclick=()=>{ o.remove(); done(mod,lines); }; } else draw(); });
  };
  draw(); document.body.appendChild(o);
}

/* ===== อีเวนต์ระดับโลก: แจ้งล่วงหน้าและเตรียมความพร้อม ===== */
function gigLead(g){ return g.size>=3||g.street?2:1; }
function gigNeed(g){ return g.size>=3?70:g.size===2?55:40; }
function gigStatus(x){ const g=x.gig;
  if(x.site){ const rd=siteReady(x.site), need=gigNeed(g); const pf=Math.max(.05,Math.min(.75,(need-rd)/60+.08)); return {rd,need,pf,label:`${SITES[x.site].n}: ความพร้อม ${rd}/${need}`}; }
  if(x.venue){ const s=G.s; let pf=x.venue==='build'?Math.max(.15,.45-(s.stab-50)/200-(s.cash-50)/250):Math.max(.08,.25-(s.stab-50)/250); pf=Math.max(.05,pf-(x.boost||0)); const rd=Math.round((1-pf)*100); return {rd,need:85,pf,label:x.venue==='build'?`สนามชั่วคราว: คืบหน้า ${rd}%`:`สถานที่: พร้อม ${rd}%`}; }
  return {rd:100,need:100,pf:0,label:'สนามที่มีอยู่รองรับได้'}; }
function runGigs(){ const out=[]; G.gigs=G.gigs||[];
  G.gigs.filter(x=>!x.done&&G.year>=x.at).forEach(x=>{ x.done=true; const ch={...x.ch}; if(x.boost&&ch.venue) G._gigBoost=x.boost; const r=resolveGig({gig:x.gig,title:x.title},ch); G._gigBoost=0; out.push(`🎤 ${r.h} ${r.r}`); x.res=r.h; });
  return out; }
function gigBoost(i){ const x=G.gigs[i]; if(!x||x.done) return; if(G.pc<2||G.s.cash<3){ G.flash=G.pc<2?whyPC(2):'⚠️ เงินคลังไม่พอเร่งเตรียมงาน'; return; }
  G.pc-=2; G.s.cash=clamp(G.s.cash-2);
  if(x.site){ G.ready=G.ready||{}; G.ready[x.site]=Math.min(100,siteReady(x.site)+8); } else x.boost=Math.min(.3,(x.boost||0)+.08);
  G.flash=`⚡ เร่งเตรียม ${x.gig.n} · ${gigStatus(x).label}`; }
function vacBlock(){ return G.year<=8?1:2; }
function vacUsed(){ return (G.vacs||[]).some(v=>(v.y<=8?1:2)===vacBlock()); }
function vacDays(C,D,picked){
  const left=D.slots-picked.length;
  if(left<=0) return vacEnd(C,D,picked);
  const gaps=D.slots-1, pg=gaps?1-Math.pow(1-D.inc,1/gaps):0;
  if(picked.length>0 && !vacRun.rolled[picked.length]){ vacRun.rolled[picked.length]=1; if(Math.random()<pg){ const E=pick(VAWAY), fx=E.run(); vacRun.inc.push(`${E.t} · ${fx}`); setTimeout(()=>vacAlert(C,D,picked,E,fx),30); } }
  $app.innerHTML=hud()+`<div class="sheet fade vacsheet"><div class="vachead"><h1>${C.i} ลาพักร้อนที่${C.n}</h1><p>${LANDMK[C.id]?LANDMK[C.id]+' · ':''}เลือกกิจกรรมส่วนตัวอีก ${left} อย่าง</p></div>
   <div class="itin">${Array.from({length:D.slots},(_,k)=>`<span class="${k<picked.length?'done':k===picked.length?'now':''}">${k<picked.length?VACT[picked[k]].i:'🏖️'}</span>`).join('<i></i>')}</div>
   <div class="tripopts">${Object.entries(VACT).filter(([k])=>!picked.includes(k)).map(([k,A])=>`<button class="topt" data-va="${k}"><b>${A.i} ${A.n}</b><small>${A.d}${vacEffTxt(C,k)?' · '+vacEffTxt(C,k):''}</small>${vsideTxt(C,k)?`<small class="vside">${vsideTxt(C,k)}</small>`:''}</button>`).join('')}</div>
   <p class="sechint">ผลทั้งหมดจะเกิดจริงหลังกลับมาทำงานต้นปีหน้า และคอนเนคชั่นส่วนตัวช่วยให้การเจรจากับ${C.n}ครั้งต่อไปสำเร็จง่ายขึ้น</p></div>`;
  $app.querySelectorAll('[data-va]').forEach(b=>b.onclick=()=>{ window.scrollTo(0,0); vacDays(C,D,[...picked,b.dataset.va]); });
}
function vacEffTxt(C,k){ const e=VACT[k].eff(C), out=[]; if(e.fx) for(const s in e.fx) out.push(STATS[s].i+(e.fx[s]>0?'+':'')+e.fx[s]); if(e.rel) out.push(`ความสัมพันธ์กับ${C.n} +${e.rel[C.id]}`); if(e.pc) out.push('🎖️+'+e.pc); if(VACT[k].conn) out.push(`โอกาสเจรจาครั้งหน้า +${Math.round(VACT[k].conn*100)}%`); return out.join(' · '); }
function vacEnd(C,D,picked){
  G.vacPend=G.vacPend||[]; let conn=0; picked.forEach(k=>{ const e=VACT[k].eff(C); G.vacPend.push({...e,c:C.id,n:VACT[k].n,y:G.year+1}); conn+=VACT[k].conn; });
  if(conn){ G.conn=G.conn||{}; G.conn[C.id]=Math.min(.25,(G.conn[C.id]||0)+conn); }
  ach(`ลาพักร้อนที่${C.n} ${D.n}`);
  const g0={...G.grp}, side=[]; let relief=Math.round(D.relief*(vacRun.early?picked.length/D.slots:1)), tl=0; const rv=rivalsOf(C.bloc);
  picked.forEach(k=>{ const S=VSIDE[k]; if(S.grp) grpReact({grp:S.grp}); if(S.pty) partyReact({pty:S.pty}); if(S.relief) relief+=S.relief; if(rv.length&&S.tilt){ G.tilt=G.tilt||{}; G.tilt[C.bloc]=Math.min(30,(G.tilt[C.bloc]||0)+S.tilt); tl+=S.tilt; } if(S.t) side.push(`${VACT[k].i} ${S.t}`); });
  if(tl) side.push(`${rv.map(o=>BLOCN[o].i+' '+BLOCN[o].n).join(' ')} ไม่พอใจที่นายกฯ ใกล้ชิด${BLOCN[C.bloc].n}เป็นการส่วนตัว (+${tl}) ดีลและการเยือนประเทศขั้วนั้นจะยากขึ้นและแพงขึ้น`);
  const s0=stressV(); stressAdd(-relief);
  const inc=vacRun.inc.slice(); if(D.slots<2 && Math.random()<D.inc){ const E=pick(VAWAY); inc.push(`${E.t} · ${E.run()}`); }
  if(vacRun.early){ const rf=Math.round(D.pc*(D.slots-picked.length)/D.slots*.5); G.pc=pcClamp(G.pc+rf); G.s.img=clamp(G.s.img+1); side.push(`✈️ บินกลับก่อนกำหนด: ได้ทุนการเมืองคืน +${rf} · ภาพลักษณ์ +1 (คนชมว่ารับผิดชอบ) · หายเครียดน้อยกว่าที่วางแผนไว้`); }
  $app.innerHTML=hud()+`<div class="sheet fade vacsheet"><div class="postcard big"><div class="stamp">${C.i}</div><small>Wish you were here</small><h2>${C.n} 🏖️</h2><p>${vacRun.early?'กลับก่อนกำหนด ทำกิจกรรมได้ '+picked.length+'/'+D.slots+' อย่าง':'ลาพักร้อน '+D.n+' จบแล้ว กลับมาทำงานได้'}</p></div>
   <div class="u-mt10 dlabel">🧳 สิ่งที่ได้ (มีผลจริงต้นปีหน้า)</div><ul class="tlog">${picked.map(k=>`<li>${VACT[k].i} ${VACT[k].n}: ${vacEffTxt(C,k)}</li>`).join('')}</ul>
   <div class="al ok">😌 ความเครียด ${s0} → ${stressV()}</div>
   ${side.length?`<div class="dlabel">⚖️ ผลข้างเคียงในประเทศและขั้วอำนาจ (เกิดทันที)</div><ul class="tlog">${side.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${grpChips(g0,G.grp)}`:''}
   ${inc.length?`<div class="dlabel">📰 ระหว่างที่ท่านไม่อยู่</div><ul class="tlog bad">${inc.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:`<p class="sechint">🛡️ ระหว่างท่านไม่อยู่ ทุกอย่างสงบเรียบร้อย</p>`}
   ${conn?`<p class="sechint">🤝 คอนเนคชั่นส่วนตัวกับ${C.n}: การเยือนหรือเจรจากับประเทศนี้ครั้งต่อไป โอกาสสำเร็จ +${Math.round(G.conn[C.id]*100)}%</p>`:''}
   <button class="u-w100 btn tripbtn" id="vdone">🛬 กลับทำเนียบ →</button></div>`;
  document.getElementById('vdone').onclick=()=>{ checkCollapse(); if(G.over) return renderEnd(); renderYear(null); };
}
function runVacation(){ const out=[]; (G.vacPend||[]).filter(x=>!x.done&&G.year>=x.y).forEach(x=>{ x.done=true; const C=TRIPC.find(c=>c.id===x.c); if(x.fx) for(const k in x.fx) G.s[k]=clamp(G.s[k]+x.fx[k]); if(x.rel) relAdd(x.rel); if(x.pc) G.pc=pcClamp(G.pc+x.pc); out.push(`🏖️ ผลจากลาพักร้อนที่${C.n}: ${x.n}`); }); return out; }
function stressLv(){ const v=stressV(); return v>=STRESS_MAX?{k:'max',n:'เครียดจัด',i:'😵'}:v>=STRESS_HI?{k:'hi',n:'เครียดสะสม',i:'😣'}:v>=45?{k:'mid',n:'เริ่มล้า',i:'😐'}:{k:'ok',n:'สดชื่น',i:'😌'}; }
function runStress(){ const out=[], s=G.s; let d=G.secDead?8:-6; /* b127: วาระลด 2 เรื่อง (≈ความเครียด 4/ปี) ชดเชยที่ฐานรายปี */ if(s.pop<35) d+=3; if(s.stab<35) d+=3; if(G.strikes) d+=2*G.strikes; if(s.cash<20) d+=2; stressAdd(d);
  if(G.tilt){ for(const b in G.tilt) G.tilt[b]=Math.max(0,(G.tilt[b]||0)-2); }
  if(G.gcrLin&&G.gcrLin.until>=G.year){ for(const k in G.gcrLin.fx) G.s[k]=clamp(G.s[k]+G.gcrLin.fx[k]); out.push(`🌍 ผลลากยาวจาก${G.gcrLin.n}: ${fxT(G.gcrLin.fx)}${G.gcrLin.until>G.year?' (ถึงปีที่ '+G.gcrLin.until+')':' (ปีสุดท้าย)'}`); }
  const v=stressV(); if(G.secDead) return out;
  if(v>=STRESS_MAX) out.push(`😵 ${secTitle()}: ${sx('"ท่าน{kq} ความเครียดท่าน '+v+' แล้ว ตอนนี้ท่านคิดได้แค่ 2 ทางต่อวาระ บางทีอาจต้องพึ่งทางเทาๆ {me}ขอร้องให้ลาพักร้อนเถอะ{k}"')}`);
  else if(v>=STRESS_HI) out.push(`😣 ${secTitle()}: ${sx('"ท่านเครียดสะสม '+v+' แล้วนะ{kq} ถ้าเกิน 85 จะตัดสินใจพลาดง่าย และเห็นทางออกน้อยลง {me}แนะนำให้ลาพักร้อนหรือพักสุดสัปดาห์{k}"')}`);
  return out; }
function restOk(){ return G.restY!==G.year; }
function doRest(){ if(!restOk()) return; if(G.pc<2){ G.flash=whyPC(2); return; } G.pc-=2; G.restY=G.year; stressAdd(-12); G.flash=`🏡 พักสุดสัปดาห์ที่หัวหิน ความเครียด −12 (เหลือ ${stressV()})`; }
function oppBloc(b){ return (Object.keys(BRIV[b]||{}))[0]||null; }
function blocCool(b){ const T=G.tilt||{}; let c=0; for(const o in T){ if(o!==b && BRIV[o] && BRIV[o][b]) c+=(T[o]||0)*BRIV[o][b]; } return Math.round(c*(G.align===b?1.3:1)); }
function coolNote(C){ const c=blocCool(C.bloc); if(c<3) return ''; return `<div class="noq">⚠️ ${BLOCN[C.bloc].i} ${BLOCN[C.bloc].n}ไม่พอใจที่นายกฯ ใกล้ชิดขั้วคู่แข่งเป็นการส่วนตัว (${c}${G.align===C.bloc?' · ไทยประกาศฝักใฝ่ขั้วนี้อยู่ จึงไม่พอใจหนักขึ้น ×1.3':''}): โอกาสเจรจา −${Math.round(c/80*100)}% ค่าเดินทาง 💸 −${Math.round(c/6)}</div>`; }
function blocOfChoice(ev,ch){ const t=ch.t||'', T=ev.title||'';
  if(/จีน/.test(t) || (ch.trip&&ch.trip.c==='cn') || (/จีน/.test(T)&&ch.k==='foreign')) return 'china';
  if(/สหรัฐ|อเมริกา|วอชิงตัน/.test(t) || (ch.trip&&ch.trip.c==='us') || (/สหรัฐ|อเมริกา/.test(T)&&ch.k==='foreign')) return 'us';
  if(/รัสเซีย/.test(t) || (ch.trip&&ch.trip.c==='ru') || (/รัสเซีย/.test(T)&&ch.k==='foreign')) return 'ru';
  if(/ญี่ปุ่น|ยุโรป|อียู/.test(t) || (ch.trip&&['jp','eu','de','fr','ch'].includes(ch.trip.c))) return 'jpeu';
  return null; }

/* ===== ความตึงเครียดระหว่างเยือน ===== */
/* b139: ต่อรองแข็ง = ได้เปรียบแต่ห้องตึง · ยอมก่อน = บรรยากาศดีแต่เสียเปรียบ (ไม่มีทางที่ดีทุกด้าน) */
function tnOf(c){ if(c.tn!==undefined) return c.tn; const m=c.mod||0; let t=c.tour==='secret'?-12:c.tour==='open'?-8:c.tour==='no'?10:m>=.05?8:m>0?3:m<0?-8:0; if((c.img||0)<0) t+=5; return t; }
function tnMod(tn){ return (35-tn)/250; }
function tripTn0(C){ return Math.min(90, 25+(tense(C)?25:0)+blocCool(C.bloc)+Math.round(stressV()/5)+(((G.align==='us'&&C.bloc==='china')||(G.align==='china'&&C.bloc==='us'))?10:0)); }
function rtourThisTerm(){ const t0=Math.floor((G.year-1)/4)*4+1; return (G.rtours||[]).some(x=>x.y>=t0); }
function royalTourEvent(){ const V=pick(ROYV);
  return {id:'rtour_'+G.year,cat:'ราชสำนัก',raw:true,yr:'หมายกำหนดการตามเสด็จ',title:`สำนักพระราชวังแจ้งหมายกำหนดการเสด็จฯ เยือน${V.n}`,d:`เสด็จฯ เยือน${V.n}${V.occ} ตามธรรมเนียม นายกรัฐมนตรีหรือผู้แทนรัฐบาลต้องตามเสด็จ ภารกิจนี้ไม่ใช่การเจรจาของรัฐบาล งานหลักคือดูแลพิธีการให้ราบรื่นและสมพระเกียรติ`,c:[
  {t:`ตามเสด็จด้วยตัวเอง (ภารกิจหลายขั้น เหตุการณ์เกี่ยวกับพิธีการราชสำนัก)`,k:'nation',pc:3,fx:{},rtour:V.id,h:`นายกฯ เตรียมตามเสด็จฯ เยือน${V.n}`,r:'ทีมพิธีการและสถานทูตประชุมเตรียมงานทั้งคืน'},
  {t:'มอบหมายรองนายกฯ และ รมว.ต่างประเทศ ตามเสด็จแทน นายกฯ อยู่ดูแลงานในประเทศ',k:'tech',pc:0,fx:{stab:1},pty:{con:{h:3}},h:'รองนายกฯ ตามเสด็จแทนนายกฯ',r:'งานในประเทศเดินต่อได้ แต่ฝ่ายอนุรักษนิยมบางส่วนมองว่านายกฯ ไม่ให้ความสำคัญ'}]}; }
function royalRun(V,done){
  const steps=shuffle(RCOURT.slice()).slice(0,4); const mfa=G.cab&&G.cab.mfa?G.cab.mfa.sk:3;
  const base=Math.max(.3,Math.min(.85,.55+G.s.img/500+(mfa-3)*.04));
  let mod=0, i=0, tn=Math.min(80,20+Math.round(stressV()/5)), lines=[];
  const o=document.createElement('div'); o.className='overlay tripov royalov'; o.dataset.theme='royal';
  const draw=()=>{ const M=steps[i], cur=Math.max(.05,Math.min(.95,base+mod+tnMod(tn)));
    o.innerHTML=`<div class="sheet modal tripsheet royal"><div class="bpass"><div><small>ROYAL VISIT · ภารกิจตามเสด็จ</small><b>👑 🇹🇭 ไทย → ${V.i} ${V.n}</b><small>ดูแลพิธีการให้ราบรื่น</small></div><div class="bday"><small>ขั้นที่</small><b>${i+1}/${steps.length}</b><span>👑</span></div></div>
     <div class="itin">${steps.map((x,k)=>`<span class="${k<i?'done':k===i?'now':''}">${k<i?'✓':'•'}</span>`).join('<i></i>')}</div>
     <div class="tmood"><span>✨ โอกาสภารกิจราบรื่น <b>${Math.round(cur*100)}%</b></span></div>${tnBar(tn,'ความตึงเครียดในคณะ')}
     <div class="postcard"><div class="stamp">${V.i}</div><h2>${esc(M.t)}</h2></div>
     <div class="tripopts">${M.c.map((c,k)=>`<button class="topt" data-mi="${k}"><b>${esc(c.t)}</b><span class="ofx">${c.mod?`<span class="kx ${c.mod>0?'good':'bad'}">✨ ราบรื่น ${c.mod>0?'+':'−'}${Math.abs(Math.round(c.mod*100))}%</span>`:''}${tnChip(c)}${['img','intl','eco','pop','law','stab','cash'].filter(s=>c[s]).map(s=>fxKx(s,c[s])).join('')}</span></button>`).join('')}</div></div>`;
    o.querySelectorAll('[data-mi]').forEach(b=>b.onclick=()=>{ const c=M.c[+b.dataset.mi]; ['img','intl','eco','pop','law','stab','cash'].forEach(s=>{ if(c[s]) G.s[s]=clamp(G.s[s]+c[s]); }); mod+=c.mod||0; tn=Math.max(0,Math.min(100,tn+Math.round(tnOf(c)*(.7+Math.random()*.6))));
      lines.push(`📍 ${M.t.replace(/^[^ก-๙A-Za-z]+/,'')}: ${c.t}`); i++;
      if(i<steps.length) return draw();
      const pr=Math.max(.05,Math.min(.95,base+mod+tnMod(tn))), ok=Math.random()<pr, b4={...G.s};
      lines.push(`🌡️ ความตึงเครียดในคณะจบที่ ${Math.round(tn)} → ผลต่อโอกาส ${tnMod(tn)>=0?'+':''}${Math.round(tnMod(tn)*100)}%`);
      if(ok){ G.royNear=Math.min(100,(G.royNear??40)+8); G.s.intl=clamp(G.s.intl+3); G.s.img=clamp(G.s.img+2); G.s.stab=clamp(G.s.stab+1); partyReact({pty:{con:{h:-3},old:{h:-3}}}); if(V.nb) relAdd({[V.id]:8}); ach(`ตามเสด็จฯ เยือน${V.n}`); }
      else { G.s.img=clamp(G.s.img-2); G.s.intl=clamp(G.s.intl-1); partyReact({pty:{con:{h:4}}}); }
      stressAdd(6+Math.round(tn/12)); (G.rtours=G.rtours||[]).push({y:G.year,c:V.id,ok});
      G.log.push({year:G.year,ev:'ภารกิจตามเสด็จ',ch:`ตามเสด็จฯ เยือน${V.n}`,k:'nation',ok,harm:[]});
      o.innerHTML=`<div class="sheet modal tripsheet royal"><div class="postcard big"><div class="stamp">${V.i}</div><small>ภารกิจตามเสด็จ</small><h2>${V.n} ${ok?'✨':'😓'}</h2><p class="pres">${ok?'พิธีการราบรื่นสมพระเกียรติ':'พิธีการมีจุดบกพร่อง'}</p><p>${ok?'สื่อทั้งสองประเทศรายงานภาพความสัมพันธ์ที่อบอุ่น ฝ่ายอนุรักษนิยมชื่นชมรัฐบาล':'มีจุดบกพร่องด้านพิธีการที่สื่อนำไปวิจารณ์ ฝ่ายอนุรักษนิยมตำหนิรัฐบาล'} (โอกาส ${Math.round(pr*100)}%)</p></div>
       <div class="deltas">${deltaChips(b4,G.s)}<span class="d ${ok?'good':'bad'}">🏛️ ฝ่ายอนุรักษนิยม${ok?'พอใจขึ้น':'ไม่พอใจ'}</span>${ok?'<span class="d good">👑 ความใกล้ชิดราชสำนัก +8</span>':''}${ok&&V.nb?`<span class="d good">ความสัมพันธ์กับ${V.n} +8</span>`:''}<span class="d bad">😵 ความเครียด +${6+Math.round(tn/12)}</span></div>
       <div class="u-mt8 dlabel">🧳 บันทึกภารกิจ</div><ul class="tlog">${lines.map(l=>`<li>${esc(l)}</li>`).join('')}</ul>
       <button class="u-w100 u-mt8 btn tripbtn" id="rdone">🛬 กลับถึงไทย ไปทำงานต่อ →</button></div>`;
      o.querySelector('#rdone').onclick=()=>{ o.remove(); checkCollapse(); if(G.over) return renderEnd(); done(); };
    }); };
  draw(); document.body.appendChild(o);
}
function vacAlert(C,D,picked,E,fx){ const o=document.createElement('div'); o.className='overlay';
  o.innerHTML=`<div class="sheet modal vacalert"><div class="pmhead"><span class="pmav">📱</span><div><b>ข่าวด่วนจากไทย</b><small>ระหว่างท่านพักร้อนที่${C.n} · วันที่ ${picked.length+1}</small></div></div>
   <h2>🚨 ${esc(E.t)}</h2><div class="al bad">${esc(fx)}</div>
   <p class="sechint">${G.secDead?'ไม่มีใครช่วยประเมินให้ ท่านต้องตัดสินใจเอง':sx(SEC().i+' "ท่านจะกลับก่อนไหม{kq} ถ้ากลับตอนนี้ ได้ทุนการเมืองคืนครึ่งหนึ่งของวันที่เหลือ และคนชมว่ารับผิดชอบ แต่หายเครียดน้อยลง ถ้าอยู่ต่อ คนจะว่าเที่ยวทั้งที่บ้านเมืองมีปัญหา{k}"')}</p>
   <button class="u-w100 btn red" id="vret">✈️ กลับก่อนกำหนด (เหลือ ${D.slots-picked.length} กิจกรรม)</button>
   <button class="u-w100 u-mt6 btn ghost" id="vstay">🏛️ อยู่ต่อ ให้รองนายกฯ จัดการ · 🏛️−1 ❤️−1</button></div>`;
  document.body.appendChild(o);
  o.querySelector('#vret').onclick=()=>{ o.remove(); vacRun.early=true; window.scrollTo(0,0); vacEnd(C,D,picked); };
  o.querySelector('#vstay').onclick=()=>{ o.remove(); G.s.stab=clamp(G.s.stab-1); G.s.pop=clamp(G.s.pop-1); vacRun.inc.push('ท่านเลือกเที่ยวต่อ คนวิจารณ์ว่าทิ้งบ้านเมือง · 🏛️−1 ❤️−1'); };
}
function vsideTxt(C,k){ const S=VSIDE[k], out=[]; if(S.t) out.push('⚖️ '+S.t); const rv=rivalsOf(C.bloc); if(rv.length&&S.tilt) out.push(`${rv.map(o=>BLOCN[o].i+' '+BLOCN[o].n).join(' ')} ไม่พอใจ +${S.tilt}`); if(S.relief) out.push(`😌 ความเครียด −${S.relief} เพิ่ม`); return out.join(' · '); }
function nosalTerm(){ return Math.ceil(G.year/4); }
function doNosal(k){ const A=NOSAL[k]; if(G.s.cash>=NOSAL_CASH||G.nosalT===nosalTerm()) return; G.nosalT=nosalTerm();
  for(const s in A.fx) G.s[s]=clamp(G.s[s]+A.fx[s]); grpReact({grp:{farm:-3,labor:-3}}); if(A.coalH) G.coalition.forEach(id=>G.pty[id].h=clamp(G.pty[id].h+A.coalH));
  ach(A.n); G.log.push({year:G.year,ev:'คลังวิกฤต',ch:A.n,k:'populist',ok:true,harm:[]});
  G.flash=`🙏 ${A.n} · ${fxT(A.fx)}${A.coalH?' · พรรคร่วมไม่พอใจ +'+A.coalH:''}`; }

/* ===================== ชุด 14: วิกฤตโลก ราชพิธี พักในประเทศ เลขาฯ พิธีเปิด ===================== */
function secM(){ return G.secDead?2:1; }
function secCash(k){ return SECLV[k].cash*secM(); }
function royV(){ return Math.round(G.royNear??40); }
function rivalsOf(b){ return Object.keys(BRIV[b]||{}); }
function royBonus(){ return Math.max(-.1,Math.min(.2,(royV()-40)/150)); }
function royNeedCut(){ return Math.max(0,Math.round((royV()-40)/4)); }

/* ---- รัฐประหารระหว่างพักร้อน ---- */
function coupF(){ const mg=G.milGov??40, mr=G.milRoy??50; return Math.max(.15,Math.min(1.6,1-(mg-40)/60-(royV()-40)/80+(mr-50)/80)); }
function coupFTxt(){ return `🪖 กองทัพใกล้ชิดรัฐบาล ${Math.round(G.milGov??40)} · 👑 รัฐบาลใกล้ชิดราชสำนัก ${royV()} · ⚔️ กองทัพใกล้ชิดสถาบัน ${Math.round(G.milRoy??50)} → ความเสี่ยงรัฐประหาร ×${coupF().toFixed(2)}`; } /* โบนัสตามจำนวนข้อที่ถูกติดกัน (ลาพักร้อนใช้ 1,2,4,8,16) */
function wkVis(){ return G.wkVis||(G.wkVis=[]); }
function wkLeft(r){ return WKP.filter(p=>(!r||p.r===r)&&!wkVis().includes(p.id)); }
function wkBase(){ return 12+(vacUsed()?3:0); }
function wkSubTxt(){ return G.year<=4?'ลาพักร้อนยังไม่เปิดในสมัยแรก':'สิทธิ์ลาพักร้อนช่วงนี้ใช้ไปแล้ว'; }
function wkCost(){ return 1*secM(); }
/* จุดตัดสินใจ: จ่ายทุนการเมือง/ค่ารักษาความปลอดภัย · นับเป็นการพักของปี · ได้ผลฐาน */
function wkDepart(P){ G.pc-=2; G.s.cash=clamp(G.s.cash-wkCost()); G.restY=G.year; wkVis().push(P.id);
  const s0=stressV(), b=wkBase(); stressAdd(-b); bumpRegion({[P.r]:3}); (G.calm=G.calm||{})[P.r]=G.year+1;
  wkRun={p:P.id,s0,base:b,opts:shuffle(P.a.map((x,i)=>i)).slice(0,3),act:null,qz:null}; return wkRun; }
function wkDo(P,ai){ const A=P.a[ai], K=WK_ACT[A[2]]; stressAdd(-K.rel); if(K.fx) for(const k in K.fx) G.s[k]=clamp(G.s[k]+K.fx[k]); if(K.rg) bumpRegion({[P.r]:K.rg});
  (G.wkLog=G.wkLog||[]).push({y:G.year,p:P.id,a:ai}); wkRun.act=ai; }
/* เส้นทางอัตโนมัติ (เลขาฯ จองให้ · ซิม): ภาคที่ระบุ → จังหวัดที่ยังไม่เคยไป · กิจกรรมสุ่ม (ไม่รวมทัวร์รู้ลึก) */
function doWeekend(r){ if(!restOk()) return; if(G.pc<2){ G.flash=whyPC(2); return; }
  const L=wkLeft(r).length?wkLeft(r):wkLeft(); if(!L.length){ G.flash='ไปพักครบทุกจังหวัดในคลังแล้ว'; return; }
  const P=pick(L); wkDepart(P); wkDo(P,wkRun.opts[0]); const A=P.a[wkRun.act];
  G.flash=`${P.i} พักสุดสัปดาห์ที่${P.n}: ${A[0]} ${A[1]} · ความเครียด ${wkRun.s0} → ${stressV()} · ฐานเสียง${RG[P.r].n} +5 · ปัญหา${RG[P.r].n}ในวาระปีหน้ามีโอกาสคลี่คลายเองครึ่งหนึ่ง`; wkRun=null; }
function wkDefRegion(){ const R=Object.keys(RG).filter(r=>wkLeft(r).length); if(!R.length) return null; return R.sort((a,b)=>((G.rp||{})[a]??0)-((G.rp||{})[b]??0))[0]; }
function wkDay(P){
  $app.innerHTML=hud()+`<div class="sheet fade wksheet"><div class="vachead"><h1>${P.i} สุดสัปดาห์ที่${P.n}</h1><p>${esc(P.d)} · ${RG[P.r].icon} ${RG[P.r].n}</p></div>
   <div class="itin wkitin"><span class="now">ส.</span><i></i><span class="now">อา.</span></div>
   <div class="al ok">😌 ได้พักแล้ว: ความเครียด ${wkRun.s0} → ${stressV()} · ฐานเสียง${RG[P.r].n} +5</div>
   <p class="sechint">มีเวลา 2 วัน ทำได้ 1 อย่าง ผลเกิดทันที</p>
   <div class="tripopts">${wkRun.opts.map(i=>{ const A=P.a[i], K=WK_ACT[A[2]]; return `<button class="topt" data-wka="${i}"><b>${A[0]} ${esc(A[1])}</b><small>${K.t} · ${K.txt}</small></button>`; }).join('')}
    <button class="topt wkqzb" data-wka="quiz"><b>🧠 ทัวร์รู้ลึก${P.n}</b><small>ไกด์ท้องถิ่นถาม 5 ข้อ ข้อละ 15 วินาที · ตอบผิดไม่เป็นไร · ถูกติดกันยิ่งผ่อนคลาย (สูงสุด −${WK_QZ.reduce((a,b)=>a+b,0)})</small></button></div></div>`;
  $app.querySelectorAll('[data-wka]').forEach(b=>b.onclick=()=>{ if(b.dataset.wka==='quiz') return wkQuiz(P,()=>{ window.scrollTo(0,0); wkEnd(P); }); wkDo(P,+b.dataset.wka); window.scrollTo(0,0); wkEnd(P); });
}
function wkQuiz(P,done){ const qs=shuffle(P.q.slice()).slice(0,5); let n=0, streak=0, relief=0, okN=0, T=null; const log=[]; const red=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const o=document.createElement('div'); o.className='overlay quizov wkqz';
  const next=()=>{ if(n>=qs.length) return fin(); const [q,a,...w]=qs[n].split('|'), opts=shuffle([a,...w]); let left=15, answered=false;
    o.innerHTML=`<div class="sheet modal quizsheet"><div class="qzhead"><span>${P.i} ทัวร์รู้ลึก · ${P.n}</span><b>ข้อ ${n+1}/5</b></div>
     <div class="qzinfo">🔥 ถูกติดกัน ${streak} · 😌 ผ่อนคลายสะสม −${relief}</div>
     <div class="qztimer"><i class="u-w100" id="qzbar"></i></div><div class="qzt" id="qzt">15</div>
     <h2 class="qzq">${esc(q)}</h2><div class="qzopts">${opts.map((x,i)=>`<button class="qzo" data-qzo="${i}" aria-pressed="false">${'กขคงจฉช'[i]}. ${esc(x)}</button>`).join('')}</div><button class="u-w100 btn tripbtn qzok" id="qzcf" disabled>✅ ยืนยันคำตอบ</button></div>`;
    let pick=-1;
    const ans=(i)=>{ if(answered) return; answered=true; clearInterval(T); const cf=o.querySelector('#qzcf'); if(cf) cf.remove(); const ok=i>=0&&opts[i]===a;
      o.querySelectorAll('.qzo').forEach((b,j)=>{ if(opts[j]===a) b.classList.add('ok'); else if(j===i) b.classList.add('bad'); b.disabled=true; });
      let g=0; if(ok){ streak++; okN++; g=WK_QZ[Math.min(streak,WK_QZ.length)-1]; relief+=g; log.push(`✅ ${q} (−${g})`); } else { streak=0; log.push(`💡 ${q} → ${a}`); }
      o.querySelector('.qzinfo').innerHTML=ok?`🎉 ถูกต้อง! ผ่อนคลาย −${g}${streak>1?' (โบนัสถูกติดกัน)':''}`:`${i<0?'⏰ หมดเวลา':'💡 ได้รู้เรื่องใหม่'}: คำตอบคือ "${esc(a)}"`;
      n++; setTimeout(next,red?900:1300); };
    o.querySelectorAll('[data-qzo]').forEach(b=>b.onclick=()=>{ if(answered) return; pick=+b.dataset.qzo; o.querySelectorAll('.qzo').forEach(x=>{ const on=x===b; x.classList.toggle('picked',on); x.setAttribute('aria-pressed',on); }); const cf=o.querySelector('#qzcf'); if(cf) cf.disabled=false; });
    o.querySelector('#qzcf').onclick=()=>{ if(pick>=0) ans(pick); };
    T=setInterval(()=>{ if(!o.isConnected){ clearInterval(T); return; } left--; const bar=o.querySelector('#qzbar'), tt=o.querySelector('#qzt'); if(bar) bar.style.width=(left/15*100)+'%'; if(tt) tt.textContent=left; if(left<=0) ans(pick); },1000); };
  const fin=()=>{ stressAdd(-relief); wkRun.qz={ok:okN,rel:relief}; (G.wkLog=G.wkLog||[]).push({y:G.year,p:P.id,a:'quiz',ok:okN});
    o.innerHTML=`<div class="sheet modal quizsheet"><div class="postcard"><div class="stamp">🧠</div><small>ทัวร์รู้ลึก ${P.i} ${P.n}</small><h2>ถูก ${okN}/5</h2><p class="pres">😌 ความเครียด −${relief}</p></div><ul class="tlog">${log.map(l=>`<li>${esc(l)}</li>`).join('')}</ul><button class="u-w100 btn tripbtn" id="qzok">ดูโปสการ์ดสุดสัปดาห์ →</button></div>`;
    o.querySelector('#qzok').onclick=()=>{ o.remove(); done(); }; };
  document.body.appendChild(o); next(); }
function wkEnd(P){ const R=wkRun||{s0:stressV(),base:0}, A=R.act!=null?P.a[R.act]:null, K=A?WK_ACT[A[2]]:null;
  ach(`พักสุดสัปดาห์ที่${P.n}`);
  const got=[`😌 พักผ่อน 2 วัน: ความเครียด −${R.base}`,`${RG[P.r].icon} ฐานเสียง${RG[P.r].n} +5 · ปัญหาของภาคนี้ในวาระปีหน้ามีโอกาสคลี่คลายเองครึ่งหนึ่ง`];
  if(A) got.push(`${A[0]} ${A[1]}: ${K.txt}`); if(R.qz) got.push(`🧠 ทัวร์รู้ลึก ถูก ${R.qz.ok}/5: ความเครียด −${R.qz.rel}`);
  const left=wkLeft().length;
  $app.innerHTML=hud()+`<div class="sheet fade wksheet"><div class="postcard big"><div class="stamp">${P.i}</div><small>สวัสดีจาก${P.n}</small><h2>${P.n} 🏡</h2><p>${A?esc(A[1]):'ฟังเรื่องเล่าจากไกด์ท้องถิ่นจนจบทัวร์'}</p></div>
   <div class="u-mt10 dlabel">🧳 สิ่งที่ได้ (เกิดทันที)</div><ul class="tlog">${got.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
   <div class="al ok">😌 ความเครียด ${R.s0} → ${stressV()}</div>
   <p class="sechint">${left?`ยังมีอีก ${left} จังหวัดที่ยังไม่เคยไปพัก`:'ไปพักครบทุกจังหวัดในคลังแล้ว'}</p>
   <button class="u-w100 btn tripbtn" id="wkdone">🏠 กลับทำเนียบ →</button></div>`;
  wkRun=null; document.getElementById('wkdone').onclick=()=>{ checkCollapse(); if(G.over) return renderEnd(); renderYear(null); };
}
function gcrEvent(){ const C=pick(GCR); G.gcr={id:C.id,y:G.year};
  const sh=C.shock||{}; return {id:'gcr_'+C.id,gcr:true,cat:'วิกฤตระดับโลก',raw:true,yr:C.yr,title:`${C.i} ${C.title}`,d:C.d+` · ผลกระทบที่เกิดแล้ว: ${fxT(sh)}`,c:C.c.map(c=>({...c,fx:Object.fromEntries([...new Set([...Object.keys(c.fx),...Object.keys(sh)])].map(k=>[k,(c.fx[k]||0)+(sh[k]||0)])),ff:c.ff?Object.fromEntries([...new Set([...Object.keys(c.ff),...Object.keys(sh)])].map(k=>[k,(c.ff[k]||0)+(sh[k]||0)])):undefined,rj:c.rj||C.rj}))}; }
function linTxt(c){ const L=c.lin; if(!L||!L.yrs||!Object.keys(L.fx).length) return '✅ ไม่มีผลลากยาว'; return `⏳ ผลลากยาวอีก ${L.yrs} ปี: ${fxT(L.fx)} ต่อปี`; }
function secKillP(){ const st=stressV(), gmax=Math.max(...GROUPS.map(g=>G.grp[g.id]||0)), grey=(G.log||[]).filter(l=>l.year>=G.year-2&&['grey','traffic','gamble'].includes(l.k)).length;
  return Math.min(.12,(st>=85?.035:st>=70?.012:0)+(gmax>=80?.03:0)+(grey>=3?.02:0)+(((G.pty.mil||{}).h||0)>80?.015:0)); }
function secDeathEvent(){ const old=SEC(); G.sec0={...G.sec,name:old.name}; G.secDead=true; G.secDeadY=G.year;
  const gs=Object.keys(SECG), g=pick(gs); G.sec={g,name:pick(SECNAMES[g]||SECNAMES.f),locked:true}; stressAdd(15); const nw=SEC();
  return {id:'secdead_'+G.year,secdeath:true,system:true,cat:'ความมั่นคง',raw:true,yr:'เรื่องส่วนตัว',title:`🕯️ ${old.name} เลขาฯ ส่วนตัวของนายกฯ ถูกลอบยิงเสียชีวิต`,
   d:`เลขาฯ ${old.name} ถูกยิงหน้าบ้านพักเมื่อคืน ตำรวจเชื่อว่าเป็นการส่งสัญญาณถึงนายกฯ จากกลุ่มที่ไม่พอใจรัฐบาล · ผลถาวรจนพ้นตำแหน่ง: ไม่มีเลขาฯ คอยสรุปว่าปีนี้ควรทำอะไร · ข่าวส่วนตัวรั่วง่ายขึ้น ×1.5 และเสียหายหนักขึ้น ×1.3 · งบความปลอดภัยทุกการเดินทาง ×2 · นายกฯ เสี่ยงถูกลอบทำร้ายมากขึ้น · ความเครียดลดลงเองไม่ได้อีก · เลขาฯ คนใหม่ "${nw.i} ${nw.name}" ถูกส่งมาแทน ช่วยได้แค่เรื่องส่วนตัว`,c:[
   {t:'ตั้งกรรมการอิสระสอบสวน และให้ DSI ทำคดีเต็มที่',k:'law',pc:4,fx:{law:2,stab:1},h:'ตั้งกรรมการอิสระสอบคดีเลขาฯ นายกฯ',r:'สังคมเชื่อมั่นว่าคดีจะไม่เงียบ'},
   {t:'สั่งกวาดล้างผู้มีอิทธิพลทั่วประเทศทันที',k:'force',pc:3,fx:{stab:1,law:-2,pop:2},h:'กวาดล้างผู้มีอิทธิพลครั้งใหญ่',r:'คนจำนวนมากสะใจ แต่นักกฎหมายเตือนเรื่องการจับแพะ'},
   {t:'ไม่ขยายความ ให้ตำรวจทำคดีตามปกติ',k:'nation',pc:0,fx:{img:-2,stab:1},h:'นายกฯ เงียบต่อคดีเลขาฯ',r:'สื่อตั้งคำถามว่ารัฐบาลกลัวอะไร'}]}; }
function openRisk(o){ const cor=G.s.cor; let r=(o.fraud?.06:o.weak?.02:0)+(cor>=CORX?(cor-CORX)/200:0)*(o.fraud?1.5:1); return Math.min(.4,r); }
function openingEvent(o){ const r=openRisk(o), a=G.secDead?.02:0, sec=!G.secDead;
  const adv=sec?`${SEC().i} ${secTitle()}: ${o.fraud?'"โครงการนี้ท่านล็อกสเปกไว้ วิศวกรกระซิบว่าโครงสร้างไม่ได้มาตรฐาน{k}"':o.weak?'"โครงการนี้สร้างแบบมีปัญหา ระวังหน่อยนะ{kq}"':'"โครงการนี้ตรวจรับตามมาตรฐาน{k}"'} · ความเสี่ยงต่อความปลอดภัยในพิธี ${Math.round(r*100)}% (คอร์รัปชันทั้งประเทศ ${G.s.cor}${G.s.cor>=CORX?' เกิน '+CORX+' เพิ่มความเสี่ยงทุกโครงการ':''})`:'ไม่มีเลขาฯ คนเดิมคอยประเมินให้แล้ว ท่านต้องตัดสินใจเอง';
  return {id:'open_'+G.year+'_'+Math.random().toString(36).slice(2,6),opening:true,cat:'พิธีเปิดโครงการ',raw:true,yr:'โครงการที่สร้างเสร็จ',title:`🎀 ${o.name} สร้างเสร็จแล้ว จะไปเป็นประธานพิธีเปิดไหม`,d:sx(adv),c:[
   {t:'ไปเป็นประธานพิธีเปิดด้วยตัวเอง',k:'populist',pc:1,fx:{img:2,pop:2},open:{...o,r,a,mode:'go'},h:`นายกฯ เป็นประธานเปิด${o.name}`,r:'ภาพนายกฯ ตัดริบบิ้นขึ้นหน้าหนึ่งทุกฉบับ'},
   {t:'ส่งรัฐมนตรีไปเปิดแทน',k:'tech',pc:0,fx:{},open:{...o,r,a:0,mode:'away'},h:`รัฐมนตรีเปิด${o.name}แทนนายกฯ`,r:'พิธีเรียบง่าย ไม่ค่อยเป็นข่าว'},
   {t:'เลื่อนพิธี ให้วิศวกรอิสระตรวจโครงสร้างก่อนเปิด',k:'law',pc:3,fx:{cash:-2},open:{...o,r,a:0,mode:'check'},h:`เลื่อนเปิด${o.name}เพื่อตรวจโครงสร้าง`,r:'บางคนบ่นว่าช้า แต่ปลอดภัยไว้ก่อน'}]}; }
function openChipTxt(c){ const O=c.open; if(!O) return ''; if(O.mode==='go') return G.secDead?'🛡️ ความเสี่ยงต่อความปลอดภัย: ไม่มีใครประเมินให้':`🛡️ ความเสี่ยงต่อความปลอดภัย ${Math.round((O.r+O.a)*100)}%`; if(O.mode==='away') return G.secDead?'':`ถ้าเกิดเหตุในงาน (${Math.round(O.r*100)}%) นายกฯ ไม่ได้อยู่ แต่จะเป็นข่าวฉาวหนัก`; return O.fraud?'ปลอดภัย แต่ตรวจเจอการล็อกสเปกแน่นอน':'ปลอดภัย 100%'; }
function resolveOpening(ch,res){ const O=ch.open; const col=Math.random()<O.r; const X=O.ref!==undefined?G.infra[O.ref]:null;
  if(O.mode==='go'){ if(Math.random()<O.r+O.a){ G.over='opening'; G.diedAt={k:'open',n:O.name,fraud:O.fraud?1:0}; res.h=`โศกนาฏกรรม: ${O.name}ถล่มระหว่างพิธีเปิด`; res.r=`โครงสร้างพังลงขณะนายกฯ กล่าวเปิดงาน นายกฯ และผู้ร่วมพิธีเสียชีวิตหลายราย${O.fraud?' การสอบสวนพบการล็อกสเปกและลดคุณภาพวัสดุ':''}`; } }
  else if(O.mode==='away'){ if(col){ if(X) X.collapsed=true; G.s.img=clamp(G.s.img-4); G.s.pop=clamp(G.s.pop-3); G.s.stab=clamp(G.s.stab-2); if(O.fraud){ G.strikes+=1; G.s.cor=clamp(G.s.cor+2); } res.h=`${O.name}ถล่มระหว่างพิธีเปิด มีผู้เสียชีวิต`; res.r=`นายกฯ ไม่ได้ไปร่วมพิธีจึงรอด แต่สังคมโกรธจัด${O.fraud?' และสื่อขุดเจอว่าโครงการถูกล็อกสเปก นับเป็นเรื่องจริยธรรมของนายกฯ':''}`; } }
  else { if(O.fraud){ if(X) X.fraud=false; G.s.img=clamp(G.s.img-2); G.s.law=clamp(G.s.law+1); G.s.cor=clamp(G.s.cor-1); PL().risk.push({p:.3,h:`สื่อเชื่อมโยงนายกฯ กับผู้รับเหมาที่ลดสเปก${O.name}`,fx:{img:-3,pop:-2},y:G.year,id:'openchk_'+G.year}); res.r+=` · วิศวกรพบการลดสเปก ผู้รับเหมาถูกดำเนินคดี (ภาพลักษณ์ −2 และเสี่ยงสาวถึงตัวนายกฯ)`; } else { G.s.img=clamp(G.s.img-1); res.r+=' · ตรวจแล้วโครงสร้างได้มาตรฐาน เปิดใช้ปีนี้ตามปกติ'; } }
  res.after={...G.s}; }
function custLock(name){ const t=(name||'').toLowerCase(); const m=CUSTREG.find(([r,re])=>re.test(t)); return m?m[0]:null; }
function megaUsed(){ return G.megaT===Math.ceil(G.year/4); }
function megaOk(){ return G.s.pop<MEGA_POP && !megaUsed(); }
function doMega(id,fraud){ const M=MEGA.find(x=>x.id===id); if(!megaOk()) return; const pc=Math.round(M.pc*seatMult()); if(G.pc<pc){ G.flash=whyPC(pc); return; }
  G.pc-=pc; G.s.cash=clamp(G.s.cash-M.cash); G.debt+=M.debt; G.megaT=Math.ceil(G.year/4);
  REGIONS.forEach(R=>bumpRegion({[R.id]:4})); G.s.pop=clamp(G.s.pop+4); grpReact({grp:M.grp});
  G.infra=G.infra||[]; const yb={...M.yb}; G.infra.push({type:'mega',id,cfg:{},name:M.n,yb,regs:REGIONS.map(R=>R.id),done:false,at:G.year+4,fraud:!!fraud});
  if(fraud){ G.pc=pcClamp(G.pc+8); G.s.cor=clamp(G.s.cor+4); PL().risk.push({p:.18,h:`สื่อแฉ${M.n} ฮั้วประมูล ล็อกสเปก`,fx:{img:-4,pop:-3},y:G.year,id:'mfraud_'+G.year,strike:1}); }
  ach(`ประกาศเมกะโปรเจกต์: ${M.n}`); G.log.push({year:G.year,ev:'เมกะโปรเจกต์',ch:M.n,k:'populist',ok:true,harm:[]});
  G.flash=`${M.i} ประกาศ${M.n} · ฐานเสียงทุกภาค +7 · ความนิยม +4 · 💸−${M.cash} หนี้ +${M.debt}% · เสร็จปีที่ ${G.year+4}${fraud?' · 🤫 ล็อกสเปก 🎖️+8 🕳️+4':''}`; }

/* ---- วิกฤตโครงสร้างหลังเปิดใช้ (โครงการที่ฮั้ว) ---- */
function collapseEvent(x){ const br=/สะพาน|ทางด่วน|มอเตอร์เวย์|ทางคู่|รถไฟ|แลนด์บริดจ์/.test(x.name)?'ช่วงทางยกระดับ':'อาคารหลัก';
  return {id:'col_'+G.year+'_'+Math.random().toString(36).slice(2,5),collapse:true,cat:'ภัยพิบัติจากโครงการ',raw:true,yr:'วาระด่วน',title:`🚨 ${br}ของ${x.name}ถล่ม มีผู้เสียชีวิต`,
   d:`เปิดใช้ได้ไม่นาน ${br}ก็พังลงกลางวัน มีผู้เสียชีวิตและบาดเจ็บจำนวนมาก สื่อเริ่มตั้งคำถามว่าทำไมโครงสร้างใหม่พังเร็วขนาดนี้ · ถ้าเรื่องฮั้วประมูลถูกแฉ ภาพลักษณ์จะเสียหายหนักมาก`,c:[
   {t:'ตั้งกรรมการอิสระสอบทุกฝ่าย รวมถึงผู้อนุมัติโครงการ',k:'law',pc:4,fx:{law:3,stab:-1,pop:-1},colx:{ref:G.infra.indexOf(x),expo:.85},h:'ตั้งกรรมการอิสระสอบเหตุถล่ม',r:'สังคมชื่นชมความกล้า'},
   {t:'เอาผิดผู้รับเหมาอย่างเดียว เร่งซ่อมให้เร็วที่สุด',k:'tech',pc:3,fx:{cash:-4,pop:-1},colx:{ref:G.infra.indexOf(x),expo:.45},h:'ดำเนินคดีผู้รับเหมา เร่งซ่อม',r:'ซ่อมเสร็จเร็ว'},
   {t:'โทษภัยธรรมชาติและดินทรุด ไม่ขยายความ',k:'grey',pc:2,fx:{stab:-1},press:-5,colx:{ref:G.infra.indexOf(x),expo:.6,cover:true},h:'รัฐบาลชี้เหตุถล่มเพราะดินทรุด',r:'สื่อบางส่วนไม่เชื่อ'}]}; }
function resolveCollapse(ch,res){ const X=ch.colx, x=G.infra[X.ref]; if(x){ x.collapsed=true; for(const k in x.yb) x.yb[k]=0; }
  G.s.stab=clamp(G.s.stab-2); G.s.pop=clamp(G.s.pop-2); stressAdd(6);
  if(x&&x.fraud&&Math.random()<X.expo){ const hit=X.cover?15:12; G.s.img=clamp(G.s.img-hit); G.s.pop=clamp(G.s.pop-8); G.s.cor=clamp(G.s.cor+2); G.strikes+=1; ach('เรื่องฮั้วประมูลโครงการที่ถล่มถูกแฉ',false);
    res.h=`แฉ! ${x.name}ถล่มเพราะฮั้วประมูล โยงถึงรัฐบาล`; res.r=`เอกสารหลุดว่าโครงการถูกล็อกสเปกตั้งแต่ตอนอนุมัติ${X.cover?' และรัฐบาลพยายามปิดข่าว':''} · ภาพลักษณ์ −${hit} ความนิยม −8 · นับเป็นเรื่องจริยธรรมของนายกฯ`; }
  else { G.s.img=clamp(G.s.img-2); res.r+=` · ${x&&x.fraud?'เรื่องฮั้วยังไม่หลุดออกมา':'ตรวจพบว่าเป็นความบกพร่องของผู้รับเหมา'} · โครงการต้องปิดซ่อม ไม่มีผลตอบแทนอีก`; }
  res.after={...G.s}; }
function minLowOk(m){ return (G.dev[m]??50)<42 || G.bud[m]===-1; }
function minLowEvents(){ const L=MINLOW.map((E,i)=>({E,i})).filter(({E,i})=>minLowOk(E.m)&&!(G.minLowDone||[]).includes(i)); const out=[];
  shuffle(L).forEach(({E,i})=>{ if(out.length<2 && !out.some(o=>o.m===E.m) && Math.random()<.45){ (G.minLowDone=G.minLowDone||[]).push(i); out.push({E,i,m:E.m}); } });
  return out.map(({E,i})=>{ const M=allMinis().find(x=>x.id===E.m)||{n:E.m,i:''}; const why=G.bud[E.m]===-1?'ถูกตัดงบ':`ระดับการพัฒนาต่ำ (${Math.round(G.dev[E.m]??50)})`;
   const neg=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v]));
   return {id:'ml_'+i,minlow:E.m,cat:`ปัญหาจากกระทรวง${M.n}`,raw:true,yr:'อิงเหตุการณ์ พ.ศ. '+E.yr,title:E.title,d:`${E.d} · ต้นเหตุ: กระทรวง${M.n}${why}`,c:[
    {t:`ใช้งบกลางแก้ทันที และเพิ่มงบกระทรวง${M.n}เป็น "เพิ่ม"`,k:'tech',pc:2,fx:{...E.fx,cash:-4},budSet:[E.m,1],h:`รัฐบาลอัดงบกระทรวง${M.n}`,r:'ปัญหาคลี่คลาย และกระทรวงมีงบพอป้องกันครั้งหน้า'},
    {t:'สั่งการเฉพาะหน้า ส่งทีมลงพื้นที่ ไม่เพิ่มงบประจำ',k:'populist',pc:3,fx:Object.fromEntries(Object.entries(E.fx).map(([k,v])=>[k,Math.ceil(v/2)])),h:'นายกฯ สั่งการแก้ปัญหาเฉพาะหน้า',r:'บรรเทาได้ แต่ต้นเหตุยังอยู่'},
    {t:'ให้กระทรวงแก้ด้วยงบที่มีอยู่',k:'nation',pc:0,fx:neg(E.bad),grp:E.grp,rj:E.rj,h:'ปัญหาลุกลาม รัฐบาลถูกวิจารณ์ว่าเพิกเฉย',r:'กระทรวงไม่มีงบพอจะแก้ได้จริง'}]}; }); }
function nmFor(txt){ if(G.newMin.length>=MAXNEWMIN) return null; const id=Object.keys(NMKW).find(k=>!G.newMin.includes(k)&&NMKW[k].test(txt)); return id||null; }
function gigOpenEvent(g){ const risk=Math.round((.03*secM()+(G.s.stab<40?.03:0))*100), can=royV()>=ROY_TRUST, cash=2*secM();
  const c=[];
  if(can) c.push({t:'กราบบังคมทูลเชิญเสด็จฯ เป็นประธานพิธีเปิด',k:'nation',pc:2,fx:{img:3,intl:3,stab:1},pty:{con:{h:-3}},royg:2,h:`เสด็จฯ เป็นประธานเปิด${g.n}`,r:'ภาพประทับใจไปทั่วโลก ฝ่ายอนุรักษนิยมชื่นชมรัฐบาล'});
  c.push({t:`นายกฯ ไปเป็นประธานเปิดงานเอง (งบรักษาความปลอดภัย 💸${cash})`,k:'populist',pc:1,fx:{img:3,intl:2,pop:1,cash:-cash},gopen:{risk:risk/100,n:g.n},h:`นายกฯ เปิด${g.n}`,r:'ภาพนายกฯ บนเวทีระดับโลกขึ้นหน้าหนึ่ง'});
  c.push({t:'ให้รัฐมนตรีท่องเที่ยวเปิดงานแทน',k:'tech',pc:0,fx:{img:1},h:`รัฐมนตรีเปิด${g.n}`,r:'งานเดินไปได้ดี แต่ไม่ค่อยเป็นข่าว'});
  return {id:'gopen_'+G.year+'_'+Math.random().toString(36).slice(2,5),gigopen:true,cat:'พิธีเปิดงานระดับโลก',raw:true,yr:'อีเวนต์ที่จัดสำเร็จ',title:`${g.icon||'🎤'} ${g.n} พร้อมเปิดงานแล้ว ใครจะเป็นประธาน`,
   d:`${can?'':`(การกราบบังคมทูลเชิญเสด็จฯ ต้องมีความใกล้ชิดราชสำนัก ${ROY_TRUST} ขึ้นไป ตอนนี้ ${royV()}) `}${G.secDead?'':sx(SEC().i+' '+secN()+': "ถ้าท่านไปเอง ได้ภาพลักษณ์และความเชื่อมั่นมาก แต่ต้องใช้งบรักษาความปลอดภัย และมีความเสี่ยงต่อความปลอดภัย '+risk+'%{k}"')}`,c}; }
function resolveGigOpen(ch,res){ if(Math.random()<ch.gopen.risk){ if(Math.random()<.15){ G.over='assassin'; G.diedAt={k:'gig',n:ch.gopen.n||''}; res.h='เหตุร้ายกลางพิธีเปิดงาน'; res.r='มีผู้ไม่หวังดีฝ่าแนวรักษาความปลอดภัยเข้ามาใกล้เวที'; } else { G.s.stab=clamp(G.s.stab-2); G.s.img=clamp(G.s.img+1); stressAdd(10); res.h='เหตุวุ่นวายกลางพิธีเปิด นายกฯ ได้รับบาดเจ็บเล็กน้อย'; res.r='ทีมรักษาความปลอดภัยควบคุมสถานการณ์ได้ คนส่งกำลังใจให้นายกฯ แต่ความเครียดพุ่ง'; } res.after={...G.s}; } }

/* ===================== ชุด 16 ===================== */
/* ---- เยือนต่างประเทศจากวาระ: เข้าภารกิจจริง ---- */
function hookTripCfm(ev){ const cfm=$app.querySelector('#cfm'); if(!cfm||cfm._th) return; cfm._th=1;
  cfm.addEventListener('click',e=>{ const sel=$app.querySelector('.ch.picked'); if(!sel) return; const C=ev.c[+sel.dataset.i]; if(!C||!C.trip||C._went||C.trip.rev) return;
    e.stopImmediatePropagation(); e.preventDefault(); const TC=TRIPC.find(x=>x.id===C.trip.c);
    if(G.pc<costOf(C)){ toast('🔒 '+whyPC(costOf(C))); return; }
    cutWith('trip',{c:TC.id},()=>tripRun(TC,C.trip.g,tripChance(TC,false),(mod,lines)=>{ C._went=true; G._tmod=mod; G._tlines=lines; cutWith('tripback',{c:TC.id},()=>cfm.click()); })); },true); }

/* ---- สภา: อธิบายว่าทำไมแพ้ + วาระต่อเนื่อง ---- */
function legFailExplain(ch,sen,kind){ const e=Math.round(effSeats()), hc=houseChance(), sf=senFactor(kind);
  if(sen) return {t:`ร่างผ่านสภาผู้แทนฯ แล้ว แต่วุฒิสภา (${SENT[G.sen.type].n}) ยับยั้ง เพราะ ส.ว. สนับสนุนรัฐบาลแค่ ${Math.round(senS()*100)}% · โอกาสผ่านชั้นวุฒิสภาเดิม ${Math.round(sf*100)}%`,L:passWhy(kind)};
  const absent=4+Math.floor(Math.random()*10), cobra=Math.max(0,Math.round((e-250)+Math.random()*8)), yes=Math.max(150,Math.round(e-absent-cobra)), no=500-e+Math.round(cobra*.8), abst=Math.max(0,500-yes-no-absent);
  return {t:`${e>250?`แม้รัฐบาลมีเสียงที่เชื่อถือได้ ${e}/500 (เกินครึ่ง) แต่`:`รัฐบาลมีเสียงที่เชื่อถือได้แค่ ${e}/500 ไม่ถึงครึ่ง ต้องพึ่งเสียงฝ่ายอื่น และ`}ในวันลงมติจริง ส.ส. รัฐบาลขาดประชุม ${absent} คน และมีงูเห่าหรือ ส.ส. แตกแถวโหวตสวน ${cobra} คน ผลจึงออกมา เห็นด้วย ${yes} · ไม่เห็นด้วย ${no} · งดออกเสียง ${abst} · โอกาสผ่านก่อนลงมติคือ ${Math.round(hc*100)}% ไม่ใช่ 100% ยิ่งเสียงที่เชื่อถือได้มาก พรรคร่วมและมุ้งพอใจ โอกาสแพ้ยิ่งต่ำ`,L:passWhy(kind)}; }
function billFailEvent(ev,ch,sen){ const pc=Math.max(3,Math.round(costOf(ch)*.6)), kind=(ev.cat||'').includes('รัฐธรรมนูญ')||ch.charter?'charter':undefined, p=Math.min(.95,passChance(kind)+.15);
  return {id:'billfail_'+G.year+'_'+Math.random().toString(36).slice(2,5),raw:true,cat:'หลังร่างถูกตีตก',yr:'วาระต่อเนื่อง',title:`ร่าง "${cutQ(ch.t,60)}" ${sen?'ถูก ส.ว. ยับยั้ง':'ถูกสภาตีตก'} จะเดินต่ออย่างไร`,
   d:`ฝ่ายค้านจัดแถลงข่าวฉลอง สื่อตั้งคำถามถึงเสถียรภาพรัฐบาล ${sen?'ส.ว. ถูกวิจารณ์ว่าขวางเจตจำนงประชาชน':'งูเห่าในพรรคร่วมถูกจับตา'}`,c:[
   {t:`ปรับร่าง ล็อบบี้${sen?' ส.ว.':' ส.ส. และพรรคร่วม'} แล้วยื่นใหม่ทันที (โอกาสผ่าน ${Math.round(p*100)}%)`,k:ch.k,pc,p,fx:{...ch.fx},ff:{stab:-2,img:-1},grp:ch.grp,pty:ch.pty,reg:ch.reg,legis:false,h:'ร่างผ่านในการยื่นรอบสอง',r:'รัฐบาลกู้หน้ากลับมาได้',fh:'ร่างแพ้ซ้ำสอง',fr:'รัฐบาลเสียหน้าหนัก ฝ่ายค้านเรียกร้องให้ยุบสภา'},
   {t:`ออกมาโทษ${sen?' ส.ว.':'ฝ่ายค้านและงูเห่า'}ต่อสาธารณะ ปลุกกระแสกดดันผ่านสื่อ`,k:'populist',pc:1,fx:{pop:2,stab:-1},h:'นายกฯ ปลุกกระแสกดดัน',r:'ฐานเสียงฮึกเหิม แต่การเมืองร้อนขึ้น'},
   {t:'ถอยก่อน เก็บร่างไว้รอจังหวะ',k:'tech',pc:0,fx:{stab:1},h:'รัฐบาลถอยร่างกลับไปทบทวน',r:'การเมืองสงบลง แต่ผู้สนับสนุนผิดหวัง'}]}; }

/* ---- สัญญาหาเสียงต้องใช้ทุน ---- */
function promPcCost(id){ const P=PRD[id]; return Math.max(3,Math.round(((P.cost&&P.cost.pc)||8)*.5*seatMult())); }
function promLinkOf(ev,i){ const key=ev.id+':'+i, key2=String(ev.id).replace(/_\d+$/,'')+':'+i; return (G.promises||[]).find(p=>!p.done&&(PRD[p.id].links.includes(key)||PRD[p.id].links.includes(key2))); }
function specFit(type,D,sp){ const S=INFSPEC[type][sp], dem=D.dem; if(S.cap>dem*1.15) return {m:Math.max(.55,dem*1.15/S.cap),l:'⚠️ ใหญ่เกินความต้องการ คนใช้ไม่เต็ม ผลตอบแทนต่อเงินลงทุนต่ำ',k:'warn'}; if(S.cap<dem*.85) return {m:Math.max(.6,S.cap/(dem*.85)),l:'⚠️ เล็กเกินไป แออัดตั้งแต่วันเปิด',k:'warn'}; return {m:1,l:'✅ ขนาดพอดีกับความต้องการ',k:'ok'}; }
/* infraFlow: ฉบับแรกถูกแทนที่ด้วยฉบับหลัง (ลบใน b150) */

/* ---- ครม. ตามคำแนะนำเลขาฯ ---- */
function secCabPick(){ const sel={}; POSTS.forEach(P=>{ const cur=G.cab[P.id], pc=G.cabCands&&G.cabCands.c[P.id]&&G.cabCands.c[P.id].party; sel[P.id]=(cur&&pc&&cur.from===pc.from)?'keep':'party'; }); return sel; }

/* ---- แนะนำการลงทุน 1 กล่อง ---- */
function invSuggest(){ if(G.secDead||G.preElection) return ''; const s=G.s, C=[];
  if(!(G.infra||[]).some(x=>x.type==='hsr')&&s.cash>=45) C.push({i:'🚄',n:'รถไฟความเร็วสูง (เลือกเส้นทางเอง)',why:'คลังพอ ผลตอบแทนระยะยาวสูงสุดในกลุ่มคมนาคม',act:'hsr',cash:30});
  Object.entries(MWAYS).filter(([id,D])=>!infraHas('mway',id)&&D.dem>=.85&&s.cash>=D.cash+12).forEach(([id,D])=>C.push({i:'🛣️',n:D.n,why:`${RG[D.r].n} คนใช้มาก (${D.dem}) ฐานเสียงภาคนั้นขึ้นทันที`,act:'mway:'+id,cash:D.cash}));
  Object.entries(CITYRAIL).filter(([id,D])=>!infraHas('city',id)&&D.dem>=.85&&s.cash>=D.cash+12).forEach(([id,D])=>C.push({i:'🚈',n:D.n,why:`เมืองนี้รถติดหนัก (${D.dem}) คนในเมืองจะจำผลงานรัฐบาลท่าน`,act:'city:'+id,cash:D.cash}));
  if(megaOk()) C.push({i:'🏗️',n:'เมกะโปรเจกต์ระดับประเทศ',why:'ความนิยมต่ำมาก ฐานเสียงทุกภาคขึ้นทันที',act:'mega',cash:10});
  if(!C.length||G.pc<pcNeedClean()+6) return ''; const X=C[(G.year*7)%C.length];
  return `<div class="invsug"><b>💡 ${secTitle()} แนะนำการลงทุนปีนี้: ${X.i} ${esc(X.n)}</b><small>${esc(X.why)} · ใช้เงินราว 💸${X.cash} · ถึงสร้างเสร็จหลังหมดสมัย ก็นับเป็นผลงานของรัฐบาลท่าน</small><button class="lvb" data-invs="${X.act}">📐 ดูรายละเอียดและวางแผน</button></div>`; }
function invsAct(a,after){ if(a==='hsr') return hsrModal(after); if(a==='mega') return megaModal(after); const [t,id]=a.split(':'); infraFlow(t,id,after); }
function gprojDo(i,pid){ const x=G.gigs[i], P=GPROJ.find(p=>p.id===pid); if(!x||!x.site) return; const S=SITES[x.site], r=S.r; G.gproj=G.gproj||{}; const k=x.site+':'+pid; if(G.gproj[k]) return;
  if(G.pc<P.pc){ G.flash=whyPC(P.pc); return; } G.pc-=P.pc; G.s.cash=clamp(G.s.cash-P.cash); G.gproj[k]=G.year; G.ready=G.ready||{}; G.ready[x.site]=Math.min(100,siteReady(x.site)+P.rd); bumpRegion({[r]:P.rp}); G.regInv=G.regInv||{}; G.regInv[r]=(G.regInv[r]||0)+P.inv;
  G.flash=`${P.i} ${P.n} (${S.n}) · ความพร้อม +${P.rd} · ฐานเสียง${RG[r].n} +${rpD(P.rp)} · ภาคนี้ได้ผลต่อเนื่องทุกปีต่อจากนี้`; }
function runRegInv(){ const out=[]; for(const r in (G.regInv||{})){ const v=G.regInv[r]; bumpRegion({[r]:Math.round(v*.4*10)/10}); G.s.eco=clamp(G.s.eco+v*.08); } return out; }
function gigPick(){ G.gigUsed=G.gigUsed||[]; let L=GIGS.filter(g=>!G.gigUsed.includes(g.n)); if(!L.length){ G.gigUsed=[]; L=GIGS.slice(); } const g=pick(L); G.gigUsed.push(g.n); return g; }
function gigCancelEst(g,cc){ const s=G.s, oppMax=Math.max(...OPP.filter(id=>!G.coalition.includes(id)).map(id=>G.pty[id].h),0), hot=GROUPS.filter(x=>G.grp[x.id]>=75).length;
  const tension=(100-s.stab)/2+oppMax/3+hot*8+(s.mil<35?12:0); let r=Math.max(0,(tension-35)/80)+((g.size===3||g.street)&&!bigVenue()?.25:0)+({excl:-.05,help:0,none:.1,crony:.15}[cc]||0);
  return Math.max(.05,Math.min(.85,r)); }

/* ---- วุฒิสภา: ยกเลิกแล้วได้งบ + แรงหนุนรวม ---- */
function senTriSum(){ return ['mil','old','con'].reduce((a,k)=>a+(100-((G.pty[k]||{}).h??50)),0); }
function senAbBonus(){ return Math.max(0,Math.min(.3,(senTriSum()-200)/250)); }
function taxEcoMul(){ return Math.max(.6,Math.min(1.4,.7+G.s.eco*.006))*(G.soc.base/40); }
function invStock(){ const inf=(G.infra||[]).filter(x=>x.done&&!x.collapsed).length, pj=Object.keys(G.pDone||{}).length, ri=Object.values(G.regInv||{}).reduce((a,b)=>a+b,0); return Math.min(15,inf*2+pj*1.5+ri); }
function fdiScore(F){ const s=G.s, dv=F.m.reduce((a,k)=>a+(G.dev[k]??50),0)/F.m.length; return Math.round(.45*dv+.2*s.eco+.15*s.intl+.2*(100-s.cor)+invStock()); }
function runFDI(){ if(Math.random()>.5) return []; const F=pick(FDIS), R=RIVALS.find(x=>x.id===F.r); if(!R) return []; const th=fdiScore(F), rv=Math.round(G.rival[F.r]);
  const dv=F.m.map(k=>{ const M=allMinis().find(x=>x.id===k); return (M?M.n:k)+' '+Math.round(G.dev[k]??50); }).join(', ');
  if(th>=rv){ G.s.eco=clamp(G.s.eco+1.5); G.s.cash=clamp(G.s.cash+1); G.s.intl=clamp(G.s.intl+1); return [`🏆 ${F.n}เลือกไทยแทน${R.n} (คะแนนไทย ${th} vs ${rv}) · 📈+1.5 💸+1 · เพราะการพัฒนา (${dv}) และโครงสร้างพื้นฐานที่ลงทุนสะสม +${invStock()}`]; }
  return [`❌ ${F.n}เลือก${R.n}แทนไทย (คะแนนไทย ${th} vs ${rv}) · จุดอ่อน: ${dv}${G.s.cor>50?' · คอร์รัปชันสูง':''} · ลงทุนพัฒนาด้านนี้เพิ่มเพื่อชนะครั้งหน้า`]; }

/* ---- เลขาฯ จัดลำดับคำแนะนำตามความเร่งด่วน ---- */
function recPri(x){ if(x.pr!==undefined) return x.pr; const t=x.t||''; if(/คลัง|ล้มละลาย/.test(t)) return 85; if(x.prom) return G.year%4===0||G.year%4===3?84:60; if(/เครียด/.test(t)) return 70; return 50; }
function noOpenCer(n){ return /ระบบเตือนภัย|เตือนภัย|ดิจิทัล|แอป|ฐานข้อมูล|กองทุน|ประกัน|ออนไลน์|AI|เอไอ/.test(String(n||'')); }
function quizRun(C,done){ const all=(QZ[C.id]||[]); G.quizUsed=G.quizUsed||{}; let used=G.quizUsed[C.id]=G.quizUsed[C.id]||[];
  let pool=all.map((q,i)=>i).filter(i=>!used.includes(i)); if(pool.length<5){ used=G.quizUsed[C.id]=[]; pool=all.map((q,i)=>i); }
  const qs=shuffle(pool).slice(0,5); qs.forEach(i=>used.push(i));
  let n=0, streak=0, relief=0, wrong=0, T=null; const log=[]; const o=document.createElement('div'); o.className='overlay quizov';
  const next=()=>{ if(n>=qs.length) return fin(); const [q,a,...w]=all[qs[n]].split('|'), opts=shuffle([a,...w]); let left=15, answered=false;
    o.innerHTML=`<div class="sheet modal quizsheet"><div class="qzhead"><span>${C.i} รู้หรือไม่? · ${C.n}</span><b>ข้อ ${n+1}/5</b></div>
     <div class="qzinfo">🔥 ถูกติดกัน ${streak} · 😌 ผ่อนคลายสะสม −${relief}</div>
     <div class="qztimer"><i class="u-w100" id="qzbar"></i></div><div class="qzt" id="qzt">15</div>
     <h2 class="qzq">${esc(q)}</h2><div class="qzopts">${opts.map((x,i)=>`<button class="qzo" data-qzo="${i}" aria-pressed="false">${'กขคงจฉช'[i]}. ${esc(x)}</button>`).join('')}</div><button class="u-w100 btn tripbtn qzok" id="qzcf" disabled>✅ ยืนยันคำตอบ</button></div>`;
    let pick=-1;
    const ans=(i)=>{ if(answered) return; answered=true; clearInterval(T); const cf=o.querySelector('#qzcf'); if(cf) cf.remove(); const ok=i>=0&&opts[i]===a;
      o.querySelectorAll('.qzo').forEach((b,j)=>{ if(opts[j]===a) b.classList.add('ok'); else if(j===i) b.classList.add('bad'); b.disabled=true; });
      if(ok){ streak++; const g=Math.pow(2,streak-1); relief+=g; log.push(`✅ ${q} (−${g})`); } else { streak=0; wrong++; log.push(`💡 ${q} → ${a}`); }
      o.querySelector('.qzinfo').innerHTML=ok?`🎉 ถูกต้อง! ผ่อนคลาย −${Math.pow(2,streak-1)}${streak>1?' (โบนัสถูกติดกัน)':''}`:`${i<0?'⏰ หมดเวลา':'💡 ได้รู้เรื่องใหม่'}: คำตอบคือ "${esc(a)}"`;
      n++; setTimeout(next,1300); };
    o.querySelectorAll('[data-qzo]').forEach(b=>b.onclick=()=>{ if(answered) return; pick=+b.dataset.qzo; o.querySelectorAll('.qzo').forEach(x=>{ const on=x===b; x.classList.toggle('picked',on); x.setAttribute('aria-pressed',on); }); const cf=o.querySelector('#qzcf'); if(cf) cf.disabled=false; });
    o.querySelector('#qzcf').onclick=()=>{ if(pick>=0) ans(pick); };
    T=setInterval(()=>{ if(!o.isConnected){ clearInterval(T); return; } left--; const bar=o.querySelector('#qzbar'), tt=o.querySelector('#qzt'); if(bar) bar.style.width=(left/15*100)+'%'; if(tt) tt.textContent=left; if(left<=0) ans(pick); },1000); };
  const fin=()=>{ stressAdd(-relief); (G.quizLog=G.quizLog||[]).push({y:G.year,c:C.id,ok:5-wrong});
    o.innerHTML=`<div class="sheet modal quizsheet"><div class="postcard"><div class="stamp">🧠</div><small>ทัวร์รู้ลึก ${C.i} ${C.n}</small><h2>ถูก ${5-wrong}/5</h2><p class="pres">😌 ความเครียด −${relief}</p></div><ul class="tlog">${log.map(l=>`<li>${esc(l)}</li>`).join('')}</ul><button class="u-w100 btn tripbtn" id="qzok">ไปกิจกรรมต่อ →</button></div>`;
    o.querySelector('#qzok').onclick=()=>{ o.remove(); done(); }; };
  document.body.appendChild(o); next(); }
function lbSnap(){ const L=lbRows(), o={}; L.forEach(x=>o[x.id]=x.v); o.rank=L.findIndex(x=>x.id==='th')+1; G.lbPrev=o; }
/* ภาษีเพิ่ม → ผลกระทบคลังปีถัดไป (ขึ้นมากได้ ×2 ในปีแรก) */
function taxRaiseBook(id,old,lv){ const T=TAXES.find(x=>x.id===id); if(!T||old===lv) return ''; const d=(T.rev[lv]-T.rev[old])*taxEcoMul(), up=lv-old, mult=up>=2?2:up===1?1.5:1, extra=Math.round(d*(mult-1)*10)/10;
  G.taxNext=(G.taxNext||0)+extra; (G.taxNextWhy=G.taxNextWhy||[]).push(`${T.i} ${T.n}`);
  return `🧾 ${T.n}: เริ่มเก็บได้ปีหน้า ${d>=0?'+':''}${Math.round(d*mult*10)/10} ในปีแรก${mult>1?` (×${mult} เพราะขึ้น ${up} ขั้น เก็บย้อนและปรับฐานทันที)`:''} แล้วปีต่อไป ${d>=0?'+':''}${Math.round(d*10)/10}/ปี ตามขนาดเศรษฐกิจและฐานภาษี`; }
function runTaxNext(){ if(!G.taxNext) return []; const v=Math.round(G.taxNext*10)/10; G.s.cash=clamp(G.s.cash+v); const w=(G.taxNextWhy||[]).join(', '); G.taxNext=0; G.taxNextWhy=[]; return [`🧾 ภาษีที่ปรับปีก่อนเริ่มเก็บได้ (${w}): ปีแรกได้เพิ่มพิเศษ ${v>=0?'+':''}${v}`]; }
function slogTheme(t){ const s=(t||'').toLowerCase(); const k=Object.keys(SLOG).find(k=>SLOG[k].re.test(s)); return k||null; }
function sloganEvent(){ const term=Math.ceil(G.year/4), ks=shuffle(Object.keys(SLOG)).slice(0,4);
  return {id:'slogan_'+term,slogan:true,raw:true,cat:'วันเด็กแห่งชาติ',yr:`ต้นสมัยที่ ${term}`,title:'🧒 ถึงเวลามอบคำขวัญวันเด็กของนายกฯ',
   d:'คำขวัญจะติดอยู่ในตำราและป้ายทุกโรงเรียน คนจะจำและเอามาเทียบกับผลงานจริงของรัฐบาล ถ้าทำตรงกัน จะถูกชม ถ้าย้อนแย้ง จะถูกขุดมาแขวะ',
   c:[...ks.map(k=>({t:`${SLOG[k].i} "${SLOG[k].t}"`,k:k==='unity'?'nation':k==='democ'?'law':'tech',pc:0,fx:{img:1},grp:{youth:k==='democ'?-2:k==='unity'?1:-1},slog:k,h:`คำขวัญวันเด็ก: "${SLOG[k].t}"`,r:'เด็กๆ ท่องกันทั้งประเทศ'})),
     {t:'✍️ แต่งคำขวัญเอง (พิมพ์ในช่องด้านล่าง)',k:'tech',pc:0,fx:{img:1},slog:'custom',h:'นายกฯ แต่งคำขวัญวันเด็กเอง',r:'สื่อนำไปตีความกันสนุก'}]}; }
function sloganRecord(ch,res){ let text, th; if(ch.slog==='custom'){ const inp=typeof document!=='undefined'&&document.getElementById('slogin'); text=((inp&&inp.value)||'').trim().slice(0,80)||'เด็กไทยต้องเก่งและดี'; th=slogTheme(text); res.h=`คำขวัญวันเด็ก: "${text}"`; if(!th) res.r+=' · คำขวัญกว้างจนไม่มีใครเอาไปเทียบผลงานได้'; }
  else { th=ch.slog; text=SLOG[th].t; }
  (G.slogans=G.slogans||[]).push({term:Math.ceil(G.year/4),y:G.year,text,th}); }
function runSlogans(){ const out=[]; (G.slogans||[]).forEach(S=>{ if(!S.th||S.y>=G.year) return; const v=SLOG[S.th].ev();
  if(v<0&&Math.random()<.35){ G.s.img=clamp(G.s.img-1); grpReact({grp:{youth:2}}); out.push(`😏 โซเชียลขุดคำขวัญวันเด็กปีที่ ${S.y} "${S.text}" มาแขวะ: ${SLOG[S.th].bad()} · 🌟−1`); }
  else if(v>0&&Math.random()<.25){ G.s.img=clamp(G.s.img+1); out.push(`👏 ชาวเน็ตชมว่ารัฐบาลทำได้ตามคำขวัญวันเด็กปีที่ ${S.y} "${S.text}" (${SLOG[S.th].good}) · 🌟+1`); } }); return out; }
function sloganEnd(){ const L=G.slogans||[]; if(!L.length) return '';
  return `<h3>🧒 คำขวัญวันเด็กของท่าน กับผลงานจริง</h3><div class="slogend">${L.map(S=>{ const v=S.th?SLOG[S.th].ev():0; return `<div class="${v>0?'ok':v<0?'bad':''}"><b>ปีที่ ${S.y}: "${esc(S.text)}"</b><small>${!S.th?'🤷 คำขวัญกว้างเกินจะวัดผล':v>0?'👏 ทำได้จริง: '+SLOG[S.th].good:v<0?'😏 ถูกแขวะ: '+SLOG[S.th].bad():'😐 ทำได้กลางๆ'}</small></div>`; }).join('')}</div>`; }
function youthEvent(){ const L=YOUTHEV.filter(e=>!(G.ytDone||[]).includes(e.id)); if(!L.length) return null; const E=pick(L); (G.ytDone=G.ytDone||[]).push(E.id);
  return {...E,id:E.id+'_'+G.year,youth:true,raw:true,cat:'เด็กและเยาวชน',yr:'วาระต้นสมัย · การพัฒนามนุษย์',d:E.d+' · ถ้าเลือกทางที่ส่งเสริมเด็กและเยาวชน คนรุ่นใหม่จะฉลาดขึ้น และตั้งแต่สมัยที่ 3 จะไม่พอใจมากขึ้นทุกครั้งที่รัฐบาลใช้ทางเทาหรือใช้กำลัง',c:E.c.map(c=>({...c}))}; }
function taxReactP(lv){ return lv===3?.55:lv===2?.2:lv===0?.18:0; }
function taxReactEvents(){ const out=[]; G.trxDone=G.trxDone||{};
  TAXES.forEach(T=>{ const lv=G.tax[T.id], R=TAXR[T.id]; if(!R) return; const pool=[...(lv===3?R.harsh:[]),...(lv>=2?R.up:[]),...(lv===0?R.cut:[])].filter(E=>!(G.trxDone[E.id]>=G.year-3)); if(!pool.length) return;
    const rolls=lv===3?2:1; let got=0; shuffle(pool.slice()).forEach(E=>{ if(got>=rolls||out.length>=3) return; if(Math.random()<taxReactP(lv)*(got?.6:1)){ got++; G.trxDone[E.id]=G.year;
      out.push({...E,id:'trx_'+E.id+'_'+G.year,raw:true,cat:'ผลจากการปรับภาษี',yr:`${T.i} ${T.n} ตอนนี้ "${T.lv[lv]}"${lv===3?' · ระดับหน้าเลือดทำให้เกิดวาระต่อต้านบ่อยและหลายเรื่อง':''}`,c:E.c.map(c=>({...c}))}); } }); });
  return out; }
function taxReactHint(){ const L=TAXES.map(T=>{ const p=taxReactP(G.tax[T.id]); return p?`${T.i} ${T.n.replace(/ \(.*\)/,'')} ${Math.round(p*100)}%${G.tax[T.id]===3?' (เกิดได้ 2 เรื่อง)':''}`:null; }).filter(Boolean);
  return `<div class="al ${L.some(x=>/55%/.test(x))?'bad':'warn'}" style="font-size:13px">📣 การปรับภาษีจะมีวาระตามมา: ขึ้นภาษี 20%/ปี · หน้าเลือด 55%/ปี และเกิดได้หลายเรื่อง · ลดภาษีต่ำกว่าปกติ 18%/ปี${L.length?`<br>ตอนนี้: ${L.join(' · ')}`:' · ตอนนี้ภาษีทุกตัวอยู่ระดับปกติ'}</div>`; }
function asxV(id){ G.lbX=G.lbX||{}; if(G.lbX[id]===undefined) G.lbX[id]=ASX.find(x=>x.id===id).b; return Math.round(G.lbX[id]); }

/* ---- สกรอลล์ไปกล่องโดยไม่ให้ซ้อนหลังแถบที่ตรึงไว้ ---- */
/* stickyOff: ฉบับแรกถูกแทนที่ด้วยฉบับหลัง (ลบใน b150) */
function scrollToEl(t){ window.scrollTo({top:t.getBoundingClientRect().top+window.scrollY-stickFor(t),behavior:'smooth'}); }

/* ---- ข้อดีของแต่ละทางเลือก ---- */
function prosOf(ev,c,i){ const P=[]; const fx=c.fx||{};
  for(const k in fx){ if(k==='END'||!STATS[k]) continue; const v=fx[k]; if(k==='cor'?v<0:v>0) P.push(STATS[k].i+' '+STATS[k].n); }
  for(const r in c.rel||{}) if(c.rel[r]>0) P.push('🤝 ความสัมพันธ์เพื่อนบ้าน');
  if(G.ideo&&IDEO[G.ideo]&&IDEO[G.ideo].like.includes(c.k)) P.push(`${IDEO[G.ideo].i} ตรงอุดมการณ์${IDEO[G.ideo].n} ฐานเสียงพรรคเชื่อมั่น`);
  if(promLinkOf(ev,i)) P.push('📜 ทำตามสัญญาหาเสียง');
  if(c.devB) P.push('🎓 พัฒนามนุษย์');
  if(c.sick==='leave') P.push('😌 ความเครียด −20','🩺 รัฐบาลโฟกัสสาธารณสุขหลังกลับมา'); if(c.sick==='force') P.push('ไม่ต้องให้รองนายกฯ รักษาการ');
  if(c.trip&&!c.trip.rev) P.push('✈️ นับเป็นการเยือนต่างประเทศของสมัยนี้');
  if(c.tax) P.push('🧾 ปรับภาษีให้อัตโนมัติ มีผลถาวร');
  return [...new Set(P)].slice(0,6); }
function studyQueue(ev,ch){ if(!STUDYRE.test(ch.t||'')||ev.restudy) return; const c=ev.c.filter(x=>!STUDYRE.test(x.t||'')); if(c.length<2) return;
  (G.reQ=G.reQ||[]).push({y:G.year+1,ev:{...ev,id:String(ev.id)+'_re'+G.year,restudy:true,yr:'กลับมาหลังกรรมการศึกษาเสร็จ',d:(ev.d||'')+' · คณะกรรมการศึกษาเสร็จแล้ว ปีนี้ต้องตัดสินใจจริง เลื่อนอีกไม่ได้',c:c.map(x=>({...x}))}}); }

/* ---- ความเครียด: ป้ายเด่นและอธิบายผล ---- */
function stressInfo(){ const v=stressV(), L=stressLv(), o=document.createElement('div'); o.className='overlay';
  o.innerHTML=`<div class="sheet modal"><div class="memo-head"><div><small>ความเครียดของนายกฯ</small><h2>${L.i} ${v}/100 · ${esc(L.n||L.t||"")}</h2></div><button class="hbtn dark" id="stx" aria-label="ปิด">✕</button></div><div class="strbar"><i style="width:${v}%"></i><em style="left:65%"></em><em style="left:80%"></em></div>
   <ul class="tlog"><li class="${v<40?'cur':''}"><b>0–39 สดชื่น</b> เดิมพันสำเร็จง่ายขึ้น 3% · สิ้นปีทุนการเมือง +3</li><li class="${v>=40&&v<STRESS_HI?'cur':''}"><b>40–${STRESS_HI-1} ปกติ</b> ตัดสินใจได้เต็มที่</li><li class="${v>=STRESS_HI&&v<STRESS_MAX?'cur':''}"><b>${STRESS_HI}–${STRESS_MAX-1} เครียดสะสม</b> เดิมพันยากขึ้น 5% · สิ้นปีทุนการเมือง −4</li><li class="${v>=STRESS_MAX?'cur':''}"><b>${STRESS_MAX}+ เครียดจัด</b> วาระทั่วไปเห็นทางเลือกแค่ 2 ทาง · เดิมพันยากขึ้น 10% · สิ้นปีทุน −8 และพรรคร่วมไม่พอใจ · เสี่ยงล้มป่วยปีถัดไป</li><li>เครียดสูงมากนานๆ เสี่ยงให้เลขาฯ ถูกลอบทำร้าย</li></ul>
   <p class="sechint">เพิ่มจากทุกวาระ (วาระละ ~2) เรื่องฉุกเฉิน ร่างกฎหมายแพ้ การเดินทางที่ตึงเครียด · ลดเองปีละ 6 · ผ่านเรื่องใหญ่ (รอดมติ ชนะเลือกตั้ง ผ่านร่างสำคัญ ภารกิจสำเร็จ) ช่วยลดได้ ปีละไม่เกิน 15 · ลดได้อีกด้วยพักสุดสัปดาห์หรือเป็นประธานเทศกาล (ปีละครั้ง) ลาพักร้อน และควิซรู้หรือไม่</p>
   ${G.preElection||!document.querySelector('.tabbody')?`<div class="al warn">🔒 ${G.preElection?'แท็บส่วนตัวจะเปิดหลังจัดตั้งรัฐบาลเสร็จ':'ระหว่างพิจารณาวาระ เปิดแท็บส่วนตัวไม่ได้ จบแฟ้มวาระปีนี้แล้วค่อยไปพัก'}</div>`:''}<button class="u-w100 btn red" id="stgo">🧑 ไปแท็บส่วนตัว ดูวิธีลดความเครียด</button></div>`;
  document.body.appendChild(o); if(G.preElection||!document.querySelector('.tabbody')) o.querySelector('#stgo').style.display='none'; o.querySelector('#stx').onclick=()=>o.remove(); o.querySelector('#stgo').onclick=()=>{ if(G.preElection){ toast('🧑 แท็บส่วนตัวยังไม่เปิดช่วงหาเสียงและเลือกตั้ง จะเปิดหลังจัดตั้งรัฐบาลเสร็จ'); return; } if(!document.querySelector('.tabbody')){ toast('🧑 ตอนนี้กำลังพิจารณาวาระอยู่ เปิดแท็บส่วนตัวได้หลังจบแฟ้มวาระปีนี้'); return; } o.remove(); if(document.querySelector('.tabbody')){ yearTab='me'; renderYear(null); window.scrollTo(0,0); } else toast('เปิดแท็บส่วนตัวได้หลังจบแฟ้มวาระปีนี้'); }; }

/* ---- คมนาคม: เลือกแล้วต้องกดยืนยันทุกขั้น ---- */
/* b241 · ชื่อโครงการมีที่เดียว: เมืองให้ชื่อเมือง เทคโนโลยีที่เลือกให้ชื่อระบบ (เดิมชื่อเมืองฝังคำว่าโมโนเรล/แทรมไว้แล้วต่อท้ายด้วยระบบที่เลือกอีกชื่อ) */
function infraName(type,id,spec){ const D=(type==='mway'?MWAYS:CITYRAIL)[id]; if(!D) return ''; const S=spec&&INFSPEC[type]&&INFSPEC[type][spec]; return !S?D.n:type==='city'?S.n+(/^[ก-๙]/.test(D.c)?'':' ')+D.c:`${D.n} (${S.n})`; }
function infraFlow(type,id,after,cancel){ const D=(type==='mway'?MWAYS:CITYRAIL)[id], o=document.createElement('div'); o.className='overlay invov'; let spSel=null;
  const best=Object.keys(INFSPEC[type]).sort((a,b)=>specFit(type,D,b).m*INFSPEC[type][b].ret/INFSPEC[type][b].cost-specFit(type,D,a).m*INFSPEC[type][a].ret/INFSPEC[type][a].cost)[0];
  o.innerHTML=`<div class="sheet modal cabsheet"><div class="memo-head"><div><small>ขั้นที่ 1/2 · เลือกขนาดและเทคโนโลยี</small><h2>${type==='mway'?'🛣️':'🚈'} ${D.n}</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
   <p class="sechint">${RG[D.r].icon} ${RG[D.r].n} · ความต้องการใช้ ${D.dem>=1?'มาก':D.dem>=.75?'ปานกลาง':'น้อย'} (${D.dem}) · เหมือนรถไฟความเร็วสูง: สเปกที่พอดีกับคนใช้ ได้ผลตอบแทนคุ้มที่สุด</p>
   ${G.secDead?'':`<div class="pmbubble">${SEC().i} ${sx('"เส้นนี้{me}แนะนำ '+INFSPEC[type][best].n+'{k}"')}</div>`}
   <div class="ptable">${Object.entries(INFSPEC[type]).map(([k,S])=>{ const f=specFit(type,D,k); return `<button class="opt ${k===best?'sugg':''}" data-sp="${k}"><b>${S.i} ${S.n}</b><span class="mini">💸${Math.round(D.cash*S.cost)} · ผลตอบแทน ×${(S.ret*f.m).toFixed(2)}</span><small>${S.d}<br><span class="${f.k==='ok'?'okq':'noq'}">${f.l}</span></small></button>`; }).join('')}</div>
   <button class="u-w100 u-mt8 btn red" id="spok" disabled>แตะเลือกสเปกก่อน</button></div>`;
  document.body.appendChild(o); const okb=o.querySelector('#spok'); o.querySelector('[data-close]').onclick=()=>{ o.remove(); cancel&&cancel(); };
  o.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{ spSel=b.dataset.sp; o.querySelectorAll('[data-sp]').forEach(x=>x.classList.toggle('sel',x===b)); okb.disabled=false; okb.textContent=`✅ ยืนยันสเปก: ${INFSPEC[type][spSel].n} → ขั้นต่อไป`; });
  okb.onclick=()=>{ if(!spSel) return; o.remove(); const sp=spSel, S=INFSPEC[type][sp], f=specFit(type,D,sp);
    const yb0=type==='mway'?{eco:Math.round(D.dem*.7*10)/10,cash:Math.round((D.dem-.6)*.6*10)/10}:{eco:Math.round(D.dem*.5*10)/10,pop:.3,cash:Math.round((D.dem-.75)*.8*10)/10};
    const yb=Object.fromEntries(Object.entries(yb0).map(([k,v])=>[k,v>0?Math.round(v*S.ret*f.m*10)/10:v]));
    infraModelModal(infraName(type,id,sp),{cash:Math.round(D.cash*S.cost),pc:Math.round(6*seatMult())},yb,[D.r],m=>{ buildInfra(type,id,{model:m,spec:sp}); after&&after(); },cancel); }; }
function sickEvent(){ const S=pick(SICKS); G.sickDone=G.year; const D=VDUR[3];
  return {id:'sick_'+G.year,sick:true,system:true,raw:true,cat:'สุขภาพนายกฯ',yr:'เกิดได้ครั้งเดียว',title:`🤒 นายกฯ ล้มป่วย: ${S.n}`,d:`${S.d} · ลาป่วยจะเหมือนลาพักร้อน 3 วัน แต่ใช้เป็นวันลาป่วย ไม่ใช้สิทธิ์ลาพักร้อน · ถ้าฝืนทำงาน สมองจะล้า ทุกวาระที่เหลือของปีนี้จะเห็นทางเลือกแค่ 2 ทาง เหมือนตอนเครียดจัด`,c:[
   {t:'ลาป่วย 3 วัน ให้รองนายกฯ รักษาการ',k:'tech',pc:D.pc,fx:{stab:D.stab},sick:'leave',h:`นายกฯ ลาป่วย 3 วันรักษา${S.n}`,r:'รองนายกฯ รักษาการแทน ประชาชนส่งกำลังใจท่วมโซเชียล'},
   {t:'ฝืนทำงานต่อ ประชุมจากเตียงโรงพยาบาล',k:'nation',pc:0,fx:{pop:1},sick:'force',h:'นายกฯ ป่วยแต่ไม่ยอมหยุดงาน',r:'คนชมว่าทุ่มเท แต่ทีมงานเห็นว่าท่านคิดช้าลงและเหนื่อยล้าชัดเจน'}]}; }
function healthEvent(tag){ const L=HEALTHEV.filter(e=>!(G.hlDone||[]).includes(e.id)); if(!L.length) return null; const E=pick(L); (G.hlDone=G.hlDone||[]).push(E.id);
  return {...E,id:E.id+'_'+G.year,raw:true,health:true,cat:'สาธารณสุข',yr:tag||'โฟกัสสาธารณสุขหลังนายกฯ ป่วย',c:E.c.map(c=>({...c}))}; }
function sickResolve(ch,res){ if(ch.sick==='leave'){ const D=VDUR[3]; const s0=stressV(); stressAdd(-D.relief); let inc='';
    if(Math.random()<D.inc){ const E=pick(VAWAY); inc=` · ระหว่างลาป่วย: ${E.t} (${E.run()})`; }
    res.r+=` · ความเครียด ${s0} → ${stressV()}${inc} · หลังกลับมา รัฐบาลจะโฟกัสเรื่องสาธารณสุขมากขึ้นทันที และปีหน้าจะมีวาระสาธารณสุขเข้ามามากขึ้น`;
    const h=healthEvent('โฟกัสสาธารณสุขทันทีหลังนายกฯ กลับจากลาป่วย'); if(h) G.turnEvents.splice(evIndex+1,0,h); G.healthNext=G.year+1; res.after={...G.s}; }
  else if(ch.sick==='force'){ G.sickForce=G.year; stressAdd(8); res.r+=' · 🤒 ตลอดปีนี้ทุกวาระทั่วไปจะเห็นทางเลือกแค่ 2 ทาง และความเครียด +8'; } }

/* ===================== ชุด 21 ===================== */
/* ---- ความใกล้ชิดสื่อมวลชน ---- */
function prelV(){ return Math.round(G.pressRel??45); }
function prelAdd(n){ G.pressRel=Math.max(0,Math.min(100,(G.pressRel??45)+n)); }
function prelLeakM(){ return Math.round((1.4-prelV()/100*.8)*100)/100; }
function runPressRel(){ const d=PRELDRIFT[G.media]||0; prelAdd(d); const im=Math.round((prelV()-50)/100*10)/10; if(im) G.s.img=clamp(G.s.img+im);
  return d||im?[`📰 ความใกล้ชิดสื่อ ${prelV()} (${d>=0?'+':''}${d} จากกลยุทธ์สื่อสาร)${im?` · ภาพลักษณ์ ${im>0?'+':''}${im}`:''}`]:[]; }
function mediaEvent(){ const L=MEDIAEV.filter(e=>!(G.mdDone||[]).includes(e.id)); if(!L.length) return null; const E=pick(L); (G.mdDone=G.mdDone||[]).push(E.id);
  return {...E,id:E.id+'_'+G.year,raw:true,cat:'ความสัมพันธ์กับสื่อ',yr:`ความใกล้ชิดสื่อตอนนี้ ${prelV()}/100`,c:E.c.map(c=>({...c}))}; }
function moralEvent(){ const L=MORALEV.filter(e=>!(G.mrDone||[]).includes(e.id)); if(!L.length) return null; const E=pick(L); (G.mrDone=G.mrDone||[]).push(E.id);
  return {...E,id:E.id+'_'+G.year,raw:true,cat:'ศีลธรรมและสังคม',yr:'ประเด็นถกเถียงทางศีลธรรม ไม่มีคำตอบที่ทุกคนพอใจ',c:E.c.map(c=>({...c}))}; }
function sickCost(){ const R=HRIGHT.find(x=>x.id===sickSel.r)||HRIGHT[1]; let c=(HHOSP[sickSel.h]||{}).cost+(HROOM[sickSel.rm]||{}).cost+(HDOC[sickSel.d]||{}).cost+(HPLAN[sickSel.p]||{}).cost+(R.cost||0); if(R.state&&sickSel.pay!=='self') c=Math.max(0,c-6); return c; }
function sickScore(){ return 50+(HHOSP[sickSel.h]||{sc:0}).sc+(HROOM[sickSel.rm]||{sc:0}).sc+(HDOC[sickSel.d]||{sc:0}).sc+(HPLAN[sickSel.p]||{sc:0}).sc; }
function wallet(){ return Math.round((G.wallet??20)*10)/10; }
function sickTreat(S,next){ const D=VDUR[3], R=HRIGHT.find(x=>x.id===sickSel.r), use=R.have()?R:HRIGHT[1], sc=sickScore(), cost=sickCost(), out=[], b4={...G.s};
  G.pc=Math.max(0,G.pc-D.pc); G.s.stab=clamp(G.s.stab+D.stab);
  if(sickSel.pay==='state'){ PL().risk.push({p:.35,h:'แฉ! นายกฯ ประกาศงดรับเงินเดือน แต่แอบเบิกงบหลวงรักษาตัวห้อง VIP',fx:{img:-5,pop:-4},y:G.year,id:'sickstate_'+G.year,strike:1}); out.push('🤫 แอบเบิกงบแผ่นดินจ่ายส่วนเกิน (เก็บเป็นความลับ)'); }
  else { G.wallet=Math.round(((G.wallet??20)-cost)*10)/10; if(cost) out.push(`💼 จ่ายเงินส่วนตัว ${cost} ล้าน เหลือ ${wallet()} ล้าน`); }
  const im=(use.img||0)+(HHOSP[sickSel.h].img||0)+(HROOM[sickSel.rm].img||0)+(HDOC[sickSel.d].img||0); const pp=(use.pop||0)+(HPLAN[sickSel.p].pop||0);
  G.s.img=clamp(G.s.img+im); G.s.pop=clamp(G.s.pop+pp); if(use!==R) out.push(`🆕 "${R.n}" ยังไม่เป็นสิทธิ์ที่ประเทศมี ครั้งนี้จึงรักษาด้วยสิทธิ์ที่มีอยู่ · ท่านเลือกผลักดันให้เป็นสิทธิ์ใหม่ จะเข้าแฟ้มวาระหลังกลับไปทำงาน (ต้องผ่านสภา)`); /* b215 · B04-T3 */ out.push(`${use.i} ใช้สิทธิ์${use.n} · ${HHOSP[sickSel.h].n} ${HROOM[sickSel.rm].n} · ${HDOC[sickSel.d].n} · ${HPLAN[sickSel.p].n}`);
  const s0=stressV(); stressAdd(-Math.round(10+sc/5)); out.push(`🩹 คะแนนการฟื้นตัว ${sc}: ${sc>=80?'หายเร็วเกินคาด':sc>=60?'หายดี':'ยังไม่หายสนิท'} · ความเครียด ${s0} → ${stressV()}`);
  if(sickSel.push) G.hPushPend=sickSel.push;
  // วาระการแพทย์แทรก: รมว.สาธารณสุขรับเรื่องแทน
  const M=pick(MEDINT), mn=G.cab.moph, pOK=.25+(mn?mn.sk:3)*.13, ok=Math.random()<pOK;
  if(!ok){ for(const k in M.fx) G.s[k]=clamp(G.s[k]+M.fx[k]); G.medFail={t:M.t,y:G.year}; }
  else { G.s.pop=clamp(G.s.pop+1); }
  G.log.push({year:G.year,ev:M.t,ch:`${mn?mn.name:'รมว.สาธารณสุข'} รับเรื่องแทนนายกฯ ที่ลาป่วย`,k:'tech',ok,harm:[]});
  const medHtml=`<div class="al ${ok?'ok':'bad'}">📋 วาระแทรกระหว่างลาป่วย (นับเป็นวาระของปีนี้): <b>${esc(M.t)}</b><br>รมว.สาธารณสุข ${mn?esc(mn.name)+' ฝีมือ '+'★'.repeat(mn.sk)+'☆'.repeat(5-mn.sk):''} รับเรื่องแทนอัตโนมัติ (โอกาสสำเร็จ ${Math.round(pOK*100)}%) → ${ok?'✅ แก้ได้เรียบร้อย ❤️+1':'❌ แก้ไม่สำเร็จ '+fxT(M.fx)+' · หลังกลับไปทำงานจะมีวาระให้ตัดสินใจเรื่องปรับ รมว.สาธารณสุขทันที'}</div>`;
  // รายงานสรุปจากเลขาฯ
  const up=(G.turnEvents||[]).slice(evIndex).filter(e=>e&&e.c&&!e.system&&!e.campaign).slice(0,8);
  const tip=e=>{ const sc=c=>{ let v=0; for(const k in c.fx||{}){ if(k==='END'||!STATS[k]) continue; v+=k==='cor'?-c.fx[k]:c.fx[k]; } return v-costOf(c)*.25-(c.p!==undefined?(1-c.p)*6:0); }; const b=e.c.slice().sort((a,b)=>sc(b)-sc(a))[0], risk=e.c.find(c=>c.p!==undefined&&c.p<.6); return `💡 ทางที่คุ้มสุดดูจะเป็น "${cutQ(b.t,48)}"${risk?` · ⚠️ "${cutQ(risk.t,30)}" เสี่ยงล้มเหลวสูง`:''}`; };
  const brief=G.secDead?'<p class="sechint">เลขาฯ คนใหม่ไม่ได้เตรียมรายงานสรุปให้</p>':`<div class="brief"><b>${SEC().i} รายงานสรุปจาก${secTitle()} (ดูได้ครั้งเดียว จำไว้ให้ดี)</b>
   <div class="indstrip">${['eco','cash','pop','stab','cor'].map(k=>`<div><small>${STATS[k].i} ${STATS[k].n}</small><b>${G.s[k]}</b></div>`).join('')}</div>
   ${up.length?`<div class="dlabel">📂 วาระที่รออยู่ปีนี้ ${up.length} เรื่อง</div><ol class="tlog">${up.map(e=>`<li><b>${esc(cutQ(e.title,70))}</b><br><small>${esc(tip(e))}</small></li>`).join('')}</ol>`:''}</div>`;
  $app.innerHTML=hud(b4)+`<div class="sheet fade sicksheet"><div class="postcard big"><div class="stamp">🛌</div><small>ลาป่วย 3 วัน</small><h2>${esc(S.n)}</h2><p class="pres">${sc>=60?'หายดีพร้อมกลับไปทำงาน':'ยังไม่หายสนิท แต่ต้องกลับไปทำงานแล้ว'}</p></div>
   <div class="deltas">${deltaChips(b4,G.s)}</div><ul class="tlog">${out.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${medHtml}${brief}
   ${sickSel.push?`<div class="al ok">💡 จะผลักดันสิทธิ์ "${HRIGHT.find(x=>x.id===sickSel.push).n}" เป็นวาระแรกหลังกลับไปทำงาน</div>`:''}
   <button class="u-w100 btn red" id="skback">🏛️ กลับทำเนียบ เปิดแฟ้มวาระต่อ →</button></div>`;
  window.scrollTo(0,0);
  $app.querySelector('#skback').onclick=()=>{ const ins=[]; if(G.medFail&&G.medFail.y===G.year) ins.push(medFailEvent()); if(G.hPushPend){ ins.push(hPushEvent(G.hPushPend)); G.hPushPend=null; }
    const h=healthEvent('โฟกัสสาธารณสุขทันทีหลังนายกฯ กลับจากลาป่วย'); if(h) ins.push(h); G.healthNext=G.year+1; G.turnEvents.splice(evIndex,0,...ins);
    checkCollapse(); if(G.over) return renderEnd(); next(); }; }
function medFailEvent(){ const cur=G.cab.moph, X=cabCands('moph').expert; G.medFail=null;
  return {id:'medfail_'+G.year,raw:true,system:true,cat:'ปรับ ครม.',yr:'ผลจากวาระระหว่างลาป่วย',title:`ปัญหา "${G.log.filter(l=>!l.ok).slice(-1)[0]?.ev||'สาธารณสุข'}" ลุกลาม จะปรับ รมว.สาธารณสุขไหม`,d:`${cur?cur.name+' (ฝีมือ '+'★'.repeat(cur.sk)+'☆'.repeat(5-cur.sk)+')':'รัฐมนตรีคนเดิม'} รับเรื่องแทนแล้วแก้ไม่สำเร็จ สื่อกดดันให้รับผิดชอบ`,c:[
   {t:`เปลี่ยนเป็น ${X.name} (${X.bio}) ฝีมือ ★★★★${X.sk>=5?'★':'☆'}`,k:'tech',pc:Math.round(4*seatMult()),fx:{pop:2},medSwap:X,h:`ปรับ ครม. ตั้ง ${X.name} คุมสาธารณสุข`,r:'วงการแพทย์ชื่นชม แต่พรรคที่เสียเก้าอี้ไม่พอใจ'},
   {t:'คงรัฐมนตรีคนเดิมต่อ',k:'grey',pc:0,fx:{cor:3,stab:-1},h:'นายกฯ อุ้มรัฐมนตรีสาธารณสุข',r:'สังคมมองว่าแลกเก้าอี้กับเสียงในสภา คอร์รัปชันเพิ่ม'}]}; }
function hPushEvent(id){ const R=HRIGHT.find(x=>x.id===id);
  return {id:'hpush_'+id+'_'+G.year,raw:true,cat:'สาธารณสุข',yr:'นโยบายที่นายกฯ อยากผลักดันหลังลาป่วย',title:`ผลักดันสิทธิ์ใหม่: ${R.n}`,d:'ประสบการณ์ตอนนายกฯ ป่วยทำให้เห็นช่องว่างของระบบ ถ้าผ่านจะเป็นสิทธิ์ของคนไทยทุกคนตลอดไป',c:[
   {t:`เสนอร่างกฎหมายให้สิทธิ์นี้ทั่วประเทศ (ใช้งบทุกปีถ้าผ่าน)`,k:'populist',pc:6,legis:true,fx:{cash:-4,pop:4,img:2},devB:{moph:4},hRight:id,h:`สภาลงมติร่างสิทธิ์${R.n}`,r:'ถ้าผ่านครบทุกขั้น คนไทยได้สิทธิ์นี้ถาวร งบสาธารณสุขเพิ่มขึ้นทุกปี'},
   {t:'นำร่องก่อนใน 10 จังหวัด (ยังไม่เป็นสิทธิ์ทั่วประเทศ)',k:'tech',pc:3,fx:{cash:-1,pop:1},devB:{moph:1},h:`นำร่องสิทธิ์${R.n}`,r:'ได้ข้อมูลก่อนขยายผล · ยังไม่นับเป็นสิทธิ์ของคนไทยทุกคน'},
   {t:'เก็บไว้ก่อน งบไม่พอ',k:'nation',pc:0,fx:{},h:'ชะลอสิทธิ์ใหม่',r:'ประชาชนผิดหวัง'}]}; }
function hdCut(){ return Math.min(1.5,(G.hdN||0)*.12); } /* b127: วาระน้อยลง 10/12 → ผลต่อครั้ง ×1.2 */

/* ===================== ชุด 22: ความสัมพันธ์ 3 ฝ่าย · ปฏิรูปใหญ่ · เจ้าภาพสมัย 2 · ตอนจบซึ้งๆ ===================== */
/* ---- แผงความสัมพันธ์ของนายกฯ ---- */
/* ---- b257 · กลุ่มอำนาจมีผลอะไรกับท่านตอนนี้ ----
   อ่านจากสูตรเดิมที่ใช้ตัดสินจริงทุกตัว (รัฐประหาร buildTurn · ลาพักร้อน coupF · ปฏิรูปสถาบัน royBonus/royNeedCut · ส.ว. senFactor · รัฐล้มเหลว failMitig) ไม่เพิ่มหรือเปลี่ยนผลใดๆ
   now = ชิปผลที่เกิดอยู่ · next = ถ้าถึงระดับถัดไปจะได้อะไร · how = อะไรทำให้ขยับ */
function coupP(mg){ const s=G.s; if(G.milReform) return 0; const b=(s.mil<28||(s.stab<25&&s.mil<50)||(G.pty.mil.h>85&&s.mil<45))?.75:(G.milRoy>=70?.4:0); return Math.min(.9,b+(G.coupHeat||0))*(1-Math.max(0,((mg===undefined?(G.milGov??40):mg)-50)/100))*(1-.6*(G.antiCoup||0))*(G.loyal>=G.year+1?.5:1); }
function powChip(t,g){ return `<span class="kx${g===undefined?'':g?' good':' bad'}">${t}</span>`; }
function powFx(){ const mg=Math.round(G.milGov??40), rv=royV(), mr=Math.round(G.milRoy??50), pc=v=>Math.round(v*100), P=coupP(), P0=coupP(50), out={}; const sg=v=>(v>0?'+':'−')+Math.abs(v);
  { const now=[]; if(G.milReform) now.push(powChip('✅ ปฏิรูปกองทัพแล้ว ไม่มีรัฐประหาร',1)); else { now.push(mg>50?powChip(`🛡️ โอกาสรัฐประหารลดลง ${mg-50}%`,1):powChip('🛡️ ยังไม่ช่วยลดโอกาสรัฐประหาร',0)); if(P>.005) now.push(powChip(`🪖 โอกาสรัฐประหารปีหน้า ~${pc(P)}%${P0-P>.005?` (จาก ${pc(P0)}%)`:''}`,0)); const v=pc((mg-40)/60); if(v) now.push(powChip(`🏖️ เสี่ยงตอนลาพักร้อน ${sg(-v)}%`,v>0)); if(mg>=60) now.push(powChip('🔓 เสนอปฏิรูปกองทัพได้',1),powChip('🏚️ เสี่ยงรัฐล้มเหลวลดลง',1)); if(G.sen&&G.sen.type==='junta'){ const s=pc((mg-40)/120); if(s) now.push(powChip(`🏛️ ส.ว. สนับสนุน ${sg(s)}%`,s>0)); } if(mr>=70) now.push(powChip('⚠️ กองทัพใกล้ชิดสถาบันเกินไป เสี่ยงรัฐประหาร',0)); }
    out.army={i:'🪖',n:'กองทัพ',v:mg,now,next:G.milReform?'':mg<51?'ถึง 51 เริ่มลดโอกาสรัฐประหาร · ถึง 60 เสนอปฏิรูปกองทัพได้':mg<60?`อีก ${60-mg} ถึง 60: เสนอปฏิรูปกองทัพได้ และลดเสี่ยงรัฐล้มเหลว`:'ยิ่งสูงยิ่งลดโอกาสรัฐประหาร',how:'ค่อยๆ กลับไปที่ 40 ถ้าไม่ดูแลต่อเนื่อง'}; }
  { const now=[], b=pc(royBonus()), c=royNeedCut(), v=pc((rv-40)/80); if(b) now.push(powChip(`📜 ร่างปฏิรูปสถาบันผ่าน${b>0?'ง่ายขึ้น':'ยากขึ้น'} ${sg(b)}%`,b>0)); if(c) now.push(powChip(`🪖 เกณฑ์ความพร้อมกองทัพลด ${c}`,1)); if(v&&!G.milReform) now.push(powChip(`🏖️ เสี่ยงรัฐประหารตอนลาพักร้อน ${sg(-v)}%`,v>0)); if(rv>=60) now.push(powChip('🔓 กราบบังคมทูลเชิญเสด็จฯ เปิดงานระดับโลกได้',1),powChip('🏚️ เสี่ยงรัฐล้มเหลวลดลง',1)); if(!now.length) now.push(powChip('ยังไม่มีผลเพิ่มหรือลด')); 
    out.royal={i:'👑',n:'ราชสำนัก',v:rv,now,next:rv<41?'เกิน 40 ร่างปฏิรูปสถาบันเริ่มผ่านง่ายขึ้น · ถึง 60 เชิญเสด็จฯ เปิดงานระดับโลกได้':rv<60?`อีก ${60-rv} ถึง 60: เชิญเสด็จฯ เปิดงานระดับโลกได้ และลดเสี่ยงรัฐล้มเหลว`:'ยิ่งสูงร่างปฏิรูปสถาบันยิ่งผ่านง่าย',how:'เพิ่มจากเข้าเฝ้าฯ ราชพิธีในเทศกาล และภารกิจตามเสด็จ'}; }
  if(G.sen&&G.sen.type!=='none'){ const s=Math.round(senS()*100), g=pc(senFactor()), ch=pc(senFactor('charter')), t=G.sen.type; out.senate={i:'🏛️',n:'วุฒิสภา',v:s,now:[powChip(`📄 กฎหมายทั่วไปผ่าน ส.ว. ~${g}%`,g>=90),powChip(`📜 แก้รัฐธรรมนูญและปฏิรูปผ่าน ส.ว. ~${ch}%`,ch>=60?true:ch<45?false:undefined)],next:t==='junta'?'ชุดนี้ฟังกองทัพ: กองทัพใกล้ชิดรัฐบาลขึ้น 12 ส.ว. สนับสนุนขึ้น 10%':t==='elected'?'ชุดนี้ฟังประชาชน: ความนิยมขึ้น 15 ส.ว. สนับสนุนขึ้น 10% · นิติธรรมสูงและคอร์รัปชันต่ำช่วยเพิ่ม':'ชุดนี้ฟังมุ้งบ้านใหญ่: มุ้งบ้านใหญ่พอใจขึ้น 20 ส.ว. สนับสนุนขึ้น 10%',how:''}; }
  return out; }
/* บอกว่าการกระทำนี้เปลี่ยนอะไรจริง เทียบก่อนกับหลัง */
function powDiff(a,b){ const L=[]; for(const k in b){ if(!a[k]) continue; const x=Math.round(a[k].v), y=Math.round(b[k].v), T=o=>o.now.map(h=>h.replace(/<[^>]*>/g,'')); if(x===y&&T(a[k]).join()===T(b[k]).join()) continue; const nw=T(b[k]).filter(t=>!T(a[k]).includes(t)); L.push(`${b[k].i} ${b[k].n} ${x} → ${y}${nw.length?': '+nw.join(', '):''}`); } return L; }
function relAct(k){ const y=G.year, A={press:{pc:2,f:()=>prelAdd(6),t:'📰 พบปะนักข่าวแบบไม่เป็นทางการ ความใกล้ชิดสื่อ +6'},army:{pc:2,f:()=>{ G.milGov=Math.min(100,(G.milGov??40)+5); },t:'🪖 ร่วมงานวันกองทัพไทยและเยี่ยมค่ายทหารชายแดน กองทัพใกล้ชิดรัฐบาล +5'},royal:{pc:2,f:()=>{ G.royNear=Math.min(100,(G.royNear??40)+4); },t:'👑 เข้าเฝ้าฯ ถวายรายงานความคืบหน้าโครงการพัฒนาตามแนวพระราชดำริ ความใกล้ชิดราชสำนัก +4'}}[k];
  G.relActY=G.relActY||{}; if(G.relActY[k]===y) return; if(G.pc<A.pc){ G.flash=whyPC(A.pc); return; } const f0=powFx(); G.pc-=A.pc; A.f(); G.relActY[k]=y; const D=powDiff(f0,powFx()); G.flash=A.t+(D.length?' · '+D.join(' · '):''); }

/* ---- ปฏิรูปใหญ่ 4 เรื่อง + บารมีจากเจ้าภาพสมัย 2 ---- */
function prestigeB(){ return G.prestige?.2:0; }
function royReformed(){ return (G.rref||[]).length>=2; }
function charterOk(){ return !!G.charterDone; }
/* b212 · Batch01-T6: ปฏิรูปใหญ่ทั้ง 4 เรื่องใช้ขั้นตอนเดียวกัน
   เสนอ (ปุ่ม) → ตรวจสิทธิ์ตอนเสนอ (refCheck) → แทรกเป็นวาระสภาในแฟ้มปีนี้ (refEvent) → ลงมติในวาระ (ใช้ทุน + สุ่มผ่านด้วยฟังก์ชันเดิม doBigRef/doSenRef/doRRef) → ผลตามมติ
   แต่ละเรื่องยังมีเงื่อนไขและผลเฉพาะของตัวเองเหมือนเดิม */
function refMeta(t,id){ if(t==='big'){ return id==='mil'?{n:'ปฏิรูปกองทัพ',i:'🪖',pc:Math.round(20*seatMult())}:{n:'แก้รัฐธรรมนูญทั้งฉบับ',i:'📜',pc:Math.round(20*seatMult())}; }
  if(t==='sen'){ const A=SENREF.find(x=>x.id===id); return A&&{n:A.n,i:'🏛️',pc:Math.round(A.pc*seatMult())}; }
  if(t==='roy'){ const X=RREF.find(x=>x.id===id); return X&&{n:X.n,i:'👑',pc:Math.round(X.pc*seatMult())}; } return null; }
function refDone(t,id){ if(t==='big') return id==='mil'?!!G.milReform:!!G.charterDone; if(t==='sen') return !!(G.sen&&G.sen.reform); if(t==='roy') return (G.rref||[]).includes(id); return true; }
function refCheck(t,id){ const M=refMeta(t,id); if(!M) return 'ไม่พบเรื่องปฏิรูปนี้'; if(refDone(t,id)) return `${M.n} ทำไปแล้ว`;
  if(t==='big'&&id==='mil'){ if(G.noMilReform) return '🔒 ท่านลงนามกับกองทัพไว้แล้วว่าจะไม่ปฏิรูป'; if((G.milGov??40)<60&&!G.prestige) return 'กองทัพต้องใกล้ชิดรัฐบาล 60 ขึ้นไป หรือมีบารมีจากเจ้าภาพ'; }
  if(t==='sen'&&G.sen&&G.sen.type==='none') return 'ไม่มีวุฒิสภาแล้ว';
  if((G.turnEvents||[]).some((e,i)=>e.refOf&&e.refOf.t===t&&(t==='sen'||e.refOf.id===id)&&!e._done&&i>=evIndex)) return `ร่าง${M.n}อยู่ในแฟ้มวาระปีนี้แล้ว`;
  return ''; }
function refEvent(t,id){ const M=refMeta(t,id); return {id:`ref_${t}_${id}_${G.year}`,raw:true,refOf:{t,id},billName:`ร่าง${M.n}`,cat:'สภา · ปฏิรูปใหญ่',yr:`วาระแทรกปีที่ ${G.year} · รัฐบาลเสนอ`,title:`${M.i} สภาพิจารณาร่าง${M.n}`,
  d:`ร่างแก้รัฐธรรมนูญ/กฎหมายระดับโครงสร้าง ต้องผ่านสภาผู้แทนราษฎรและวุฒิสภา ถ้าไม่ผ่าน ทุนการเมืองที่ใช้สูญเปล่าและเสถียรภาพลดลง`,c:[
  {t:`ผลักดันร่าง${M.n}ในการลงมติ`,k:'law',pc:M.pc,refGo:1,fx:{},h:`สภาลงมติร่าง${M.n}`,r:''},
  {t:'ถอนร่างไปปรับปรุงก่อน',k:'nation',pc:0,fx:{},h:`รัฐบาลถอนร่าง${M.n}`,r:'ยังไม่เสียทุน เสนอใหม่ได้ภายหลัง'}]}; }
function refSubmit(t,id){ const why=refCheck(t,id), M=refMeta(t,id); if(why){ G.flash='ℹ️ '+why; return false; } { const f=agFullWhy(); if(f){ G.flash=f; return false; } }
  const E=G.turnEvents||(G.turnEvents=[]); let at=E.findIndex((e,i)=>i>=evIndex&&(e.campaign||/การเลือกตั้ง/.test(e.cat||''))); if(at<0) at=E.length; E.splice(at,0,refEvent(t,id));
  G.flash=`📥 แทรกวาระ "ร่าง${M.n}" เข้าแฟ้มปีนี้แล้ว · ลงมติและใช้ทุน 🎖️${M.pc} ตอนพิจารณาในวาระ`; return true; }
/* ลงมติในวาระ: ใช้ฟังก์ชันเดิมของแต่ละเรื่อง แล้วแปลงเป็นผลวาระ (สถานะจริงใน res.leg) */
function refChoose(ev,ch){ const {t,id}=ev.refOf, before={...G.s}, pcBefore=G.pc, gBefore={...G.grp}, rBefore={...G.rp}, f0=G.flash; G.flash=null;
  const was=refDone(t,id); if(t==='big') doBigRef(id); else if(t==='sen') doSenRef(id); else doRRef(id);
  const now=refDone(t,id), spent=G.pc<pcBefore, msg=G.flash||''; G.flash=f0;
  const leg=now&&!was?'pass':spent?'fail':null, N=refMeta(t,id).n; ev._done=1; try{ checkCollapse(); }catch(e){}
  return {ok:leg==='pass'||was, h:was?`${N} สำเร็จไปแล้ว ไม่ต้องลงมติ`:leg==='pass'?`ร่าง${N}ผ่านแล้ว!`:leg==='fail'?'สภาตีตกร่าง!':`ยังลงมติร่าง${N}ไม่ได้`, r:was?'ผลของเรื่องนี้มีอยู่แล้ว ไม่ใช้ทุนเพิ่ม':msg.replace(/^[^\u0E00-\u0E7FA-Za-z"(]+/,'')+(leg?'':' · ร่างยังไม่ถูกลงมติ เสนอใหม่ได้เมื่อพร้อม'), leg, before, after:{...G.s}, over:0, cost:pcBefore-G.pc, pcBefore, gBefore, gAfter:{...G.grp}, rBefore, rAfter:{...G.rp}}; }
function doBigRef(k){ const pc=Math.round(20*seatMult()); if(G.pc<pc){ G.flash=whyPC(pc); return; } if(k==='mil'&&(G.milGov??40)<60&&!G.prestige){ G.flash='กองทัพยังไม่พร้อม (ต้อง 60+)'; return; }
  G.pc-=pc; const p=Math.min(.95,passChance('charter')+prestigeB()); if(Math.random()>p){ G.s.stab=clamp(G.s.stab-3); stressAdd(4); G.flash=`🏛️ ร่าง${k==='mil'?'ปฏิรูปกองทัพ':'รัฐธรรมนูญใหม่'}ไม่ผ่าน (โอกาส ${Math.round(p*100)}%)`; return; }
  if(k==='mil'){ G.milReform=G.year; G.coupHeat=0; G.milRoy=Math.max(0,(G.milRoy??50)-15); partyReact({pty:{mil:{h:10}}}); G.s.law=clamp(G.s.law+3); promiseTrigger('milreform'); fulfillPromise('milreform',true); ach('ปฏิรูปกองทัพสำเร็จ'); G.flash='🎖️ ปฏิรูปกองทัพสำเร็จ! ไม่มีรัฐประหารและสงครามกับเพื่อนบ้านอีกต่อไป'; }
  else { G.charterDone=G.year; G.s.law=clamp(G.s.law+4); G.s.intl=clamp(G.s.intl+2); promiseTrigger('charter'); fulfillPromise('charter',true); ach('แก้รัฐธรรมนูญทั้งฉบับสำเร็จ'); G.flash='📜 รัฐธรรมนูญฉบับใหม่ผ่านแล้ว! ทุกค่าจะดีขึ้นอัตโนมัติทุกปี'; } }
function runReforms(){ const s=G.s, out=[];
  if(G.milReform){ G.coupHeat=0; }
  if(royReformed()){ s.cor=clamp(s.cor-2); ['eco','pop','stab'].forEach(k=>s[k]=clamp(s[k]+1)); if(G.year%2) s.intl=clamp(s.intl+1); G.hdN=(G.hdN||0)+.3; out.push('👑 สถาบันศักดิ์สิทธิ์และทรงพระเกียรติสูงสุด บ้านเมืองร่มเย็น'); }
  if(charterOk()){ ['eco','pop','stab','law','intl','img','mil'].forEach(k=>{ s[k]=clamp(s[k]+Math.max(1,(100-s[k])*.03)); }); s.cor=clamp(Math.min(s.cor-1,s.cor*.97)); out.push('📜 รัฐธรรมนูญใหม่ทำให้ทุกค่าดีขึ้นอัตโนมัติ ×1.03'); }
  return out; }
function reformCut(){ return (royReformed()?.8:0)+(charterOk()?.4:0); }
function hostSuggest(){ const map={lib:'asean',sec:'asean',prag:'expo',tec:'expo',con:'olympic',pop:'worldcup'}; const id=map[G.ideo]||'expo'; return MD[id]?id:null; }

/* ===================== ชุด 23: อาชญากรรม · เด็กก่อเหตุ · สิ่งแวดล้อม · ดุลกลุ่ม · ราชทัณฑ์ ===================== */
function crimeV(){ if(G.crime===undefined) G.crime=45; return Math.round(G.crime); }
function crimeAdd(d){ G.crime=Math.max(0,Math.min(100,crimeV()+d)); }
function crimeParts(){ const s=G.s, L=[];
  L.push(['💸 เศรษฐกิจและความยากจน',Math.round((50-s.eco)/4)]);
  L.push(['💰 คอร์รัปชันในตำรวจและรัฐ',Math.round((s.cor-40)/5)]);
  L.push(['🎓 การพัฒนามนุษย์',-Math.min(14,Math.round((G.hdN||0)*2))]);
  L.push(['⚖️ กฎหมายเข้มงวด',-Math.min(10,(G.harshN||0)*2)]);
  L.push(['🏢 ลงทุนราชทัณฑ์',-(G.prisonLv||0)*4]);
  if(G.noPardonN) L.push(['🙏 ไม่มีการปล่อยตัวนักโทษจำนวนมากเป็นกรณีพิเศษ',-Math.min(10,G.noPardonN)]);
  return L.filter(x=>x[1]); }
function crimeTarget(){ return Math.max(5,Math.min(95,52+crimeParts().reduce((a,x)=>a+x[1],0))); }
function runCrime(){ const out=[]; crimeV();
  if(typeof royReformed==='function'&&royReformed()){ G.noPardonN=(G.noPardonN||0)+1; }
  G.crime+= (crimeTarget()-G.crime)*.3; G.crime=Math.max(0,Math.min(100,G.crime)); const c=crimeV();
  if(c>=65){ G.s.stab=clamp(G.s.stab-2); G.s.img=clamp(G.s.img-1); G.s.pop=clamp(G.s.pop-1); out.push(`🚔 อาชญากรรมสูง (${c}) คนไม่กล้าออกจากบ้าน ความมั่นคงและภาพลักษณ์ลดลง`); }
  else if(c<=25){ G.s.img=clamp(G.s.img+1); G.s.pop=clamp(G.s.pop+1); out.push(`🚔 อาชญากรรมต่ำ (${c}) นักท่องเที่ยวและประชาชนรู้สึกปลอดภัย`); }
  if(G.noPardonN&&G.noPardonN<=1) out.push('🙏 ไม่มีการปล่อยตัวนักโทษจำนวนมากเป็นกรณีพิเศษอีก อาชญากรรมลดลงทุกปี');
  return out; }
function crimeChoices(E){ const prison=E.id==='cr_prison';
  return [{t:prison?'ลงทุนกับราชทัณฑ์: เรือนจำใหม่ ฝึกอาชีพ ติดตามหลังพ้นโทษ':'ออกกฎหมายโทษหนัก กวาดล้างเด็ดขาด',k:prison?'tech':'force',pc:prison?6:7,legis:!prison,fx:prison?{cash:-4,law:2}:{law:2,stab:2,intl:-1},grp:prison?{indep:-2}:{youth:4,indep:3},crimeD:prison?-4:-8,harsh:!prison,prisonUp:prison,h:prison?'รัฐบาลทุ่มงบปฏิรูปราชทัณฑ์':'รัฐบาลประกาศกวาดล้าง โทษหนักขึ้นเท่าตัว',r:prison?'นักโทษได้ฝึกอาชีพ คดีทำผิดซ้ำลดลงทุกปี':'อาชญากรรมลดฮวบ แต่นักสิทธิฯ ห่วงการใช้อำนาจเกินเหตุ'},
   {t:'แก้ที่ต้นเหตุ: การศึกษา ฝึกอาชีพ บำบัดผู้ติดยา',k:'tech',pc:6,fx:{cash:-4,pop:2},devB:{moe:3,mso:3},crimeD:-4,h:'รัฐบาลเลือกแก้อาชญากรรมที่ต้นเหตุ',r:'ผลช้าแต่ยั่งยืน คนที่เคยเสี่ยงได้โอกาสใหม่'},
   {t:'ปฏิรูปตำรวจ เพิ่มสายตรวจ ใช้กล้องและข้อมูล',k:'law',pc:5,fx:{cash:-3,law:2,cor:-2},crimeD:-5,h:'ปฏิรูปตำรวจรับมืออาชญากรรม',r:'ตำรวจทำงานเร็วขึ้น ประชาชนเชื่อมั่นขึ้น'},
   {t:'ปล่อยให้เป็นหน้าที่ตำรวจตามปกติ',k:'grey',pc:0,fx:{stab:-2,pop:-2},crimeD:4,h:'รัฐบาลเงียบ ปล่อยตำรวจรับมือเอง',r:'อาชญากรรมลามต่อ ประชาชนผิดหวัง'}]; }
function crimeEvent(){ const L=CRIMEEV.filter(e=>!(G.crDone||[]).includes(e.id)); if(!L.length) G.crDone=[]; const E=pick(L.length?L:CRIMEEV); (G.crDone=G.crDone||[]).push(E.id);
  return {id:E.id+'_'+G.year,raw:true,cat:'อาชญากรรม 🚔',yr:`ระดับอาชญากรรม ${crimeV()}/100`,title:E.title,d:E.d,c:crimeChoices(E)}; }
function juvEvent(){ G.juvDone=true;
  return {id:'cr_juv_'+G.year,raw:true,cat:'อาชญากรรม 🚔 · เด็กและเยาวชน',yr:'ประเด็นร้อนทั้งประเทศ',title:'เด็กอายุ 14 ก่อเหตุสะเทือนขวัญ จะแก้กฎหมายลงโทษเด็กเท่าผู้ใหญ่มั้ย?',
   d:'กระแสสังคมเรียกร้องให้ลงโทษเด็กเท่าผู้ใหญ่ ขณะที่นักจิตวิทยาและยูนิเซฟเตือนว่าสมองเด็กยังพัฒนาไม่เต็มที่ และการขังเด็กรวมกับผู้ใหญ่ทำให้กลายเป็นอาชญากรถาวร',
   c:[{t:'แก้กฎหมาย ลงโทษเด็กเท่าผู้ใหญ่ในคดีร้ายแรง',k:'force',pc:7,legis:true,fx:{pop:4,stab:2,intl:-4},grp:{youth:6,indep:3},crimeD:-3,harsh:true,h:'สภาผ่านกฎหมายลงโทษเด็กเท่าผู้ใหญ่ในคดีร้ายแรง',r:'กระแสสังคมพอใจ แต่ UN และนักวิชาการวิจารณ์หนัก'},
     {t:'ลดอายุรับผิดทางอาญา แต่ส่งศูนย์ฟื้นฟูแยกจากผู้ใหญ่',k:'law',pc:6,legis:true,fx:{law:2,pop:2},grp:{youth:2},crimeD:-3,h:'ปรับกฎหมายเยาวชน: รับผิดเร็วขึ้น แต่เน้นฟื้นฟู',r:'สายกลางที่หลายฝ่ายพอรับได้'},
     {t:'ไม่แก้ เน้นป้องกัน: ครอบครัว โรงเรียน นักจิตวิทยาประจำชุมชน',k:'tech',pc:5,fx:{cash:-3,intl:2,pop:-2},devB:{moe:3,mso:2},grp:{youth:-3},crimeD:-2,h:'รัฐบาลยืนยันไม่ลงโทษเด็กเท่าผู้ใหญ่ ทุ่มงบป้องกัน',r:'นักวิชาการชื่นชม แต่ญาติผู้เสียหายผิดหวัง'}]}; }
function prisonInvest(){ const pc=4; if((G.prisonY||0)===G.year){ G.flash='ลงทุนราชทัณฑ์ไปแล้วปีนี้'; return; } if((G.prisonLv||0)>=3){ G.flash='ราชทัณฑ์ทันสมัยเต็มระดับแล้ว'; return; } if(G.pc<pc){ G.flash=whyPC(pc); return; }
  G.pc-=pc; G.s.cash=clamp(G.s.cash-4); G.prisonLv=(G.prisonLv||0)+1; G.prisonY=G.year; G.flash=`🏢 ปฏิรูปราชทัณฑ์ระดับ ${G.prisonLv}/3: ฝึกอาชีพ แยกนักโทษคดีเล็ก ติดตามหลังพ้นโทษ อาชญากรรมจะลดลงทุกปี`; }

/* ---- สิ่งแวดล้อม ---- */
function envV(){ if(G.envDmg===undefined) G.envDmg=30; return Math.round(G.envDmg); }
function envAdd(d){ G.envDmg=Math.max(0,Math.min(100,envV()+d)); }
function runEnv(){ const out=[]; envV(); let d=-.5+(G.s.eco>=60?.8:0);
  if(G.pDone.seaport) d+=5; else if(G.projects.some(p=>p.id==='seaport')) d+=2.5;
  ['airport','expressway'].forEach(id=>{ if(G.pDone[id]) d+=.7; });
  d+=(G.megaT?1:0); envAdd(d); const e=envV();
  if(e>=60){ G.s.pop=clamp(G.s.pop-1); G.s.img=clamp(G.s.img-1); G.grp.env=clamp((G.grp.env||0)+3); out.push(`🌫️ มลพิษสูง (${e}) ชาวบ้านป่วย ท่องเที่ยวซบ เครือข่ายสิ่งแวดล้อมโกรธขึ้น`); }
  return out; }
function envEvent(){ const L=ENVEV.filter(e=>!(G.enDone||[]).includes(e.id)); const E=pick(L.length?L:ENVEV); (G.enDone=G.enDone||[]).push(E.id);
  return {id:E.id+'_'+G.year,raw:true,cat:'สิ่งแวดล้อม 🌿',yr:`ความเสียหายสิ่งแวดล้อม ${envV()}/100 · ผลจากการเร่งอุตสาหกรรมและเมกะโปรเจกต์`,title:E.title,d:E.d,
   c:[{t:'ระงับโครงการชั่วคราว ตรวจสอบเข้มทั้งนิคม',k:'law',pc:6,fx:{eco:-4,pop:3,law:2},grp:{env:-10,biz:6},envD:-10,h:'รัฐบาลสั่งระงับโครงการ ตรวจสอบมลพิษ',r:'นักลงทุนชะงัก แต่ชาวบ้านได้หายใจ'},
     {t:'เยียวยาเต็มที่ ออกกฎหมายผู้ก่อมลพิษต้องจ่าย',k:'tech',pc:5,legis:true,fx:{cash:-4,pop:2,intl:1},grp:{env:-6,biz:3},envD:-6,h:'พ.ร.บ.ผู้ก่อมลพิษต้องจ่าย',r:'โรงงานต้องลงทุนระบบบำบัด ชาวบ้านได้เงินเยียวยา'},
     {t:'เศรษฐกิจต้องมาก่อน ปล่อยให้เดินหน้าต่อ',k:'grey',pc:0,fx:{eco:2,pop:-4,img:-3},grp:{env:10,farm:4,biz:-4},envD:4,h:'รัฐบาลยืนยันเดินหน้าอุตสาหกรรม',r:'เศรษฐกิจไม่สะดุด แต่ความโกรธของชาวบ้านสะสม'}]}; }

/* ---- ดุลความพอใจของกลุ่ม ---- */
function grpSpread(){ const v=GROUPS.map(g=>G.grp[g.id]||0); const mx=Math.max(...v), mn=Math.min(...v); const hi=GROUPS.find(g=>(G.grp[g.id]||0)===mx), lo=GROUPS.find(g=>(G.grp[g.id]||0)===mn); return {sp:Math.round(mx-mn),avg:Math.round(v.reduce((a,b)=>a+b,0)/v.length),hot:hi,fav:lo}; }
function runBalance(){ const B=grpSpread(), out=[];
  if(B.sp>=45){ G.s.stab=clamp(G.s.stab-1); out.push(`⚖️ รัฐบาลเอียงข้างชัดเจน ${B.hot.icon}${B.hot.name}รู้สึกถูกทอดทิ้ง ส่วน ${B.fav.icon} ${B.fav.name}ได้ประโยชน์ฝ่ายเดียว ความมั่นคง −1`); }
  else if(B.sp<=25&&B.avg<=45){ G.s.pop=clamp(G.s.pop+1); G.s.stab=clamp(G.s.stab+1); G.pc+=2; out.push('⚖️ ทุกกลุ่มพอใจใกล้เคียงกัน รัฐบาลกลมกล่อม ❤️+1 🏛️+1 🎖️+2'); }
  return out; }
function balEvent(){ const B=grpSpread(), h=B.hot, f=B.fav;
  return {id:'bal_'+G.year,raw:true,cat:'ดุลอำนาจกลุ่มผลประโยชน์ ⚖️',yr:`ความพอใจต่างกัน ${B.sp} แต้ม`,title:`${h.icon} ${h.name}ประกาศว่ารัฐบาลนี้ไม่เคยฟังพวกเขา`,
   d:`ตลอดที่ผ่านมารัฐบาลตัดสินใจเอื้อ${f.name}มาตลอด ขณะที่${h.name}ไม่พอใจหนักขึ้นเรื่อยๆ เลขาฯ เตือนว่าการถ่วงดุลให้กลมกล่อมคือสิ่งที่ทำให้รัฐบาลอยู่ยาว`,
   c:[{t:`เชิญแกนนำ${h.name}มาทำเนียบ รับข้อเสนอบางส่วน`,k:'law',pc:4,fx:{stab:2},grp:{[h.id]:-14,[f.id]:5},h:`นายกฯ จับมือแกนนำ${h.name}`,r:`ฝ่ายที่เคยได้ประโยชน์บ่นนิดหน่อย แต่ดุลดีขึ้นชัดเจน`},
     {t:`จัดงบพิเศษให้${h.name}`,k:'populist',pc:2,fx:{cash:-4},grp:{[h.id]:-10},h:`รัฐบาลอัดงบช่วย${h.name}`,r:'ซื้อใจได้ระยะหนึ่ง'},
     {t:`ยืนยันแนวทางเดิม ${f.name}คือฐานเสียงหลัก`,k:'grey',pc:0,fx:{stab:-3},grp:{[h.id]:8,[f.id]:-4},h:`${h.name}ยกระดับการเคลื่อนไหว`,r:'ฐานเสียงหลักพอใจ แต่สังคมแตกขั้วมากขึ้น'}]}; }
function bdGrudge(id,isFac){ const g=(G.grudge||{})[id]; if(g) return `ยังไม่พอใจเรื่อง "${g.ev}" ปีที่ ${g.y} ที่ท่านเลือก "${g.t}"`;
  return isFac?'รู้สึกว่ารัฐบาลไม่ให้ความสำคัญกับมุ้งตัวเองเท่าที่ควร':(grpSat(id)>=50?`อ้างว่าติดภารกิจ แต่จริงๆ รู้สึกว่ารัฐบาลให้ความสำคัญกับกลุ่มอื่นมากกว่า (ความพอใจ ${grpSat(id)})`:`มองว่ารัฐบาลไม่เคยฟังข้อเรียกร้องของพวกเขา (ความพอใจ ${grpSat(id)})`); }
function bdStart(next){ BD={step:'style',style:null,inv:[],next,rows:[],qi:0,res:null}; G.bdayDone=G.year; renderBday(); }
function bdRSVP(){ const S=BDSTYLE[BD.style], L=[];
  BD.inv.forEach(id=>{ const g=GR[id], p=Math.max(.05,Math.min(.95,(grpSat(id)-20)/60+S.acc)); const ok=Math.random()<p; L.push({id,i:g.icon,n:g.name,ok,why:ok?'':bdGrudge(id),deal:true}); });
  FACS.forEach(f=>{ const sat=G.fac[f.id]??50, p=Math.max(.05,Math.min(.97,(sat-25)/45+S.acc)); const ok=Math.random()<p; L.push({id:f.id,i:f.i,n:f.n,fac:true,ok,why:ok?'':bdGrudge(f.id,true),deal:true}); });
  BD.rsvp=L;
  const H=[]; const mg=G.milGov??40;
  if(royV()>=60) H.push({i:'👑',n:'องคมนตรี ในฐานะผู้แทนพระองค์',bless:'องคมนตรีเชิญกระเช้าดอกไม้พระราชทานมามอบ พร้อมถ่ายทอดคำอวยพรให้ท่านมีสุขภาพแข็งแรงและทำงานเพื่อบ้านเมืองต่อไป',fx:()=>{ G.royNear=Math.min(100,(G.royNear??40)+2); }});
  [['🪖','ผู้บัญชาการทหารบก',55],['⚓','ผู้บัญชาการทหารเรือ',50],['✈️','ผู้บัญชาการทหารอากาศ',45]].forEach(([i,n,th])=>{ if(mg>=th) H.push({i,n,bless:`${n}มาพร้อมแจกันดอกไม้ "ขอให้ท่านนายกฯ แข็งแรง กองทัพพร้อมสนับสนุนรัฐบาลครับ"`,fx:()=>{ G.milGov=Math.min(100,mg+1); }}); else BD.absH=(BD.absH||[]).concat([[i,n,`กองทัพใกล้ชิดรัฐบาลแค่ ${Math.round(mg)} (ต้อง ${th}+)`]]); });
  if(G.s.law>=45&&G.s.cor<=55) H.push({i:'👮',n:'ผู้บัญชาการตำรวจแห่งชาติ',bless:'"ตำรวจทั่วประเทศขออวยพรให้ท่านนายกฯ ปลอดภัยทุกที่ที่ไปครับ"',fx:()=>{}}); else BD.absH=(BD.absH||[]).concat([['👮','ผู้บัญชาการตำรวจแห่งชาติ',`ตำรวจจะมาเมื่อนิติธรรม 45+ และคอร์รัปชันไม่เกิน 55 (ตอนนี้นิติธรรม ${G.s.law} · คอร์รัปชัน ${G.s.cor})`]]);
  if(prelV()>=60) H.push({i:'📰',n:'นักข่าวสายทำเนียบ',bless:'นักข่าวทำเนียบรวมเงินซื้อเค้กมาร้องเพลงแฮปปี้เบิร์ธเดย์ให้ ภาพน่ารักไปทั่วโซเชียล',fx:()=>{ G.s.img=clamp(G.s.img+1); }});
  if(royV()<60) BD.absH=(BD.absH||[]).concat([['👑','ผู้แทนพระองค์','ความใกล้ชิดกับราชสำนักยังไม่ถึงระดับนี้']]);
  BD.honor=H; BD.queue=[...H.map(h=>({...h,honor:true})),...L.filter(x=>x.ok&&x.fac),...L.filter(x=>x.ok&&!x.fac)]; }
function bdApplyDeal(x,yes){ const D=BDDEAL[x.id]; let note='';
  if(yes){ for(const k in D.fx||{}) G.s[k]=clamp(G.s[k]+D.fx[k]); if(D.pc) G.pc=Math.max(0,G.pc-D.pc); if(D.envD&&typeof envAdd==='function') envAdd(D.envD); if(D.hd) G.hdN=(G.hdN||0)+D.hd;
    if(x.fac) G.fac[x.id]=Math.min(100,(G.fac[x.id]??50)+10); else G.grp[x.id]=clamp(G.grp[x.id]-10);
    for(const k in D.grp2||{}) G.grp[k]=clamp(G.grp[k]+D.grp2[k]); for(const k in D.fac||{}) if(k!==x.id) G.fac[k]=Math.max(0,Math.min(100,(G.fac[k]??50)+D.fac[k]));
    note=Object.entries(D.fx||{}).map(([k,v])=>`${STATS[k].i}${v>0?'+':''}${v}`).join(' ')+(D.pc?` 🎖️−${D.pc}`:'')+` · ${x.i} พอใจ +10`; }
  else { if(x.fac) G.fac[x.id]=Math.max(0,(G.fac[x.id]??50)-5); else G.grp[x.id]=clamp(G.grp[x.id]+4); note=`${x.i} ไม่พอใจ −${x.fac?5:4}`; }
  return {bless:yes?D.ok:D.no,yes,note}; }
function runProphecy(){ const P=G.prophecy; if(!P||P.y!==G.year-1) return []; const hit=Math.random()<.5; return [`🔮 คำทำนายของอาจารย์ฟ้าลิขิตเมื่อปีก่อน: "${cutQ(P.d,40)}..." ${hit?'คนในทำเนียบลือกันว่าแม่นจนขนลุก':'สุดท้ายก็ไม่เห็นเป็นอย่างที่ทาย'}`]; }

/* ===================== ชุด 25: เงินเก็บ · เยาวชน · เจ้าภาพ · หมวดหมู่ · กฐิน · วาระไม่ซ้ำข้ามเกม ===================== */
/* ---- จำวาระที่เคยเห็นข้ามเกม (สุ่มสิ่งที่ยังไม่เคยเห็นก่อน) ---- */
function seenKey(x){ return x&&typeof x==='object'&&!Array.isArray(x)?(x.id||x.title||null):null; }
function seenLoad(){ if(globalThis._seenM) return globalThis._seenM; let m={}; try{ m=JSON.parse(localStorage.getItem('pm_seen')||'{}')||{}; }catch(e){ m={}; } globalThis._seenM=m; globalThis._seenN=Object.values(m).reduce((a,b)=>Math.max(a,b),0); return m; }
function seenMark(ev){ if(!ev) return; const m=seenLoad(); const id=String(ev.id||'').replace(/_\d+$/,'').replace(/\d+$/,''); [id,ev.title].forEach(k=>{ if(k) m[k]=++globalThis._seenN; });
  const ks=Object.keys(m); if(ks.length>3000) ks.sort((a,b)=>m[a]-m[b]).slice(0,ks.length-2500).forEach(k=>delete m[k]);
  try{ localStorage.setItem('pm_seen',JSON.stringify(m)); }catch(e){} }
function seenPick(arr){ if(!arr||!arr.length) return undefined; const r=()=>arr[Math.floor(Math.random()*arr.length)];
  if(arr.length<3||!seenKey(arr[0])) return r(); const m=seenLoad(); const sc=arr.map(x=>{ const k=seenKey(x); return (k&&m[k])||((x&&x.title&&m[x.title])||0); });
  if(sc.every(v=>v===0)) return r(); const idx=arr.map((x,i)=>i).sort((a,b)=>sc[a]-sc[b]||Math.random()-.5); const half=idx.slice(0,Math.max(1,Math.ceil(idx.length/2))); return arr[half[Math.floor(Math.random()*half.length)]]; }
function seenSort(L){ const m=seenLoad(); const sc=x=>m[x.id]||m[x.title]||0; return L.map((x,i)=>[x,i]).sort((a,b)=>sc(a[0])-sc(b[0])||a[1]-b[1]).map(a=>a[0]); }
function vacCost(cid,dur){ return Math.round((VRATE[cid]||.1)*dur*10)/10; }
function runWallet(){ if(G.nosalT===nosalTerm()){ G.wallet=Math.round(((G.wallet??20)-PMSALY)*100)/100; return [`💼 งดรับเงินเดือนนายกฯ (${PMSAL.toLocaleString()} บาท × 12 เดือน) ใช้เงินเก็บส่วนตัวดำรงชีพแทน −${PMSALY} ล้าน · เหลือ ${wallet()} ล้าน`]; } return []; }

/* ---- เยาวชน: โฟกัสสมัยที่ 2 ---- */
function youthTurn(E){ const inT2=G.year>=5&&G.year<=8; if(inT2||(G.year>=2&&Math.random()<.18)){ const y=youthEvent(); if(y){ if(inT2) y.yr='สมัยที่ 2 · ปีแห่งเด็กและเยาวชน'; E.push(y); } } }

/* ---- เจ้าภาพระดับโลก: บอกตั้งแต่สมัยแรก ---- */
function hostWhen(M){ const end=G.year+M.stages.length-1; return {end,ok:end>=5&&end<=8}; }
function hostLine(M){ if(!HOSTM.includes(M.id)) return ''; const W=hostWhen(M);
  return `<div class="hsug">🏆 ถ้าเป็นเจ้าภาพสำเร็จในสมัยที่ 2 (ปีที่ 5–8): ความนิยม +12 ทุกกลุ่มและทุกพรรคเกรงใจ ปฏิรูปใหญ่ผ่านง่ายขึ้น +20%<br>⏳ ถ้าเสนอตัวปีนี้ จะรู้ผลราวปีที่ ${W.end} ${W.ok?'✅ ทันสมัยที่ 2 พอดี':G.year+M.stages.length-1<5?'⚠️ เร็วไป ได้ผลในสมัยแรก (ไม่ได้บารมีสมัย 2)':'⚠️ เลยสมัยที่ 2 ไปแล้ว'}</div>`; }

/* ---- กฐิน/ผ้าป่าล้างซวย หลังหมอดูทัก ---- */
function kathinEvent(){ G.kathinDone=G.year; const P=G.prophecy;
  return {id:'kathin_'+G.year,raw:true,cat:'เรื่องส่วนตัว · เลขาฯ แนะนำ',yr:'โอกาสพิเศษ',title:'🙏 เลขาฯ ชวนทำบุญใหญ่ "ล้างซวย"',
   d:sx(`ตั้งแต่อาจารย์ฟ้าลิขิตทักว่า "${P.d}" {me}ก็ไม่สบายใจแทนท่าน ช่วงนี้ใกล้ออกพรรษา ทำบุญใหญ่สักครั้งดีไหม{kq} เชื่อหรือไม่เชื่อ อย่างน้อยก็สบายใจ`),
   c:[{t:'ทอดกฐินที่วัดบ้านเกิด (เงินส่วนตัว 0.5 ล้าน)',k:'nation',pc:2,fx:{pop:1},walletC:.5,stressD:-8,h:'นายกฯ ทอดกฐินที่วัดบ้านเกิด',r:'ชาวบ้านมาร่วมงานคึกคัก ท่านสบายใจขึ้นมาก'},
     {t:'ทอดผ้าป่าสามัคคีสร้างห้องสมุดโรงเรียน (เงินส่วนตัว 0.3 ล้าน)',k:'tech',pc:2,fx:{img:1},devB:{moe:1},walletC:.3,stressD:-5,h:'นายกฯ ทอดผ้าป่าสร้างห้องสมุด',r:'ได้ทั้งบุญและห้องสมุดให้เด็กๆ'},
     {t:'ขอบใจเลขาฯ แต่งานเยอะ ไว้ก่อน',k:'law',pc:0,fx:{},stressD:2,h:'นายกฯ ยังไม่ว่างทำบุญ',r:'แต่คำทำนายยังวนอยู่ในหัว'}]}; }
function planOn(){ return G.plan&&G.plan.areas&&G.year>=13; }
function planMet(){ return (G.plan?.areas||[]).filter(a=>PLANA[a].v()>=PLAN_T).length; }
function planBars(compact){ return (G.plan.areas||[]).map(a=>{ const A=PLANA[a], v=Math.round(A.v()); return `<div class="balrow"><span>${A.i} ${compact?'':A.n}</span><div class="strbar rel"><i style="width:${v}%"></i></div><b class="${v>=PLAN_T?'okq':'noq'}">${v}${v>=PLAN_T?'✅':''}</b></div>`; }).join(''); }
function planEffect(a,mag){ const A=PLANA[a]; if(A.st==='cor') G.s.cor=clamp(G.s.cor-mag); else if(A.st) G.s[A.st]=clamp(G.s[A.st]+mag);
  else if(a==='hd') G.hdN=(G.hdN||0)+mag/5; else if(a==='env') envAdd(-mag); else if(a==='safe') crimeAdd(-mag); }
function planEvent(a){ const A=PLANA[a]; G.planUsed=G.planUsed||{}; const L=A.ev.filter(e=>!(G.planUsed[a]||[]).includes(e[0])); const E=pick(L.length?L:A.ev); (G.planUsed[a]=G.planUsed[a]||[]).push(E[0]);
  return {id:'plan_'+a+'_'+G.year+'_'+Math.floor(Math.random()*99),raw:true,planA:a,cat:`📘 แผนพัฒนาฯ · ${A.i} ${A.n}`,yr:'วาระตามแผนพัฒนาเศรษฐกิจและสังคมแห่งชาติ',title:E[0],d:E[1]+' · เรื่องนี้อยู่ใน 4 เป้าหมายที่ท่านวางไว้ในแผนพัฒนาฯ',
   c:[{t:'ลงทุนเต็มที่ตามแผน วางระบบให้เดินต่อได้แม้เปลี่ยนรัฐบาล',k:'tech',pc:6,fx:{cash:-4},planD:9,h:`เดินหน้าแผนพัฒนาฯ ด้าน${A.n}เต็มสูบ`,r:'วางรากฐานให้ประเทศเดินต่อได้เอง'},
     {t:'ทำแบบค่อยเป็นค่อยไป ไม่ให้กระทบงบด้านอื่น',k:'law',pc:3,fx:{cash:-1},planD:4,h:`ขยับแผนด้าน${A.n}ทีละก้าว`,r:'คืบหน้าแต่ช้า'},
     {t:'ทำโครงการระยะสั้นให้เห็นผลทันตาก่อนหมดวาระ',k:'populist',pc:2,fx:{pop:3,cash:-2},planD:1,h:`โครงการด่วนด้าน${A.n}`,r:'ได้ภาพข่าว แต่ไม่ยั่งยืน'}]}; }
function planHint(c){ const A=G.plan.areas, up=[], dn=[];
  if(c.planD) return ['ok',`📘 ช่วยแผนพัฒนาฯ โดยตรง +${c.planD}`];
  A.forEach(a=>{ const st=PLANA[a].st, fx=c.fx||{}; let v=0; if(st==='cor') v=-(fx.cor||0); else if(st) v=fx[st]||0; else if(a==='hd'&&c.devB) v=2; else if(a==='env') v=-(c.envD||0)-((c.grp&&c.grp.env)||0)/2; else if(a==='safe') v=-(c.crimeD||0);
   if(v>0) up.push(PLANA[a].i+'+'+Math.round(v)); if(v<0) dn.push(PLANA[a].i+Math.round(v)); });
  if(dn.length) return ['bad','⚠️ ขัดแผนพัฒนาฯ: '+dn.join(' ')+(up.length?' · แต่ช่วย '+up.join(' '):'')];
  if(up.length) return ['ok','📘 ช่วยแผนพัฒนาฯ: '+up.join(' ')]; return null; }
function planTurn(E){ if(!planOn()||G.year>16) return; const A=shuffle(G.plan.areas.slice()); const lagging=A.sort((a,b)=>PLANA[a].v()-PLANA[b].v()); [lagging[0],lagging[1]].forEach((a,i)=>E.splice(Math.min(1+i*2,E.length),0,planEvent(a))); if(Math.random()<.35) E.push(planEvent(lagging[2])); }
function planFinal(){ if(!G.plan||!G.plan.areas||G.planRes) return; const m=planMet(); G.planRes={m,legend:m>=3};
  if(m>=3){ G.s.pop=clamp(G.s.pop+18); G.s.img=clamp(G.s.img+5); ach('ลงจากตำแหน่งแบบตำนาน',true); } }
function myLegacy(){ const di=devIndex(), R=G.planRes; let sc=Math.round(di*.75+(R?R.m*3:0)+(R&&R.legend?12:0)+Math.min(16,G.year)*.4);
  if(G.over&&['coup','ousted','noconf','court','assassin','opening'].includes(G.over)) sc-=10; return Math.max(0,Math.min(99,sc)); }
function thaiBid(id){ const s=G.s; let v=.3*s.intl+.25*s.eco+.2*s.img+.15*s.stab+.1*s.law+(synBonus(id)||0)*3+(G.prestige?5:0)+(bigVenue()?4:0)+8; return Math.round(Math.max(30,Math.min(95,v))); }
function bidDraw(id){ G.bidDraw=G.bidDraw||{}; const D=G.bidDraw[id]; if(D&&D.y===G.year) return D; const B=BIDM[id];
  const R=shuffle(B.pool.slice()).slice(0,3).map(([i,n,b])=>({i,n,sc:Math.round(Math.max(45,Math.min(95,b-6+(Math.random()*12-6))))}));
  return (G.bidDraw[id]={y:G.year,R}); }
function bidPct(id){ const t=thaiBid(id), R=bidDraw(id).R; const w=x=>Math.pow(x,3); return Math.max(.02,Math.min(.95,w(t)/(w(t)+R.reduce((a,r)=>a+w(r.sc),0)))); }
function bidLine(M){ if(!BIDM[M.id]||G.mDone[M.id]||G.missions.some(m=>m.id===M.id)) return ''; const L=(G.bidLock||{})[M.id]; if(L&&L.until>G.year) return '';
  return `<div class="mreq">🏁 กดเสนอตัวเพื่อดูคู่แข่ง 3 ประเทศและโอกาสชนะก่อนตัดสินใจ · ความพร้อมของไทยตอนนี้ ${thaiBid(M.id)}</div>`; }

/* ---- จำวาระข้ามเกม: รองรับคลังแบบฟังก์ชันและ id ที่มีคำนำหน้า ---- */
function hashStr(t){ let h=0; for(let i=0;i<t.length;i++) h=(h*31+t.charCodeAt(i))|0; return 'fn'+(h>>>0).toString(36); }
function fnKey(f){ return f._sk||(f._sk=hashStr(f.toString().slice(0,400))); }
function seenKeys(x){ if(typeof x==='function') return [fnKey(x)]; if(!x||typeof x!=='object'||Array.isArray(x)) return []; return [x.id,x.title,x.t].filter(k=>typeof k==='string'&&k.length>1); }
function seenW(keys){ const m=seenLoad(); return keys.some(k=>m[k])?.35:1; }
function rsAir(){ const a=gen(),b=gen();
  return {...rsBase('ผบ.ทอ. คนใหม่ กับโครงการจัดซื้อเครื่องบินขับไล่',`พล.อ.อ.${a} ผลักดันจัดซื้อเครื่องบินรบฝูงใหม่ ส่วน พล.อ.อ.${b} เสนอเน้นโดรนและป้องกันภัยไซเบอร์`),c:[
   {t:`แต่งตั้ง พล.อ.อ.${a} อนุมัติเครื่องบินรบ`,k:'mil',pc:3,fx:{cash:-5,mil:5},pty:{mil:{h:-5}},h:`พล.อ.อ.${a} นั่ง ผบ.ทอ.`,r:'ทัพฟ้าพอใจ งบหายไปก้อนใหญ่'},
   {t:`แต่งตั้ง พล.อ.อ.${b} เน้นโดรนและไซเบอร์`,k:'tech',pc:6,fx:{cash:-2,mil:2,stab:1},pty:{mil:{h:3}},h:`ทัพฟ้ายุคใหม่ของ พล.อ.อ.${b}`,r:'ประหยัดและทันสมัย'},
   {t:'ตั้งตามอาวุโส ชะลอการจัดซื้อ',k:'law',pc:2,fx:{},h:'ตั้ง ผบ.ทอ. ตามอาวุโส',r:'ไม่มีแรงกระเพื่อม'}]}; }
function rsPromo(){ const a=gen();
  return {...rsBase('นายพลล้นกองทัพ ข้อเสนอลดจำนวนนายพลครึ่งหนึ่ง',`กองทัพไทยมีนายพลมากกว่าพันนาย พล.อ.${a} เสนอแผนลดจำนวนนายพลในโผปีนี้`),c:[
   {t:'ลดจำนวนนายพลตามแผน',k:'law',pc:8,fx:{cash:3,law:2,mil:-2},pty:{mil:{h:8}},mr:-4,h:'ลดนายพลครึ่งหนึ่ง',r:'ประหยัดงบ แต่กองทัพไม่พอใจ'},
   {t:'ค่อยๆ ลดปีละ 10%',k:'tech',pc:4,fx:{cash:1},pty:{mil:{h:3}},h:'ลดนายพลแบบค่อยเป็นค่อยไป',r:'ทุกฝ่ายพอรับได้'},
   {t:'คงไว้เพื่อความสงบในกองทัพ',k:'mil',pc:1,fx:{},pty:{mil:{h:-4}},h:'นายพลเท่าเดิม',r:'กองทัพพอใจ'}]}; }
function hostPrep(id){ return Math.round(BIDM[id].cyc*1.5); }
function grantPrestige(M){ if(M.id==='flora'||G.prestige||G.year<5||G.year>8) return; G.prestige={y:G.year,n:M.title.replace(/^เจ้าภาพ|^ร่วมเจ้าภาพ/,'')};
  G.s.pop=clamp(G.s.pop+12); G.s.img=clamp(G.s.img+5); GROUPS.forEach(g=>grpReact({grp:{[g.id]:-6}})); Object.keys(G.pty).forEach(id=>G.pty[id].h=clamp(G.pty[id].h-6)); REGIONS.forEach(R=>bumpRegion({[R.id]:3}));
  ach(`บารมีเจ้าภาพ${M.title}`); G.prestigeMsg=`🏆 ความนิยมถล่มทลาย! ${M.title}สำเร็จในสมัยที่ 2 ทุกภาคส่วนเกรงใจ ❤️+12 · การปฏิรูปใหญ่ผ่านง่ายขึ้น +20%`; }
function bidCalc(){ const M=MD[HP.id]; let mp=0, pc=M.cost.pc, cash=M.cost.cash, cor=0, risk=[];
  M.stages.forEach((st,i)=>{ const c=st.c[HP.sel[i]]; if(!c) return; const ev=c.p!==undefined?c.p*(c.mp||0)+(1-c.p)*(c.fmp||0):(c.mp||0); mp+=ev; pc+=c.pc||0; cash+=-(c.fx&&c.fx.cash||0); cor+=c.fx&&c.fx.cor||0; if(c.p!==undefined) risk.push(`${Math.round(c.p*100)}%`); });
  const C=HOSTCON[HP.con], score=Math.round(Math.max(30,Math.min(97,thaiBid(HP.id)+(C?C.sc:0)+mp*3))); const R=bidDraw(HP.id).R, w=x=>Math.pow(x,3), pct=Math.max(.02,Math.min(.95,w(score)/(w(score)+R.reduce((a,r)=>a+w(r.sc),0))));
  return {mp,pc,cash:Math.round(cash),cor,risk,score,pct}; }
function bidSubmit(){ const M=MD[HP.id], id=HP.id, K=bidCalc(), base=thaiBid(id), C=HOSTCON[HP.con], notes=[]; let mp=0;
  G.pc-=K.pc; G.s.cash=clamp(G.s.cash-M.cost.cash);
  M.stages.forEach((st,i)=>{ const c=st.c[HP.sel[i]]; const ok=c.p===undefined||Math.random()<c.p; const fx=ok?c.fx:(c.ff||c.fx); for(const k in fx||{}) if(k!=='END'&&G.s[k]!==undefined) G.s[k]=clamp(G.s[k]+fx[k]);
   mp+=ok?(c.mp||0):(c.fmp||0); if(c.grp) grpReact({grp:c.grp}); if(c.pty) partyReact({pty:c.pty}); if(!ok&&c.fh) notes.push('🚨 '+c.fh); });
  const score=Math.round(Math.max(30,Math.min(97,base+C.sc+mp*3))), R=bidDraw(id).R, w=x=>Math.pow(x,3), pct=Math.max(.02,Math.min(.95,w(score)/(w(score)+R.reduce((a,r)=>a+w(r.sc),0)))), win=Math.random()<pct;
  const all=[{i:'🇹🇭',n:'ไทย',sc:score,me:true},...R]; const raw=all.map(x=>w(x.sc)*(0.7+Math.random()*0.6)); let tot=raw.reduce((a,b)=>a+b,0); let votes=raw.map(v=>Math.round(v/tot*100));
  const top=votes.indexOf(Math.max(...votes)); if(win&&top!==0){ [votes[0],votes[top]]=[votes[top],votes[0]]; } if(!win&&top===0){ const k=1+votes.slice(1).indexOf(Math.max(...votes.slice(1))); [votes[0],votes[k]]=[votes[k],votes[0]]; }
  G.mDone[id]=win?'win':'lose'; G.log.push({year:G.year,ev:'ประมูล'+M.title,ch:win?'ชนะ':'แพ้',k:'mission',ok:win});
  if(win){ G.s.pop=clamp(G.s.pop+4); G.s.intl=clamp(G.s.intl+5); G.s.img=clamp(G.s.img+3); G.pc=pcClamp(G.pc+Math.round((M.win.pc||0)/2)); ach(`ชนะประมูล${M.title}`,true);
    (G.hostEv=G.hostEv||{})[id]={id,bidY:G.year,at:G.year+hostPrep(id),con:HP.con,state:'prep',score,R}; grantPrestige(M); }
  else { for(const k in M.lose.fx) G.s[k]=clamp(G.s[k]+M.lose.fx[k]); ach(`แพ้ประมูล${M.title}`,false); }
  const res={win,votes,all,notes,score,pct}; HP=null; renderBidResult(id,res); }

/* ---- ปีจัดงาน: เปิดงานต้นปี + สรุปปลายปี ---- */
function hostMetrics(H,bo){ const h=hostOf(H.id)||(G.hosts||[]).find(x=>x.item===H.id); const rd=h?siteReady(h.site):0, need=h?h.need:60, B=bo||{};
  return {ready:Math.max(0,Math.min(100,Math.min(100,Math.round(rd/need*100))+(B.ready||0))),interest:Math.min(100,Math.round(.5*G.s.intl+.3*G.s.img+.2*G.s.pop)+(B.interest||0)),tour:Math.min(100,Math.round(.35*G.s.img+.25*G.s.intl+.2*G.s.stab+.2*(100-crimeV()))+(B.tour||0)),econ:Math.min(100,Math.round(.6*G.s.eco+.4*G.s.cash)+(B.econ||0)),rd,need}; }
function nbEvent(){ const L=NBEV.filter(e=>!(G.nbDone||[]).includes(e.id)); if(!L.length) return null; const E=pick(L); (G.nbDone=G.nbDone||[]).push(E.id); const NB=NEIGH.find(x=>x.id===E.n)||{i:'🌏',n:'เพื่อนบ้าน'};
  return {id:E.id+'_'+G.year,raw:true,cat:`เพื่อนบ้าน ${NB.i} ${NB.n}`,yr:`ความสัมพันธ์ตอนนี้ ${Math.round(G.rel[E.n]??50)}/100`,title:E.t,d:E.d,c:[
   {t:'เจรจาทวิภาคีระดับผู้นำ ตั้งกลไกแก้ร่วมกัน',k:'foreign',pc:5,fx:{intl:3,stab:1},rel:{[E.n]:8},h:`ไทยเจรจากับ${NB.n}`,r:'ความสัมพันธ์ดีขึ้น ปัญหาคลี่คลายช้าๆ'},
   {t:'ใช้เวทีอาเซียนกดดัน',k:'law',pc:4,fx:{intl:2},rel:{[E.n]:-3},h:'ไทยยกเรื่องเข้าเวทีอาเซียน',r:'ได้แรงหนุนจากหลายประเทศ'},
   {t:'ปิดด่าน ตอบโต้แข็งกร้าว',k:'nation',pc:3,fx:{pop:3,eco:-3,intl:-3},rel:{[E.n]:-15},h:`ไทยปิดด่านชายแดน${NB.n}`,r:'คนในประเทศชอบ การค้าชายแดนชะงัก'},
   {t:'รอดูสถานการณ์',k:'tech',pc:0,fx:{stab:-2},h:'รัฐบาลยังไม่ขยับ',r:'ปัญหาลามต่อ'}]}; }
/* จัดงานทันทีที่เมืองพร้อม */
function hostReadyNow(H){ const h=hostOf(H.id); return h&&siteReady(h.site)>=h.need; }

/* ===================== ชุด 30: แฟ้มเลขาต้นปีแบบทีละเรื่อง ===================== */
function flowItems(){ return [...document.querySelectorAll('.recs .recb')].map(b=>({i:(b.querySelector('span')||{}).textContent||'📌',t:(b.querySelector('b')||{}).textContent||''})).filter(x=>x.t); }
function flowSkipAll(){ const F=G.flow; if(F) F.done=true; document.querySelectorAll('.flowov').forEach(o=>o.remove()); G.advSeen=G.year; G.budYear=G.year; yearTab='sum'; renderYear(null); setTimeout(()=>{ const nx=document.getElementById('nx'); if(nx) nx.click(); },50); }
function dirtyMoney(n){ G.wallet=Math.round(((G.wallet??20)+n)*100)/100; G.walletDirty=Math.round(((G.walletDirty||0)+n)*100)/100; }
/* ฝ่ายค้านยื่นตรวจทรัพย์สินนายกฯ */
function assetEvent(){ const dirty=G.walletDirty||0, w=wallet();
  return {id:'asset_'+G.year,raw:true,cat:'ศึกในสภา · ฝ่ายค้าน',yr:'ฝ่ายค้านยื่นร้อง ป.ป.ช. ประกอบญัตติไม่ไว้วางใจ',title:'ฝ่ายค้านยื่นตรวจทรัพย์สินนายกฯ กลางสภา',
   d:`ฝ่ายค้านอภิปรายว่าทรัพย์สินของนายกฯ งอกเงยผิดปกติ และยื่น ป.ป.ช. ให้ตรวจบัญชีทรัพย์สินย้อนหลังทั้งหมด (ทรัพย์สินส่วนตัวตอนนี้ ${w} ล้านบาท)`,c:[
   {t:'เปิดบัญชีทรัพย์สินทุกบาทต่อสาธารณะ ให้ ป.ป.ช. ตรวจเต็มที่',k:'law',pc:3,assetC:'open',fx:{},h:'นายกฯ เปิดบัญชีทรัพย์สินทั้งหมด',r:''},
   {t:'โอนทรัพย์สินบางส่วนไปไว้ชื่อญาติก่อนถูกตรวจ',k:'grey',pc:1,assetC:'hide',fx:{},h:'ย้ายทรัพย์สินก่อนตรวจ',r:''},
   {t:'ใช้อำนาจกดดัน ป.ป.ช. ให้ตรวจแบบพอเป็นพิธี',k:'force',pc:5,assetC:'press',fx:{law:-4},grp:{indep:8},h:'ป.ป.ช. ถูกกดดัน',r:''},
   {t:'ตอบโต้ว่าเป็นเกมการเมือง ฟ้องหมิ่นประมาทฝ่ายค้าน',k:'populist',pc:2,assetC:'sue',fx:{},h:'นายกฯ ฟ้องกลับฝ่ายค้าน',r:''}]}; }

/* ---- แฟ้มเลขาต้นปี: แถบเล็ก + นำทางไปยังจุดที่ต้องทำ + เสร็จได้เมื่อทำจริง ---- */
function recKey(r){ return (r.i||'')+String(r.t||'').replace(/[0-9.,%+\-−]/g,'').slice(0,22); }
function curRecKeys(){ try{ return new Set(yearRecs(alerts(),G.promises.filter(p=>!p.done).length).map(recKey)); }catch(e){ return new Set(); } }
function flowResolved(it){ return !curRecKeys().has(it.key); }
function incNote(){ const f=taxFlow(); return f.incN?`<div class="al warn">🧾 มีมาตรการลดหย่อนภาษี ${f.incN} เรื่อง ทำให้รายได้ภาษีลดลง ×${(1-INC_CUT*f.incN).toFixed(2)} (หายไปปีละ ~${f.revCut||0}) ยิ่งลดหย่อนหลายเรื่อง ยิ่งเสียรายได้มาก</div>`:''; }
function grpVote(r){ let v=0; for(const g in GRPREG){ const w=GRPREG[g][r]; if(w&&G.grp[g]!==undefined) v+=w*(50-G.grp[g])*.12; } return Math.round(v*10)/10; }
function grpVoteAvg(){ const tot=REGIONS.reduce((a,R)=>a+R.seats,0); return Math.round(REGIONS.reduce((a,R)=>a+grpVote(R.id)*R.seats,0)/tot*10)/10; }
function grpRegTxt(g){ const W=GRPREG[g]||{}; return Object.keys(W).sort((a,b)=>W[b]-W[a]).map(r=>RG[r].icon+' '+RG[r].n).join(' · '); }
function floraRecent(){ const L=(G.floraHist||[]).concat((G.hostEv||{}).flora?[(G.hostEv||{}).flora]:[]); return L.find(x=>G.year-(x.at||x.bidY)<=10); }

/* ---- เรื่องจุกจิกมีผลกับความสัมพันธ์สื่อ ---- */
function memoPress(c){ if(typeof prelAdd!=='function') return 0; const v=(c.fx?((c.fx.img||0)+(c.fx.pop||0)):0); if(c.secret) return 0; if(!v) return 0; const d=v>0?2:-2; prelAdd(d); return d; }

/* ---- เลือกบ้านนายกฯ หลังชนะเลือกตั้ง ---- */
function houseEvent(){ return {id:'house_pick',raw:true,system:true,cat:'เรื่องส่วนตัว · หลังชนะเลือกตั้ง',yr:'เลือกครั้งเดียว มีผลกับเรื่องส่วนตัวตลอดไป',title:'🏠 ยินดีด้วย! ท่านนายกฯ จะพักที่ไหน',
  d:sx('{me}จัดเตรียมไว้ 4 ที่{k} บ้านพิษณุโลกเป็นบ้านพักประจำตำแหน่ง แต่มีคนลือกันว่าใครเข้าไปอยู่แล้วอยู่ไม่ครบวาระ ส่วนที่อื่นก็มีข้อดีข้อเสียต่างกัน'),c:[
  {t:'🏛️ บ้านพิษณุโลก บ้านพักประจำตำแหน่ง',k:'nation',pc:0,fx:{img:1},house:'phit',h:'นายกฯ ย้ายเข้าบ้านพิษณุโลก',r:'คนชมว่ากล้า แต่แม่บ้านบางคนแอบบ่นเรื่องเสียงแปลกๆ ตอนดึก'},
  {t:'🏡 บ้านตัวเอง อยู่กับครอบครัว',k:'tech',pc:0,fx:{},house:'own',h:'นายกฯ ขอพักที่บ้านตัวเอง',r:'อบอุ่น แต่ต้องปิดถนนทุกเช้า เพื่อนบ้านเริ่มบ่น'},
  {t:'🏢 คอนโดกลางเมือง เดินไปทำเนียบได้',k:'populist',pc:0,fx:{pop:2,stab:-1},house:'condo',h:'นายกฯ อยู่คอนโดกลางเมือง',r:'ภาพติดดินมาก แต่ทีมรักษาความปลอดภัยปวดหัว'},
  {t:'🪖 บ้านพักในค่ายทหาร ปลอดภัยที่สุด',k:'mil',pc:0,fx:{},house:'camp',grp:{youth:4},h:'นายกฯ พักในค่ายทหาร',r:'ปลอดภัยแน่นอน กองทัพใกล้ชิดขึ้น แต่คนรุ่นใหม่ตั้งคำถาม'}]}; }
function campEvent(){ const p=PL(); p.campEv=G.year; const lied=(G.promises||[]).some(x=>x.id==='milreform'&&!x.done);
  return {id:'camp_out',raw:true,system:true,cat:'เรื่องส่วนตัว · บ้านพักในค่ายทหาร',yr:`กองทัพใกล้ชิดรัฐบาลแค่ ${Math.round(G.milGov??40)} · เกิดได้ครั้งเดียว`,title:'🪖 ผู้บัญชาการทหารบกส่งสาสน์: ขอให้นายกฯ พิจารณาที่พัก',
   d:'กองทัพไม่พอใจทิศทางของรัฐบาล และส่งสัญญาณว่านายกฯ ไม่ควรพักในค่ายอีกต่อไป เว้นแต่จะรับเงื่อนไขบางอย่าง',c:[
   {t:'ย้ายออกจากค่าย หาบ้านใหม่',k:'law',pc:0,fx:{img:1},campOut:1,h:'นายกฯ ย้ายออกจากค่ายทหาร',r:'รักษาระยะห่างกับกองทัพ'},
   {t:`รับเงื่อนไข: ลงนามว่าจะไม่ปฏิรูปกองทัพ และเพิ่มงบจัดซื้ออาวุธ${lied?' (ต้องโกหกประชาชน เพราะเคยหาเสียงว่าจะปฏิรูป)':''}`,k:'mil',pc:0,fx:{cash:-3},campDeal:1,h:'นายกฯ ลงนามข้อตกลงลับกับกองทัพ',r:lied?'ได้อยู่ต่อและได้แรงหนุนจากกองทัพ แต่ต้องโกหกประชาชนเรื่องสัญญาปฏิรูป':'ได้อยู่ต่อและได้แรงหนุนจากกองทัพ แต่ปิดประตูการปฏิรูปกองทัพ'}]}; }
function promNeed(P){ const L=[]; if(PNEED[P.id]) L.push('🔑 '+PNEED[P.id]); const y=PYEARS[P.id]; const left=G.year===1?4:4; const lastTerm=G.year>=12;
  if(y&&y>=left) L.push(`⏳ ใช้เวลาราว ${y} ปี อาจทำไม่เสร็จทันพ้นวาระ${lastTerm?' (สมัยสุดท้าย เสร็จไม่ทันก่อนหมดวาระ)':''}`); else if(y&&lastTerm&&y>=3) L.push(`⏳ ใช้เวลาราว ${y} ปี สมัยสุดท้ายแล้ว อาจเสร็จไม่ทันก่อนหมดวาระ`);
  if(P.cost&&P.cost.pc>=15) L.push('🎖️ ใช้ทุนการเมืองสูง ควรเริ่มทำตั้งแต่ต้นสมัย');
  return L.length?`<span class="mini pneed">${L.join('<br>')}</span>`:''; }
/* ---- โอกาสผ่านแก้รัฐธรรมนูญ ถ้ายกเลิก ส.ว. ก่อน ---- */
function charterOdds(){ try{ const now=Math.round(Math.min(.95,passChance('charter')+prestigeB())*100); const noSen=Math.round(Math.min(.95,Math.min(1,houseChance()+(G.sen&&G.sen.type==='none'?0:.05))+prestigeB())*100); return {now,noSen,done:G.sen&&G.sen.type==='none'}; }catch(e){ return null; } }
function capOf(id){ return !!(G.capture||{})[id]; }
function capBranches(){ const leg=capOf('ec')&&((G.sen&&G.sen.type==='none')||(typeof senS==='function'&&senS()>=.7)||coalSeats()>=300), jud=capOf('cc')&&capOf('adm'), ovs=['nacc','oag','omb','nhrc'].filter(capOf).length>=2;
  return {exe:true,leg,jud,ovs,all:leg&&jud&&ovs,n:Object.keys(ORGS).filter(capOf).length}; }
function captureOrg(id,why){ G.capture=G.capture||{}; if(G.capture[id]) return; G.capture[id]=G.year; (G.capLog=G.capLog||[]).push({id,y:G.year,why});
  const B=capBranches(); if(B.all&&!G.capAllY){ G.capAllY=G.year; G.capAllMsg=true; } }
/* ใส่ตัวเลือกแทรกแซงองค์กรอิสระคู่กับวาระที่เกี่ยวข้อง */
function capChoice(id){ const O=ORGS[id]; return {t:`🕳️ แทรกแซง${O.n} ให้ตัดสินเป็นคุณกับรัฐบาล`,k:'force',pc:4,fx:{stab:2,pop:1,law:-4,intl:-2,cor:3},grp:{indep:8},capOrg:id,h:`${O.n}ถูกแทรกแซง เรื่องจบตามที่รัฐบาลต้องการ`,r:`ปัญหาเฉพาะหน้าจบ แต่${O.n}ไม่เป็นอิสระอีกต่อไป และระบบตรวจสอบถ่วงดุลอ่อนแอลง`}; }
function capInject(E){ if(G.year<2) return; let n=0;
  for(let i=0;i<E.length&&n<2;i++){ const e=E[i]; if(!e||!e.c||e.campaign||e.mission||e.project||e.sick||e.slogan||e.planA||/^(house_pick|camp_out|asset_)/.test(e.id||'')||/การเลือกตั้ง|หาเสียง/.test(e.cat||'')) continue;
   if(e.c.some(c=>c.capOrg)) continue; const txt=(e.title||'')+' '+(e.d||'')+' '+(e.cat||'');
   const id=Object.keys(ORGS).find(k=>!capOf(k)&&ORGS[k].re.test(txt)); if(!id||Math.random()>.55) continue;
   E[i]={...e,c:[...e.c,capChoice(id)]}; n++; } }

/* ---- คะแนนความเสี่ยงรัฐล้มเหลว ---- */
function failParts(){ const s=G.s, L=[], B=capBranches();
  const add=(n,v)=>{ v=Math.round(v*10)/10; if(v>0) L.push([n,v]); };
  add(`🌟 ภาพลักษณ์ต่ำมาก (${s.img})`,Math.max(0,25-s.img)*1.2);
  add(`🕳️ คอร์รัปชันสูงมาก (${s.cor})`,Math.max(0,s.cor-70)*1.2);
  add(`⚖️ นิติธรรมต่ำมาก (${s.law})`,Math.max(0,30-s.law)*1.2);
  add(`🏛️ เสถียรภาพต่ำมาก (${s.stab})`,Math.max(0,25-s.stab));
  add(`❤️ ความนิยมต่ำมาก (${s.pop})`,Math.max(0,20-s.pop)*.8);
  if(typeof crimeV==='function') add(`🚔 อาชญากรรมสูง (${crimeV()})`,Math.max(0,crimeV()-70)*.5);
  if(typeof envV==='function') add(`🌫️ สิ่งแวดล้อมพัง (${envV()})`,Math.max(0,envV()-75)*.3);
  add(`💳 หนี้สาธารณะสูง (${Math.round(G.debt||0)}%)`,Math.max(0,(G.debt||0)-85)*.3);
  add(`🕳️ องค์กรอิสระถูกแทรกแซง ${B.n}/7`,B.n*4);
  if(B.all) add('👑 กินรวบทั้ง 3 อำนาจ',20);
  return L; }
function failCore(){ const s=G.s; return [s.img<25,s.cor>70,s.law<30].filter(Boolean).length; }
function failMitig(){ const a=(G.milGov??40)>=60, b=(typeof royV==='function'?royV():40)>=60; return a&&b?.35:a||b?.7:1; }
function failRisk(){ const F=failParts().reduce((a,x)=>a+x[1],0); if(failCore()<2) return {F,p:0}; return {F,p:Math.min(.55,Math.max(0,(F-20)/90))*failMitig()}; }
function failLv(p){ return p<=0?['✅','ปลอดภัย']:p<.08?['🟡','เริ่มน่าห่วง']:p<.2?['🟠','สูง']:['🔴','วิกฤต']; }
function runFailState(){ if(G.over) return []; const R=failRisk(), out=[];
  if(R.p>0&&!G.fsWarn){ G.fsWarn=G.year; G.fsWarnPending=true; out.push('🏚️ เลขาฯ เตือน: ประเทศเริ่มเข้าสู่ภาวะเสี่ยงรัฐล้มเหลว'); return out; }
  if(R.p>0&&G.fsWarn&&G.fsWarn<G.year&&Math.random()<R.p){ G.over='failed'; out.push('🏚️ รัฐล้มเหลว'); }
  return out; }

/* ===================== ชุด 41: เริ่มสร้างโครงสร้างใหญ่ได้แม้เสร็จหลังพ้นตำแหน่ง ===================== */
function bLate(yrs){ return G.year+yrs>TOTAL_YEARS; }
function lateNoteY(yrs){ return bLate(yrs)?`<div class="latenote">🕰️ เสร็จปีที่ ${G.year+yrs} หลังพ้นตำแหน่ง (นับเฉพาะการพ้นวาระสมัยที่ 4) แต่ถ้าเริ่มสร้าง ได้ 🌏 ความเชื่อมั่น +${LATE_FX.intl} · ❤️ ความนิยม +${LATE_FX.pop} ทันที และนับเป็นผลงานวางรากฐานของรัฐบาลเรา</div>`:''; }
function projLateNote(P){ return lateNoteY(P.years); }
function lateCredit(name,yrs){ if(!bLate(yrs)) return; for(const k in LATE_FX) G.s[k]=clamp(G.s[k]+LATE_FX[k]); G.lateBuilt=G.lateBuilt||[]; G.lateBuilt.push({n:name,y:G.year+yrs,at:G.year}); ach(`วางรากฐาน${name} (เปิดใช้ปีที่ ${G.year+yrs} หลังพ้นตำแหน่ง)`,true); G.flash=(G.flash?G.flash+' · ':'')+`🕰️ ผลงานวางรากฐาน: ความเชื่อมั่น +${LATE_FX.intl} ความนิยม +${LATE_FX.pop}`; }

/* ===================== ชุด 42: เซฟช่องเดียว (เกมใหม่ทับทันที) · คำทักแรกของเลขาฯ = เลือกบ้านเท่านั้น ===================== */
function houseFirstOk(){ return !!(G&&PL&&PL().house); }
function secRel(){ return Math.round(G.secRel??50); }
function secRelAdd(d){ G.secRel=Math.max(0,Math.min(100,(G.secRel??50)+d)); }
function secOn(){ return !!(G&&!G.secDead&&!G.preElection&&PL().house); }
function secClose(){ return !G.secDead && secRel()>=SR_CLOSE; }
function srLv(){ const v=secRel(); return v>=SR_CLOSE?{i:'💞',n:'สนิทมาก',c:'good'}:v>=45?{i:'🙂',n:'ทำงานเข้าขากัน',c:''}:v>SR_QUIT?{i:'😕',n:'เริ่มห่างเหิน',c:'warn'}:{i:'💔',n:'ใกล้ขอลาออก',c:'bad'}; }
function secReqPool(){ const D=G.secReqs||{}; return Object.keys(SECREQ).filter(k=>!D[k]); }

/* เลขาฯ จัดแฟ้มต้นปีให้เอง (เมื่อสนิทมาก) */
function secAutoPlan(){ const L=[];
  if(G.budYear!==G.year && G.s.cash>=35) L.push({i:'💰',safe:1,t:`คงงบกระทรวงและอัตราภาษีเดิม (คลัง ${Math.round(G.s.cash)} ยังสมดุล ไม่ต้องรื้อ)`,run:()=>{ G.budYear=G.year; }});
  try{ if(G.firstCab){ const recCab=yearRecs(alerts(),G.promises.filter(p=>!p.done).length).some(r=>r.tab==='cab'); const sel=secCabPick(); const n=POSTS.filter(P=>sel[P.id]!=='keep').length, pc=POSTS.reduce((a,P)=>a+CTYPE[sel[P.id]].pc,0);
    if(recCab&&n&&pc<=G.pc-pcNeedClean()) L.push({i:'👔',t:`ปรับ ครม. แบบคุ้มทุน ${n} ตำแหน่ง (🎖️${pc}) ให้ครบโควตาและเสียงในพรรคพอใจ`,run:()=>{ cabSel=sel; cabForm(()=>{},'เลขาฯ จัดให้',true); const b=document.querySelector('.cabform #cabok'); if(b) b.click(); document.querySelectorAll('.cabform').forEach(x=>x.remove()); }}); } }catch(e){}
  if(stressV()>=55 && restOk() && G.pc>=pcNeedClean()+2 && G.s.cash>=10){ const W=WKND.filter(w=>G.rp&&G.rp[w.r]!==undefined).sort((a,b)=>G.rp[a.r]-G.rp[b.r])[0]; if(W&&wkLeft(W.r).length) L.push({i:RG[W.r].icon,t:`จองพักสุดสัปดาห์ใน${RG[W.r].n} ภาคที่ฐานเสียงอ่อนสุด (🎖️2 💸${secM()} · เครียด −${wkBase()} ขึ้นไป · ฐานเสียง${RG[W.r].n} +5)`,run:()=>doWeekend(W.r)}); }
  return L; }

/* ตัวเรียกต้นปี */
function secYearHook(){ if(typeof document==='undefined'||!G||G.over||!secOn()||G.year<2||yearTab!=='sum'||document.querySelector('.overlay')) return;
  if(secRel()<=SR_QUIT && !G.secQuitAsked) return secQuitModal();
  if(secClose() && G.secAutoY!==G.year && !(G.flow&&G.flow.started)){ const L=secAutoPlan(); G.secAutoY=G.year; if(L.length) return secAutoModal(L); }
  if(G.secReqY===G.year || G.secReqTry===G.year) return; G.secReqTry=G.year; const P=secReqPool(); if(!P.length || Math.random()>.35) return;
  secReqModal(pick(P)); }

/* ===================== ชุด 44: ตัวช่วยเลขาฯ ทั้งหมดมาหลังแนะนำตัวและเลือกบ้าน ===================== */
function secReady(){ if(typeof document==='undefined') return true; return !!(G&&!G.preElection&&PL().house); }

/* ===================== ชุด 45: เสนอร่างสัญญาหาเสียง = แทรกวาระสภาปีนั้น · บ้านแรกเพิ่มวาระ ===================== */
/* ---- 1) เสนอร่างเข้าสภา → แทรกเป็นวาระเพิ่มในปีนี้ ---- */
function cabApproveEvent(pid){ const P=PRD[pid], pc=P.cost.pc, cash=P.cost.cash||0, fx={...(P.fx||{})}; if(cash) fx.cash=(fx.cash||0)-cash;
  return {id:'bill_'+pid,billOf:pid,cat:'ครม. · มติตามสัญญาหาเสียง',yr:`วาระแทรกปีที่ ${G.year} (เสนอจากแท็บนโยบาย)`,title:`${P.icon} ครม. พิจารณาอนุมัติ "${P.n}"`,
   d:'เรื่องนี้เป็นอำนาจของฝ่ายบริหาร ใช้มติ ครม. ได้เลย ไม่ต้องออกเป็นกฎหมายผ่านสภา',
   c:[{t:'เสนอ ครม. อนุมัติและสั่งหน่วยงานเริ่มทันที',k:'tech',pc,legis:false,fx,billPass:1,h:`ครม. อนุมัติ "${P.n}"`,r:'ทำตามสัญญาหาเสียงได้ด้วยมติ ครม.'},
      {t:'ชะลอไว้ก่อน รอจังหวะที่เหมาะกว่า',k:'nation',pc:0,legis:false,fx:{},h:'รัฐบาลชะลอเรื่องนี้',r:'ยังเสนอใหม่ได้ปีหน้า'}]}; }
function billEvent(pid){ const _P=PRD[pid]; if(_P&&/ครม\. อนุมัติ/.test(_P.how||'')) return cabApproveEvent(pid); const P=PRD[pid], pc=P.cost.pc, cash=P.cost.cash||0, fx={...(P.fx||{})}; if(cash) fx.cash=(fx.cash||0)-cash;
  return {id:'bill_'+pid,billOf:pid,cat:'สภา · ร่างตามสัญญาหาเสียง',yr:`วาระแทรกปีที่ ${G.year} (เสนอจากแท็บนโยบาย)`,title:`${P.icon} สภาพิจารณาร่าง "${P.n}"`,
   d:`รัฐบาลยื่นร่างตามที่สัญญาไว้ตอนหาเสียง ฝ่ายค้านเตรียมอภิปรายค้าน พรรคร่วมบางพรรคยังลังเล ถ้าผ่านจะนับว่าทำตามสัญญาและได้ผลถาวรทุกปี${P.leg?` (${legTxt(P.leg)})`:''}`,
   c:[{t:'ผลักดันเต็มที่ ชี้แจงในสภาให้ผ่านตามขั้นตอน',k:'law',pc,legis:true,fx,billPass:1,h:`สภาผ่านร่าง "${P.n}"`,r:'ทำตามสัญญาหาเสียงได้ตามระบบรัฐสภา'},
      {t:'ดีลเก้าอี้และงบให้พรรคร่วม การันตีว่าผ่านสภาผู้แทนฯ',k:'grey',pc:pc+4,legis:false,senOnly:true,fx:{...fx,cor:(fx.cor||0)+4,law:(fx.law||0)-1},billPass:1,h:`ร่าง "${P.n}" ผ่านสภาผู้แทนฯ ฉลุยหลังดีลลับ`,r:'สภาผู้แทนฯ ผ่านแน่นอน แต่ ส.ว. ไม่ได้อยู่ในดีล และสื่อเริ่มขุดว่าแลกอะไรกันไป'},
      {t:'ถอนร่างไปปรับปรุง ลองใหม่ปีหน้า',k:'nation',pc:0,legis:false,fx:{pop:-1},h:'รัฐบาลถอนร่างกลางสภา',r:'ฝ่ายค้านเย้ยว่าไม่พร้อม แต่ยังเสนอใหม่ได้ปีหน้า'}]}; }
function promBillAdd(pid){ const P=PRD[pid]; if(!P){ G.flash='❌ ไม่พบนโยบายนี้ในสัญญาหาเสียง'; return false; } G.promBill=G.promBill||{};
  const pr=(G.promises||[]).find(p=>p.id===pid); if(!pr||pr.done){ G.flash=`ℹ️ "${P.n}" ${pr?'ทำตามสัญญาแล้ว':'ไม่ได้อยู่ในสัญญาหาเสียงสมัยนี้'} ไม่ต้องยื่นร่าง`; return false; }
  const E=G.turnEvents||[]; if(E.some((e,i)=>e.billOf===pid&&!e._done&&i>=evIndex)){ G.flash=`📂 ร่าง "${P.n}" อยู่ในแฟ้มวาระปีนี้แล้ว`; return false; }
  if(G.promBill[pid]===G.year){ G.flash=`📂 ปีนี้ยื่นร่าง "${P.n}" ไปแล้ว ยื่นใหม่ได้ปีหน้า`; return false; }
  { const f=agFullWhy(); if(f){ G.flash=f; return false; } }
  const ev=billEvent(pid); let at=E.findIndex((e,i)=>i>=evIndex&&(e.campaign||/การเลือกตั้ง/.test(e.cat||''))); if(at<0) at=E.length; E.splice(at,0,ev); G.turnEvents=E;
  G.promBill[pid]=G.year; G.flash=`📥 แทรกวาระ "${P.n}" เข้าแฟ้มปีนี้แล้ว · วาระปีนี้ ${agCnt()}`; return true; }
function houseExtra(){ const p=PL(); if(!p||p.moved) return null; return p.house==='phit'?'phit':p.house==='camp'?'camp':null; }
function extraGeneral(E){ let guard=G.deck.length; while(G.deck.length && guard-->0){ const c=G.deck.pop(); if(G.used.has(c.id)||E.some(e=>e.id===c.id)) continue; const why=policyWhy(c.id); if(why===false){ G.deck.unshift(c); continue; } return why?{...c,yr:why+' · '+c.yr}:c; } return liveEvent(); }
function extraMil(E){ G.milxUsed=G.milxUsed||[]; let L=MILX.filter(e=>!G.milxUsed.includes(e.id)&&!E.some(x=>x.id===e.id));
  if(!L.length) L=MAIN.filter(e=>MILRE.test((e.cat||'')+' '+(e.title||''))&&!G.used.has(e.id)&&!E.some(x=>x.id===e.id));
  if(!L.length) return extraGeneral(E); const e=pick(L); if(e.id.startsWith('mx_')) G.milxUsed.push(e.id); return e; }
function campSearchApply(){ const q=(campQ||'').toLowerCase().trim(), box=document.getElementById('csres'), nm=document.querySelector('.cnormal'), x=document.getElementById('campqx'); if(!box||!nm) return;
  if(x) x.hidden=!q; if(!q){ box.hidden=true; nm.hidden=false; return; }
  const toks=q.split(/\s+/).filter(Boolean); let n=0;
  box.querySelectorAll('.csitem').forEach(it=>{ const t=it.dataset.q||''; const ok=toks.every(k=>t.includes(k)); it.hidden=!ok; if(ok) n++; });
  box.hidden=false; nm.hidden=true; const inf=document.getElementById('csinfo'); if(inf) inf.textContent=`🔍 ผลการค้นหา "${campQ.trim()}" · พบ ${n} นโยบาย (ค้นจากทุกหมวด แตะการ์ดเพื่อเลือกได้เลย)`;
  const no=document.getElementById('csnone'); if(no) no.hidden=n>0; }
function campSearchBind(){ try{ setHudH(); setTimeout(setHudH,60); }catch(e){} const i=document.getElementById('campq'); if(!i) return; i.oninput=()=>{ campQ=i.value; campSearchApply(); };
  const x=document.getElementById('campqx'); if(x) x.onclick=()=>{ campQ=''; i.value=''; campSearchApply(); i.focus(); };
  campSearchApply(); }
function nbDispEvent(cc){ const P=NBDISP[cc]; G.nbDone=G.nbDone||[]; const pool=P.L.filter(x=>!G.nbDone.includes(x.id)); if(!pool.length) return null; const X=pick(pool); G.nbDone.push(X.id);
  return {id:'nbd_'+X.id,raw:true,cat:`ไทย–${P.n} · ศิลปะ วัฒนธรรม การเมือง`,yr:X.yr,title:`${P.f} ${X.t}`,d:X.d+` (ความสัมพันธ์กับ${P.n}ตอนนี้ ${Math.round(G.rel[cc]??50)})`,c:X.c.map(c=>({...c}))}; }

/* ===================== ชุด 51: การ์ดนโยบายหาเสียงสูงเท่ากัน ===================== */
function campEqualize(){ if(typeof document==='undefined') return; document.querySelectorAll('.msheet .opt[data-p]').forEach(b=>b.style.minHeight=''); return; const L=[...document.querySelectorAll('.msheet .opt[data-p]')]; L.forEach(b=>b.style.minHeight=''); const V=L.filter(b=>b.offsetParent); if(!V.length) return; const m=Math.max(...V.map(b=>b.getBoundingClientRect().height)); V.forEach(b=>b.style.minHeight=Math.ceil(m)+'px'); }
function csNorm(t){ return (t||'').toLowerCase().replace(/\s+/g,''); }
function csSyn(tok){ const out=new Set([tok]); CSYN.forEach(g=>{ if(g.some(w=>w.includes(tok)||tok.includes(w))) g.forEach(w=>out.add(csNorm(w))); }); return [...out]; }
function csBi(s){ const a=[]; for(let i=0;i<s.length-1;i++) a.push(s.slice(i,i+2)); return a; }
function csSim(a,b){ const A=csBi(a), B=csBi(b); if(!A.length||!B.length) return 0; let m=0; const used=B.slice(); A.forEach(x=>{ const i=used.indexOf(x); if(i>=0){ m++; used.splice(i,1); } }); return 2*m/(A.length+B.length); }
function cobraUntil(){ return G.year%4===0?G.year+4:Math.ceil(G.year/4)*4; }
function dirtyOf(ev,c){ if(!c||c.assetC||c.cobra) return 0; const t=`${c.t||''} ${c.h||''}`, fx=c.fx||{}; if(DM_OUT.test(t)) return 0;
  const k=['grey','traffic','gamble'].includes(c.k), cor=fx.cor||0; if(!k&&cor<5) return 0;
  const per=DM_PER.test(t), pty=DM_PTY.test(t)||/พรรค(?!พวก)/.test(c.r||'')&&k; if(!per&&!pty) return 0;
  const base=.5+Math.max(2,cor)*.18; return Math.round(base*(per?1:.4)*10)/10; }
/* โอกาสโดนตรวจทรัพย์สินเพิ่มตามจำนวนเงินไม่สะอาด */
function auditP(){ const d=G.walletDirty||0; return d>0?Math.min(.75,.25+d/25):.08; }
/* คืนเงินไม่สะอาดเข้าคลังแบบนิรนาม */
function dirtyReturn(){ const d=G.walletDirty||0; if(d<=0) return; if(wallet()<d){ G.flash='💼 เงินในกระเป๋าไม่พอคืน (ใช้ไปแล้วบางส่วน)'; return; } G.wallet=Math.round(((G.wallet??20)-d)*100)/100; G.walletDirty=0; G.s.cash=clamp(G.s.cash+Math.round(d/3*10)/10); G.s.cor=clamp(G.s.cor-1); (G.walletLog=G.walletLog||[]).push({y:G.year,t:'คืนเงินไม่สะอาดเข้าคลังแบบนิรนาม',v:-d}); G.flash=`🧺 คืนเงิน ${d} ล้านเข้าคลังแบบนิรนาม · ความเสี่ยงถูกตรวจทรัพย์สินกลับเป็นปกติ`; }
function capCost(){ return Math.round(8*seatMult()); }
function capDirect(id){ const O=ORGS[id], pc=capCost(); if(capOf(id)||G.capDirY===G.year) return; if(G.pc<pc){ G.flash=whyPC(pc); return; }
  G.pc-=pc; G.capDirY=G.year; Object.entries({law:-4,intl:-2,cor:3}).forEach(([k,v])=>G.s[k]=clamp(G.s[k]+v)); grpReact({grp:{indep:8}}); captureOrg(id,'ส่งคนของรัฐบาลเข้าไปนั่งในองค์กร');
  if(Math.random()<.25){ G.s.img=clamp(G.s.img-4); G.s.pop=clamp(G.s.pop-3); G.flash=`🕳️ ส่งคนเข้า${O.n}สำเร็จ แต่ข่าวรั่ว! ภาพลักษณ์ −4 ความนิยม −3`; } else G.flash=`🕳️ ส่งคนเข้า${O.n}สำเร็จแบบเงียบๆ · ได้ผล: ${CAPFX[id]}`; }

/* ---- 2) เลขาฯ จัดการเงินสกปรกในแฟ้มต้นปี ---- */
function dmDetectP(base){ return base*(capOf('nacc')?.5:1); }
function dmLowReg(){ return REGIONS.slice().sort((a,b)=>G.rp[a.id]-G.rp[b.id])[0]; }
function dmExposeEvent(X){ return {id:'dmx_'+G.year,cat:'ฝ่ายค้านแฉ · เงินนายกฯ',yr:'เกิดจากการจัดการเงินไม่สะอาด',system:true,noatk:true,raw:true,title:'ฝ่ายค้านยื่น ป.ป.ช. ตรวจเส้นทางเงินนายกฯ',
  d:`ฝ่ายค้านเปิดหลักฐานว่าเงิน ${X.amt} ล้านที่${X.how==='proj'?'ไหลผ่านมูลนิธิไปทำโครงการในพื้นที่':'แจกชาวบ้านช่วงเทศกาล'}มาจากเงินใต้โต๊ะ และเตรียมยื่นอภิปรายไม่ไว้วางใจ`,
  c:[{t:'ชี้แจงตามขั้นตอน ให้ ป.ป.ช. ตรวจ',k:'law',pc:3,fx:{law:1,img:-3,pop:-2},dmStrike:capOf('nacc')?0:1,h:'นายกฯ ยอมให้ตรวจเส้นทางเงิน',r:capOf('nacc')?'ป.ป.ช. สรุปว่าหลักฐานไม่พอ':'ได้ใบเตือนจริยธรรม 1 ใบ'},
     {t:'โยนความผิดให้มูลนิธิและคนสนิท',k:'grey',pc:2,fx:{cor:2,img:-2},p:.5,ff:{img:-5,pop:-3},dmStrike:1,h:'คนสนิทรับผิดแทน',fh:'คนสนิทกลับคำให้การ!',r:'เรื่องเงียบลง',fr:'ได้ใบเตือนจริยธรรม 1 ใบ'},
     ...(capOf('nacc')||capOf('cc')?[{t:'ใช้คนในองค์กรอิสระปัดตกคำร้อง',k:'force',pc:4,fx:{law:-3,img:-1},h:'คำร้องถูกตีตกตั้งแต่ชั้นรับเรื่อง',r:'รอดตัว แต่นักวิชาการตั้งคำถามถึงความเป็นอิสระ'}]:[])]}; }
function fundDetect(F){ return F.p*(capOf('oag')?.5:1); }
function fundTake(id){ const F=FUNDS.find(x=>x.id===id); G.fundTake=G.fundTake||[]; if(!F||G.s.cash>=FUND_LOW||G.fundTake.some(x=>x.id===id)||G.fundY===G.year) return;
  G.fundY=G.year; G.s.cash=clamp(G.s.cash+F.amt); for(const k in F.fx) G.s[k]=clamp(G.s[k]+F.fx[k]); G.fundTake.push({id,y:G.year,found:0}); ach(`โยกเงิน${F.n}มาใช้`,false); G.log.push({year:G.year,ev:'การคลัง',ch:`แอบโยกเงิน${F.n}`,k:'shady',ok:true,harm:[{key:'cor',amt:2,w:1}]});
  G.flash=`${F.i} โยกเงิน${F.n} ${F.amt} เข้าคลังแล้ว · เสี่ยงถูกตรวจเจอปีละ ${Math.round(fundDetect(F)*100)}%`; }
function fundExposeEvent(f){ const F=FUNDS.find(x=>x.id===f.id); return {id:'fdx_'+f.id+'_'+G.year,cat:'ฝ่ายค้านแฉ · การคลัง',yr:`โยกเงินเมื่อปีที่ ${f.y}`,system:true,noatk:true,raw:true,title:`${F.i} แฉ! รัฐบาลแอบโยกเงิน${F.n}มาใช้`,d:`${F.t} ฝ่ายค้านใช้เรื่องนี้เป็นแกนอภิปรายไม่ไว้วางใจ`,
  c:[{t:`คืนเงิน${F.amt}เข้ากองทุนทันทีพร้อมขอโทษ`,k:'law',pc:3,fx:{cash:-F.amt,img:1,pop:1},h:'รัฐบาลคืนเงินกองทุน',r:'เรื่องจบเร็ว แต่คลังตึงอีกครั้ง'},
     {t:'ให้ รมว.คลัง ลาออกรับผิดชอบแทน',k:'nation',pc:4,fx:{stab:-2,pop:-1},h:'รมว.คลังลาออก',r:'ลดแรงกดดันได้ส่วนหนึ่ง'},
     {t:'ยืนยันว่าเป็นการยืมใช้ตามกฎหมาย',k:'grey',pc:2,fx:{law:-2,img:-2},grp:F.grp?Object.fromEntries(Object.keys(F.grp).map(k=>[k,6])):{},h:'รัฐบาลยืนยันโยกเงินถูกกฎหมาย',r:'ม็อบไม่จบ ฝ่ายค้านได้ประเด็นเพิ่ม'}]}; }

/* ===================== ชุด 58: ใบเตือนจริยธรรมชัดเจน · ม็อบเป็นวาระเร่งด่วน · ลาออกเพื่อรับผิดชอบ ===================== */
/* ---- 1) ใบเตือนจริยธรรม ---- */
function ethOustP(){ return Math.max(.15,Math.min(.95,.7-((G.strikes||0)+1)*.12+(G.s.law-50)/300+(G.unjust||0)*.12+(capOf('cc')?.25:0))); }

/* ---- 2) ลาออกเพื่อรับผิดชอบ: เกมไม่จบ แต่เลือกตั้งรอบหน้าชนะขาดไม่ได้ ---- */
function resignChoice(){ return {t:'🙇 ลาออกเพื่อรับผิดชอบ แล้วลงเลือกตั้งใหม่ (ยังอยู่บนเส้นทางการเมือง · เลือกตั้งใหม่ทันที · รอบนี้พรรคท่านชนะขาดลอยไม่ได้ ต้องตั้งรัฐบาลผสมแน่นอน)',k:'law',pc:0,legis:false,resign:1,snap:true,fx:{pop:3,law:2,stab:2},h:'นายกฯ ประกาศลาออกเพื่อรับผิดชอบ',r:'สังคมชื่นชมสปิริต · เลือกตั้งใหม่ทันที แต่ที่นั่งพรรคท่านจะไม่เกิน 230 ต้องจับมือพรรคร่วม'}; }
function resignOk(){ return typeof document!=='undefined'&&G.year>1&&G.year%4!==0&&G.resignT!==Math.ceil(G.year/4)&&!G.resignCap; }
function resignProxyChoice(){ return {t:'🎭 ลาออก แต่ตั้งคนของเราเป็นรองนายกฯ รักษาการ แล้วชักใยอยู่เบื้องหลังจนครบวาระ (ยังอยู่บนเส้นทางการเมือง · ไม่มีเลือกตั้งก่อนกำหนด · ฐานเสียงเดิมพอใจ แต่ฝ่ายตรงข้ามโกรธ · ใช้ได้ครั้งเดียว)',k:'grey',pc:0,legis:false,resign:'proxy',fx:{law:-3,img:-2},grp:{youth:8,indep:8},h:'นายกฯ ลาออก ตั้งคนสนิทรักษาการ',r:'ฐานเสียงเดิมพอใจที่ยังได้นโยบายเดิม แต่ทุกคนดูออกว่าใครคุมอยู่ ฝ่ายค้านโกรธจัด เสถียรภาพลดทุกปีจนถึงเลือกตั้ง'}; }
function pxOn(){ return !!(G&&G.proxy&&G.year<=G.proxy.till); }
function pxC(){ return G.proxy?PROXYC[G.proxy.c]:null; }
function pxMaxDelay(){ return Math.ceil(G.year/4)*4-G.year; }
/* จำกัดตัวเลือกตามรักษาการ และบอกความคิดในใจ */
function pxPref(e){ const C=pxC(); let best=-1; for(const k of C.like){ const i=e.c.findIndex(c=>c.k===k); if(i>=0){ best=i; break; } } return best>=0?best:0; }
function pxApply(e){ if(!pxOn()||!e||!e.c||e.c.length<2||e.campaign||e.pxDone||/การเลือกตั้ง/.test(e.cat||'')) return e; const C=pxC(), p=pxPref(e);
  const keep=[p,...e.c.map((_,i)=>i).filter(i=>i!==p)].slice(0,C.max).sort((a,b)=>a-b); const pc=e.c[p];
  e.c=keep.map(i=>({...e.c[i],pxPick:i===p})); e.pxDone=true; e.pxN=C.n; e.d=(e.d||'')+` · 🎭 ${C.n} (รองนายกฯ รักษาการ) คิดในใจ: "${PXTHINK[pc.k]||'ทางนี้ปลอดภัยสุด'}" อยากเลือก "${cutQ(pc.t,40)}${pc.t.length>40?'…':''}"`; return e; }
/* ผลรายปีและการหักหลัง */
function pxDirt(){ const grey=(G.log||[]).filter(l=>['grey','traffic','gamble'].includes(l.k)).length; return (G.walletDirty||0)>0||grey>=3||(G.strikeLog||[]).length>0||(G.fundTake||[]).length>0; }
function pxRisk(){ const P=G.proxy; if(!P) return 0; return P.def>=P.loyal?Math.min(.6,(P.def-P.loyal+10)/60):0; }
/* เลขาฯ รายงานพฤติกรรมรักษาการ */
function pxReport(){ const C=pxC(), P=G.proxy, p=pxRisk(), S=SEC(); G.proxy.rep=G.year; const lv=P.def>=P.loyal?'bad':P.def>=P.loyal-20?'warn':'ok';
  const msg=lv==='bad'?`"ท่าน{kq} ${C.n}เริ่มนัดคุยกับฝ่ายค้านลับๆ แล้ว ได้ข่าวว่าให้คนรวบรวมแฟ้มเรื่องของท่าน${pxDirt()?' ถ้าหักหลังจริง ท่านโดนดำเนินคดีแน่':' แต่ยังหาเรื่องฉาวท่านไม่เจอ'}{k}"`:lv==='warn'?`"${C.n}บ่นกับคนในทำเนียบว่าเบื่อเป็นหุ่นเชิด{k} ถ้าท่านสั่งสวนอีกสักสองสามครั้ง {me}ว่าน่ากังวล"`:`"${C.n}ยังเชื่อฟังท่านดี{k} ทุกเช้าโทรมาถามว่าวันนี้ท่านอยากให้ทำอะไร"`;
  const o=document.createElement('div'); o.className='overlay'; o.innerHTML=`<div class="sheet modal pmemo srmodal"><div class="pmhead"><span class="pmav">${S.i}</span><div><b>${secTitle()}</b><small>รายงานลับ: พฤติกรรมรองนายกฯ รักษาการ</small></div></div>
   <div class="pmbubble">${sx(msg)}</div>${pxBar()}
   <ul class="wlist"><li>🎭 รองนายกฯ รักษาการ: ${C.i} ${C.n} · ${C.role} · เลือกได้ไม่เกิน ${C.max} ข้อต่อวาระ</li><li>🗳️ เลือกตั้งปลายปีที่ ${P.till}</li><li>🗡️ โอกาสหักหลังปีนี้ ${Math.round(p*100)}%${p?(pxDirt()?' · ถ้าหักหลัง: ท่านถูกดำเนินคดี พ้นตำแหน่ง':' · ถ้าหักหลัง: ยุบสภาเลือกตั้งใหม่'):' (ยังไม่ถึงจุดที่จะหักหลัง)'}</li><li>💡 เลือกตามที่รักษาการอยากได้ ความกระด้างกระเดื่องลดลง 3 · สั่งสวน เพิ่มขึ้น 12</li></ul>
   <button class="u-w100 btn red" id="pxrok">รับทราบ</button></div>`;
  document.body.appendChild(o); o.querySelector('#pxrok').onclick=()=>o.remove(); }
/* เลือกตั้งก่อนกำหนด = นับเป็นการเลือกตั้งของสมัยนั้น (ไม่เลือกตั้งซ้ำปลายสมัย) */
function dropRegularElection(E,from){ return E.filter((e,i)=>i<from||!(e.campaign||(/การเลือกตั้ง/.test(e.cat||'')&&!/s(f)?$/.test(e.id||'')))); }
function pxIdeoSet(){ if(G.pxIdeo) return; const ks=Object.keys(PROXYC), pool=shuffle(PXIDEO.slice()); G.pxIdeo=Object.fromEntries(ks.map((k,i)=>[k,pool[i%pool.length]])); }
function pxWarnPut(){ if(typeof document==='undefined') return; document.querySelectorAll('.pxwarn').forEach(x=>x.remove()); const h=pxWarnBar(); if(!h) return; const sh=$app&&$app.querySelector('.sheet'); if(sh) sh.insertAdjacentHTML('afterbegin',h); }

/* ---- เลือกตั้งก่อนกำหนด: ตัดปีที่เหลือของสมัย ---- */
function termEnd(y){ return Math.ceil(y/4)*4; }
function snapJumpApply(){ if(!G.snapJump||G.year>G.snapJump) { G.snapJump=0; return; } const from=G.year, to=G.snapJump+1; G.year=to; G.snapJump=0; const sk=Array.from({length:to-from},(_,i)=>from+i); G.skipped=(G.skipped||[]).concat(sk);
  Object.values(G.hostEv||{}).forEach(H=>{ if(H.at>=from&&H.at<to) H.at=to; }); (G.hosts||[]).forEach(h=>{ if(h.due>=from&&h.due<to) h.due=to; });
  G.jumpMsg={sk,to,left:TOTAL_YEARS-(G.skipped||[]).length}; }

/* ---- นโยบายค้างจากก่อนเลือกตั้งก่อนกำหนด = วาระแรกของสมัยใหม่ ---- */
function carryEvent(){ const L=G.carryProm.filter(id=>PRD[id]); return {id:'carry_'+G.year,cat:'📜 นโยบายค้างจากรัฐบาลก่อน',yr:'วาระแรกหลังเลือกตั้งก่อนกำหนด',system:true,noatk:true,raw:true,title:'ประชาชนทวง: นโยบายที่สัญญาไว้ก่อนยุบสภา จะทำต่อหรือยกเลิก?',
  d:`ก่อนเลือกตั้งก่อนกำหนด รัฐบาลยังทำไม่เสร็จ ${L.length} ข้อ: ${L.map(id=>PRD[id].icon+' '+PRD[id].n).join(' · ')} · ฝ่ายค้านจับตาว่าท่านยุบสภาเพื่อหนีคำสัญญาหรือไม่`,
  c:[{t:'สานต่อทั้งหมด ประกาศว่าจะทำให้สำเร็จในสมัยนี้',k:'law',pc:2,fx:{pop:2},carry:'all',h:'รัฐบาลประกาศสานต่อนโยบายเดิมทุกข้อ',r:'ผู้สนับสนุนพอใจ แต่ภาระงานสมัยนี้หนักขึ้น'},
     {t:'สานต่อเฉพาะข้อที่ใช้เงินคลังน้อย ที่เหลือพับไว้',k:'tech',pc:1,fx:{},carry:'cheap',h:'รัฐบาลคัดนโยบายเดิมไปต่อบางข้อ',r:'กลุ่มที่ถูกพับนโยบายไม่พอใจ'},
     {t:'ยกเลิกทั้งหมด อ้างว่าสถานการณ์เปลี่ยนไปแล้ว',k:'nation',pc:0,fx:{},carry:'none',h:'รัฐบาลพับนโยบายเดิมทั้งหมด',r:'ถูกวิจารณ์ว่ายุบสภาเพื่อหนีคำสัญญา'}]}; }
function carryDrop(ids){ ids.forEach(id=>{ const P=PRD[id]; G.s.pop=clamp(G.s.pop-2); G.trust=clamp((G.trust??50)-6); const reg={}; for(const r in P.camp||{}) reg[r]=-Math.round(P.camp[r]); bumpRegion(reg); if(P.grp) grpReact({grp:Object.fromEntries(Object.entries(P.grp).map(([k,v])=>[k,-v]))}); }); }
function homeTopSet(o){ const E=Object.entries(o||{}).filter(([,v])=>v>0); if(!E.length) return []; const m=Math.max(...E.map(x=>x[1])), T=E.filter(x=>x[1]===m).map(x=>x[0]); return T.length<=2?T:[]; }
function homeCheck(){ const h=G.home; if(!h||G.homeDone) return !!G.homeDone; let ok=false;
  if((G.infra||[]).some(x=>x.done&&(x.regs||[]).includes(h)&&!(x.type==='mega'&&(x.regs||[]).length>1))) ok=true;
  if(!ok&&G.szone===h) ok=true;
  /* b223 · 4.1: นับเฉพาะผลงานที่ภาคบ้านเกิดเป็นผู้ได้ประโยชน์หลัก (อยู่ในกลุ่มภาคที่ได้มากที่สุด ไม่เกิน 2 ภาค) · นโยบายระดับประเทศที่หลายภาคได้เท่ากันไม่นับ (เดิมเรียงแล้วหยิบตัวแรก เสมอกันจึงขึ้นกับลำดับคีย์) */
  if(!ok) for(const pid in (G.pDone||{})){ const R=(typeof PROJREG!=='undefined'&&PROJREG[pid])||{}; if(homeTopSet(R).includes(h)&&G.pDone[pid].q>=0){ ok=true; break; } }
  if(!ok) ok=(G.everDone||[]).some(id=>homeTopSet((PRD[id]||{}).camp||{}).includes(h));
  if(ok){ G.homeDone=G.year; ach(`ทำผลงานให้บ้านเกิด${RG[h].n}สำเร็จ`); } return ok; }
function vipEvent(){ const L=TRIPC.filter(c=>!c.warOnly&&c.id!=='ph_war'); const C=pick(L), who=pick(VIPS); G.vipY=G.year; G.vipBan={c:C.id,until:G.year+3,n:C.n};
  G.s.intl=clamp(G.s.intl-5); G.s.img=clamp(G.s.img-6); if(C.nb&&G.rel[C.id]!==undefined) relAdd({[C.id]:-20}); else { G.tilt=G.tilt||{}; }
  return {id:'vip_'+G.year,cat:'🚨 วาระฉุกเฉินแห่งชาติ · ความมั่นคง',yr:`อาชญากรรม ${crimeV()}/100`,system:true,raw:true,urgent:30,title:`${C.i} ${who}ชาว${C.n}ถูกลอบยิงเสียชีวิตกลางกรุงเทพฯ`,
   d:`${C.n}เรียกทูตกลับประเทศและลดระดับความสัมพันธ์ทางการทูต (ความเชื่อมั่นโลก −5 ภาพลักษณ์ −6 แล้ว) · 3 ปีจากนี้ถ้าไปเจรจากับ${C.n} โอกาสสำเร็จไม่เกิน 45%`,
   c:[{t:`ขอโทษอย่างเป็นทางการ ชดเชยครอบครัว และเร่งจับคนร้ายภายใน 7 วัน`,k:'law',pc:5,fx:{cash:-2,intl:2,img:2,stab:1},h:'ไทยขอโทษและจับคนร้ายได้',r:'ความสัมพันธ์เริ่มฟื้น แต่ยังต้องใช้เวลา'},
      {t:`ตั้งทีมสอบสวนร่วมกับตำรวจ${C.n}`,k:'foreign',pc:4,fx:{intl:3,law:1},h:'สอบสวนร่วมสองประเทศ',r:'นานาชาติชื่นชมความโปร่งใส'},
      {t:'ปิดข่าว อ้างว่าเป็นความขัดแย้งส่วนตัว',k:'grey',pc:0,fx:{intl:-3,img:-2,cor:2},h:'รัฐบาลปิดข่าวคดีต่างชาติ',r:'สื่อต่างประเทศขุดต่อ ภาพไทยแย่ลงอีก'}],
   late:{t:'ไม่ได้ตัดสินใจทันเวลา',k:'nation',pc:0,fx:{intl:-4,img:-3},h:'รัฐบาลเงียบหลายวัน',r:'ต่างชาติมองว่าไทยไม่ปลอดภัย นักท่องเที่ยวยกเลิกทริปจำนวนมาก'}}; }
function overOf(c){ if(!c||!c.t||c.resign) return null; const t=c.t+' '+(c.h||''); for(const [re,n] of OVERREACH) if(re.test(t)) return n; return null; } /* แจกเงิน 10,000 บาท × 50 ล้านคน = 5 แสนล้าน = คลัง 16 */
function bahtTxt(u){ const m=Math.abs(u)*BAHT_PER_CASH; return m>=100000?`${(m/100000).toFixed(m>=1e6?0:1)} แสนล้านบาท`:m>=10000?`${Math.round(m/10000)} หมื่นล้านบาท`:`${Math.round(m/1000)} พันล้านบาท`; }
function handoutFix(c){ if(!c||!c.t||c._hf) return; const m=c.t.match(/แจก(?:เงิน)?[^0-9]{0,14}([\d,]{3,7})\s*บาท/); if(m&&c.fx&&c.fx.cash<0){ const amt=+m[1].replace(/,/g,''); if(amt>=500&&amt<=50000){ c.fx={...c.fx,cash:-Math.max(1,Math.round(16*amt/10000))}; } } c._hf=1; }
function unifyCashIcon(root){ if(!root) return; const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); const L=[]; while(w.nextNode()){ if(w.currentNode.nodeValue.includes('💸')) L.push(w.currentNode); } L.forEach(n=>n.nodeValue=n.nodeValue.replace(/💸\s?/g,'🏦')); }

/* ---- ช่องค้นหาแบบฉลาด ใช้ซ้ำได้ทุกที่ ---- */
function smartMatch(q,text){ const toks=q.toLowerCase().split(/\s+/).map(csNorm).filter(Boolean), t=csNorm(text); if(!toks.length) return 2; if(toks.every(k=>t.includes(k))) return 2; const syn=toks.map(csSyn); if(toks.every((k,i)=>syn[i].some(w=>t.includes(w)))) return 1; if(toks.some(k=>k.length>=4&&csBi(k).filter(b=>t.includes(b)).length/Math.max(1,k.length-1)>=.75)) return 1; return 0; }
function paheeOf(c){ return !!(c&&c.t&&!c.resign&&(PAHEE.test(c.t)||c.capOrg)); }
function overOf2(c){ if(!c||!c.t||c.resign) return null; const t=c.t+' '+(c.h||''); for(const [re,n] of OVR_SURE){ if(re.test(t)){ if(n==='IND'){ const O=OVR2.find(o=>o.re.test(t)); if(O) return {sure:1,org:O.org,n:ORGS[O.org].n}; const O2=Object.entries(ORGS).find(([k,v])=>v.re.test(t)); return O2?{sure:1,org:O2[0],n:O2[1].n}:{sure:1,n:'องค์กรอิสระ'}; } return {sure:1,n}; } } for(const [re,n] of OVR_GREY) if(re.test(t)) return {sure:0,n}; return null; }

/* ---- ภาคบ้านเกิด: จัดงานระดับโลก/งานใหญ่ในภาคนั้น 2 งาน ก็นับว่าสำเร็จ ---- */
function homeEvents(){ const h=G.home; if(!h) return 0; let n=0; (G.hosts||[]).forEach(x=>{ const H=(G.hostEv||{})[x.item]; if(H&&H.state==='done'&&SITES[x.site]&&SITES[x.site].r===h) n++; }); (G.gigs||[]).forEach(x=>{ if(x.done&&x.site&&SITES[x.site]&&SITES[x.site].r===h&&!/ไม่สำเร็จ|ล้มเหลว|ยกเลิก/.test(x.res||'')) n++; }); return n; }

/* ---- ประเทศที่มีคนสำคัญถูกลอบสังหาร: ไปเยือน/ลาพักร้อน/ติดต่อ แพงและเสี่ยงขึ้น ---- */
function vipBanned(id){ return G.vipBan&&G.vipBan.c===id&&G.year<=G.vipBan.until; }

/* ---- หน่วยเงิน ---- */

function moneyNote(){ return `<div class="moneynote">🏦 <b>อ่านตัวเลขเงิน:</b> ตัวเลขเงินทุกจุดเป็นบาท · เงินคลัง 1 หน่วยประมาณ 3.1 หมื่นล้านบาท · เช่น แจกคนละ 10,000 บาทให้ 50 ล้านคน ใช้ราว 5 แสนล้านบาท หรือเงินคลังราว 16 หน่วย</div>`; }
function spOf(c){ if(!c||!c.t||c.spl) return null; const o=overOf2(c); if(!o||o.sure) return null; const t=c.t+' '+(c.h||''); return SPLAW.find(x=>x.re.test(t))||null; }
function spEvent(S,src){ const k=S.kind; const legal={t:`ทำให้ถูกต้อง: ${k==='decree'?'ประกาศ':k==='martial'?'ขอให้ผู้บัญชาการทหารประกาศ':'เสนอ'} ${S.n}`,k:'law',pc:k==='act'?8:4,spl:1,fx:{law:1,stab:1},h:`${S.n}ผ่าน การใช้อำนาจมีกฎหมายรองรับ`,r:'ฝ่ายค้านโจมตี แต่ศาลรับรองความชอบด้วยกฎหมาย'};
  if(k==='decree'||k==='act') legal.legis=true; else if(k==='martial'){ legal.p=Math.max(.2,Math.min(.9,((G.milGov??40)+G.s.mil)/130)); legal.ff={law:-2,stab:-2,mil:-3}; legal.fh='กองทัพไม่ยอมประกาศตาม'; legal.fr='คำสั่งเมื่อกี้จึงกลายเป็นการใช้อำนาจเกินขอบเขต'; } else { legal.p=.7; legal.ff={law:-2,img:-1}; legal.fh='ก.ตร. ไม่เห็นชอบ'; legal.fr='คำสั่งไม่มีผลทางกฎหมาย'; }
  return {id:'spl_'+S.id+'_'+G.year+'_'+Math.floor(Math.random()*1e4),cat:'⚖️ วาระแทรก · กฎหมายพิเศษ',yr:`ต่อจากวาระ "${cutQ((src.title||''),30)}"`,system:false,raw:true,splaw:1,title:`ต้องใช้${S.n}รองรับคำสั่งเมื่อกี้`,
   d:`การตัดสินใจเมื่อกี้ทำได้ตามกฎหมายเฉพาะเมื่อมี${S.n} · ขั้นตอนจริง: ${S.how}`,
   c:[legal,{t:`ทำต่อโดยไม่มีกฎหมายรองรับ`,k:'grey',pc:0,spl:1,fx:{law:-3,cor:2,intl:-1},h:'รัฐบาลใช้อำนาจโดยไม่มีกฎหมายรองรับ',r:'นักกฎหมายเตือนว่าเสี่ยงถูกฟ้องและเป็นแฟ้มให้ฝ่ายค้าน'},{t:'ถอนคำสั่ง ยกเลิกการใช้อำนาจนี้',k:'nation',pc:0,spl:1,fx:{law:1,pop:-1,stab:-1},h:'รัฐบาลถอนคำสั่ง',r:'ดูไม่เด็ดขาด แต่ไม่ผิดกฎหมาย'}]}; }
function spStepEvent(S,src,i){ const st=SPSTEP[S.kind][i], tot=SPSTEP[S.kind].length, last=i===tot-1;
  const go={t:`ดำเนินขั้นตอน ${i+1}/${tot}: ${st.n}`,k:'law',pc:st.auto?2:st.legis?5:3,spl:1,spS:S.id,spI:i,fx:last?{law:2,stab:1}:{},h:last?`${S.n}มีผลตามกฎหมายแล้ว`:`ผ่านขั้นตอน ${i+1}/${tot}`,r:last?'คำสั่งก่อนหน้ามีกฎหมายรองรับครบถ้วน':`ขั้นตอนถัดไปจะแทรกเป็นวาระต่อทันที`};
  if(st.legis) go.legis=true; else if(st.sen){ go.p=Math.max(.3,typeof senFactor==='function'?senFactor():.8); } else if(st.mil){ go.p=Math.max(.2,Math.min(.9,((G.milGov??40)+G.s.mil)/130)); } else if(st.p) go.p=st.p;
  if(go.p!==undefined){ go.ff={law:-2,img:-1}; go.fh=`ไม่ผ่าน: ${st.n}`; go.fr='คำสั่งก่อนหน้าจึงไม่มีกฎหมายรองรับ'; }
  const C=[go]; if(i===0) C.push({t:'ทำต่อโดยไม่มีกฎหมายรองรับ',legis:false,k:'grey',pc:0,spl:1,fx:{law:-3,cor:2,intl:-1},h:'รัฐบาลใช้อำนาจโดยไม่มีกฎหมายรองรับ',r:'นักกฎหมายเตือนว่าเสี่ยงถูกฟ้อง และเป็นแฟ้มให้ฝ่ายค้าน'});
  C.push({t:'ถอนเรื่อง ยกเลิกคำสั่งนี้',k:'nation',pc:0,spl:1,fx:{law:1,pop:-1,stab:-1},h:'รัฐบาลถอนคำสั่ง',r:'ดูไม่เด็ดขาด แต่ไม่ผิดกฎหมาย'});
  return markLegis({id:`spl_${S.id}_${G.year}_${i}`,cat:`⚖️ วาระแทรก · ${S.n} (ขั้นตอน ${i+1}/${tot})`,yr:`ต่อจากวาระ "${cutQ((src.title||''),28)}"`,raw:true,splaw:1,spS:S.id,title:i===0?`ต้องใช้${S.n}รองรับคำสั่งเมื่อกี้`:`${S.n}: ${st.n}`,
   d:i===0?`คำสั่งเมื่อกี้ทำได้ตามกฎหมายเฉพาะเมื่อมี${S.n} · ขั้นตอนจริงมี ${tot} ขั้น: ${SPSTEP[S.kind].map((x,j)=>`${j+1}) ${x.n}`).join(' → ')} · ทุกขั้นจะแทรกเป็นวาระต่อกันจนจบ`:`ขั้นตอนที่ ${i+1} จาก ${tot} · ${st.n}`,c:C,_src:src.title}); }

/* ---- 128) เสนอเจ้าภาพจากแฟ้มเลขา: ข้ามไปหน้าแรกของการประมูลเลย · แฟ้มเลขาย่อเก็บได้ ---- */
function hostPickId(){ try{ const can=MISSIONS.filter(M=>HOSTM.includes(M.id)&&hostWhen(M).ok&&missionStatus(M)==='ok'); const S=hostSuggest&&hostSuggest(); const x=can.find(m=>m.id===S)||can[0]; return x?x.id:null; }catch(e){ return null; } }

/* ---- 3) ชื่อนายกฯ เต็มทั้งเกม (CSS) · 241) ชื่อร่างที่ถูกตีตกใช้ชื่อนโยบาย ---- */
function billNameOf(ev,ch){ if(ev&&ev.billOf&&PRD[ev.billOf]) return PRD[ev.billOf].n; if(ev&&ev.splaw&&ch&&ch.spS!==undefined){ const S=SPLAW.find(x=>x.id===ch.spS); if(S) return S.n+(ev._src?` รองรับคำสั่งในวาระ "${String(ev._src).replace(/^[^ก-๙A-Za-z0-9]+/,'')}"`:''); } if(ch&&/^(ดำเนินการครบ|ผ่านครบ|รวบ|(ออก|เสนอ|ประกาศ).+ให้ถูกขั้นตอน)/.test(ch.t||'')&&ev&&ev.title) return String(ev.title).replace(/^[^ก-๙A-Za-z0-9"“]+/,''); if(ev&&ev.custom&&ev.custom.n) return ev.custom.n;
  if(/^(ผลักดัน|ดีล|ถอน|เสนอ|ยื่น|โหวต|ล็อบบี้)/.test(ch.t||'')) return String(ev.title||ch.t).replace(/^[^ก-๙A-Za-z0-9"“]+/,'').replace(/^สภาพิจารณาร่าง\s*/,'').replace(/^["“]|["”]$/g,''); return ch.t; }
function safeBad(k,v){ const S=SAFE[k]; if(!S) return false; return S.hi?v>S.v:v<S.v; }
function grpStart(){ const B={}; [GAFF2.ideo[G.ideo],GAFF2.gender[G.gender],GAFF2.home[G.home]].forEach(A=>{ for(const k in A||{}) B[k]=(B[k]||0)+A[k]; });
  GROUPS.forEach(g=>{ const b=Math.max(-10,Math.min(10,B[g.id]||0)); G.grp[g.id]=50-b; }); G.grpInit=true; G.grpBase={...B}; }

/* ---- 143) ปีแรกสมัยแรก: วาระมรดกรัฐบาลก่อนไม่เกิน 4 เรื่อง ---- */
function isLegacyEv(e){ return /รัฐบาลก่อน/.test(e.cat||'')||/^leg_|^carry_/.test(e.id||''); }

/* ---- 162) มาราธอนระดับประเทศที่เอกชนขอแรงรัฐ ---- */
function maraPvtEvent(){ return {id:'mara_pvt_'+G.year,raw:true,cat:'กีฬาและการท่องเที่ยว · เอกชนขอแรงรัฐ',yr:'งานวิ่งมาราธอนระดับประเทศ',title:'🏃 เอกชนไทยจัดมาราธอนนานาชาติ ขอรัฐช่วยปิดถนนและดูแลความปลอดภัย',
  d:'ผู้จัดงานวิ่งรายใหญ่และสปอนเซอร์ไทยเตรียมจัดมาราธอนระดับประเทศ นักวิ่งไทยและต่างชาติหลายหมื่นคน ขอให้รัฐช่วยปิดถนน ตำรวจจราจร หน่วยแพทย์ และช่วยโปรโมตการท่องเที่ยว แต่คนเมืองบางส่วนบ่นเรื่องรถติด',c:[
  {t:'สนับสนุนเต็มที่ ปิดถนน ตำรวจ หน่วยแพทย์ และให้ ททท. โปรโมตทั่วโลก',k:'tech',pc:3,fx:{cash:-1,eco:1,img:2,pop:1,intl:1},grp:{biz:-3},h:'มาราธอนนานาชาติจัดสำเร็จ โรงแรมเต็ม',r:'นักวิ่งต่างชาติเที่ยวต่อหลายวัน ภาพลักษณ์ไทยดีขึ้น'},
  {t:'ช่วยเฉพาะปิดถนนและความปลอดภัย ค่าใช้จ่ายอื่นให้เอกชนออกเอง',k:'law',pc:1,fx:{img:1,eco:1},h:'มาราธอนจัดได้ด้วยแรงเอกชน',r:'ประหยัดงบ งานเรียบร้อยแต่ไม่ยิ่งใหญ่'},
  {t:'ไม่สนับสนุน กลัวรถติดและเสียงบ่น',k:'nation',pc:0,fx:{img:-1},grp:{biz:2},h:'ผู้จัดย้ายมาราธอนไปจัดที่ปีนัง',r:'เพื่อนบ้านได้นักวิ่งและนักท่องเที่ยวไปแทน'}]}; }
function doMara(r,k){ const M=MARA[k]; if(!M||G.maraY===G.year||G.pc<M.pc||G.s.cash<M.cash+5) return false; G.pc=pcClamp(G.pc-M.pc); G.s.cash=clamp(G.s.cash-M.cash); for(const x in M.fx) G.s[x]=clamp(G.s[x]+M.fx[x]); bumpRegion({[r]:M.rp}); G.maraY=G.year; G.maraR=r; (G.log=G.log||[]).push({year:G.year,ev:'งานวิ่งมาราธอน',ch:`${RG[r].n} · ${M.n}`,k:'tech',ok:true}); return true; }

/* ---- 167) เลือกนโยบายปฏิรูปใหญ่ไว้ → ใบ้ตัวเลือกวาระที่ช่วยการปฏิรูปนั้น จนกว่าจะสำเร็จ ---- */
function refGoals(){ const P=id=>(G.promises||[]).some(p=>p.id===id&&!p.done), L=[]; if(P('milreform')&&!G.milReform&&!G.noMilReform) L.push('mil'); if(P('charter')&&!G.charterDone) L.push('charter'); if(P('unicam')&&!(G.sen&&G.sen.type==='none')) L.push('sen'); return L; }
function refHelp(c){ if(!c||!c.t||c.resign) return null; const L=refGoals(); if(!L.length) return null;
  if(L.includes('mil')&&((c.fx&&c.fx.mil>0)||c.k==='mil')&&(G.milGov??40)<60) return {g:'mil',t:`🧭 ช่วยปฏิรูปกองทัพ: กองทัพใกล้ชิดรัฐบาล +2 (ต้องถึง 60 · ตอนนี้ ${Math.round(G.milGov??40)})`};
  const calm=(c.sen>0)||(c.pty&&Object.values(c.pty).some(o=>o&&o.h<0))||(c.fac&&Object.values(c.fac).some(v=>v>0));
  const g=L.find(x=>x==='charter'||x==='sen'); if(g&&calm&&((G.refPush||{}).charter||0)<10) return {g:'charter',t:`🧭 ช่วย${g==='sen'?'ยกเลิก ส.ว.':'แก้รัฐธรรมนูญ'}: สภา/ส.ว. หนุนร่างปฏิรูปมากขึ้น โอกาสผ่าน +1%`};
  return null; }
function legalForm(c){ if(!c||!c.t) return 'admin'; if(c.resign) return 'admin'; if(LF_OVR[c.t]) return LF_OVR[c.t]; const t=(c.t||'')+' '+(c.h||'');
  if(/รัฐธรรมนูญ/.test(t)&&/แก้|ร่าง|ยกเลิก|ฉบับ|บัญญัติ|ประชามติ/.test(t)) return 'charter';
  if(/พ\.ร\.ก\.|พระราชกำหนด|ประกาศ(ภาวะ|สถานการณ์)ฉุกเฉิน/.test(t)) return 'decree';
  if(/พ\.ร\.ฎ\.|พระราชกฤษฎีกา|ยุบสภา|ลดหย่อน|ภาษีมูลค่าเพิ่ม|VAT/.test(t)) return 'royal';
  if(/(FTA|หนังสือสัญญา|สนธิสัญญา|ความตกลง(การค้า|ทางการค้า|หุ้นส่วน)|ปักปันเขตแดน|อนุสัญญา|MOU 44|MOU 2544)/.test(t)&&/ลงนาม|ให้สัตยาบัน|เข้าร่วม|ภาคยานุวัติ|เดินหน้าเจรจาตาม|ตกลง|แบ่งผลประโยชน์/.test(t)) return 'treaty';
  if(/ระเบียบสำนักนายก|คำสั่งนายก|คำสั่งสำนักนายก/.test(t)) return 'pm';
  if(/กฎกระทรวง|ประกาศกระทรวง|ระเบียบกระทรวง|กสทช|ประกาศกรม|ปลดล็อก(?!.*(กฎหมาย|พ\.ร\.บ))/.test(t)) return 'ministry';
  if(LF_ACT.test(t)&&!/ไม่ต้องแก้กฎหมาย|ไม่ออกกฎหมาย|ชะลอ|ถอนร่าง/.test(t)) return 'act';
  /* b223b · Task 1: ตัวเลือกที่ไม่เข้าเกณฑ์ไหนเคยตกไปเป็น "มติ ครม." ทั้งหมด (189 ตัวเลือก) · แยกงานที่ไม่ต้องใช้มติ ครม. ออกก่อน
     การทูตเบื้องต้น (หนังสือประท้วง เรียกร้อง ยกเรื่องในเวทีอาเซียน เรียกทูต) = อำนาจกระทรวงการต่างประเทศ · เว้นเมื่อผูกเงิน/ข้อตกลง/กำลัง/มาตรการตอบโต้
     บังคับใช้กฎหมายเดิมกับพื้นที่บุกรุก (ยึดคืน) = อำนาจหน่วยงานตามกฎหมายเดิม · ใช้งบกลางฉุกเฉิน/ทุ่มงบ/ลงนาม/กู้ ยังเป็นมติ ครม. */
  if(LF_NONE.test(c.t||'')&&!/ลงทุน|แต่|บังคับ|ตั้ง|สร้าง/.test(c.t||'')) return 'none';
  if(LF_ENF.test(t)&&!/ตัดไฟ|สินเชื่อ|อำนาจพิเศษ|งบ|ทุ่ม|กองทุน|ตั้งหน่วย|ตั้งศูนย์|ตั้งองค์กร|ออกมาตรฐาน|กฎหมาย/.test(t)) return 'admin';
  if(LF_MFA.test(t)&&!LF_MFA_NOT.test(t)) return 'mfa';
  if(/ยึดคืนพื้นที่|ยึดคืนป่า|ยึดคืนที่ดิน/.test(t)&&!/งบ|ชดเชย|จัดซื้อ|สร้าง/.test(t)) return 'admin';
  if(LF_NOLAW.test(t)) return 'admin';
  return 'cabinet'; }
/* ไม่ใช่การตัดสินใจของรัฐบาลที่ต้องมีรูปแบบทางกฎหมาย: ไม่ทำ/รอ/ปล่อยตลาด/วางตัวเป็นกลาง/สู้คดีของตัวเอง/เรื่องพรรคหรือส่วนตัว/ขอองค์กรอิสระ/ตามกระบวนการสภาปกติ → ไม่แสดงป้าย */
const LF_NONE=/^(ปล่อย(ให้|ตาม)|ซื้อเวลา|รอให้|วางตัวเป็นกลาง|ไม่ทำ|คงงบเดิม|สู้คดี|ยอมให้ตรวจสอบ|ขาย และจ่ายภาษี|ตั้งพรรคใหม่|ให้กรรมาธิการ|ขอให้แบงก์ชาติ|ขอเลื่อน)/;
/* บังคับใช้กฎหมายเดิมโดยตำรวจ/อัยการ/หน่วยงาน (ไม่ตั้งหน่วยใหม่ ไม่ใช้งบก้อนใหม่) = อำนาจบริหารตามกฎหมายเดิม */
const LF_ENF=/ปราบ|ตำรวจ|ดำเนินคดี|บังคับใช้กฎหมาย|ล่าเครือข่าย|ยึดทรัพย์|ใช้ระบบเลขบัตรประชาชนตรวจ/;
/* b223c · ตรวจป้าย "มติ ครม." ทีละตัวเลือกตาม พ.ร.ฎ. ว่าด้วยการเสนอเรื่องและการประชุมคณะรัฐมนตรี พ.ศ. 2548 ม.4 (13 ประเภทเรื่องที่ต้องเสนอ ครม.)
   เกณฑ์: ใช้เงินนอกงบที่อนุมัติ (ม.4(11)) · โครงการลงทุนใหญ่ (ม.4(8)) · ผูกพันระหว่างประเทศ (ม.4(7)) · กฎหมายให้เป็นอำนาจ ครม. (ม.4(1)) · นโยบายข้ามกระทรวงที่นายกฯ เสนอ (ม.4(12)) = มติ ครม.
   งานในอำนาจหน่วยงานเดียวภายในงบเดิม · ประกาศกระทรวง/กรม · คณะกรรมการตามกฎหมายเฉพาะ · องค์กรอิสระ · ไม่ใช่การกระทำของรัฐ = ไม่ใช่มติ ครม. (ตัวเลือกที่ใช้เงินในเกม 1 หน่วย ≈ 3.1 หมื่นล้านบาท ถือว่าเกินงบหน่วยงาน) */
const LF_OVR={
 /* อำนาจหน่วยงานตามกฎหมายเดิม ภายในงบเดิม */
 'วางบิ๊กแบ็กปกป้องกรุงเทพฯ ชั้นใน ผันน้ำไปทุ่งรอบนอก':'admin','สั่งตำรวจกันกลุ่มติดอาวุธออก ตรวจสอบข้อเท็จจริงตามกฎหมาย':'admin','ปราบปรามหวยเถื่อนและบ่อนทั่วประเทศ':'admin','ให้ศาลออกคำสั่ง ตำรวจบังคับใช้กฎหมาย':'admin',
 'ส่งเสริมแบบสมัครใจ เคารพความหลากหลาย':'admin','เน้นข้าวพรีเมียมและข้าวอินทรีย์ ไม่แข่งด้านราคา':'admin','เปิดรับนักดำน้ำและผู้เชี่ยวชาญจากทั่วโลก ร่วมบัญชาการ':'admin','จัดอบรมวินัยการเงินให้ครู':'admin',
 'ปล่อยตลาดปรับตัวเอง ดึงบริษัท AI มาลงทุน':'admin','ตรวจสอบทรัพย์สินวัดทุกแห่งด้วยระบบบัญชีมาตรฐาน':'admin','หาตลาดใหม่ในตะวันออกกลางและอินเดีย':'admin','สอนความรู้ทางการเงินในโรงเรียน':'admin','รับรองเป็นกีฬา ตั้งลีกอาชีพ':'admin',
 'ห้ามรถส่วนบุคคลรับจ้าง':'admin','ปล่อยให้ขึ้นตามแผน แต่บังคับให้เปิดแผนลงทุนสนามบินต่อสาธารณะทุกปี':'admin','โปรโมตแหล่งท่องเที่ยวใหม่ของไทยทั่วโลก':'admin','ทำแพ็กเกจร่วมกับแหล่งท่องเที่ยวใหม่หลายแห่ง':'admin',
 'ประกาศความจริง ทำลายไก่ในพื้นที่เสี่ยงทั้งหมด':'admin','ใช้งบปกติของหน่วยงาน ไม่เพิ่มงบ':'admin','จับคู่ผู้ส่งออกเอกชนกับสหกรณ์บนพื้นที่สูง':'admin',
 /* ประกาศ/กฎกระทรวง/ประกาศกรม */
 'ทำประเมินผลกระทบสุขภาพเต็มรูปแบบตามรัฐธรรมนูญ':'ministry','กดดันประเทศเพื่อนบ้านผ่านอาเซียน แบนข้าวโพดนำเข้าจากพื้นที่เผา':'ministry','แบนรถดีเซลเก่าเข้าเมืองชั้นใน บังคับน้ำมันมาตรฐานยูโร 5':'ministry',
 'ทบทวนผังเมืองทั่วประเทศ แยกโรงงานอันตรายออกจากชุมชน':'ministry','ห้ามนำเข้าขยะพลาสติกและอิเล็กทรอนิกส์':'ministry','ปิดอ่าวฟื้นฟูจนกว่าปะการังจะกลับมา':'ministry','ห้ามนำเข้าข้าวโพดจากแปลงที่เผา ตรวจย้อนกลับห่วงโซ่':'ministry',
 'ควบรวมโรงเรียนเล็กเข้าด้วยกัน':'ministry','ห้ามเผา แบนการนำเข้าข้าวโพดจากพื้นที่เผา':'ministry','ตั้งกลไกตรวจสอบท้องถิ่นและสภาพลเมือง':'ministry',
 /* คณะกรรมการตามกฎหมายเฉพาะ: คณะกรรมการค่าจ้าง (พ.ร.บ.คุ้มครองแรงงาน) · กบน. (พ.ร.บ.กองทุนน้ำมันเชื้อเพลิง) */
 'ทยอยขึ้นรายจังหวัดตามผลิตภาพ ผูกกับการฝึกทักษะ':'board','ลอยตัวราคาตามตลาดโลก':'board',
 /* มติ สมช. 4 ก.พ. 2568 ตัดไฟ/อินเทอร์เน็ต/น้ำมัน 5 จุดชายแดนเมียนมา */
 'ตัดไฟ น้ำมัน อินเทอร์เน็ตข้ามแดน ร่วมจีนและเมียนมาปราบ':'nsc',
 /* องค์กรอิสระ: กสทช. ตัดสินการควบรวมกิจการโทรคมนาคม */
 'อนุญาตแบบมีเงื่อนไข คุมเพดานราคา':'indep',
 /* ระเบียบ/คำสั่งนายกฯ: ระเบียบสำนักนายกฯ ว่าด้วยการออกโฉนดชุมชน พ.ศ. 2553 · คำสั่งอำนาจพิเศษ */
 'ออกโฉนดชุมชน ให้อยู่ได้แต่ห้ามขาย':'pm','ใช้อำนาจพิเศษสั่งปิดเหมืองทันที':'pm',
 /* องค์การมหาชนตั้งด้วย พ.ร.ฎ. (พ.ร.บ.องค์การมหาชน พ.ศ. 2542) */
 'ตั้งองค์กรอิสระ งบหมื่นล้าน หนุนภาพยนตร์ เพลง อาหาร กีฬา':'royal',
 /* ไม่ใช่การตัดสินใจของรัฐบาล */
 'ยืนยันจัดเลือกตั้งตามรัฐธรรมนูญแม้ถูกขัดขวาง':'none','รัดเข็มขัด รักษาวินัยการคลัง':'none','ตั้งพรรคใหม่ ย้ายสมาชิกทั้งหมด':'none','ใช้วีรกรรมเสรีไทยสร้างฐานการเมืองพลเรือน':'none',
 /* b223c · ต้องออก พ.ร.บ. หรือรัฐสภาต้องเห็นชอบตามกฎหมายจริง → ผ่านการลงมติในสภา (และ ส.ว.) จริงในเกม
    FTA (รธน. ม.178) · อายุเกษียณข้าราชการ/กองทุนบังคับออม/ประกันสังคม (พ.ร.บ.บำเหน็จบำนาญ · พ.ร.บ.ประกันสังคม) · เซ็นเซอร์ (พ.ร.บ.ภาพยนตร์และวีดิทัศน์ 2551)
    ผู้ว่าฯ เลือกตั้ง/เขตปกครองพิเศษ (พ.ร.บ.ระเบียบบริหารราชการแผ่นดิน) · ยุบรวมส่วนราชการ (พ.ร.บ.ปรับปรุงกระทรวง ทบวง กรม) · จำกัดเวลาเล่นเกมเด็ก (ต้องมีกฎหมายใหม่) · เข้าร่วม UN (หนังสือสัญญา) */
 'ใช้เวทีปิดดีลการค้าเสรีกับมหาอำนาจ':'treaty','ใช้โอกาสเข้าร่วมสหประชาชาติ':'treaty',
 'ขยายอายุเกษียณ ตั้งกองทุนบังคับออม':'act','ปลดล็อกการเซ็นเซอร์และกฎหมายที่จำกัดคนทำงานสร้างสรรค์':'act','ยกเลิกกองเซ็นเซอร์ ใช้ระบบจัดเรตแทน':'act','นำร่องห้าจังหวัด ประเมินผลก่อนขยาย':'act',
 'ตั้งเขตปกครองพิเศษ ให้ประชาชนเลือกผู้บริหาร':'act','ทดลองในระดับอำเภอก่อน':'act','ยุบรวมหน่วยงานซ้ำซ้อน เปลี่ยนเป็นบริการดิจิทัลทั้งหมด':'act','ขยายอายุเกษียณเป็น 63 ปี ปฏิรูปประกันสังคม':'act',
 'สนับสนุนแต่จำกัดเวลาเล่นเด็ก':'act','เสนอร่างแยกประกันสังคมเป็นองค์กรอิสระ ผู้ประกันตนเลือกบอร์ด':'act',
 /* ผูกงบ อพยพคนไทย และสำรองพลังงานของชาติ = มติ ครม. */
 'เรียกทูตประท้วง เตรียมแผนอพยพคนไทยและสำรองพลังงาน':'cabinet',
 /* b223d · หลังสภาคว่ำ พ.ร.ก.: ยุบสภา = พ.ร.ฎ. ยุบสภา · รมว. ลาออก/อยู่ต่อ = ไม่ใช่การออกกฎหมาย */
 'ยุบสภา คืนอำนาจให้ประชาชนตัดสิน':'royal','ให้รัฐมนตรีว่าการกระทรวงการคลังลาออกรับผิดชอบ':'none','อยู่ต่อโดยไม่แสดงความรับผิดชอบ':'none','เสนอรัฐสภาพิจารณาตามขั้นตอน':'none','ชี้แจงความจำเป็นเต็มที่ และเจรจาพรรคร่วมก่อนลงมติ (โอกาสผ่าน +12%)':'none'};
const LF_MFA=/ยื่นหนังสือประท้วง|หนังสือประท้วง|ประท้วง(อย่างเป็นทางการ|รัฐบาล|ประเทศ|อินโดนีเซีย|มาเลเซีย|กัมพูชา|เมียนมา|ลาว|จีน)|เรียกร้อง(ประเทศ|อาเซียน|รัฐบาล|ให้อาเซียน)|ยก(เรื่อง)?ขึ้น.{0,24}อาเซียน|ยื่นเรื่องต่ออาเซียน|เรียกทูต|ทูต.{0,12}(เข้าพบ|ชี้แจง)/;
const LF_MFA_NOT=/อพยพ|สำรอง|กู้|ลงนาม|ฐานทัพ|ส่งทหาร|ซื้อ|สร้าง|ยกเว้นภาษี|ตัด(ไฟ|น้ำมัน|อินเทอร์เน็ต)|แบน|คว่ำบาตร|ปิดด่าน|งบ|เงินช่วย/;
function lfApply(c){ if(!c||!c.t) return; c.lf=legalForm(c); if(LF_OVR[c.t]){ const was=c.legis; c.legis=!!LF[c.lf].legis; if(was&&!c.legis) c._lh=1; return; } if(c._la){ const was=c.legis; c.legis=!!LF[c.lf].legis; if(was&&!c.legis) c._lh=1; } }
function anticorOf(c){ if(!c||!c.t||['grey','gamble','traffic'].includes(c.k)) return false; const t=c.t+' '+(c.h||''); if(/ไม่(ตรวจ|เปิดเผย|ปราบ)|ปิดข่าว|ล้มคดี/.test(t)) return false; return ANTICOR.test(t); }
function senBias(c){ const S=G.sen&&SENBIAS[G.sen.type]; if(!S||!c) return 1; const t=(c.t||'')+' '+(c.h||'');
  const hate=(S.hate&&S.hate.test(t))||(S.hateK||[]).includes(c.k), like=(S.like&&S.like.test(t))||(S.likeK||[]).includes(c.k); return hate&&!like?1.6:like&&!hate?.5:1; }
function senVetoP(c){ if(!G.sen||G.sen.type==='none') return 0; let p=.3*senBias(c&&c.refm?{...c,k:'law'}:c)*(1.3-.6*senS()); if(G.sen.weak) p*=.5; /* b237: ร่างที่ประชามติหนุนหลัง ส.ว. ค้านยากกว่า */ if(c&&c.refm) p*=.5; return Math.max(.05,Math.min(.6,p)); }
function charterP(){ const hc=houseChance(), sf=(G.sen&&G.sen.type!=='none')?senFactor('charter'):hc; return Math.max(.1,Math.min(1,.55*hc+.45*sf)); }
function senResolve(q,now){ G.senQ=(G.senQ||[]).filter(x=>x!==q); const veto=Math.random()<q.p; const S=SENT[G.sen&&G.sen.type]||{n:'วุฒิสภา'};
  if(veto){ for(const k in q.fx||{}) if(G.s[k]!==undefined) G.s[k]=clamp(G.s[k]-q.fx[k]); if(q.ch&&q.ch.hRight&&G.hRights) G.hRights=G.hRights.filter(x=>x!==q.ch.hRight); /* b214: ส.ว. ยับยั้งภายหลัง = ยังไม่มีสิทธิ์รักษาใหม่ */ G.s.stab=clamp(G.s.stab-2); stressAdd(3); (G.log=G.log||[]).push({year:G.year,ev:q.n,ch:'ส.ว. ยับยั้งร่าง',k:'law',ok:false});
    if(G.turnEvents&&evIndex<G.turnEvents.length&&q.ev&&q.ch){ try{ G.turnEvents.splice(evIndex+1,0,billFailEvent(q.ev,q.ch,true)); }catch(e){} } }
  else (G.log=G.log||[]).push({year:G.year,ev:q.n,ch:'ผ่านทั้ง 2 สภา ประกาศใช้',k:'law',ok:true});
  let amsg=''; if(q.act){ if(!veto){ actApply(q); amsg=G.flash||''; if(!now) G.flash=null; } else { amsg='ร่างยังไม่มีผลบังคับใช้ ทุนการเมืองที่ใช้ไปสูญเปล่า เสถียรภาพ −2 เสนอใหม่ได้'; if(now) G.flash=`🛑 ส.ว. ยับยั้ง${q.n} · ${amsg}`; } }
  if(typeof document!=='undefined'&&!now&&!veto&&q.ev&&/^bb/.test(q.ev.id||'')){ toast('📜 ร่าง พ.ร.บ.งบประมาณผ่านความเห็นชอบทั้ง 2 สภาแล้ว'); }
  else if(typeof document!=='undefined'&&!now){ const o=document.createElement('div'); o.className='overlay senres';
    o.innerHTML=`<div class="sheet modal"><small class="srk">ผลลงมติ · ${esc(S.n)}</small><h2 class="annh">${esc(q.n)}</h2><div class="srv"><span class="apstamp ${veto?'no':''}">${veto?'✖ ยับยั้ง':'✔ เห็นชอบ'}</span></div>
     <p class="u-tc">${amsg?esc(amsg):veto?`ผลของนโยบายถูกยกเลิก · 🏛️ เสถียรภาพ −2${G.turnEvents&&evIndex<G.turnEvents.length?'<br>เรื่องถัดไป: จะเดินต่ออย่างไร':''}`:'ประกาศใช้เป็นกฎหมายแล้ว ผลที่เลือกไว้คงอยู่'}</p>
     <button class="u-w100 btn red" data-close="1">รับทราบ</button></div>`; document.body.appendChild(o); o.querySelector('[data-close]').onclick=()=>o.remove();
    /* อยู่หน้าปีงบประมาณ: ตัวเลขด้านหลังต้องตรงกับผลที่เพิ่งมีผล */ if(q.act&&document.getElementById('ytabs')&&document.querySelectorAll('body > .overlay').length===1){ const y=scrollY; renderYear(null); scrollTo(0,y); } }
  senQBar(); return veto; }
function senTick(){ if(!G||!G.senQ||!G.senQ.length){ senQBar(); return; } const now=Date.now(); G.senQ.slice().forEach(q=>{ if(now>=q.until) senResolve(q); }); senQBar(); }
function senFlush(){ (G&&G.senQ||[]).slice().forEach(q=>senResolve(q,true)); }

/* ---- New 1) สัญญาหาเสียงที่ต้องผ่านสภา: ประชาพิจารณ์ + ประชามติ (บังคับ) · ประชามติ 70% ส.ส. 20% ส.ว. 10% ---- */
function refP(pid){ const P=PRD[pid]||{}; const gs=Object.keys(P.grp||{}); const L=(gs.length?gs:Object.keys(G.grp)).map(k=>100-(G.grp[k]||50)); const sat=L.reduce((a,b)=>a+b,0)/Math.max(1,L.length);
  return Math.max(.1,Math.min(.95,.12+.55*sat/100+.33*G.s.pop/100)); }
function promVoteP(pid,deal){ const r=refP(pid), hc=deal?1:houseChance(), hasSen=G.sen&&G.sen.type!=='none', sf=hasSen?(deal?Math.min(1,senFactor()+.05):senFactor()):0;
  const p=.7*r+.3*hc; return {p:Math.max(.08,Math.min(.97,p)),r,hc,sf,hasSen}; }

/* ---- 62 · 193) ตั้งกระทรวงใหม่ = เสนอร่าง พ.ร.บ. เข้าวาระ ใช้กลไกสภา ผลและเหตุผลแสดงเมื่อถูกตีตก ---- */
function nmApply(id){ const M=NEWMIN.find(m=>m.id===id); if(!M||G.newMin.includes(id)||G.newMin.length>=MAXNEWMIN) return false; G.s.cash=clamp(G.s.cash-6); G.newMin.push(id); G.dev[id]=45; G.bud[id]=1; ach(`ตั้ง${M.n}`); G.log.push({year:G.year,ev:'ปรับโครงสร้างราชการ',ch:`ตั้ง${M.n}`,k:'tech',ok:true,harm:[]}); return true; }
function nmBillEvent(id){ const M=NEWMIN.find(m=>m.id===id); return {id:'nmbill_'+id+'_'+G.year,raw:true,nmOf:id,billName:`ร่าง พ.ร.บ.ปรับปรุงกระทรวง ทบวง กรม (ตั้ง${M.n})`,cat:'สภา · ร่าง พ.ร.บ.ตั้งกระทรวงใหม่',yr:`วาระแทรกปีที่ ${G.year} · เสนอตามคำแนะนำเลขาฯ`,title:`${M.i} สภาพิจารณาร่างตั้ง${M.n}`,
  d:`ตั้งกระทรวงใหม่ต้องแก้ พ.ร.บ.ปรับปรุงกระทรวง ทบวง กรม จึงต้องผ่านสภาผู้แทนฯ และวุฒิสภา · ${esc(M.why||'')}`,c:[
  {t:`เสนอร่าง พ.ร.บ. ตั้ง${M.n}`,k:'tech',pc:15,legis:true,lf:'act',nmCreate:id,fx:{},h:`สภาผ่านร่างตั้ง${M.n}`,r:'กระทรวงใหม่เริ่มทำงานพร้อมงบ "เพิ่ม" ปรับได้ในแท็บงบ'},
  {t:'ถอนร่างไปปรับปรุงก่อน',k:'nation',pc:0,fx:{},h:'รัฐบาลถอนร่างตั้งกระทรวง',r:'เสนอใหม่ได้ภายหลัง'}]}; }

/* ---- 131) แก้รัฐธรรมนูญทั้งฉบับสำเร็จ = ปฏิรูปใหญ่ทุกเรื่องสำเร็จตามไปด้วย มีผลทันที ---- */
function charterCascade(){ if(!G.charterDone||G.cascaded) return []; G.cascaded=G.year; const L=[];
  if(G.sen&&G.sen.type!=='none'){ G.sen.type='none'; G.sen.reform='abolish'; G.sen.mood=0; G.s.cash=clamp(G.s.cash+5); L.push('🏛️ ยกเลิกวุฒิสภา สู่สภาเดี่ยว'); try{ fulfillPromise('unicam',true); }catch(e){} }
  if(!G.milReform){ G.milReform=G.year; G.coupHeat=0; G.milRoy=Math.max(0,(G.milRoy??50)-15); G.s.law=clamp(G.s.law+3); L.push('🪖 ปฏิรูปกองทัพ'); try{ fulfillPromise('milreform',true); }catch(e){} }
  G.rref=G.rref||[]; RREF.forEach(R=>{ if(!G.rref.includes(R.id)){ G.rref.push(R.id); for(const k in R.fx||{}) G.s[k]=clamp(G.s[k]+R.fx[k]); } }); L.push('👑 ปฏิรูปสถาบันฯ ครบทุกเรื่อง');
  if(!G.anticorDone){ G.anticorDone=G.year; G.s.cor=clamp(G.s.cor-10); L.push('🧹 ปราบคอร์รัปชันเชิงโครงสร้าง คอร์รัปชัน −10'); try{ fulfillPromise('anticor',true); }catch(e){} }
  ach('รัฐธรรมนูญใหม่: ปฏิรูปใหญ่ทุกเรื่องสำเร็จพร้อมกัน'); return L; }
function ptyFix(){ if(!G||!G.pty) return; NEWPTY.forEach(p=>{ if(!G.pty[p.id]) G.pty[p.id]={h:p.id==='misc'?30:35,m:0}; if(G.seats&&G.seats[p.id]===undefined) G.seats[p.id]=0; }); }
function doVanity(id,fr){ const V=VANITY.find(x=>x.id===id); G.vanity=G.vanity||{}; if(!V||G.vanity[id]||G.pc<V.pc||G.s.cash<V.cash+5) return false; G.pc=pcClamp(G.pc-V.pc); G.s.cash=clamp(G.s.cash-V.cash); G.s.pop=clamp(G.s.pop+V.pop); if(V.img) G.s.img=clamp(G.s.img+V.img);
  if(fr){ G.s.cor=clamp(G.s.cor+3); if(typeof dirtyMoney==='function') dirtyMoney(V.dm); (G.walletLog=G.walletLog||[]).push({y:G.year,t:V.n,v:V.dm,dirty:1}); PL().risk.push({p:.2,h:`สื่อแฉ${V.n} งบบานปลาย ผู้รับเหมาเป็นพวกพ้อง`,fx:{img:-3,pop:-3},y:G.year,id:'van_'+id,strike:1}); }
  G.vanity[id]={y:G.year,fr:!!fr}; G.log.push({year:G.year,ev:'โปรเจ็กต์สร้างความนิยม',ch:V.n+(fr?' (พรรคพวกรับงาน)':''),k:fr?'grey':'populist',ok:true,harm:[]}); return true; }
function spVol(kind){ const G2=SPGRP[kind]||{sup:[],opp:[]}; const sat=k=>100-(G.grp[k]??50); const s=G2.sup.map(sat), o=G2.opp.map(sat); const sup=s.length?s.reduce((a,b)=>a+b)/s.length:50, opp=o.length?o.reduce((a,b)=>a+b)/o.length:50;
  const noise=(Math.random()-.5)*.24; return {p:Math.max(.15,Math.min(.92,.55+(sup-50)/250+(opp-50)/200+(G.s.pop-50)/300+noise)),sup:Math.round(sup),opp:Math.round(opp)}; }
function spFailEvent(S,i,src){ const F=SPFX[S.kind]; return {id:`spf_${S.id}_${G.year}_${i}`,raw:true,splaw:1,cat:`⚖️ วาระแทรก · ${S.n} ตกขั้นที่ ${i+1}`,yr:`ต่อจากวาระ "${cutQ(String(src||''),28)}"`,title:`${S.n}ไม่ผ่านขั้น "${SPSTEP[S.kind][i].n}" จะเอาอย่างไร`,
  d:`ขั้นตอนตามกฎหมายสะดุด รัฐบาลยังสั่งการต่อได้แบบไม่มีกฎหมายรองรับ แต่ผลเสียหนัก: นิติธรรม −6 คอร์รัปชัน +3 ความเชื่อมั่นโลก −3 ภาพลักษณ์ −2 ใบเตือนจริยธรรม +1 และกลุ่มต่างๆ ไม่พอใจ`,c:[
  {t:`ประกาศใช้ต่อทั้งที่ไม่มีกฎหมายรองรับ (ได้ผล: ${F.t})`,k:'grey',pc:0,spl:1,noSen:true,fx:{...Object.fromEntries(Object.entries(F.fx).map(([k,v])=>[k,v])),law:(F.fx.law||0)-6,cor:3,intl:(F.fx.intl||0)-3,img:(F.fx.img||0)-2},grp:{youth:8,indep:6},spNoLaw:1,h:`รัฐบาลประกาศใช้${S.n}โดยไม่มีกฎหมายรองรับ`,r:'นักกฎหมายทั่วประเทศออกแถลงการณ์ ฝ่ายค้านเตรียมยื่นศาล'},
  {t:'ยอมรับผล ยกเลิกคำสั่งนี้',k:'law',pc:0,spl:1,noSen:true,fx:{law:1,pop:-1},h:'รัฐบาลยอมรับผลตามกระบวนการ',r:'ดูไม่เด็ดขาด แต่รักษาหลักนิติธรรม'}]}; }
function mlawStep(ev,ch,i){ const st=MLSTEP[i], last=i===MLSTEP.length-1;
  return {id:`ml_${ev.id}_${i}`,raw:true,mlOf:ev.id,billName:ev.title,cat:`🏛️ วาระแทรก · ร่างกฎหมาย (ขั้นตอน ${i+2}/${MLSTEP.length+1})`,yr:`ต่อจากวาระ "${cutQ(String(ev.title),28)}"`,title:`ร่างกฎหมาย: ${st.n}`,
   d:`ร่างที่รัฐบาลเสนอเรื่อง "${ev.title}" ต้องผ่านขั้นตอนจริงจนจบในปีนี้: ยื่นร่าง → ${MLSTEP.map(x=>x.n).join(' → ')} → วุฒิสภามีสิทธิ์ยับยั้งภายในกรอบเวลา · ผลของกฎหมายจะเกิดเมื่อผ่านขั้นสุดท้าย`,c:[
   {t:`ลงมติ: ${st.n}`,k:'law',pc:i===0?3:4,legis:true,noSen:!last,fx:last?{...(ch.fx||{})}:{},grp:last?ch.grp:undefined,pty:last?ch.pty:undefined,devB:last?ch.devB:undefined,mlI:i,mlSrc:ch,h:last?(ch.h||'กฎหมายผ่านสภา'):`ผ่าน${st.n}`,r:last?(ch.r||''):'ขั้นตอนถัดไปแทรกเป็นวาระต่อทันที'},
   {t:'ถอนร่าง',k:'nation',pc:0,fx:{pop:-1},h:'รัฐบาลถอนร่างกฎหมาย',r:'ร่างตกไป'}]}; }

/* ---- 82 · 88) ลาพักร้อนกลางวาระ: วาระนี้เลื่อนไปปีหน้าทันที · ลา 2 สัปดาห์ 2 ครั้ง ฝ่ายค้านโจมตีได้ ---- */
function vacMidGo(){ if(vacUsed()){ toast('ใช้สิทธิ์ลาพักร้อนช่วงนี้ไปแล้ว'); return; } const ev=G.turnEvents[evIndex]; if(!ev) return; G.vacMid={i:evIndex,t:ev.title}; document.querySelectorAll('.overlay').forEach(o=>o.remove()); window.scrollTo(0,0); renderVacation(); }
function vacAttackEvent(){ return {id:'vacatk_'+G.year,raw:true,cat:'ฝ่ายค้านเปิดศึก',yr:'นายกฯ ลาพักร้อน 2 สัปดาห์ 2 ครั้ง',title:'ฝ่ายค้านโจมตี: นายกฯ ลาพักร้อนยาว ไม่เข้าประชุมสภา',d:'ฝ่ายค้านเปิดสถิติว่านายกฯ ลาพักร้อนสองสัปดาห์ถึงสองครั้ง ขาดประชุมสภาและกระทู้ถามสด สื่อตั้งคำถามถึงความรับผิดชอบ',c:[
  {t:'ชี้แจงและขอโทษ ยืนยันว่าทำงานผ่านออนไลน์ตลอด',k:'law',pc:2,fx:{img:-1,pop:1},h:'นายกฯ ขอโทษเรื่องลาพักร้อน',r:'กระแสเบาลง'},
  {t:'โต้กลับว่าฝ่ายค้านเองก็ขาดประชุม',k:'nation',pc:1,fx:{img:-3,pop:1},h:'นายกฯ โต้กลับฝ่ายค้าน',r:'ฐานเสียงชอบ แต่ภาพลักษณ์เสีย'},
  {t:'ไม่ตอบอะไร',k:'tech',pc:0,fx:{img:-2,pop:-2},h:'นายกฯ เงียบเรื่องลาพักร้อน',r:'ข่าวลากยาวหลายวัน'}]}; }

/* ---- 14 · 15 · 60 · 74) ศัพท์ใหม่ ---- */
/* b67 terms are merged into TERMS before TERMKEYS (see glossary block) */

/* ===================== ชุด 68: ระบบเลือกตั้งแยกจากวาระ · คาราวานหาเสียง · อาชีพเก่านายกฯ · แพ้เลือกตั้ง · ปิดเกม ===================== */
/* ---- 48 · 163 · 170 · 184 · 213) การเลือกตั้งทั้ง flow ไม่นับเป็นวาระ: เกิดหลังจบวาระสุดท้ายของปีที่ 4 และหลังทำเนียบสรุปสมัย ---- */
function isElecEv(e){ return !!e&&(e.campaign||/^election/.test(e.id||'')||e.cat==='การเลือกตั้ง'||e.elecX); }
function elecTerm(){ return G.elecMode?G.elecMode.term:Math.ceil(G.year/4); }
function elecOpen(first){ const go=()=>caravanModal(()=>renderEvent()); if(!first&&!G.secDead&&typeof secReady==='function'&&secReady()) return handoutModal(go); return go(); }
function elecStart(d){ const first=G.year===1&&G.preElection; let q;
  if(!first&&G.year>=2&&!G.oppElec){ const py=prevPlayedY(); if(py&&!(G.newsArc||{})[py]) try{ newsArcPut(py,newsBuild(py)); }catch(e){} } /* b213: ผลปีสุดท้ายของสมัยต้องเก็บก่อนเข้าช่วงเลือกตั้ง */
  if(first){ q=G.turnEvents.filter(isElecEv); G.turnEvents=G.turnEvents.filter(e=>!isElecEv(e)); } else q=[campaignEvent(),electionEvent()];
  G.elecMode={y:G.year,saved:G.turnEvents,first,d:d||null,term:Math.ceil(G.year/4)}; G.voteDay=null;
  if(G.elecMode.term===4){ try{ const proj=electionSeats(0,true).tot.gov; if(proj>=300){ const n=proj>=340?2:1; for(let i=0;i<n;i++) q.splice(0,0,bigManAttackEvent()); } }catch(e){} }
  G.turnEvents=q; evIndex=0; if(typeof document!=='undefined') document.documentElement.classList.add('elecmode');
  if(typeof document!=='undefined'&&$app){ const t=G.elecMode.term; $app.innerHTML=hud()+`<div class="sheet fade elecsheet"><div class="elechead"><h2>${first?'เส้นทางสู่ทำเนียบรัฐบาล':'ช่วงเลือกตั้งก่อนสมัยที่ '+t}</h2></div><p>${first?'ท่านลาออกจากอาชีพเดิมมาลงสนามการเมือง ค่าหาเสียงจ่ายจากกระเป๋าตัวเองและพรรค':'จบวาระของสมัยที่แล้ว ถึงเวลาขอเสียงประชาชนอีกครั้ง'} · 🎖️ ช่วงนี้ใช้ทุนของพรรค ที่เหลือติดตัวเข้าทำเนียบ</p><ol class="flowlist"><li><span>🚌</span><div>คาราวานหาเสียง 1 ภาค (ไม่บังคับ)</div></li><li><span>📣</span><div>ประกาศนโยบายหาเสียง (ครบ 3 ข้อ)</div></li><li><span>🗳️</span><div>วางกลยุทธ์ช่วงเลือกตั้ง แล้วรอประกาศผล</div></li><li><span>🏛️</span><div>${first?'ชนะแล้วเข้าทำเนียบ เริ่มปีที่ 1':'ชนะแล้วเริ่มสมัยใหม่ที่วาระ 1'}</div></li></ol>${first?'':newsArcHtml()}<button class="btn red u-w100 u-mt10" id="elecgo">🚌 เริ่มขั้นที่ 1: คาราวานหาเสียง →</button></div>`; window.scrollTo({top:0}); }
  const start=()=>elecOpen(first);
  if(typeof saveMark==='function') saveMark('elec');
  /* b180: แสดงหน้าเส้นทางให้อ่านก่อน ไม่เด้งหน้าต่างคาราวานทับทันที (#45) */
  const gb=typeof document!=='undefined'&&document.getElementById('elecgo'); if(gb){ gb.onclick=()=>{ gb.disabled=true; start(); }; return; }
  return start(); }
function elecFinish(){ const M=G.elecMode; G.elecMode=null; delete G._agOn; if(typeof document!=='undefined') document.documentElement.classList.remove('elecmode'); G.turnEvents=M.saved||[]; evIndex=0; yearTab='sum';
  if(G.over) return renderEnd(); carCheck(); if(!M.first) termSnap(); G.firstOffice=M.first?1:0; renderYear(M.d); window.scrollTo({top:0}); }
function lostElec(){ const gov=G.seats.gov; const opp=OPP.map(id=>G.seats[id]||0); const big=Math.max(...opp); if(gov<110) return true; if(gov>=170||big<=gov) return false;
  const c=OPP.filter(id=>G.pty[id]&&G.pty[id].h<80).sort((a,b)=>(G.seats[b]||0)-(G.seats[a]||0)).slice(0,3).reduce((a,id)=>a+(G.seats[id]||0),0); return gov+c<251; }
/* ---- 181) ความนิยมและภาพลักษณ์ท้ายสมัยมีผลกับคะแนนเลือกตั้งสมัยถัดไป ---- */
function termEndBonus(){ return Math.round(((G.s.pop-50)*.06+(G.s.img-50)*.06)*10)/10; }
function termEndNote(){ const b=termEndBonus(); return `ความนิยม ${G.s.pop} และภาพลักษณ์ ${G.s.img} ท้ายสมัยให้คะแนนเลือกตั้ง ${b>=0?'+':''}${b} (มีผลกับ % ทุกภาค)`; }
function carInfraCount(rs){ return (G.infra||[]).filter(x=>(x.regs||[]).some(r=>rs.includes(r))).length; }
function carCheck(){ const P=G.carProm; if(!P||P.done||P.checked) return; }
function bigManAttackEvent(){ const B=pick(BIGMAN), w=pick(BIGWHY); return {id:'bigman_'+G.year+'_'+Math.random().toString(36).slice(2,5),raw:true,elecX:1,cat:'ใส่ไฟก่อนเลือกตั้ง',yr:`ผู้มีอิทธิพลต่อ${RG[B.r].n}`,title:`${B.n}ออกมาโจมตีนายกฯ: "${w}"`,
  d:`ข่าวแพร่ไปทั่ว${RG[B.r].n} ลูกน้องและเครือข่ายกระจายต่อว่านายกฯ ไม่ให้เกียรติผู้ใหญ่ ปฏิเสธอย่างไรก็ไม่มีใครเชื่อ ฐานเสียงในภาคนี้เริ่มแตก`,c:[
  {t:'ไปกราบขอขมาด้วยตัวเอง พร้อมนักข่าว',k:'populist',pc:3,fx:{img:-1},grp:{},noKgrp:1,reg:{[B.r]:-3},h:`นายกฯ ไปขอขมา${B.n}`,r:'ลดความเสียหายได้บางส่วน แต่ภาพดูอ่อนข้อ'},
  {t:'ออกแถลงการณ์ขอโทษ ยืนยันว่าไม่มีเจตนา',k:'law',pc:1,fx:{img:-1},grp:{},noKgrp:1,reg:{[B.r]:-6},h:'นายกฯ แถลงขอโทษ',r:'ฐานเสียงภาคนั้นยังแตก'},
  {t:'ไม่ตอบโต้ ปล่อยให้เรื่องเงียบไปเอง',k:'nation',pc:0,fx:{img:-2},grp:{},noKgrp:1,reg:{[B.r]:-10},h:'นายกฯ เงียบ',r:`ฐานเสียง${RG[B.r].n}แตกหนัก`}]}; }
function tenureTxt(final){ let yrs, days=0; const L=(G.turnEvents||[]).filter(e=>!isElecEv(e)), N=L.length||12;
  if(final&&G.over&&G.year<=TOTAL_YEARS){ yrs=G.year-1; const cur=G.turnEvents[evIndex]; const k=Math.max(0,cur?L.indexOf(cur)+1:N); const m=Math.min(12,Math.round(k/N*12)); days=MDAYS.slice(0,m).reduce((a,b)=>a+b,0); }
  else yrs=Math.min(G.year-1,TOTAL_YEARS);
  if(G.oppDone) yrs=Math.max(0,yrs-4); /* b182: เริ่มนับตั้งแต่ปีแรกที่เป็นรัฐบาล */
  const ys=realY(G.oppDone?5:1), ye=realY(Math.max(1,yrs+(days?1:0))+(G.oppDone?4:0)); return `พ.ศ. ${ys}–${ye} · ดำรงตำแหน่ง ${yrs} ปี ${days} วัน`; }
function ncFix(){ if(!G||!G.turnEvents||G.year%4!==3||G.over) return; const E=G.turnEvents; let i=E.findIndex((e,j)=>j>=evIndex&&/^nc/.test(e.id||''));
  if(i<0){ if(G.ncSched===G.year) return; G.ncSched=G.year; E.push(noconfEvent()); return; } if(i!==E.length-1){ const [x]=E.splice(i,1); E.push(x); } }

/* ---- 19 · 151) ยื่นร่างเข้าสภาจากแฟ้มเลขา (รวมการตั้งกระทรวงตามสัญญา) = จัดการแล้วทันที ---- */
function nmApply2(id){ return nmApply(id); }

/* ---- 46) ใบเตือนจริยธรรมใบแรก: บอกว่าจะรีเซ็ตหลังเลือกตั้งครั้งถัดไป ---- */
function strikeNote(){ if(typeof document==='undefined'||!G||!(G.strikes>=1)||G.strikeNoteT===Math.ceil(G.year/4)) return; G.strikeNoteT=Math.ceil(G.year/4); toast(`⚖️ ฝ่ายกฎหมายเตือน: ท่านมีใบเตือนจริยธรรม ${G.strikes} ใบ ถ้าครบ 3 ใบก่อนเลือกตั้งครั้งหน้า ศาลอาจสั่งให้พ้นตำแหน่ง`,{long:1}); }

/* ---- 117) แผนพัฒนาฯ: เลือกด้านที่ถึงเป้าแล้วได้ 1 อีก 3 ต้องยังไม่ถึงเป้า (อนุโลมถ้าไม่พอ) · ด้านที่ขาดถูกสุ่มเข้าวาระบ่อยขึ้น · OT ---- */
function planRuleOk(sel){ const met=Object.keys(PLANA).filter(a=>PLANA[a].v()>=PLAN_T), un=Object.keys(PLANA).filter(a=>PLANA[a].v()<PLAN_T); const sm=sel.filter(a=>met.includes(a)).length, su=sel.length-sm;
  const needUn=Math.min(3,un.length), maxMet=4-needUn; return {ok:sm<=Math.max(1,maxMet)&&su>=needUn, sm, su, needUn, maxMet:Math.max(1,maxMet)}; }
/* ---- OT หลังวาระสุดท้ายของปี (ใช้กับแผนพัฒนาฯ สมัย 4 และรากฐานสมัย 2) ---- */
/* b213: ไม่ชวน OT เมื่อสมัยกำลังถูกตัด (ยุบสภา/เลือกตั้งใหม่ในปีนี้ · ปีสุดท้ายก่อนพ้นตำแหน่ง) เป็นฝ่ายค้าน หรือรากฐานไม่ได้เริ่มในสมัยนี้ */
function otNeed(){ if(G.elecMode||G.over||G.oppMode||G.snapJump||G.endAfterYear===G.year||G.lastElecY===G.year&&G.year%4!==1) return null; if(G.found&&Math.ceil((G.found.y||5)/4)!==Math.ceil(G.year/4)&&!(planOn()&&G.year>=13)) return null; if(planOn()&&G.year>=13&&planMet()<4){ const un=G.plan.areas.filter(a=>PLANA[a].v()<PLAN_T); if(un.length) return {k:'plan',t:`แผนพัฒนาฯ ยังขาด ${un.map(a=>PLANA[a].i).join(' ')}`,gen:()=>Math.random()<.4?planEvent(pick(un)):otFiller()}; }
  if(G.found&&!G.found.res&&G.year>=5&&G.year<=8&&foundPct()<100) return {k:'found',t:`รากฐาน${FOUND[G.found.a].n} ${foundPct()}%`,gen:()=>Math.random()<.5?foundEvent():otFiller()}; return null; }
function otFiller(){ try{ const c=G.deck.find(e=>!G.used.has(e.id)); if(c){ G.deck=G.deck.filter(x=>x!==c); return {...c}; } }catch(e){} return liveEvent(); }
function foundPct(){ const F=G.found; if(!F) return 0; const A=FOUND[F.a]; const v=F.a==='hd'?F.pts:F.a==='infra'?(F.appr||[]).length:(F.park?1:0)+Math.min(2,F.acts||0); return Math.min(100,Math.round(v/A.need*100)); }
function foundEvent(){ const F=G.found; if(!F) return null; const id='fd_'+F.a+'_'+G.year+'_'+Math.random().toString(36).slice(2,5);
  if(F.a==='hd'){ const E=pick(FHD); return {id,raw:true,fdA:'hd',cat:'🧱 รากฐานสมัย 2 · เด็ก สังคม และการพัฒนามนุษย์',yr:'วาระรากฐานพัฒนาประเทศ',title:E[0],d:E[1],c:[
   {t:'ทุ่มเต็มที่ (ทุนมากกว่าปกติ +1)',k:'tech',pc:6,fx:{cash:-3},fdP:1,h:`เดินหน้าเต็มที่: ${E[0]}`,r:'รากฐานด้านการพัฒนามนุษย์คืบหน้าเต็มขั้น',devB:{moe:1}},{t:'ทำบางส่วนตามงบที่มี',k:'law',pc:3,fx:{cash:-1},fdP:.5,h:`ทำบางส่วน: ${E[0]}`,r:'คืบหน้าครึ่งขั้น'},{t:'ยังไม่ทำ',k:'nation',pc:0,fx:{},h:'เลื่อนออกไปก่อน',r:'ค่ารากฐานไม่ขยับ'}]}; }
  if(F.a==='env'){ const E=pick(FENV); return {id,raw:true,fdA:'env',cat:'🧱 รากฐานสมัย 2 · สิ่งแวดล้อม',yr:'ร่าง พ.ร.บ. ต้องผ่านสภา',title:E[0],d:E[1],c:[{t:'เสนอร่างเข้าสภาเต็มรูปแบบ (ทุน +1)',k:'law',pc:7,legis:true,lf:'act',fx:{img:1},fdAct:1,h:`สภาผ่าน${E[0].replace('ร่าง ','')}`,r:'กฎหมายสิ่งแวดล้อมมีผลบังคับใช้'},{t:'ออกเป็นมาตรการ ครม. ชั่วคราวแทน',k:'tech',pc:3,fx:{},h:'ใช้มาตรการชั่วคราว',r:'ไม่นับเป็น พ.ร.บ.'},{t:'ยังไม่เสนอ',k:'nation',pc:0,fx:{},h:'เลื่อนร่างกฎหมาย',r:'ค่าไม่ขยับ'}]}; }
  const ty=pick(Object.keys(FINF)), T=FINF[ty]; return {id,raw:true,fdA:'infra',fdInf:ty,cat:`🧱 รากฐานสมัย 2 · โครงสร้างพื้นฐาน`,yr:'ข้อเสนอโครงการจากกระทรวงคมนาคม',title:`${T.i} ข้อเสนอโครงการ${T.n}`,d:`กระทรวงเสนอ 3 เส้นทาง/ที่ตั้ง ใช้เวลาสร้างราว ${T.yrs} ปี เมื่อเสร็จนายกฯ ต้องไปเปิดงานด้วยตัวเอง`,c:[
   ...T.opts.map(([n,rs],i)=>({t:`อนุมัติ: ${n}`,k:'tech',pc:6,fx:{cash:-4},fdBuild:{ty,i},reg:Object.fromEntries(rs.map(r=>[r,2])),h:`อนุมัติสร้าง${T.n}: ${n}`,r:'เข้าสู่การประมูลและก่อสร้าง'})),{t:'ยังไม่อนุมัติ ขอศึกษาเพิ่ม',k:'nation',pc:0,fx:{},h:'ชะลอโครงการ',r:'ค่าไม่ขยับ'}]}; }
function parkEvent(){ return {id:'fd_park_'+G.year,raw:true,fdA:'env',cat:'🧱 รากฐานสมัย 2 · สิ่งแวดล้อม',yr:'ภารกิจปีแรกของสมัย',title:'🏞️ ประกาศอุทยานแห่งชาติแห่งใหม่',d:'กรมอุทยานฯ เสนอผืนป่าต้นน้ำที่ยังสมบูรณ์ ประกาศเป็นอุทยานแห่งชาติ ชาวบ้านบางส่วนกังวลเรื่องที่ทำกิน',c:[
  {t:'ประกาศอุทยานพร้อมกันเขตชุมชนอยู่ร่วมกับป่า (ทุน +1)',k:'law',pc:6,fx:{img:2,cash:-1},fdPark:1,grp:{env:-6},h:'ประกาศอุทยานแห่งชาติแห่งใหม่',r:'ป่าต้นน้ำได้รับการคุ้มครอง ชาวบ้านอยู่ร่วมได้'},{t:'ประกาศแบบเข้มงวด ย้ายชุมชนออก',k:'force',pc:4,fx:{img:1,pop:-2},fdPark:1,grp:{env:-4,farm:5},h:'ประกาศอุทยานแบบเข้มงวด',r:'ป่าปลอดภัย แต่ชาวบ้านเดือดร้อน'},{t:'ยังไม่ประกาศ',k:'nation',pc:0,fx:{},h:'ชะลอการประกาศอุทยาน',r:'ค่าไม่ขยับ'}]}; }
function foundTurn(E){ const F=G.found; if(!F||F.res||G.year<5||G.year>8) return; const base=E.filter(e=>!isElecEv(e)); const n=base.length; const share=F.a==='hd'?.5:.3; let want=Math.max(2,Math.round(n*share)); const L=[];
  if(F.a==='env'&&!F.park&&G.year===F.y) L.push(parkEvent()); while(L.length<want){ const e=foundEvent(); if(!e) break; L.push(e); }
  const removable=E.filter(e=>!e.system&&!e.urgent&&!e.coup&&!e.mission&&!e.project&&!isElecEv(e)&&!/^(nc|bill_|nmbill_|spl_|ml_|fd_|carry_|leg_|open_|bb)/.test(e.id||'')&&!e.billOf);
  for(let i=0;i<L.length&&removable.length>Math.round(n*.3);i++){ const x=removable.pop(); const k=E.indexOf(x); if(k>=0) E.splice(k,1); }
  L.forEach((e,i)=>E.splice(Math.min(E.length,1+i*2),0,e)); }
function foundEval(){ const F=G.found; if(!F||F.res) return null; const ok=foundPct()>=100; F.res=ok?'ok':'fail'; const L=[];
  if(F.a==='hd'){ if(ok){ crimeAdd(-8); G.s.eco=clamp(G.s.eco+3); if(G.ind) G.ind.unemp=Math.max(.5,Math.round((G.ind.unemp-.6)*10)/10); G.compB=(G.compB||0)+3; L.push('อาชญากรรม −8 · เศรษฐกิจ +3 · ว่างงานลด · อันดับแข่งขันดีขึ้น'); } else { crimeAdd(6); G.s.eco=clamp(G.s.eco-2); if(G.ind) G.ind.unemp=Math.round((G.ind.unemp+.5)*10)/10; G.compB=(G.compB||0)-2; L.push('อาชญากรรม +6 · เศรษฐกิจ −2 · ว่างงานเพิ่ม · อันดับแข่งขันแย่ลง'); } }
  if(F.a==='infra'){ if(ok){ G.s.eco=clamp(G.s.eco+2); L.push('เศรษฐกิจ +2 จากโครงข่ายใหม่'); } else { G.slowEco=12; L.push('การลงทุนและเศรษฐกิจโตช้าลงจนจบสมัยที่ 3'); } }
  if(F.a==='env'){ if(ok){ envAdd(-10); G.s.img=clamp(G.s.img+3); G.s.intl=clamp(G.s.intl+2); L.push('มลพิษ −10 · ภาพลักษณ์ +3 · ความเชื่อมั่นโลก +2'); } else { envAdd(6); G.s.intl=clamp(G.s.intl-2); L.push('มลพิษ +6 · ความเชื่อมั่นโลก −2'); } }
  ach(`รากฐาน${FOUND[F.a].n}${ok?'สำเร็จ':'ไม่สำเร็จ'}`,ok); return `${FOUND[F.a].i} รากฐาน${FOUND[F.a].n}${ok?'สำเร็จ ✅':'ไม่สำเร็จ ❌'}: ${L.join(' · ')}`; }
function mobOf(c){ if(!c||!c.t||c.resign) return false; const t=c.t+' '+(c.h||''); if(/ไม่(ปลุก|ระดม)|สลายการชุมนุม|ชาตินิยม|ไอโอ|IO\b|ออกมาโทษ/.test(t)) return false; return PLUKRE.test(t); }
function mobTarget(ev){ const t=(ev.title||'')+' '+(ev.d||'')+' '+(ev.cat||''); if(/ส\.ว\.|วุฒิสภา/.test(t)) return 'sen'; if(/รัฐประหาร|รถถัง|กองทัพ|ทหาร/.test(t)) return 'mil'; if(/ศาล|กกต|ป\.ป\.ช|องค์กรอิสระ/.test(t)) return 'court'; if(/ฝ่ายค้าน|ไม่ไว้วางใจ|ตีตก|ยุบพรรค|พรรค/.test(t)) return 'opp'; return 'other'; }
function mobFlow(ev,next){ if(typeof document==='undefined') return next&&next(); const tg=mobTarget(ev), T=MOBT[tg]; const elig=GROUPS.filter(g=>100-(G.grp[g.id]??50)>=55); let gs=[], fund=null, site=null; const o=document.createElement('div'); o.className='overlay mobov';
  const pOf=()=>{ const S=MOBSITE.find(x=>x.id===site); let p=.12+gs.length*.12+(fund==='state'?.12:fund==='wallet'?.08:fund==='biz'?.1:fund==='self'?.04:0)+(S?S.p:0)+(G.s.pop-50)/250; return Math.max(.05,Math.min(.9,p)); };
  const draw=()=>{ const S=MOBSITE.find(x=>x.id===site), p=pOf(), canSelf=gs.length>3, canBiz=G.job==='biz';
   o.innerHTML=`<div class="sheet modal mobsheet"><div class="mobhead"><small>📣 ระดมมวลชน · เป้าหมาย: ${T.n}</small><h2>ระดมมวลชนออกมาหนุนรัฐบาล</h2></div>
    <p class="sechint">ถ้าสำเร็จ: ${T.w} แต่เศรษฐกิจและภาพลักษณ์ลดลงหนักมาก และเศรษฐกิจกับความเชื่อมั่นโลกจะ<b>ติดหล่ม 2 ปี</b> (แทบไม่โตไม่ว่าทำอะไร) · ถ้าไม่สำเร็จ ติดหล่ม <b>3 ปี</b></p>
    <div class="cstep"><span>1</span>เลือกกลุ่มคนที่ศรัทธาท่าน (ความพอใจ 55+) ยิ่งมากยิ่งสำเร็จง่าย</div>
    <div class="ptable">${elig.length?elig.map(g=>`<button class="opt ${gs.includes(g.id)?'sel':''}" data-mbg="${g.id}"><b>${g.icon} ${g.name}</b><span class="mini">ความพอใจ ${Math.round(100-G.grp[g.id])}</span></button>`).join(''):'<p class="sechint">ไม่มีกลุ่มไหนพอใจท่านถึง 55 ระดมได้ยากมาก</p>'}</div>
    <div class="cstep"><span>2</span>เงินอุดหนุนม็อบ</div><div class="row" style="flex-wrap:wrap">
     <button class="lvb ${fund==='wallet'?'on':''}" data-mbf="wallet">👛 เงินนายกฯ 3 ล้าน</button><button class="lvb ${fund==='state'?'on':''}" data-mbf="state">🏦 งบคลัง (สีเทา คอร์รัปชัน +4)</button>
     <button class="lvb ${fund==='self'?'on':''}${canSelf?'':cant('ต้องมีกลุ่มเข้าร่วมมากกว่า 3 กลุ่ม')}" data-mbf="self">🤲 มวลชนระดมทุนเอง</button><button class="lvb ${fund==='biz'?'on':''}${canBiz?'':cant('ใช้ได้เมื่ออาชีพเก่านายกฯ คือนักธุรกิจ')}" data-mbf="biz">💼 เงินภาคเอกชนและธุรกิจ</button></div>
    <div class="cstep"><span>3</span>สถานที่ปักหลักชุมนุม (เคยใช้จริงในประวัติศาสตร์ไทย)</div>
    <div class="ptable">${MOBSITE.map(x=>`<button class="opt ${site===x.id?'sel':''}" data-mbs="${x.id}"><b>${x.n}</b><span class="mini">เคยใช้ปี ${x.h} · แรงกดดัน +${Math.round(x.p*100)}% · ทำร้ายเศรษฐกิจ ${'💥'.repeat(Math.ceil(x.e/2))} · ต้นทุน ${'💰'.repeat(x.c)}</span></button>`).join('')}</div>
    <div class="mobp">📊 โอกาสสำเร็จ <b>${Math.round(p*100)}%</b> <small>(กลุ่ม ${gs.length} · เงิน ${fund?'✓':'—'} · สถานที่ ${S?'✓':'—'})</small></div>
    <div class="row"><button class="u-f1 btn ghost" data-mbx="1">ยกเลิก ไม่ระดมม็อบ</button><button class="u-f14 btn mobbtn" data-mbgo="1" ${gs.length&&fund&&site?'':'disabled'}>${!gs.length?'เลือกกลุ่มที่จะเข้าร่วมก่อน':!fund?'เลือกเงินอุดหนุนก่อน':!site?'เลือกสถานที่ก่อน':'📣 ปลุกระดม'}</button></div></div>`;
   o.querySelectorAll('[data-mbg]').forEach(b=>b.onclick=()=>{ const id=b.dataset.mbg; gs=gs.includes(id)?gs.filter(x=>x!==id):[...gs,id]; if(fund==='self'&&gs.length<=3) fund=null; draw(); });
   o.querySelectorAll('[data-mbf]').forEach(b=>b.onclick=()=>{ if(b.classList.contains('cant')) return toast('🔒 '+(b.dataset.why||'ใช้ไม่ได้')); fund=b.dataset.mbf; draw(); });
   o.querySelectorAll('[data-mbs]').forEach(b=>b.onclick=()=>{ site=b.dataset.mbs; draw(); });
   o.querySelector('[data-mbx]').onclick=()=>{ o.remove(); next&&next(); };
   o.querySelector('[data-mbgo]').onclick=()=>{ const S=MOBSITE.find(x=>x.id===site), p=pOf(), ok=Math.random()<p; o.remove(); mobApply(tg,ok,S,fund,gs); next&&next(); }; };
  draw(); document.body.appendChild(o); }
function mobApply(tg,ok,S,fund,gs){ const s=G.s; if(fund==='wallet') G.wallet=Math.round(((G.wallet??20)-3)*100)/100; if(fund==='state'){ s.cash=clamp(s.cash-3*S.c); s.cor=clamp(s.cor+4); } if(fund==='biz') s.cor=clamp(s.cor+1);
  const L=[]; if(ok){ s.eco=clamp(s.eco-(5+S.e)); s.img=clamp(s.img-(4+S.e/2)); s.intl=clamp(s.intl-3); L.push(`เศรษฐกิจ −${5+S.e} ภาพลักษณ์ −${Math.round(4+S.e/2)} ความเชื่อมั่นโลก −3`);
    if(tg==='sen'){ G.mobSen=Math.ceil(G.year/4); if(G.sen) G.sen.mood=Math.max(-40,Math.min(60,(G.sen.mood||0)+30)); L.push('ส.ว. ยอมรัฐบาล · โอกาสยกเลิก ส.ว. +30% ตลอดสมัยนี้'); }
    else if(tg==='opp'){ OPP.filter(id=>!G.coalition.includes(id)).forEach(id=>{ G.pty[id].m=Math.max(-12,G.pty[id].m-8); }); L.push('คะแนนนิยมฝ่ายค้านลดลงหนัก'); }
    else if(tg==='mil'){ G.coupHeat=0; G.milRoy=Math.max(0,(G.milRoy??50)-10); L.push('แรงกดดันรัฐประหารหายไป'); }
    else if(tg==='court'){ G.strikes=Math.max(0,(G.strikes||0)-1); L.push('ใบเตือนจริยธรรม −1'); } else { s.stab=clamp(s.stab+4); L.push('เสถียรภาพ +4'); }
    G.mobStuck={until:realY()+2,n:2}; const MC=G._mobCh; if(MC&&MC.fx){ const up=[]; for(const k in MC.fx){ const v=MC.fx[k]; if(typeof v==='number'&&v>0&&k in s){ const a=Math.max(1,Math.round(v*.5)); s[k]=clamp(s[k]+a); up.push((STATS[k]?STATS[k].i+STATS[k].n:k)+' +'+a); } } if(up.length) L.push('มวลชนหนุนวาระ "'+String(MC.evT||MC.ev||'').replace(/^[^\wก-๙]+/,'').slice(0,60)+'" ผลดีเพิ่มอีก 50% ('+up.join(' ')+')'); } } else { s.eco=clamp(s.eco-(3+S.e/2)); s.img=clamp(s.img-3); s.stab=clamp(s.stab-4); G._mobCh=null; gs.forEach(g=>G.grp[g]=clamp((G.grp[g]||50)+6)); L.push('ม็อบแตก เสถียรภาพ −4 กลุ่มที่มาร่วมผิดหวัง'); G.mobStuck={until:realY()+3,n:3}; }
  (G.log=G.log||[]).push({year:G.year,ev:'ระดมมวลชนหนุนรัฐบาล',ch:`${MOBT[tg].n} · ${S.n}`,k:fund==='state'?'grey':'populist',ok,harm:[{key:'stab',amt:4,w:1}]});
  if(typeof document==='undefined') return;
  const o=document.createElement('div'); o.className='overlay mobov'; o.innerHTML=`<div class="sheet modal mobsheet"><div class="mobhead"><small>📣 ผลการปลุกระดมที่${S.n}</small><h2>${ok?'✊ ม็อบสำเร็จ กดดันฝ่ายตรงข้ามได้':'💨 ม็อบไม่สำเร็จ'}</h2></div><p>${L.join(' · ')}</p>
   <div class="al warn">⏳ เศรษฐกิจและความเชื่อมั่นโลก<b>ติดหล่ม ${ok?2:3} ปี</b> (ถึง พ.ศ. ${G.mobStuck.until}) แทบไม่เพิ่มขึ้นไม่ว่าทำอะไร</div><button class="u-w100 btn red" data-close="1">รับทราบ</button></div>`;
  document.body.appendChild(o); o.querySelector('[data-close]').onclick=()=>o.remove(); }
function thaiMoney(t){ if(!t) return null; let s=String(t).replace(/[๐-๙]/g,d=>'๐๑๒๓๔๕๖๗๘๙'.indexOf(d)).replace(/(\d),(?=\d{3})/g,'$1');
  const m=s.match(/(\d+(?:\.\d+)?)\s*(สิบ|ร้อย|พัน|หมื่น|แสน|ล้าน)?\s*(บาท)?/); let best=null;
  const re=/(\d+(?:\.\d+)?)\s*(สิบ|ร้อย|พัน|หมื่น|แสน|ล้าน)?/g; let x; while((x=re.exec(s))){ const v=parseFloat(x[1])*(x[2]?TUNIT[x[2]]:1); if(v>=100&&(!best||v>best)) best=v; }
  const w=s.match(/(หนึ่ง|สอง|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า)\s*(ร้อย|พัน|หมื่น|แสน|ล้าน)/); if(w){ const v=TNUM[w[1]]*TUNIT[w[2]]; if(!best||v>best) best=v; }
  if(!best&&/(?:^|[^ก-๙])(พัน|หมื่น|แสน)บาท/.test(s)) best=TUNIT[s.match(/(พัน|หมื่น|แสน)บาท/)[1]]; return best; }

function cashAdd(v){ G.cashAcc=(G.cashAcc||0)+v; const n=Math.trunc(G.cashAcc); if(n){ G.s.cash=clamp(G.s.cash+n); G.cashAcc-=n; } }
/* ---- 93 · 113) ร่างกฎหมายเก็บภาษีเพิ่ม/ผู้ก่อมลพิษต้องจ่าย: ผ่านแล้วเพิ่มรายได้คลังทุกปี ---- */
function taxLawOf(c){ if(!c||!c.t) return 0; const t=c.t+' '+(c.h||''); if(/ลดภาษี|ยกเว้นภาษี|ลดหย่อน|ไม่เก็บ|เลิกเก็บ|งดเก็บ/.test(t)) return 0; if(/ผู้ก่อมลพิษต้องจ่าย/.test(t)) return .5; if((c.legis||c.lf==='act')&&/ภาษี|ค่าธรรมเนียม|เก็บเงิน/.test(t)) return .6; return 0; }
function idleOf(c){ if(!c||c.k!=='grey'||!c.t) return false; const t=c.t+' '+(c.h||''); if(GREYMONEY.test(t)||(c.fx&&(c.fx.cash||0)>0)||c.cobra||c.dmStrike) return false; return IDLE_RE.test(c.t); }
function reIdle(e){ (e&&e.c||[]).forEach(c=>{ if(idleOf(c)){ c.k='idle'; c._wasGrey=1; } }); return e; }
function greyCash(c){ if(!c||!['grey','gamble'].includes(c.k)) return 0; if(c.assetC||c.resign||/ญาติ|ทรัพย์สิน|ส่วนตัว|ไอโอ|ปล่อยข่าว|ใส่ร้าย|โจมตี|ปิดข่าว|ปกปิด|หนีการตรวจ|เงียบ/.test((c.t||'')+' '+(c.h||''))) return 0; if(c.spl||c.wal||c.elec!==undefined||c.walletC||(c.fx&&(c.fx.cash||0)<0)||c.cobra) return 0; if(typeof dirtyOf==='function'&&dirtyOf(null,c)) return 0; const cor=(c.fx&&c.fx.cor)||2; return Math.round(Math.min(3,.5+cor*.25)*10)/10; }
function noCashKeep(e){ (e&&e.c||[]).forEach(c=>{ if(c.fx&&(c.fx.cash||0)<0&&/ยืนยันตัดงบ|ไม่คืนงบ|คงงบเดิม|ไม่เพิ่มงบ|ให้กระทรวงแก้ด้วยงบที่มีอยู่|ยืนยันไม่ปรับ/.test(c.t)){ const f={...c.fx}; delete f.cash; c.fx=f; c._noCash=1; } }); return e; }

/* ---- 32 · 43 · 101) เงินกู้: เห็นบทลงโทษก่อนกู้ · กู้ต่างชาติไม่เกิน 2 แหล่งต่อปี ห้ามกู้แหล่งเดิมซ้ำในสมัยเดียว · ผิดเงื่อนไข = ถูกบังคับทำทันที + เสี่ยงสูญเสียอธิปไตยทางการคลัง ---- */
function loanBlock(lid){ const L=G.loans||[], t=Math.ceil(G.year/4); if(L.filter(x=>x.from===G.year).length>=2) return 'ปีนี้กู้ครบ 2 แหล่งแล้ว (กู้ต่างชาติได้ไม่เกิน 2 แหล่งต่อปี)'; if(L.some(x=>x.lid===lid&&Math.ceil(x.from/4)===t)) return 'กู้แหล่งนี้ไปแล้วในสมัยนี้ ห้ามกู้ซ้ำจนกว่าจะขึ้นสมัยใหม่'; return null; }
function fiscalLossP(fails){ return Math.min(.35,.08+Math.max(0,(G.debt??50)-60)/150+fails*.08); }
function ownedOf(k){ const I=G.infra||[]; if(k==='hsr') return I.some(x=>x.type==='hsr'); if(k==='rail2') return I.some(x=>x.id==='rail2'||/ทางคู่/.test(x.name||'')); return I.some(x=>x.id===k); }
function fdFit(S,v,O){ return S.fit&&v.dem?Math.max(.5,1-Math.abs(O[3]-v.dem)*.7):null; }
function fdCalc(ty,O,sel){ const T=FINF[ty], D=FDET[ty]; let cost=D.base, ret=1, fit=1, yrs=T.yrs, img=0, pop=0;
  D.s.forEach((S,j)=>{ const v=S.o[sel[j]]; cost*=v.cost; ret*=v.ret; img+=v.img||0; pop+=v.pop||0; const f=fdFit(S,v,O); if(f!==null) fit=f; });
  if(cost>D.base*1.25) yrs+=1; const yb={}; for(const k in T.yb) yb[k]=Math.round(T.yb[k]*ret*fit*O[3]*10)/10; if(img) yb.img=Math.round(((yb.img||0)+img)*10)/10;
  return {cash:Math.max(2,Math.round(cost)),pc:Math.round(6*seatMult()),yrs,yb,fit,pop,env:O[5]||0}; }
function fdInfraEvent(){ const seen=G.fdSeen=G.fdSeen||{}; const L=[]; Object.entries(FINFX).forEach(([ty,S])=>S.forEach((rows,k)=>{ if(!seen['i:'+ty+k]) L.push([ty,k,rows]); })); if(!L.length) return null; const [ty,k,rows]=L[Math.floor(Math.random()*L.length)]; seen['i:'+ty+k]=1; const T=FINF[ty];
  return {id:'fd_infra_'+G.year+'_'+ty+k,raw:true,fdA:'infra',fdInf:ty,fdRows:rows,cat:'🧱 รากฐานสมัย 2 · โครงสร้างพื้นฐาน',yr:'ข้อเสนอโครงการจากกระทรวงคมนาคม',title:`${T.i} ข้อเสนอโครงการ${T.n} (ชุดที่ ${k+1})`,d:`กระทรวงเสนอ 3 ${ty==='port'?'ที่ตั้ง':'เส้นทาง'} ใช้เวลาสร้างราว ${T.yrs} ปี เมื่อเสร็จนายกฯ ต้องไปเปิดงานด้วยตัวเอง · แตะตัวเลือกเพื่อเปิดหน้าวางแผนแบบละเอียด`,c:[
   ...rows.map((x,i)=>({t:`อนุมัติ: ${x[0]}`,k:'tech',pc:6,fx:{cash:-4},fdBuild:{ty,i},reg:Object.fromEntries(x[1].map(r=>[r,2])),h:`อนุมัติสร้าง${T.n}: ${x[0]}`,r:'เข้าสู่การประมูลและก่อสร้าง'})),{t:'ยังไม่อนุมัติ ขอศึกษาเพิ่ม',k:'nation',pc:0,fx:{},h:'ชะลอโครงการ',r:'ค่าไม่ขยับ'}]}; }
function fdPoolSize(){ return FHD.length+FENV.length+Object.values(FINFX).reduce((a,S)=>a+S.length,0); }
function corPoolSize(){ return CORPOOL.length+[...MAIN,...SHOCK,...Object.values(FOLLOW)].filter(e=>e.cat==='คอร์รัปชัน').length; }
function minProjEvent(){ const used=G.minProjUsed=G.minProjUsed||{}; const L=[]; Object.entries(MINPROJ).forEach(([m,a])=>a.forEach((t,i)=>{ if(!used[m+i]&&MID[m]) L.push([m,i,t]); })); if(!L.length) return null; const [m,i,t]=pick(L); used[m+i]=1;
  const M=MID[m], st=Object.keys(M.now||{}).filter(k=>STATS[k]||k==='img'); const keys=st.length?st:Object.keys(M.long||{eco:1}).filter(k=>k!=='cor'&&k!=='cash').slice(0,2); const full={}, half={}; keys.forEach(k=>{ full[k]=2; half[k]=1; });
  const note='💡 เงินก้อนนี้มาจากงบกลาง (เงินสำรองจ่ายกรณีฉุกเฉินหรือจำเป็น) ตาม พ.ร.บ.วิธีการงบประมาณ จึงหักจากเงินคลังปีนี้โดยตรง ไม่ปรับงบประจำปีของกระทรวงให้อัตโนมัติ · งบที่ผ่านสภาแล้วคงเดิม และปีหน้าใช้ตัวเลขเดิม';
  return {id:'mp_'+m+i+'_'+G.year,raw:true,minProj:m,cat:`งบกลาง · กระทรวง${M.n}`,yr:'กระทรวงขออนุมัติงบเพิ่ม',title:`${M.i} กระทรวง${M.n}ของบกลาง: ${t}`,d:`รัฐมนตรีว่าการกระทรวง${M.n}ขออนุมัติงบกลางเพิ่มเพื่อทำ "${t}" · ${note}`,c:[
   {t:`อนุมัติเต็มจำนวน (เงินคลัง −3)`,k:'tech',pc:2,fx:{cash:-3,...full},h:`อนุมัติงบกลาง: ${t}`,r:`กระทรวง${M.n}เดินหน้าโครงการเต็มรูปแบบ · งบประจำปีของกระทรวงคงเดิม`},
   {t:`อนุมัติครึ่งเดียว ทำเฟสแรกก่อน (เงินคลัง −1)`,k:'tech',pc:1,fx:{cash:-1,...half},h:`อนุมัติงบกลางบางส่วน: ${t}`,r:'ทำได้บางส่วน รัฐมนตรีพอใจระดับหนึ่ง'},
   {t:'ไม่อนุมัติ ให้ใช้งบประจำปีที่มีอยู่',k:'nation',pc:0,fx:{},h:`ไม่อนุมัติงบกลางให้กระทรวง${M.n}`,r:'คลังไม่ลด แต่รัฐมนตรีผิดหวัง'}]}; }
/* ---- เพิ่มใหม่) ประกาศวันหยุดพิเศษ: ประชานิยมแต่กระทบเศรษฐกิจ ---- */
function holidayEvent(){ return {id:'hol_'+G.year,raw:true,cat:'นโยบายประชานิยม',yr:'คณะรัฐมนตรีพิจารณา',title:'🏖️ ประกาศวันหยุดพิเศษเพิ่ม',d:'ทีมยุทธศาสตร์เสนอให้ประกาศวันหยุดพิเศษต่อจากวันหยุดยาว กระตุ้นการท่องเที่ยวในประเทศ แต่ภาคการผลิตและธนาคารเสียวันทำงาน',c:[
  {t:'ประกาศวันหยุดพิเศษ 2 วัน ต่อเป็นหยุดยาว 5 วัน',k:'populist',pc:2,fx:{pop:5,eco:-2,img:1},grp:{biz:4,labor:-3},h:'รัฐบาลประกาศหยุดยาว 5 วัน',r:'คนแห่เที่ยวต่างจังหวัด แต่โรงงานและธนาคารบ่นว่าเสียวันทำงาน'},
  {t:'ประกาศวันหยุดพิเศษ 1 วัน',k:'populist',pc:1,fx:{pop:3,eco:-1},grp:{biz:2},h:'รัฐบาลประกาศวันหยุดพิเศษ 1 วัน',r:'ประชาชนพอใจ ผลกระทบเศรษฐกิจไม่มาก'},
  {t:'ไม่ประกาศ ให้ทำงานตามปกติ',k:'tech',pc:0,fx:{eco:1,pop:-1},h:'รัฐบาลไม่ประกาศวันหยุดเพิ่ม',r:'ภาคธุรกิจพอใจ คนทำงานบางส่วนผิดหวัง'}]}; }
function coalDemands(list){ const L=(list||G.coalition||[]).slice().sort((a,b)=>(G.seats[b]||0)-(G.seats[a]||0)); const used=new Set(['fin']), D={}; L.forEach(p=>{ const want=(PDEMAND[p]||['moph','moc','agr','mot']).find(x=>!used.has(x))||POSTS.map(P=>P.id).find(x=>!used.has(x)); if(want&&used.size<POSTS.length-1){ used.add(want); D[want]=p; } }); return D; }
/* ---- หน้าผลลัพธ์: แตกความเห็น/การผ่านแต่ละเรื่องเป็นบรรทัด พร้อมอีโมจิ · แนบปีจริง ---- */
function opEmoji(t){ if(/^[\u{1F300}-\u{1FAFF}☀-➿]/u.test(t)) return ''; if(/ไม่ผ่าน|ตีตก|ยับยั้ง|คว่ำ|ล้มเหลว/.test(t)) return '❌ '; if(/ผ่าน|เห็นชอบ|อนุมัติ|สำเร็จ/.test(t)) return '✅ '; if(/ประท้วง|ไม่พอใจ|โกรธ|ประณาม|วิจารณ์|ค้าน/.test(t)) return '😠 '; if(/ชื่นชม|พอใจ|เชียร์|ยินดี/.test(t)) return '👏 '; if(/เงิน|คลัง|งบ/.test(t)) return '💰 '; return '💬 '; }
/* ---- แถบเตือนรักษาการ/รากฐานสมัย 2: ไม่ทับตราปั๊มมุมบนขวา · แถบรักษาการแสดงเฉพาะหน้าวาระ ---- */
function bandsBelowHead(){ const sh=$app&&$app.querySelector('.sheet'); if(!sh) return; const mh=sh.querySelector('.memo-head'); if(!mh) return; sh.querySelectorAll(':scope > .pxwarn, :scope > .foundbox').forEach(x=>{ mh.after(x); x.classList.add('band'); }); }
/* ---- สัญญาหาเสียงที่สำเร็จถึงปีที่ 4 ถือว่ารักษาสัญญา ---- */
function linkMet(k){ const [a,b]=String(k).split(':'); if(a==='proj') return !!((G.pDone||{})[b]||(G.projects||[]).some(p=>p.id===b)); if(a==='nm') return (G.newMin||[]).includes(b); if(a==='infra') return (G.infra||[]).some(x=>x.type===b); if(a==='mis') return !!(G.mDone||{})[b]||(G.missions||[]).some(m=>m.id===b); return false; }
/* ---- โพลก่อนเลือกตั้ง: แสดงเป็นแถบแทนข้อความติดกัน ---- */
function pollBars(){ const sh=polls(); const L=['gov',...OPP].map(id=>[id,sh[id]||0]).sort((a,b)=>b[1]-a[1]); const mx=Math.max(...L.map(x=>x[1]),1);
  return `<div class="pollbars"><div class="dlabel">📊 โพลล่าสุด (% คะแนนนิยมรายพรรค)</div>${L.map(([id,v])=>`<div class="pbrow"><span>${PT[id].icon} ${PT[id].name}</span><div class="pbtrack"><i style="width:${Math.round(v/mx*100)}%;background:${PT[id].color||'#888'}"></i></div><b>${Math.round(v)}%</b></div>`).join('')}</div>`; }
/* ---- บอกเมื่อการตัดสินใจจะไม่ส่งผลกับเศรษฐกิจเต็มที่ (วิกฤตโลก/ม็อบ/รากฐานล้มเหลว) ---- */
function stuckWhy(){ const L=[]; if(G.mobStuck&&realY()<=G.mobStuck.until) L.push(`ม็อบ: เศรษฐกิจและความเชื่อมั่นโลกติดหล่มถึง พ.ศ. ${G.mobStuck.until}`); if(G.gcrLin&&G.year<=G.gcrLin.until) L.push(`วิกฤตโลก "${G.gcrLin.n}" ถึงปีที่ ${G.gcrLin.until}`); if(G.slowEco&&G.year<=G.slowEco) L.push(`เศรษฐกิจโตช้าถึงปีที่ ${G.slowEco}`); return L; }
/* ---- 35) เลขาฯ แนะนำเฉพาะเรื่องที่ทำได้จริงตอนนั้น ---- */
function recDoable(x){ const el=x&&x.el||''; try{
  if(el==='[data-nosal]') return G.s.cash<NOSAL_CASH&&G.nosalT!==nosalTerm();
  if(el==='[data-mega]') return megaOk()&&G.pc>=Math.min(...MEGA.map(M=>Math.round(M.pc*seatMult())));
  if(el==='[data-wk]') return restOk()&&G.pc>=2; if(el==='[data-vac]') return !vacUsed(); if(el==='[data-fpres]') return restOk()&&G.pc>=2;
  if(el==='[data-loan]') return LENDERS.some(L=>!loanBlock(L.id)&&!(G.loans||[]).some(x=>x.lid===L.id&&!x.closed))&&G.pc>=4;
  if(/data-senref=abolish/.test(el)) return !!(G.sen&&G.sen.type!=='none'&&!G.sen.reform);
  if(/data-ic/.test(el)) return G.pc>=2; if(x.pcNeed) return G.pc>=x.pcNeed; }catch(e){} return true; }
function pmWalOf(t){ if(/ขาย|รับค่าตัว|รับค่าโฆษณา|รับสปอนเซอร์|เปิดไลฟ์ขาย|รับเงินค่า|ประมูลของ.{0,8}(ได้เงิน|ขาย)/.test(t)) return .4;
  if(/แบรนด์หรู|ซื้อ|บริจาค|ทอดกฐิน|ผ้าป่า|ทำบุญ|เลี้ยง(ข้าว|อาหาร|ฉลอง)|จัดงาน|จัดปาร์ตี้|ปาร์ตี้|ของขวัญ|จ้าง|ตกแต่ง|รีโนเวท|ซ่อมบ้าน|สร้างบ้าน|รับเลี้ยง|พาไปเที่ยว|ทริป|ตัดชุด|สั่งตัด|สปา|ค่าเทอม|ประมูล/.test(t)) return /แบรนด์หรู|สร้างบ้าน|รีโนเวท|ประมูล/.test(t)?-1:-.4; return 0; }
/* ---- 200) เลือกจังหวัดจัดงานใหญ่และรูปแบบการลงทุน: ต้องกดยืนยันเสมอ ---- */
function confirmize(o,attr,label){ if(!o) return; const B=[...o.querySelectorAll(`[${attr}]`)]; if(!B.length) return; const orig=new Map(B.map(b=>[b,b.onclick])); let sel=null;
  const ok=document.createElement('button'); ok.className='btn red'; ok.style.cssText='width:100%;margin-top:8px'; ok.disabled=true; ok.textContent='แตะเลือกก่อน แล้วกดยืนยัน';
  (o.querySelector('.sheet')||o).appendChild(ok); B.forEach(b=>b.onclick=()=>{ sel=b; B.forEach(x=>x.classList.toggle('sel',x===b)); ok.disabled=false; ok.textContent=`✅ ยืนยัน${label}: ${(b.querySelector('b')||b).textContent.trim()}`; }); ok.onclick=()=>{ if(sel){ const f=orig.get(sel); f&&f.call(sel); } }; }
function vacPool(C){ return Object.keys(VACT).filter(k=>k.startsWith('x_'+C.id+'_')); }
function festYear(){ G.festPY=G.festPY||{}; if(!G.festPY[G.year]){ G.festSeen=G.festSeen||[]; let L=FESTP.map((f,i)=>i).filter(i=>!G.festSeen.includes(i)); if(L.length<3){ G.festSeen=[]; L=FESTP.map((f,i)=>i); } G.festPY[G.year]=shuffle(L).slice(0,3); } return G.festPY[G.year]; }
function doFestPres(i){ const F=FESTP[i]; if(!F||G.festGo||G.restNext===G.year+1) return; if(G.pc<2){ G.flash=whyPC(2); return; } G.pc-=2; G.restNext=G.year+1; G.festGo={i,y:G.year}; (G.festSeen=G.festSeen||[]).push(i);
  G.flash=`${F[2]} ตอบรับเป็นประธาน${F[3]} จ.${F[1]} แล้ว · ไปหลังพิจารณาวาระครบ ผลเกิดต้นปีงบหน้า และใช้สิทธิ์พักของปีหน้า`; }
/* b216: เทศกาลเดียวกันในปีเดียวกัน (รัฐบาลโปรโมตระดับประเทศ + นายกฯ ไปเป็นประธานงาน) นับเป็นงานเดียว ฐานเสียง/ความนิยมจากงานนับครั้งเดียวในผลเทศกาล · นายกฯ ยังได้พักและลดความเครียด */
function festPFid(F){ const n=String((F&&F[3])||''); return /ตรุษจีน/.test(n)?'cny':/ลอยกระทง|ยี่เป็ง/.test(n)?'loy':/บั้งไฟ/.test(n)?'bangfai':/กินเจ|ถือศีลกินผัก/.test(n)?'southfest':/สงกรานต์/.test(n)?'songkran':''; }
function festSame(i,y){ const g=G.festGo, fid=festPFid(FESTP[i]); return !!fid&&!!g&&g.i===i&&g.y===y&&((G.festSel||{})[fid]||0)>0; }
function festApply(){ const g=G.festGo; if(!g||G.year<=g.y) return; G.festGo=null; const F=FESTP[g.i]; if(!F) return; if(g.merged){ stressAdd(-10); if(G.wallet!==undefined) G.wallet=Math.round((G.wallet-.2)*100)/100; const N=(FESTS.find(x=>x.id===g.merged)||{}).n||''; G.festMsg=`${F[2]} นายกฯ ไปเป็นประธาน${F[3]} จ.${F[1]} มาแล้ว · นับเป็นงานเดียวกับที่รัฐบาลโปรโมต${N} ฐานเสียงและความนิยมคิดในผลเทศกาลครั้งเดียว · ความเครียด −10 · ทำบุญร่วมงานจากเงินส่วนตัว 0.2 ล้าน`; ach(`เป็นประธาน${F[3]} จ.${F[1]}`); return; } stressAdd(-10); bumpRegion({[F[0]]:4}); G.s.pop=clamp(G.s.pop+1); if(G.wallet!==undefined) G.wallet=Math.round((G.wallet-.2)*100)/100; G.festMsg=`${F[2]} นายกฯ ไปเป็นประธาน${F[3]} จ.${F[1]} มาแล้ว · ความเครียด −10 · ฐานเสียง${RG[F[0]].n} +7 · ความนิยม +1 · ทำบุญร่วมงานจากเงินส่วนตัว 0.2 ล้าน`; ach(`เป็นประธาน${F[3]} จ.${F[1]}`); }
function flowKind(ev,c){ if(!ev||!c||c._cfg||ev.system||ev.campaign||ev.fdInf||ev.splaw||ev.minProj||c.coal||c.cobra||c.infra||c.fdBuild||c.bb!==undefined||c.bb2||c.trip||c.spl) return null; if(/การเลือกตั้ง|หาเสียง|จัดตั้งรัฐบาล/.test(ev.cat||'')) return null; const t=c.t||'';
  if(LOAN_RE.test(t)&&!NOT_RE.test(t.slice(0,6))&&((c.fx&&c.fx.cash>0)||c.debtAdd)) return 'loan';
  if(NOT_RE.test(t.slice(0,8))) return null;
  if(/รถไฟความเร็วสูง/.test(t)&&/สร้าง|ลงทุน|เดินหน้า|กู้เงินเอง/.test(t)) return 'hsr';
  if(/มอเตอร์เวย์/.test(t)&&/สร้าง|ลงทุน|เดินหน้า|ตัด/.test(t)) return 'mway';
  if(/แลนด์บริดจ์|เมกะโปรเจกต์|ผันน้ำ|เมืองใหม่|รถไฟทางคู่ครบ/.test(t)&&/สร้าง|ลงทุน|เดินหน้า|ประกาศ/.test(t)) return megaOk()?'mega':null;
  if(c.fx&&c.fx.cash<=-2&&!['grey','gamble','traffic','force','mil','royal'].includes(c.k)&&INVRE.test(t)&&!INVNO.test(t)) return 'invest';
  return null; }
function invKey(ev,c){ return String(ev.id||ev.title).replace(/_\d+$/,'')+'|'+(c.t||'').slice(0,24); }

/* ===================== ชุด 71: ครม.และข่าวฉาว · กองทัพ/รัฐประหาร · วาระฉุกเฉิน 15 วิ · ลุกฮือ · ลาพักร้อนมีวาระกระทรวง · เรื่องค้าง ===================== */
/* ---- 7) รมว.กลาโหมมืออาชีพ ลดโอกาสรัฐประหาร · 86) ขัดกองทัพ/อนุรักษ์นิยมบ่อย ค่ากองทัพลดง่ายขึ้น เสี่ยงรัฐประหารอ้างสถาบัน ---- */
function defPro(){ const c=G.cab&&G.cab.def; return !!(c&&(c.type==='expert'||c.sk>=4&&c.from!=='house'&&c.from!=='cap')); }
/* ---- 8 · 89) หน้าเลือก รมต.: ชื่อเต็มกระทรวง · ความพอใจมุ้งคำนวณให้เห็นทุกครั้ง · หมายเหตุ รมว.กลาโหมมืออาชีพ ---- */
function facPreview(){ const d={}; try{ POSTS.forEach(P=>{ const t=cabSel&&cabSel[P.id]; if(!t||t==='keep') return; const c=G.cabCands.c[P.id][t], old=G.cab[P.id]; if(old&&FAC[old.from]) d[old.from]=(d[old.from]||0)-8; if(c&&FAC[c.from]) d[c.from]=(d[c.from]||0)+6; }); }catch(e){} return d; }
/* ---- 114 · เรื่องค้าง) ตั้งกระทรวงใหม่แล้ว วาระที่เป็นหน้าที่ของกระทรวงนั้นหายไป · แสดงจำนวนกระทรวงปัจจุบัน ---- */
function nmKeep(e){ const N=G.newMin||[]; if(!N.length||!e) return true; G.nmCut=G.nmCut||0; return (function(e){ if(e.system||e.campaign||e.coup||e.mission||e.project||/^(nmbill_|bb|coal|election|camp|leg_|fd_|spl_)/.test(e.id||'')||e.nmOf) return true; const t=(e.title||'')+' '+(e.d||''); const id=N.find(k=>NMKW[k]&&NMKW[k].test(t)); if(id){ G.nmCut++; (G.nmHandled=G.nmHandled||[]).push({y:G.year,t:e.title,m:id}); const M=NEWMIN.find(m=>m.id===id); if(M&&M.long) for(const k in M.long) if(G.s[k]!==undefined&&k!=='cash') G.s[k]=clamp(G.s[k]+(k==='cor'?-1:1)); return false; } return true; })(e); }
/* ---- 149) ทุกวาระที่ขึ้นชื่อพรรค ระบุอุดมการณ์กำกับ ---- */
function partyIdeo(id){ if(id==='gov') return 'แนวทางของท่าน'; const P=PT[id]; return P?P.type:''; }
function tagParties(root){ if(!root) return; const L=PARTIES.filter(p=>p.id!=='gov'); const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); const N=[]; while(w.nextNode()) N.push(w.currentNode);
  N.forEach(n=>{ let v=n.nodeValue, ch=false; L.forEach(P=>{ const re=new RegExp(P.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?! \\('+P.type.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','g'); if(re.test(v)){ v=v.replace(re,`${P.name} (${P.type})`); ch=true; } }); if(ch) n.nodeValue=v; }); }
/* ---- 212) กลไกลดคอร์รัปชันเพิ่ม (นอกจากตั้งกระทรวง) ไม่ง่ายเกินไป ---- */
function corSweep(){ if(G.corSwY===G.year){ G.flash='ปีนี้ทำปฏิบัติการไปแล้ว'; return; } const pc=Math.round(8*seatMult()); if(G.pc<pc){ G.flash=whyPC(pc); return; } if(G.s.cash<2){ G.flash='เงินคลังไม่พอ'; return; }
  G.pc-=pc; G.s.cash=clamp(G.s.cash-2); G.corSwY=G.year; const big=G.s.cor>=70; const cut=big?5:3; G.s.cor=clamp(G.s.cor-cut); G.s.stab=clamp(G.s.stab-1); (G.coalition||[]).forEach(id=>{ if(G.pty[id]) G.pty[id].h=clamp(G.pty[id].h+4); });
  let back=''; if(Math.random()<.2){ G.s.pop=clamp(G.s.pop-2); back=' · ⚠️ คนในพรรคร่วมได้รับผลกระทบ พรรคร่วมโกรธหนักและความนิยม −2'; (G.coalition||[]).forEach(id=>{ if(G.pty[id]) G.pty[id].h=clamp(G.pty[id].h+4); }); }
  G.flash=`🧹 ปฏิบัติการกวาดล้างทุจริตทั่วประเทศ: คอร์รัปชัน −${cut} · เสถียรภาพ −1 · พรรคร่วมไม่พอใจ +4${back}`; ach('ปฏิบัติการกวาดล้างทุจริต'); }
function eproc(){ if(G.eproc){ return; } const pc=Math.round(14*seatMult()); if(G.pc<pc){ G.flash=whyPC(pc); return; } if(G.s.cash<5){ G.flash='เงินคลังไม่พอ'; return; } G.pc-=pc; G.s.cash=clamp(G.s.cash-5); G.eproc=G.year; G.flash='🖥️ ระบบจัดซื้อจัดจ้างอิเล็กทรอนิกส์และข้อตกลงคุณธรรมทุกสัญญา: คอร์รัปชันลดลงทุกปี (−1/ปี) · ผู้รับเหมาที่เคยได้งานพิเศษไม่พอใจ'; grpReact({grp:{biz:4}}); ach('ปฏิรูปจัดซื้อจัดจ้างทั้งระบบ'); }
/* ---- 232) ใช้กำลังกับประชาชนเกิน 5 ครั้ง = ประชาชนลุกฮือ: วาระม็อบเร่งด่วน 5 วาระติด · ตอบไม่ตรงใจ 2 ใน 5 = ลาออก ---- */
function forceOnPeople(c){ return !!(c&&c.k==='force'&&/สลาย|ปราบ|จับกุม|ใช้กำลัง|ห้ามชุมนุม|กวาดล้าง|ผลักดัน|เคอร์ฟิว|ส่งทหาร|ส่งตำรวจ|ฉีดน้ำ|ดำเนินคดีแกนนำ|ปิดถนน/.test((c.t||'')+(c.h||''))); }
/* ---- เรื่องค้าง) มาร์กจุดแทรกร่างกฎหมายในแถบวาระ ---- */
function insOf(e){ return !!(e&&(e.billOf||e.splaw||/^(bill_|nmbill_|spl_|pbill|promb|sclate_)/.test(e.id||'')||/วาระแทรก|ร่าง พ\.ร\.บ/.test(e.cat||''))); }
function studyDo(i,yes){ const S=(G.study||[])[i]; if(!S||S.done) return; if(yes){ if(G.pc<3){ toast('🔒 '+whyPC(3)); return; } G.pc-=3; G.s.intl=clamp(G.s.intl+2); G.s.eco=clamp(G.s.eco+1); } else { G.s.intl=clamp(G.s.intl-1); } S.done=yes?'sign':'no'; toast(yes?`✍️ ลงนามความร่วมมือ "${cutQ(S.t,40)}" · 🌏+2 📈+1`:'🙅 ไม่ลงนาม · 🌏−1'); renderYear(null); }
function openInvite(){ const ev=(G.openQ||[]).shift(); if(!ev) return; const S=SEC(); const o=document.createElement('div'); o.className='overlay secwork';
  o.innerHTML=`<div class="sheet modal pmemo"><div class="pmhead"><span class="pmav">${S.i}</span><div><b>${secTitle()}</b><small>📅 บัตรเชิญพิธีเปิด · ไม่นับเป็นวาระ แต่ใช้ทุนและมีผลเหมือนวาระ</small></div></div><div class="pmbubble">${sx('"ท่าน{kq} มีบัตรเชิญเปิดโครงการมา{k} จะไปเองหรือส่งตัวแทนดี"')}</div><h2 class="u-fs-xl">${esc(ev.title||'')}</h2><p class="sechint">${esc(ev.d||'')}</p>
   <div class="ptable">${ev.c.map((c,i)=>`<button class="opt" data-oi="${i}"><b>${esc(c.t)}</b><span class="mini">${costOf(c)?'🎖️'+costOf(c)+' · ':''}${fxT(c.fx||{})}${c.p!==undefined?' · 🎲 มีความเสี่ยง':''}</span></button>`).join('')}</div></div>`;
  document.body.appendChild(o); o.querySelectorAll('[data-oi]').forEach(b=>b.onclick=()=>{ const ch=ev.c[+b.dataset.oi]; o.remove(); const res=choose(ev,ch); toast(`📅 ${res&&res.h?res.h:'ตัดสินใจแล้ว'}${res&&res.r?' · '+cutQ(res.r,90):''}`); checkCollapse(); if(G.over) return renderEnd(); try{ renderYear(null); }catch(x){} if((G.openQ||[]).length) setTimeout(openInvite,300); }); }
function photoMemo(next){ const g=G.gender==='f'?'f':G.gender==='q'?'q':'m', P=PHOTOQ[g], S=SEC(); G.photoDone=G.year; const o=document.createElement('div'); o.className='overlay';
  o.innerHTML=`<div class="sheet modal pmemo"><div class="pmhead"><span class="pmav">${S.i}</span><div><b>${secTitle()}</b><small>เรื่องส่วนตัวนอกวาระ</small></div></div><div class="pmcard"><div class="pmico">${P[0]}</div><h2>${P[1]}</h2><p>${P[2]}</p></div><div class="pmopts">${P[3].map((c,i)=>`<button class="pmo" data-ph="${i}"><span class="pmn">${'กขคงจฉช'[i]}</span>${c[0]}</button>`).join('')}</div></div>`;
  document.body.appendChild(o); o.querySelectorAll('[data-ph]').forEach(b=>b.onclick=()=>{ const c=P[3][+b.dataset.ph]; for(const k in c[1]) G.s[k]=clamp(G.s[k]+c[1][k]); const sh=o.querySelector('.sheet'); sh.innerHTML=`<div class="pmhead"><span class="pmav">${S.i}</span><div><b>${secTitle()}</b><small>ผลของเรื่องส่วนตัว</small></div></div><div class="pmcard"><div class="pmico">${P[0]}</div><h2>${esc(c[0])}</h2><p>${esc(c[2])}</p></div><div class="al good">${Object.entries(c[1]).map(([k,v])=>(STATS[k]?STATS[k].i+' '+STATS[k].n:k)+' '+(v>0?'+':'')+v).join(' · ')||'ไม่มีผลต่อค่าประเทศ'}</div><button class="u-w100 btn pmbtn u-mt10" id="phdone">รับทราบ</button>`; sh.querySelector('#phdone').onclick=()=>{ o.remove(); next(); }; }); }
/* ---- 90) ลาป่วย: บัตรทองทุกโรงพยาบาลใช้ได้ทันทีถ้านโยบายสำเร็จแล้ว · ฟื้นตัวเร็ว = เลขาฯ ไฮไลต์ทางที่คุ้มทุนที่สุดให้ 1–10 วาระ ---- */
function uniDone(){ return (G.everDone||[]).includes('unihealth')||(G.legacy||[]).includes('unihealth')||(G.promises||[]).some(p=>p.id==='unihealth'&&p.done); }
function bestChoice(e){ const sc=c=>{ let v=0; for(const k in c.fx||{}){ if(k==='END'||!STATS[k]) continue; v+=k==='cor'?-c.fx[k]:c.fx[k]; } const g=Object.values(c.grp||{}).reduce((a,x)=>a+(x>0?x:0),0); return v-g*.15-costOf(c)*.35-(c.p!==undefined?(1-c.p)*v*.8+(1-c.p)*4:0)-(c.k==='grey'?2:0)-(c.secret?3:0); }; let best=e.c[0], bv=-1e9; e.c.forEach(c=>{ const v=sc(c); if(v>bv+.01){ best=c; bv=v; } }); return best; }
/* ---- 102) วางแผนเยือนต่างประเทศ: เลขาฯ จัดแพ็กเกจที่แก้จุดอ่อนของประเทศให้ได้ ---- */
function tripSuggest(){ const s=G.s; const w=[['invest',s.eco],['trade',(s.eco+s.intl)/2],['tour',s.img],['sec',(s.stab+s.mil)/2],['tech',(G.dev&&G.dev.moe)||50]].sort((a,b)=>a[1]-b[1])[0][0]; const L=TRIPC.filter(C=>C.g.includes(w)&&!C.warOnly); const C=L.sort((a,b)=>tripChance(b,false)-tripChance(a,false))[0]; return {g:w,c:C&&C.id}; }
/* ชุด 99: ถ้าไม่ได้ระบุงาน ให้ใช้งานที่กำลังวางแผน/เตรียมจัดอยู่ ไม่ตกไปใช้ข้อความโอลิมปิก */
function hcCtx(){ if(HCID) return HCID; try{ if(HP&&HP.id) return HP.id; const L=Object.values(G.hostEv||{}).filter(x=>x.state==='prep'||x.state==='run').sort((a,b)=>b.bidY-a.bidY); if(L[0]) return L[0].id; }catch(e){} return null; }
/* =================== b123: คอนเซ็ปต์ประมูลเจ้าภาพ — คลังตามแนวทางที่ประเทศเจ้าภาพจริงเคยใช้ ปรับให้เข้ากับไทย · สุ่มแสดง 3 แบบต่อปี ===================
   แต่ละแบบ: sc = คะแนนประมูลที่ได้ · needD = ความพร้อมของเมืองที่ต้องการเพิ่ม/ลด · chk = สัญญาที่ต้องรักษาตอนจัดงาน · why = ข้อความเมื่อผิดสัญญา */
function attrN(){ const has=id=>G.pDone&&G.pDone[id]&&G.pDone[id].q>=0; return ['landmark','monument','skyscraper','entertainment','stadium'].filter(has).length+PROJECTS.filter(p=>p.park&&has(p.id)).length; }
function transitOK(){ return ['transit','expressway','airport'].some(id=>G.pDone[id]&&G.pDone[id].q>=0)||(G.infra||[]).some(x=>x.done&&!x.collapsed); }
function bidStages(id){ const M=MD[id]; if(!M||!BIDX[id]) return; G.bidDraw=G.bidDraw||{}; const D=bidDraw(id);
  M.stages.forEach((st,i)=>{ st._n=st._n||st.c.length; st._pool=st._pool||st.c.concat(BIDX[id][i]||[]); });
  if(!D.st||D.st.length!==M.stages.length){ D.st=M.stages.map(st=>{ for(let t=0;t<20;t++){ const idx=shuffle(st._pool.map((_,j)=>j)).slice(0,st._n); const ks=new Set(idx.map(j=>st._pool[j].k)); if(ks.size>=Math.min(3,st._n)&&idx.some(j=>st._pool[j].k!=='grey')) return idx.sort((a,b)=>a-b); } return st._pool.map((_,j)=>j).slice(0,st._n); }); }
  M.stages.forEach((st,i)=>{ st.c=D.st[i].map(j=>st._pool[j]); }); }
function hcn(id,k,f){ const o=HCID; HCID=id; const v=HOSTCON[k]?HOSTCON[k][f]:''; HCID=o; return v; }

/* ---- 196) ประวัติและความพร้อมของจังหวัดสำคัญ ---- */
function siteHist(id){ return ((G.siteHist||{})[id]||[]); }
function siteHistAdd(id,n,ok){ if(!id||!SITES[id]) return; G.siteHist=G.siteHist||{}; (G.siteHist[id]=G.siteHist[id]||[]).push({n,y:G.year,ok}); }
function alignClash(k){ const id=G.ideo; if(!id||id==='prag'||!ALIGNFIT[k]) return false; return !ALIGNFIT[k].includes(id); }
/* ---- 55) ลงพื้นที่ภาคเดิมแบบเดิมซ้ำใน 1 ปีไม่ได้ ---- */
function visitDup(r,big){ return !!(G.visit&&G.visit.year===G.year&&(G.visit.log||[]).some(v=>v.r===r&&!!v.big===!!big)); }
function trtClash(ev,c){ if(!c||!G.treaty) return null; const txt=(c.t||'')+' '+(c.h||''); for(const id in TRTX){ if(G.treaty[id]!=='ratify') continue; const X=TRTX[id]; if(X.re.test(txt)&&(!X.k||X.k.includes(c.k))) return id; } return null; }
function trtName(id){ const T=TREATIES.find(t=>t.id===id); return T?T.n.replace(/ \(.*\)$/,''):id; }

/* ---- 107) เลขาฯ ทักเรื่องแผนพัฒน์ ท้ายเรื่องจุกจิก (ปีที่ 3–4 ของสมัยที่ 3 เท่านั้น) ---- */
function planNote(){ const L=KEYS.filter(k=>k!=='cash').map(k=>({k,v:k==='cor'?100-G.s.cor:G.s[k]})).sort((a,b)=>a.v-b.v), lo=L.slice(0,2), hi=L.slice(-2).reverse(), nm=k=>`${STATS[k].i}${STATS[k].n} ${G.s[k]}`;
  const greet=pick(['ทำงานหนักมาเกือบสามสมัยแล้วนะ{k} {me}เห็นท่านกลับบ้านดึกทุกคืน','สามสมัยที่ผ่านมาไม่ง่ายเลย{k} ขอบคุณที่ไม่ทิ้งประเทศ','เหนื่อยมาเยอะแล้ว{k} พักบ้างนะ อย่าหักโหม']);
  return `<div class="plannote"><b>📘 ${sx(`${greet} สมัยหน้า{me}อยากให้ท่านโฟกัสแผนพัฒนาฯ ถ้าคิดจะวางมือ ควรวางรากฐานไว้ให้ประเทศเดินต่อได้เอง`)}</b><small>ควรโฟกัส (ต่ำสุด): ${lo.map(x=>nm(x.k)).join(' · ')} · น่าจับตา (สูงสุด): ${hi.map(x=>nm(x.k)).join(' · ')}</small></div>`; }
function ngoOf(ev){ const t=(ev.title||'')+' '+(ev.d||'')+' '+(ev.cat||''); return NGOS.filter(N=>N.re.test(t)).slice(0,2); }
/* b212 · Batch01-T2: องค์กรค้านเพราะ "ข้ามขั้นตอนกฎหมาย" (นิติธรรม −3 ขึ้นไป) เฉพาะเมื่อผลของตัวเลือกไม่ได้ช่วยกลุ่มที่องค์กรนั้นทำงานให้
   เช่น สั่งปิดเหมืองที่ปล่อยสารพิษ: กลุ่มสิ่งแวดล้อมได้ประโยชน์ → องค์กรสิ่งแวดล้อมไม่รณรงค์ค้าน (ยังค้านถ้าเป็นการใช้กำลัง/ดีลสีเทา/ค้ามนุษย์/การพนัน) · L = องค์กรของวาระ (ngoOf) */
function ngoHelps(c,L){ if(!L||!L.length||!c||!c.grp) return false; return L.every(N=>(NGOGRP[N.id]||[]).reduce((a,g)=>a+(c.grp[g]||0),0)<=-5); }
function ngoSide(c,L){ const fx=c.fx||{}; if(['force','grey','traffic','gamble'].includes(c.k)||c.stunt) return -1; if((fx.law||0)<=-3||(fx.cor||0)>=4) return ngoHelps(c,L)?0:-1; /* ได้ผลตรงเป้าแต่ข้ามขั้นตอน = ไม่ค้าน ไม่ชื่นชม */ if(c.k==='law'||(fx.law||0)>=3||(fx.cor||0)<=-3||((c.grp||{}).env||0)<0) return 1; return 0; }
function ngoP(id){ G.ngo=G.ngo||{}; if(G.ngo[id]===undefined) G.ngo[id]=20; return Math.round(G.ngo[id]); }
function ngoEvent(N){ const p=ngoP(N.id); return {id:'ngo_'+N.id+'_'+G.year,ngoEv:N.id,raw:true,system:true,cat:'ภาคประชาสังคม 🤝',yr:'แรงกดดันจากองค์กรภาคประชาสังคม',title:`${N.i} ${N.n}ยื่นรายงานและรณรงค์ทั่วโลก`,
  d:`${N.n} (${N.f}) รวบรวมข้อมูลการตัดสินใจของรัฐบาลที่ผ่านมา ยื่นต่อสื่อต่างประเทศและองค์การระหว่างประเทศ แรงกดดันตอนนี้ ${p}/100`,c:[
  {t:'เปิดโต๊ะเจรจา รับข้อเสนอไปปรับนโยบายจริง',k:'law',pc:4,fx:{law:2,intl:2,img:1},ngoD:-45,h:`รัฐบาลนั่งคุยกับ${N.n}`,r:'ข้อเสนอบางส่วนถูกนำไปใช้ แรงกดดันลดลงมาก'},
  {t:'ชี้แจงผ่านสื่อว่ารัฐทำถูกต้องแล้ว',k:'tech',pc:1,fx:{intl:-2,img:-1},ngoD:-15,h:'รัฐบาลออกแถลงการณ์โต้',r:'สื่อต่างชาติยังตั้งคำถาม แต่เรื่องเงียบลงบ้าง'},
  {t:'ปล่อยไอโอโจมตีว่าเป็นองค์กรรับเงินต่างชาติ',k:'grey',pc:0,fx:{intl:-4,law:-2,pop:1},ngoD:10,h:'ไอโอถล่ม NGO',r:'ฐานเสียงบางส่วนสะใจ แต่โลกมองไทยแย่ลง'},
  {t:'ฟ้องหมิ่นประมาทแกนนำองค์กรเพื่อปิดปาก',k:'force',pc:2,fx:{law:-4,intl:-5,img:-3},ngoD:5,h:'รัฐบาลฟ้องปิดปาก NGO',r:'สื่อทั่วโลกรายงานว่าไทยฟ้องปิดปากภาคประชาสังคม'}]}; }
function stuntChoice(ev){ const t=(ev.title||'')+' '+(ev.d||''); if(/จมใน|น้ำทะเลหนุน|แผ่นดินทรุด|โลกร้อน/.test(t)) return null; const S=STUNTS.find(([re])=>re.test(t)); return S?{t:S[1],k:'populist',pc:1,stunt:1,fx:{pop:1},h:'ภาพโชว์ของรัฐมนตรีไวรัล',r:'ได้ข่าวหนึ่งวัน แต่ปัญหาจริงยังอยู่'}:null; }
function d_(r,k){ return Math.round(((r.after||{})[k]||0)-((r.before||{})[k]||0)); }
/* b223f: วาทกรรมการเมืองโลกในหน้าผลวาระถูกถอดออก (ไม่มีผลต่อเกม เพิ่มภาระการอ่าน) */

/* ---- เพิ่มใหม่ 1) ไม่เยือนประเทศเดิมซ้ำใน 1 เกม ---- */
function tripVisited(cid){ return (G.trips||[]).some(x=>x.c===cid); }
/* ---- 225 · 226) ฉายานายกฯ ตามผลงานจริง (ใช้ฉายาเดียวกันทั้งหน้าชะตากรรมและบันทึกประวัติศาสตร์) ---- */
function pmNick(){ const s=G.s, dev=isDeveloped(), over=G.over, yrs=Math.min(G.year,TOTAL_YEARS), kept=(G.kept||0)+(G.promises||[]).filter(p=>p.done).length, pdn=Object.values(G.pDone||{}).filter(v=>v.q>=0).length, trips=(G.trips||[]).length;
 const L=[
  [dev&&!over&&s.cor<=30,100,'บิดาแห่งประเทศพัฒนาแล้ว','พาไทยข้ามเส้นชัยแบบสะอาด คอร์รัปชันต่ำ'],
  [dev,95,'นายกฯ ผู้พาไทยพ้นกับดักรายได้ปานกลาง','ดัชนีการพัฒนาผ่านเกณฑ์ประเทศพัฒนาแล้ว'],
  [over==='coup',92,'นายกฯ ผู้ถูกรถถังไล่','จบด้วยการรัฐประหาร'],
  [over==='uprising',91,'นายกฯ ที่ประชาชนทั้งประเทศไล่','ใช้กำลังกับประชาชนจนเกิดการลุกฮือ'],
  [over==='noconf',90,'นายกฯ ร่วงกลางสภา','แพ้มติไม่ไว้วางใจ'],
  [over==='ousted',90,'นายกฯ ผู้แพ้ภัยจริยธรรม','ศาลสั่งพ้นตำแหน่ง'],
  [over==='assassin'||over==='opening',90,'นายกฯ ผู้จากไปกลางหน้าที่','ถึงแก่อสัญกรรมระหว่างดำรงตำแหน่ง'],
  [over==='debt'||over==='cash',88,'นายกฯ หนี้ท่วมหัว','คลังพังและหนี้ทะลุเพดาน'],
  [s.cor>=70,85,'เจ้าพ่อทำเนียบ','คอร์รัปชันสูงจนเป็นที่จดจำ'],
  [!!G.prestige,80,'นายกฯ เจ้าภาพโลก','พาไทยเป็นเจ้าภาพงานระดับโลกในสมัยที่ 2'],
  [s.pop>=75&&s.img>=70,78,'ขวัญใจมหาชน','ความนิยมและภาพลักษณ์สูงจนวันสุดท้าย'],
  [s.intl>=75,74,'ดาวเด่นเวทีโลก','ความเชื่อมั่นจากนานาชาติสูงมาก'],
  [s.eco>=75,73,'นายกฯ มือเศรษฐกิจ','เศรษฐกิจแข็งแรงที่สุดในรอบหลายสิบปี'],
  [s.law>=75,72,'ผู้พิทักษ์นิติรัฐ','นิติธรรมสูงจนเป็นแบบอย่าง'],
  [s.mil>=75&&s.law<45,71,'นายกฯ ในเงากองทัพ','กองทัพแข็งแต่นิติรัฐอ่อน'],
  [s.stab>=75,70,'นายกฯ ผู้นำความสงบ','บ้านเมืองสงบตลอดสมัย'],
  [pdn>=6,68,'นายกฯ นักสร้าง',`สร้างโครงการพัฒนาชาติสำเร็จ ${pdn} โครงการ`],
  [!!G.nosalT,66,'นายกฯ ไม่รับเงินเดือน','สละเงินเดือนตอนบ้านเมืองลำบาก'],
  [kept>=6,64,'นายกฯ พูดจริงทำจริง',`ทำตามสัญญาหาเสียง ${kept} ข้อ`],
  [(G.broken||0)>=4,63,'นายกฯ ลืมคำสัญญา',`ผิดสัญญาหาเสียง ${G.broken} ข้อ`],
  [envV()<=25,62,'นายกฯ สีเขียว','มลพิษต่ำที่สุดในรอบหลายปี'],
  [trips>=6,58,'นายกฯ บินบ่อย',`เยือนต่างประเทศ ${trips} ครั้ง`],
  [(G.stress||0)>=80,57,'นายกฯ ผู้ทำงานจนล้ม','ความเครียดสะสมจนวันสุดท้าย'],
  [s.pop<35,56,'นายกฯ ที่ไม่มีใครคิดถึง','ความนิยมต่ำจนวันลงจากตำแหน่ง'],
  [yrs<4,55,'นายกฯ ชั่วคราว',`อยู่ในตำแหน่งเพียง ${yrs} ปี`],
  [(G.hdN||0)>=3,54,'ครูของแผ่นดิน','ดึงเด็กกลับเข้าระบบการศึกษาจำนวนมาก'],
  [s.cash>=75,52,'นายกฯ ผู้กำกระเป๋าแน่น','เงินคลังแน่นที่สุดในรอบหลายปี']];
 const best=L.filter(x=>x[0]).sort((a,b)=>b[1]-a[1])[0]; if(best) return {n:best[2],why:best[3]};
 const tg=Object.entries(G.tags||{}).filter(([k])=>TAGS[k]).sort((a,b)=>b[1]-a[1])[0]; return {n:tg?STYLE[tg[0]]:'นายกฯ สายกลาง',why:'ตัดสินจากแนวทางที่เลือกบ่อยที่สุด'}; }
function endSplit(){ const T=document.getElementById('endtr'); if(!T) return; const rep=T.querySelector('.report'); if(!rep) return; let cur='country'; const map={'🏆':'good','🧭':'country','🕳️':'bad','🗣️':'voice'};
  [...rep.children].forEach(n=>{ if(n.classList.contains('plaque')){ const t=n.querySelector('.ptenure'); if(t) document.getElementById('es_country').appendChild(t); return; } if(n.tagName==='H3'){ const k=Object.keys(map).find(e=>n.textContent.trim().startsWith(e)); cur=k?map[k]:'country'; if(!k) document.getElementById('es_'+cur).appendChild(n); return; } const box=document.getElementById('es_'+cur); if(box) box.appendChild(n); }); T.remove(); }

/* ---- 7g) ครม. 8 กระทรวง: โควตามุ้งคิดจากเก้าอี้ที่เหลือหลังพรรคร่วม ทำให้จัดครบได้จริง ---- */
function facExp(){ const own=Math.max(0,POSTS.length-G.coalition.reduce((a,id)=>a+quotaNeed(id),0)); const sh=FACS.map(f=>({id:f.id,v:Math.max(0,G.facShare[f.id]||0)})), tot=sh.reduce((a,x)=>a+x.v,0)||1; const raw=sh.map(x=>({id:x.id,e:own*x.v/tot})); const out={}; raw.forEach(x=>out[x.id]=Math.floor(x.e)); let left=own-Object.values(out).reduce((a,b)=>a+b,0); raw.sort((a,b)=>(b.e%1)-(a.e%1)).forEach(x=>{ if(left>0){ out[x.id]++; left--; } }); return out; }

/* ---- 7i) เลขาฯ เสนอประมูลเจ้าภาพ: เลือกงานได้เลยแล้วไปหน้ารายละเอียด ---- */
/* bestHostId: ฉบับแรกถูกแทนที่ด้วยฉบับหลัง (ลบใน b150) */
function openBid(id){ document.querySelectorAll('.overlay').forEach(o=>o.remove()); yearTab='inv'; renderYear(null); setTimeout(()=>{ try{ bidModal({dataset:{m:id}}); }catch(e){ const b=document.querySelector(`.mbtn[data-m="${id}"]`); if(b) b.click(); } },250); }
/* ---- 75) ความเครียดมีผลกับวาระต่างประเทศ คู่แข่งพัฒนา และวาระจากการลงพื้นที่ด้วย ---- */
function stressSysOk(ev){ return !!(ev&&!ev.campaign&&!ev.upr&&(ev.rv||/^rv/.test(ev.id||'')||/ต่างประเทศ|การทูต|สนธิสัญญา|โลกผันผวน|คู่แข่ง|ลงพื้นที่|ครม\.สัญจร/.test(ev.cat||''))); }
function bestHostId(){ const ok=id=>BIDM[id]&&MD[id]&&missionStatus(MD[id])==='ok'; const S=typeof hostSuggest==='function'?hostSuggest():null; if(S&&ok(S)) return S; const L=Object.keys(BIDM).filter(ok); if(!L.length) return null; const big=L.filter(id=>id!=='flora'&&(typeof hostWhen!=='function'||hostWhen(MD[id]).ok)); return (big.length?big:L).sort((a,b)=>bidPct(b)-bidPct(a))[0]; }

/* ---- 185 · 239) ทุนการเมืองเป็นแคปซูลแรกในแถวป้าย · เงินเข้า/เงินออกแยกสีชัด ---- */
function choiceTidy(){ $app.querySelectorAll('.choices .ch').forEach(b=>{ if(b._tidy) return; b._tidy=1; const cost=b.querySelector('.cost'); if(cost){ const tn=cost.firstChild; if(tn&&tn.nodeType===3){ const m=tn.nodeValue.match(/^🎖️ ?(ไม่ใช้ทุน|\d+)(\s*·\s*)?/); if(m){ const cap=document.createElement('span'); cap.className='tag pccap'+(m[1]!=='ไม่ใช้ทุน'&&+m[1]>G.pc?' short':''); cap.textContent='🎖️ '+(m[1]==='ไม่ใช้ทุน'?'0':m[1]); b.insertBefore(cap,b.firstChild); tn.nodeValue=tn.nodeValue.slice(m[0].length); } }
   const sp=document.createElement('span'); sp.innerHTML=esc(cost.firstChild&&cost.firstChild.nodeType===3?cost.firstChild.nodeValue:'').replace(/🏦 ใช้เงินคลัง (\d+(?:\.\d+)?)/,'<b class="mout kx bad">💸 จ่ายเงินคลัง −$1</b>'); if(cost.firstChild&&cost.firstChild.nodeType===3){ cost.replaceChild(sp,cost.firstChild); } if(!cost.textContent.replace(/[\s·]/g,'')) cost.remove(); }
  b.querySelectorAll('.pros').forEach(p=>{ p.innerHTML=p.innerHTML.replace('👍 ข้อดี:','👍').replace(/🏦 เงินคลัง/g,'<b class="min">💰 เงินคลัง +</b>'); }); }); }
function minsOf(ev){ const t=(ev.title||'')+' '+(ev.cat||''), d=ev.d||''; const M=allMinis(); const hit=[]; M.forEach(m=>{ const re=MINKW[m.id]||new RegExp(m.n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')); const a=t.search(re), b=d.search(re); if(t.includes('กระทรวง'+m.n)||a>=0) hit.push({m,p:a<0?0:a}); else if(b>=0) hit.push({m,p:1000+b}); }); return hit.sort((x,y)=>x.p-y.p).slice(0,2).map(x=>x.m); }

/* ---- 222 · 177 · 30 · 33 · 52) แท็บปีงบประมาณ: ทำได้ตอนนี้ขึ้นก่อน ข้อมูลไว้ล่าง · ธีมแยกตามหน้า · หน้าวันแรกโล่งขึ้น HUD ย่ออัตโนมัติ · ปีจริง พ.ศ. ---- */
function tabQuick(){ const tb=$app.querySelector('.tabbody'); if(!tb||yearTab==='sum'||tb.querySelector('.qact')) return; const secs=[...tb.querySelectorAll('details')].filter(d=>!d.closest('.qact')&&d.querySelector('summary')&&!d.classList.contains('lbfold')); const act=[], inf=[];
 secs.forEach((d,i)=>{ const btns=[...d.querySelectorAll('button')].filter(b=>!b.disabled&&!b.classList.contains('cant')&&!b.closest('summary')); if(btns.length){ d.dataset.qi=i; act.push({d,i,t:secTitle76(d),n:btns.length}); } else { d.classList.add('infoonly'); d.dataset.qi=i; inf.push({i,t:secTitle76(d)}); } });
 /* b237: ถอดกล่อง "⚡ ทำได้ตอนนี้" ออกทุกแท็บ (ผู้เล่นขอ) · หัวแท็บบอกแทนว่าปีนี้มีเรื่องที่ควรดูหรือไม่ (yearSimple) */ }

/* ---- 67) HUD: เพิ่มอาชญากรรม การพัฒนามนุษย์ มลพิษ แบบแถวย่อ ---- */
function hdiV(){ const k=['moe','mhe','moph','mso']; return Math.round(k.reduce((a,x)=>a+((G.dev||{})[x]??50),0)/k.length); }

/* ---- 61) คำขวัญวันเด็กแต่งเอง: ช่องพิมพ์ติดกับกล่องตัวเลือก · ต้องเป็นภาษาไทย ไม่มีตัวเลข สะกดตามหลักเบื้องต้น ---- */
function slogCheck(t){ t=(t||'').trim(); if(t.length<6) return 'สั้นเกินไป ลองอย่างน้อย 6 ตัวอักษร'; if(/[0-9๐-๙]/.test(t)) return 'ห้ามมีตัวเลข'; if(/[A-Za-z]/.test(t)) return 'ต้องเป็นภาษาไทยเท่านั้น'; if(/[^฀-๿\s,.!ๆ\-–]/.test(t)) return 'มีสัญลักษณ์ที่ไม่ใช่ภาษาไทย'; if(/(^|\s)[ะาำิีึืุู่้๊๋็์ๅๆ]/.test(t)) return 'สะกดผิด: คำขึ้นต้นด้วยสระหรือวรรณยุกต์ไม่ได้'; if(/[่้๊๋]{2,}|[ะาำ]{2,}|[ิีึืุู]{2,}|ๆ{2,}|(.)\1\1/.test(t)) return 'สะกดผิด: มีสระ วรรณยุกต์ หรือตัวอักษรซ้ำติดกัน'; if(/[เแโใไ](\s|$)/.test(t)) return 'สะกดผิด: สระหน้าต้องตามด้วยพยัญชนะ'; return ''; }

/* ---- 36 · 39) ลาพักร้อน วันเกิด: หน้าต่างลอยแบบระบบเยือนต่างประเทศ · popup ทุกอันอยู่กลางจอ ---- */
function floatify(cls,anchor){ const sh=$app.querySelector(':scope > .sheet'); if(!sh) return; const old=document.querySelector('.overlay.fov'); const st=old?old.scrollTop:0; document.querySelectorAll('.overlay.fov').forEach(o=>o.remove()); const o=document.createElement('div'); o.className='overlay fov '+cls; sh.classList.add('modal'); sh.classList.remove('fade'); o.appendChild(sh); /* b237: เดิมเป็นแผ่นครีมมีข้อความ (เช่น "นายกฯ ลาป่วย…") วางค้ำพื้นหลัง และแว้บให้เห็นก่อนหน้าต่างลอยขึ้น → เหลือแค่ที่ว่างค้ำความสูง มองไม่เห็น */ $app.insertAdjacentHTML('beforeend','<div class="sheet fovph" aria-hidden="true"></div>'); document.body.appendChild(o); const an=anchor&&sh.querySelector(anchor); if(an){ o.scrollTop=0; requestAnimationFrame(()=>{ o.scrollTop=Math.max(0,an.getBoundingClientRect().top-o.getBoundingClientRect().top-12); }); } else if(old) o.scrollTop=st; } /* b214 · B03-T7: เปลี่ยนจากหน้าเลือกการรักษาไปหน้าผล ให้เริ่มที่หัวผลการรักษา (เดิมคืนตำแหน่งเลื่อนเก่า จึงไปจบที่ปุ่มกลับทำเนียบ) */
function unfloat(){ if(typeof document!=='undefined') document.querySelectorAll('.overlay.fov').forEach(o=>o.remove()); }

/* ---- 160 · 224) หน้าปิดเกม "บันทึกประวัติศาสตร์" เลื่อนอ่านอัตโนมัติช้าๆ · ปุ่มดูชะตากรรมเด่น ---- */
function chronLines(){ const N=pmNick(), y0=realY(G.oppDone?5:1), y1=realY(Math.min(G.year,TOTAL_YEARS)), S=SEC(); const key=(G.log||[]).filter(l=>/ภารกิจ|โครงการ|ประมูล|สนธิสัญญา|ปฏิรูป|รัฐประหาร|ไม่ไว้วางใจ|เลือกตั้ง|วิกฤต/.test((l.ev||'')+(l.ch||''))).slice(-10);
 const L=[['t','บันทึกประวัติศาสตร์'],['s',`ทำเนียบนายกรัฐมนตรีแห่งราชอาณาจักรไทย`],['h',esc(G.name)],['n',`ฉายา "${esc(N.n)}"`],['p',`พ.ศ. ${y0} – ${y1} · ดำรงตำแหน่ง ${Math.min(G.year,TOTAL_YEARS)} ปี`],['p',endHeadTxt()],['g','เหตุการณ์สำคัญ'],...key.map(l=>['e',`พ.ศ. ${realY(l.year)} · ${esc(l.ev)}: ${esc(l.ch)}`])];
 if(!G.secDead) L.push(['g','ผู้อยู่เบื้องหลัง'],['p',`${S.i} ${esc(S.name)} เลขาฯ ส่วนตัว อยู่เคียงข้างจนวันสุดท้าย`]);
 L.push(['g','ประวัติศาสตร์จะจดจำ'],['p',esc(N.why)],['end','— จบ —']); return L; }
function newTips(){ let S={}; try{ S=JSON.parse(localStorage.getItem('pm_newtip')||'{}'); }catch(e){} if(document.querySelector('.newtip,.tbintro')) return; for(const [sel,k,t] of NEWTIP){ if(S[k]) continue; const el=document.querySelector(sel); if(!el||!el.offsetParent) continue; const d=document.createElement('div'); d.className='newtip'; d.innerHTML=`${t}<button aria-label="รับทราบ">รับทราบ</button>`; if(k==='hud2'||k==='hudg'||k==='hudo'){ d.classList.add('fixedtip'); document.body.appendChild(d); } else el.before(d); d.querySelector('button').onclick=()=>{ S[k]=1; try{ localStorage.setItem('pm_newtip',JSON.stringify(S)); }catch(e){} d.remove(); }; break; } }

/* ---- เพิ่ม: ลดคำซ้ำ ลดคำอธิบายที่ซ้ำกับส่วนอื่น ---- */
function textTidy(){ const seen=new Set(); $app.querySelectorAll('.sheet .sechint, .sheet .plike').forEach(p=>{ const t=p.textContent.trim(); if(t.length<12) return; if(seen.has(t)){ p.remove(); return; } seen.add(t); if(p.matches('.tabbody .sechint:not(.noclamp)')&&t.length>90&&!p._cl&&!p.closest('.strbox,.stressbox')){ p._cl=1; p.classList.add('clamp2'); p.title='แตะเพื่ออ่านทั้งหมด'; p.addEventListener('click',()=>p.classList.toggle('clamp2')); } }); }

/* ===================== Batch 75 · Final Batch 10: ความลึกของการบริหารประเทศและความต่อเนื่องของโลกเกม ===================== */
function b10(){ if(!G) return {}; G.b10=G.b10||{staff:50,monitor:40,expect:{},expMet:{},fxQ:[],chains:[],chainHist:{},reformBank:[],coalDeal:{},quotaX:{},cabRiv:[],intel:{},msgs:[],lg0:null,disaster:0}; const B=G.b10; GROUPS.forEach(g=>{ if(B.expect[g.id]===undefined) B.expect[g.id]=40; }); return B; }
function b10msg(t){ const B=b10(); (B.msgs=B.msgs||[]).push({y:G.year,t}); if(B.msgs.length>40) B.msgs.splice(0,B.msgs.length-40); }

/* ---------- 1) ประสิทธิภาพการทำงานของรัฐบาล (Government Capacity) ----------
   ใช้ค่าเดิม: G.bureau (ประสิทธิภาพราชการ), ดาวรัฐมนตรี, งบที่เพิ่ม/ทุ่ม (budgetLoad), ระบบจัดซื้อจัดจ้าง (G.eproc)
   เพิ่ม: บุคลากร (staff) · ติดตามโครงการ (monitor) · ความร่วมมือระหว่างกระทรวง (มาจากความสัมพันธ์ใน ครม. ข้อ 8) · การเบิกจ่าย (คำนวณ) */
function capParts(){ const B=b10(); const bur=cl100(G.bureau??50), staff=cl100(B.staff), coop=cabCoop(), load=typeof budgetLoad==='function'?budgetLoad():0, disb=cl100(bur*.6+staff*.4-Math.max(0,load-2)*6), mon=cl100(B.monitor+(G.eproc?12:0));
 return {bur,staff,coop,disb,mon}; }
function capV(){ const P=capParts(); return cl100(.3*P.bur+.2*P.staff+.2*P.coop+.15*P.disb+.15*P.mon); }
function capAct(id){ const A=CAPACT.find(x=>x.id===id), B=b10(); if(!A) return; B.capY=B.capY||{}; if(B.capY[id]===G.year){ G.flash='ทำเรื่องนี้ไปแล้วปีนี้'; return; } if(G.pc<A.pc){ G.flash=whyPC(A.pc); return; } if(G.s.cash<A.cash){ G.flash='เงินคลังไม่พอ'; return; } G.pc-=A.pc; G.s.cash=clamp(G.s.cash-A.cash); B.capY[id]=G.year; A.run(B); G.log.push({year:G.year,ev:'ประสิทธิภาพรัฐบาล',ch:A.n,k:'tech',ok:true,harm:[]}); G.flash=`${A.i} เริ่ม${A.n} · ใช้ 🎖️${A.pc} 💸${A.cash}`; }
function capYear(){ const B=b10(), out=[]; if(B.burPlan>0){ G.bureau=Math.min(100,(G.bureau??50)+3); B.burPlan--; } if(B.staffPlan>0){ B.staff=Math.min(100,B.staff+4); B.staffPlan--; } B.staff+=(50-B.staff)*.03; B.monitor+=(40-B.monitor)*.04;
 const cap=capV(), P=capParts();
 (G.projects||[]).forEach(p=>{ const D=PD[p.id]; if(!D||p.capChk===G.year) return; p.capChk=G.year; if(G.year+1>=p.start+D.years&&cap<45&&Math.random()<(45-cap)/70){ p.start++; const over=Math.random()<.5; if(over) G.s.cash=clamp(G.s.cash-2); out.push(`🐢 ${D.icon} ${D.title} ล่าช้าไป 1 ปี${over?' และงบบานปลาย 💸2':''} เพราะประสิทธิภาพรัฐบาลต่ำ (${cap})`); } });
 if(typeof budgetLoad==='function'&&budgetLoad()>=3&&P.disb<45){ G.s.eco=clamp(G.s.eco-1); out.push(`💵 เบิกจ่ายงบไม่ทันเป้า (ความสามารถเบิกจ่าย ${P.disb}) งบที่เพิ่มไว้ได้ผลไม่เต็มที่ · 📈 −1`); }
 out.forEach(b10msg); return out; }
function cabTr(post){ const c=G.cab&&G.cab[post]; if(!c) return null; if(!c.tr){ const k=c.from==='pro'?pick(['tech','tech','loyal','hot']):c.type==='close'?pick(['loyal','loyal','vet']):OPP.includes(c.from)?pick(['amb','vet','star','hot']):pick(['amb','loyal','star','vet','hot','tech']); c.tr={p:k,amb:k==='amb'?rnd(70,95):rnd(20,60),pp:k==='star'?rnd(65,90):rnd(30,60),reg:pick(REGIONS).id}; } return c.tr; }
function cabCoop(){ if(!G||!G.cab) return 50; const posts=POSTS.filter(P=>G.cab[P.id]); if(!posts.length) return 50; const T=posts.map(P=>cabTr(P.id)); const loyal=T.filter(t=>t.p==='loyal').length, amb=T.filter(t=>t.p==='amb').length, sk=posts.reduce((a,P)=>a+G.cab[P.id].sk,0)/posts.length; const riv=(b10().cabRiv||[]).filter(r=>G.cab[r[0]]&&G.cab[r[1]]&&r[2]===G.cab[r[0]].name&&r[3]===G.cab[r[1]].name).length; return cl100(52+loyal*4-amb*3-riv*14+(sk-3)*6); }
function cabRelYear(){ const B=b10(), out=[]; POSTS.forEach(P=>cabTr(P.id)); B.cabRiv=(B.cabRiv||[]).filter(r=>G.cab[r[0]]&&G.cab[r[1]]&&r[2]===G.cab[r[0]].name&&r[3]===G.cab[r[1]].name);
 if(B.cabRiv.length<2&&Math.random()<.35){ const hot=POSTS.filter(P=>G.cab[P.id]&&['hot','amb'].includes(cabTr(P.id).p)); const A=hot.length?pick(hot):pick(POSTS), Bp=pick(POSTS.filter(P=>P.id!==A.id&&G.cab[P.id])); if(A&&Bp&&!B.cabRiv.some(r=>r.includes(A.id)&&r.includes(Bp.id))){ B.cabRiv.push([A.id,Bp.id,G.cab[A.id].name,G.cab[Bp.id].name,G.year]); out.push(`⚔️ ${A.n} ${G.cab[A.id].name} กับ ${Bp.n} ${G.cab[Bp.id].name} เริ่มขัดแย้งกัน ความร่วมมือระหว่างกระทรวงลดลง`); } }
 const stars=POSTS.filter(P=>G.cab[P.id]&&cabTr(P.id).p==='star').length; if(stars) G.s.pop=clamp(G.s.pop+(stars>=2?1:.5));
 out.forEach(b10msg); return out; }
function cabEvent(){ const B=b10(); const riv=(B.cabRiv||[]).find(r=>G.cab[r[0]]&&G.cab[r[1]]&&r[2]===G.cab[r[0]].name&&!r[5]); const pA=riv&&POSTS.find(P=>P.id===riv[0]), pB=riv&&POSTS.find(P=>P.id===riv[1]);
 if(riv&&Math.random()<.6){ riv[5]=G.year; const a=G.cab[riv[0]], b=G.cab[riv[1]]; return {id:'cabriv_'+G.year+riv[0],raw:true,system:true,cab10:1,cat:'ครม. 👔',yr:'ความขัดแย้งใน ครม.',title:`⚔️ ${pA.n} กับ ${pB.n} ปะทะกันกลางที่ประชุม ครม.`,
  d:`${a.name} (${PERSONA[cabTr(riv[0]).p].n}) กล่าวหาว่า ${b.name} ขวางโครงการของกระทรวงตัวเอง ข่าวรั่วถึงสื่อ ความร่วมมือระหว่างกระทรวงตอนนี้ ${cabCoop()}`,c:[
  {t:`เข้าข้าง ${a.name} ให้ ${b.name} ถอยเรื่องนี้`,k:'tech',pc:2,fx:{stab:-1},cabSide:[riv[0],riv[1]],h:`นายกฯ เข้าข้าง${pA.n}`,r:`${b.name}ไม่พอใจ ฝ่ายที่หนุนเขาเริ่มตั้งแง่`},
  {t:'เรียกทั้งสองคนมาเคลียร์กันเองต่อหน้านายกฯ',k:'law',pc:4,fx:{stab:1},cabMed:riv,h:'นายกฯ ไกล่เกลี่ยความขัดแย้งใน ครม.',r:'บรรยากาศดีขึ้น ความร่วมมือระหว่างกระทรวงฟื้นกลับมา'},
  {t:`ปรับ ครม. เปลี่ยน ${pB.n} เป็นคนใหม่`,k:'tech',pc:5,fx:{stab:-1},cabSwap:riv[1],h:`ปรับ${pB.n}ออกเพื่อยุติความขัดแย้ง`,r:'ความขัดแย้งจบ แต่มุ้งหรือพรรคของคนที่ถูกปลดไม่พอใจ'},
  {t:'ปล่อยไว้ ให้ทำงานกันไป',k:'tech',pc:0,fx:{stab:-1},cabIgn:1,h:'ความขัดแย้งใน ครม. ยืดเยื้อ',r:'สื่อเล่นข่าวต่อเนื่อง ความร่วมมือระหว่างกระทรวงต่ำลง'}]}; }
 const amb=POSTS.filter(P=>G.cab[P.id]&&cabTr(P.id).p==='amb'&&cabTr(P.id).amb>=75);
 if(amb.length&&G.s.pop<48&&Math.random()<.5){ const P=pick(amb), c=G.cab[P.id]; c.tr.amb=Math.max(0,c.tr.amb-25); return {id:'cabamb_'+G.year+P.id,raw:true,system:true,cab10:1,cat:'ครม. 👔',yr:'รัฐมนตรีทะเยอทะยาน',title:`🦅 ${P.n} ${c.name} เดินสายสร้างฐานตัวเอง ขัดคำสั่งนายกฯ`,
  d:`ช่วงที่ความนิยมของนายกฯ ตกลง (${G.s.pop}) ${c.name} ให้สัมภาษณ์สวนนโยบายรัฐบาล และนัดกินข้าวกับ ส.ส. หลายมุ้ง สื่อลือว่ากำลังเตรียมตัวชิงเก้าอี้นายกฯ`,c:[
  {t:'เรียกมาคุยตรงๆ ให้ตำแหน่งสำคัญในพรรคเพื่อดึงไว้',k:'tech',pc:4,fx:{stab:1},cabKeep:P.id,h:`นายกฯ ดึง${c.name}ไว้ข้างตัว`,r:'ศึกในบ้านสงบลง แต่เขาได้อำนาจต่อรองมากขึ้น'},
  {t:'ปลดออกจากตำแหน่งทันที',k:'force',pc:3,fx:{stab:-2,pop:1},cabSwap:P.id,h:`นายกฯ ปลด${c.name}`,r:'ได้ภาพผู้นำเด็ดขาด แต่ฝ่ายที่หนุนเขาไม่พอใจ'},
  {t:'ทำเฉย ไม่ตอบโต้',k:'tech',pc:0,fx:{stab:-1,pop:-1},h:'นายกฯ ไม่ตอบโต้รัฐมนตรีที่ขัดคำสั่ง',r:'ภาพผู้นำอ่อนแอ ความร่วมมือใน ครม. ลดลง'}]}; }
 return null; }
function sideFxOf(ev,c){ if(!c||ev.campaign||ev.chain10||ev.ngoEv) return null; const t=(c.t||'')+' '+(c.h||''); return SIDEFX.find(S=>S.re.test(t)&&(!S.need||S.need(c)))||null; }
function sideFxYear(){ const B=b10(), out=[], cap=capV(); const due=B.fxQ.filter(q=>q.y<=G.year); B.fxQ=B.fxQ.filter(q=>q.y>G.year);
 due.forEach(q=>{ const mul=cap<40?1.25:1; for(const k in q.fx||{}){ const v=q.fx[k]; G.s[k]=clamp(G.s[k]+(v<0?Math.round(v*mul):v)); } if(q.grp) for(const g in q.grp) if(G.grp[g]!==undefined) G.grp[g]=clamp(G.grp[g]+q.grp[g]); if(q.env&&typeof envAdd==='function') envAdd(q.env);
  const chips=Object.entries(q.fx||{}).map(([k,v])=>`${STATS[k].i}${v>0?'+':''}${v}`).join(' '); out.push(`🔮 ผลต่อเนื่องจาก "${String(q.src||'').replace(/^[^\wก-๙]+/,'').slice(0,40)}": ${q.t}${chips?' · '+chips:''}`); });
 out.forEach(b10msg); return out; }
function chainStart(type,why){ const B=b10(); if(!CHAINS[type]||B.chains.some(c=>c.type===type&&!c.end)||B.chains.filter(c=>!c.end).length>=2) return false; B.chains.push({type,stage:0,y:G.year,next:G.year+1,hist:[],why}); b10msg(`${CHAINS[type].i} เริ่มต้นวิกฤตต่อเนื่อง: ${CHAINS[type].n}${why?' ('+why+')':''}`); return true; }
function chainEvent(C){ const T=CHAINS[C.type], s=C.stage, B=b10(), past=B.chainHist[C.type]||{ok:0,bad:0}, ngo=(typeof ngoP==='function'&&C.type==='water')?ngoP('enlaw'):20; const extra=Math.round(ngo/30);
 const fixPc=3+s*2+extra, fixCash=2+s*2, conPc=2+s, ign={pop:-(1+s),stab:-(s>=3?2:1),...(s>=4?{eco:-2}:{}),...(C.type==='fiscal'||C.type==='baht'?{intl:-1}:{})};
 const memo=past.ok?`ครั้งก่อนรัฐบาลจัดการวิกฤตแบบนี้ได้ดี ประชาชนให้โอกาสมากขึ้น`:past.bad?`ครั้งก่อนรัฐบาลปล่อยให้วิกฤตแบบนี้ลุกลาม ประชาชนไม่ค่อยเชื่อใจ`:'';
 return {id:`chain_${C.type}_${G.year}_${s}`,raw:true,system:true,chain:1,chain10:C.type,cat:`วิกฤตต่อเนื่อง ${T.i}`,yr:`ระยะที่ ${s+1}/6 · เริ่มปีที่ ${C.y}`,title:`${T.i} ${T.n}: ${T.st[s]}`,
  d:`${s===0?'ปัญหาเพิ่งเริ่ม ถ้าแก้ตอนนี้ต้นทุนต่ำที่สุด':`วิกฤตลุกลามมาถึงระยะที่ ${s+1} จาก 6 ต้นทุนการแก้สูงขึ้นทุกระยะ`}${C.hist.length?` · ที่ผ่านมา: ${C.hist.map(h=>h==='con'?'ประคอง':h==='ign'?'ปล่อยไว้':'แก้').join(' → ')}`:''}${memo?' · '+memo:''}`,c:[
  {t:s<=1?'แก้ที่ต้นเหตุทันที ตั้งทีมเฉพาะกิจและงบเร่งด่วน':'ทุ่มงบแก้ปัญหาเต็มรูปแบบ พร้อมเยียวยาผู้ได้รับผลกระทบ',k:'law',pc:fixPc,fx:{cash:-fixCash,pop:s<=1?2:1,stab:1,...(past.ok?{img:1}:{})},chainAct:'fix',reg:{[T.reg]:3},h:`รัฐบาลแก้${T.n}`,r:s<=1?'แก้ได้ตั้งแต่ต้น ปัญหาไม่ลุกลาม':'ปัญหาคลี่คลาย แต่ใช้ต้นทุนสูงเพราะปล่อยมานาน'},
  {t:'ประคองสถานการณ์ ออกมาตรการบางส่วนและสื่อสารกับประชาชน',k:'tech',pc:conPc,fx:{cash:-1},chainAct:'con',h:`รัฐบาลประคอง${T.n}`,r:'ปัญหาไม่ลุกลามเร็ว แต่ยังไม่จบ จะกลับมาอีกในอีก 2 ปี'},
  {t:'ปล่อยให้กลไกตลาดและหน่วยงานในพื้นที่จัดการ',k:'tech',pc:0,fx:ign,chainAct:'ign',reg:{[T.reg]:-2},grp:{[T.grp]:4},h:`${T.n}ลุกลาม`,r:s>=5?'วิกฤตปะทุเต็มที่':'ปัญหาจะพัฒนาไปอีกระยะในปีหน้า'}]}; }
function chainYear(){ const B=b10(), out=[]; const tr=B.trig||{};
 if((tr.sme||0)>=1&&(G.s.eco<52||capV()<45)) { if(chainStart('sme','ผลข้างเคียงจากการขึ้นค่าแรง')) tr.sme=0; }
 if((tr.housing||0)>=2||((tr.housing||0)>=1&&G.year>=3&&Math.random()<.35)) { if(chainStart('housing','ผลข้างเคียงจากการกระตุ้นท่องเที่ยวต่อเนื่อง')) tr.housing=0; }
 if((tr.fiscal||0)>=2&&(G.debt>=60||G.s.cash<35)) { if(chainStart('fiscal','ผลข้างเคียงจากการแจกเงินซ้ำหลายครั้ง')) tr.fiscal=0; }
 if(((tr.water||0)>=1&&typeof envV==='function'&&envV()>=40)||(typeof envV==='function'&&envV()>=50&&Math.random()<.22)) { if(chainStart('water',tr.water?'ผลข้างเคียงจากโครงการขนาดใหญ่':'มลพิษสะสมสูง')) tr.water=0; }
 if(G.year%4===0) B.chains.filter(c=>!c.end).forEach(c=>{ G.s.pop=clamp(G.s.pop-1); if(typeof bumpRegion==='function') bumpRegion({[CHAINS[c.type].reg]:-3}); out.push(`🗳️ ${CHAINS[c.type].i} ${CHAINS[c.type].n}ยังไม่จบในปีเลือกตั้ง ฝ่ายค้านใช้หาเสียง ความนิยม −1 ฐานเสียงภาคที่เกิดเหตุ −5`); });
 out.forEach(b10msg); return out; }

/* ---------- 4) ความคาดหวังของประชาชน (Public Expectations) ----------
   แยก 4 ตัวชี้วัด: ความนิยมในตัวนายกฯ (ค่าเดิม pop) · ความพึงพอใจต่อผลงานรัฐบาล · ความเชื่อมั่นต่อระบบการเมือง · ความคาดหวังรายกลุ่ม (ผูกกับแรงกดดันรายกลุ่มเดิม) */
function satV(){ const s=G.s; return cl100(.35*s.eco+.2*s.stab+.15*s.cash+.15*(100-s.cor)+.15*capV()); }
function sysV(){ const s=G.s; return cl100(.4*s.law+.3*(100-s.cor)+.3*(G.trust??50)); }
function expAvg(){ const E=b10().expect; const v=Object.values(E); return v.length?cl100(v.reduce((a,b)=>a+b,0)/v.length):40; }
function expectYear(){ const B=b10(), out=[]; GROUPS.forEach(g=>{ const e=B.expect[g.id]??40; if(e>=55&&B.expMet[g.id]!==G.year-1&&B.expMet[g.id]!==G.year){ const d=Math.round((e-50)/6); G.grp[g.id]=clamp(G.grp[g.id]+d+1); G.s.pop=clamp(G.s.pop-1); out.push(`📉 ${g.icon} ${g.name}เคยได้รับประโยชน์และคาดหวังให้ได้อีก (ความคาดหวัง ${e}) ปีนี้ไม่ได้ จึงผิดหวัง`); B.expect[g.id]=cl100(e-6); } else B.expect[g.id]=cl100(e+(40-e)*.12); });
 B.reformBank=(B.reformBank||[]).filter(R=>{ if(G.year-R.y<3) return true; const gain=(G.s.eco-R.eco)+(G.s.law-R.law); if(gain>=4){ G.s.pop=clamp(G.s.pop+2); G.trust=Math.min(100,(G.trust??50)+2); out.push(`🌱 ประชาชนเริ่มเห็นผลการปฏิรูปจากปีที่ ${R.y} ("${cutQ(String(R.src),30)}") ความนิยม +2 ความน่าเชื่อถือ +2`); (B.reformWin=B.reformWin||[]).push(R); } return false; });
 out.forEach(b10msg); return out; }
function coalSync(){ const B=b10(); (G.coalition||[]).forEach(id=>{ if(!B.coalDeal[id]&&COALP[id]){ const P=COALP[id]; B.coalDeal[id]={must:PRD[P.must]?P.must:null,y:G.year,due:Math.ceil(G.year/4)*4,warned:0}; } }); Object.keys(B.coalDeal).forEach(id=>{ if(!(G.coalition||[]).includes(id)) delete B.coalDeal[id]; }); return B.coalDeal; }
function coalPower(id){ const tot=(G.coalition||[]).reduce((a,x)=>a+(G.seats[x]||0),0)+(G.seats.gov||0), margin=Math.max(1,tot-250), s=G.seats[id]||0; return cl100(s/margin*60+(s>=margin?30:0)); }
function mustDone(id){ return !!id&&((G.everDone||[]).includes(id)||(G.promises||[]).some(p=>p.id===id&&p.done)); }
function vetoBy(c){ if(!c) return []; const t=(c.t||'')+' '+(c.h||''); return (G.coalition||[]).filter(id=>COALP[id]&&COALP[id].veto.test(t)); }
function coalEvent(){ const D=coalSync(); const L=(G.coalition||[]).filter(id=>D[id]&&G.pty[id]&&G.pty[id].h>=55&&coalPower(id)>=35&&(D[id].askY||0)<G.year-2); if(!L.length) return null; const id=L.sort((a,b)=>coalPower(b)-coalPower(a))[0], P=PT[id]; D[id].askY=G.year; const pw=coalPower(id);
 return {id:'coal10_'+id+G.year,raw:true,system:true,coal10:id,cat:'ข้อตกลงร่วมรัฐบาล 🤝',yr:`อำนาจต่อรอง ${pw}/100 · ${G.seats[id]} ที่นั่ง`,title:`${P.icon} ${P.name} ขอเก้าอี้รัฐมนตรีเพิ่ม 1 ตำแหน่ง`,
  d:`แกนนำพรรคบอกว่าเสียงของพรรคคือเสียงที่ทำให้รัฐบาลอยู่รอด ถ้าไม่ได้ อาจไม่โหวตให้ร่างกฎหมายสำคัญ · ความไม่พอใจตอนนี้ ${Math.round(G.pty[id].h)}`,c:[
  {t:'ให้เก้าอี้เพิ่ม 1 ตำแหน่ง (โควตาพรรคนี้ +1 ถาวร)',k:'tech',pc:2,fx:{stab:1},coalGive:1,h:`${P.name}ได้เก้าอี้เพิ่ม`,r:'พรรคร่วมพอใจ แต่มุ้งในพรรคของท่านได้เก้าอี้น้อยลง'},
  {t:'เจรจาต่อรอง ให้ตำแหน่งในกรรมาธิการและงบลงพื้นที่แทน',k:'tech',pc:6,fx:{cash:-2},coalTalk:1,h:'รัฐบาลเจรจากับพรรคร่วม',r:'พรรคร่วมยอมรับได้ ความไม่พอใจลดลงบางส่วน'},
  {t:`ยืดเวลาสัญญานโยบาย "${D[id].must&&PRD[D[id].must]?PRD[D[id].must].n:'ตามข้อตกลง'}" ออกไปอีก 1 สมัย แลกกับไม่ขอเก้าอี้`,k:'tech',pc:3,fx:{},coalPush:1,h:'เลื่อนเส้นตายข้อตกลงร่วมรัฐบาล',r:'ได้เวลาเพิ่ม แต่ต้องทำให้ได้ก่อนเส้นตายใหม่'},
  {t:'ปฏิเสธ ยึดตามสัดส่วนเดิม',k:'nation',pc:0,fx:{stab:-1},coalNo:1,h:`ปฏิเสธข้อเรียกร้องของ${P.name}`,r:'พรรคร่วมไม่พอใจ ถ้ายังกดดันต่อ อาจขู่ถอนตัว'}]}; }
function coalYear(){ const D=coalSync(), out=[]; if(G.year%4===0) Object.entries(D).forEach(([id,d])=>{ if(d.must&&d.due<=G.year&&!mustDone(d.must)){ G.pty[id].h=clamp(G.pty[id].h+8); out.push(`🤝 รัฐบาลยังไม่ผลักดัน "${PRD[d.must].n}" ตามข้อตกลงกับ${PT[id].name} ความไม่พอใจ +8`); d.due+=4; } }); out.forEach(b10msg); return out; }

/* ---------- 6) ข่าวกรองและข้อมูลที่ไม่สมบูรณ์ (Imperfect Information) ----------
   ความน่าเชื่อถือของรายงาน = บุคลากร + ราชการ + การติดตามโครงการ (ข้อ 1) และความสนิทกับเลขาฯ · แยกชัด: ✅ ข้อเท็จจริง / 📊 ประเมินความเสี่ยง / 💬 ข่าวลือ */
function relV(){ const P=capParts(); return cl100(.35*P.staff+.35*P.bur+.3*P.mon); }
function relN(v){ return v>=70?'สูง':v>=50?'ปานกลาง':'ต่ำ'; }
function hsh(s){ let h=0; for(let i=0;i<s.length;i++) h=(h*31+s.charCodeAt(i))|0; return Math.abs(h); }
function rumorEvent(){ const L=POSTS.filter(P=>G.cab[P.id]); if(!L.length) return null; const P=pick(L), c=G.cab[P.id], truth=Math.random()<Math.min(.8,(c.sc||.1)*2.2); const rel=relV();
 return {id:'rumor_'+G.year+P.id,raw:true,system:true,rumor:{post:P.id,name:c.name,truth},cat:'ข่าวกรอง 🕵️',yr:'💬 ข่าวลือ ยังไม่มีหลักฐานยืนยัน',title:`💬 ข่าวลือ: ${P.n} ${c.name} รับเงินใต้โต๊ะจากผู้รับเหมา`,
  d:`มีบัตรสนเท่ห์และโพสต์ในโซเชียล แต่ยังไม่มีเอกสารยืนยัน · 📊 หน่วยข่าวกรองประเมินว่า "${rel>=60?(truth?'มีมูล':'อาจเป็นการกลั่นแกล้งทางการเมือง'):'ยังสรุปไม่ได้'}" (ความน่าเชื่อถือ${relN(rel)}) · ข้อมูลนี้ไม่ใช่ข้อเท็จจริงที่ยืนยันแล้ว`,c:[
  {t:'เชื่อข่าว ปลดรัฐมนตรีทันทีเพื่อรักษาภาพลักษณ์',k:'force',pc:3,fx:{},rumorAct:'fire',h:`นายกฯ ปลด${c.name}`,r:''},
  {t:'สั่ง ป.ป.ช. และหน่วยข่าวกรองตรวจสอบก่อน (รู้ผลเมื่อจบปีนี้)',k:'law',pc:3,fx:{cash:-1},rumorAct:'check',h:'นายกฯ สั่งตรวจสอบข่าวลือ',r:'ส่งเรื่องให้ ป.ป.ช. แล้ว ⏳ ผลตรวจสอบจะแจ้งในสรุปต้นปีหน้า (หลังจบปีนี้) ระหว่างนี้รัฐมนตรียังทำงานตามปกติ'},
  {t:'ไม่ดำเนินการ ถือเป็นข่าวลือทางการเมือง',k:'tech',pc:0,fx:{},rumorAct:'none',h:'รัฐบาลเมินข่าวลือ',r:''}]}; }
function rumorYear(){ const B=b10(), out=[]; (B.rumorQ||[]).filter(q=>q.y<=G.year).forEach(q=>{ if(q.truth){ out.push(`🕵️ ผลตรวจสอบข่าวลือปีที่แล้ว: ${q.name} รับเงินจริง ส่งเรื่องให้ ป.ป.ช. แล้ว รัฐบาลได้ภาพลักษณ์ที่ตรวจสอบเอง (ภาพลักษณ์ +2)`); G.s.img=clamp(G.s.img+2); G.scandalQ.push({post:q.post,name:q.name}); } else out.push(`🕵️ ผลตรวจสอบข่าวลือปีที่แล้ว: ${q.name} ไม่มีความผิด รัฐบาลไม่ต้องปลดคนผิด`); }); B.rumorQ=(B.rumorQ||[]).filter(q=>q.y>G.year); out.forEach(b10msg); return out; }
/* ---------- 7) ชื่อเสียงและมรดกทางการเมือง (Political Legacy) ----------
   ประเมินจากผลลัพธ์จริง (ค่าตอนเริ่ม vs ตอนจบ, วิกฤตที่ปล่อยลุกลาม, การใช้กำลัง, หนี้) ไม่ใช่จำนวนนโยบายที่เลือก */
function legacyCats(){ const B=b10(), s=G.s, L0=B.lg0||{eco:50,law:45,stab:50,cash:50,pop:55,cor:40,debt:62,bureau:50}; const pr=id=>(G.everDone||[]).includes(id);
 const infra=(G.infra||[]).filter(x=>x.done&&!x.collapsed).length, proj=Object.values(G.pDone||{}).filter(v=>v.q>=0).length, sp=typeof grpSpread==='function'?grpSpread().sp:30;
 return [
  {id:'eco',i:'💹',n:'ผู้นำด้านเศรษฐกิจ',v:cl100(45+(s.eco-L0.eco)*1.1+(G.ind?(G.ind.gdp-2)*4:0))},
  {id:'demo',i:'🗳️',n:'ผู้นำด้านประชาธิปไตย',v:cl100(40+(s.law-L0.law)*1.1+(pr('charter')?10:0)+(pr('evote')?6:0)-(G.forceN||0)*6-(G.over==='coup'?25:0))},
  {id:'reform',i:'🛠️',n:'ผู้นำด้านการปฏิรูป',v:cl100(40+((G.bureau??50)-(L0.bureau||50))*2+(capV()-50)+(G.eproc?8:0)+((B.reformWin||[]).length*6))},
  {id:'welf',i:'🤲',n:'ผู้นำด้านสวัสดิการ',v:cl100(40+['pension','unihealth','childcare','disabled','housing','parental'].filter(pr).length*9+(hdiV()-50)*1.5+(G.hdN||0)*3)},
  {id:'infra',i:'🏗️',n:'ตัดริบบิ้นของจริง',v:cl100(30+infra*9+proj*6)},
  {id:'divide',i:'⚡',n:'ผู้นำที่สร้างความแตกแยก',neg:1,v:cl100((sp-30)*1.5+(G.forceN||0)*8+(G.uprising?20:0)+(B.disaster||0)*12)},
  {id:'debt',i:'💳',n:'ผู้นำที่ทิ้งภาระทางการคลัง',neg:1,v:cl100((G.debt-L0.debt)*2.5+(50-s.cash)*.8+((B.trig||{}).fiscal||0)*6)}]; }
function legacyScore(){ const C=legacyCats(), pos=C.filter(c=>!c.neg).map(c=>c.v).sort((a,b)=>b-a), neg=C.filter(c=>c.neg).map(c=>c.v); return cl100((pos[0]+pos[1]+pos[2])/3-Math.max(...neg)*.35); }
function afterOffice(){ const B=b10(), out=[], seed=hsh((G.name||'')+G.year), s=G.s; const P=Object.keys(G.pDone||{}).filter(id=>G.pDone[id].q>=0&&PD[id]);
 (B.fxQ||[]).filter(q=>q.y>Math.min(G.year,TOTAL_YEARS)&&q.fx&&Object.values(q.fx).some(v=>v>0)).slice(0,2).forEach(q=>out.push(['🌱',`${Math.max(1,q.y-Math.min(G.year,TOTAL_YEARS))} ปีหลังพ้นตำแหน่ง`,q.t]));
 (B.reformBank||[]).slice(0,1).forEach(R=>out.push(['🌱','หลังพ้นตำแหน่ง',`การปฏิรูปที่เริ่มในปีที่ ${R.y} ("${cutQ(String(R.src),30)}") เริ่มเห็นผลหลังท่านลงจากตำแหน่ง`]));
 (B.reformWin||[]).filter(R=>R.popD<0).slice(0,1).forEach(R=>out.push(['🔄','ยุคต่อมา',`การปฏิรูปจากปีที่ ${R.y} ที่เคยถูกต่อต้าน กลายเป็นผลงานที่คนพูดถึงในทางที่ดี`]));
 const grey=(G.log||[]).filter(l=>['grey','traffic','gamble'].includes(l.k)).length; if(grey>=4||s.cor>=60){ const M=POSTS.map(p=>G.cab[p.id]).filter(Boolean).sort((a,b)=>b.sc-a.sc)[0]; out.push(['🔎','2 ปีหลังพ้นตำแหน่ง',`ป.ป.ช. เปิดสอบย้อนหลัง${M?' อดีตรัฐมนตรี '+M.name:'อดีตรัฐมนตรีหลายคน'} กรณีดีลในรัฐบาลของท่าน`]); }
 const cats=legacyCats(), div=cats.find(c=>c.id==='divide').v; if(P.length&&(s.pop<45||div>=60)){ const id=P[seed%P.length]; out.push(['❌','รัฐบาลชุดถัดไป',`ยกเลิกหรือหั่นงบ${PD[id].title} ที่ท่านสร้างไว้ เพราะเห็นว่าเป็นโครงการของขั้วตรงข้าม`]); }
 else if(P.length&&s.pop>=55){ const id=P[seed%P.length]; out.push(['✅','รัฐบาลชุดถัดไป',`สานต่อและขยาย${PD[id].title} เป็นนโยบายถาวร`]); }
 if(G.planRes&&G.planRes.legend) out.push(['📘','10 ปีต่อมา','แผนพัฒนาฯ ที่ท่านวางไว้ทำให้ประเทศเดินต่อได้เองโดยไม่ต้องพึ่งตัวบุคคล']);
 if(!out.length) out.push(['🕰️','หลังพ้นตำแหน่ง','ผลงานส่วนใหญ่ค่อยๆ ถูกลืม ไม่มีอะไรถูกพูดถึงมากนัก']); return out.slice(0,5); }

/* ---------- UX/UI: ช่องทางให้ผู้เล่นตรวจสอบตัวแปรใหม่ (ไม่ล้นจอ) ---------- */
function bar10(i,n,v,neg){ return `<div class="b10row ${neg?(v>=60?'bad':''):(v<40?'bad':v>=65?'good':'')}"><span>${i} ${n}</span><i><b style="width:${v}%"></b></i><em>${v}</em></div>`; }
function cabTraits(){ const tb=$app.querySelector('.tabbody'); if(!tb) return; tb.querySelectorAll('.cabrow').forEach((row,i)=>{ if(row.querySelector('.trchip')) return; const P=POSTS[i]; if(!P||!G.cab[P.id]) return; const t=cabTr(P.id), R=PERSONA[t.p]; const riv=(b10().cabRiv||[]).filter(r=>(r[0]===P.id||r[1]===P.id)&&G.cab[r[0]]&&G.cab[r[1]]); row.insertAdjacentHTML('afterbegin',`<span class="trchip" title="${R.d}">${R.i} ${R.n}${t.p==='amb'?' '+t.amb:''}${t.pp>=65?' · 📸 นิยม '+t.pp:''}</span>${riv.length?`<span class="trchip riv">⚔️ ขัดแย้งกับ${riv.map(r=>POSTS.find(x=>x.id===(r[0]===P.id?r[1]:r[0])).n).join(',')}</span>`:''}`); }); }

/* ===================== b76: ปรับ UX/UI รอบใหญ่หลังเพิ่มระบบใหม่ · Disclaimer · ติมอร์-เลสเต ===================== */
/* ---- ป้ายปีอ้างอิงของวาระ: ไม่ให้ขึ้น "อิงเหตุการณ์ พ.ศ." ลอยๆ โดยไม่มีเลขปี ---- */
function yrLbl(ev){ const y=String(ev&&ev.yr||'').trim(); if(!y) return ''; if(ev.mission||ev.project||ev.system||ev.raw) return esc(y);
  if(/อิงเหตุการณ์/.test(y)) return esc(y); const parts=y.split(' · '); const last=parts[parts.length-1];
  if(/^\d{4}(\s*[–-]\s*\d{2,4})?$/.test(last)) { parts[parts.length-1]='อิงเหตุการณ์ พ.ศ. '+last; return esc(parts.join(' · ')); }
  if(/^(พ\.ศ\.\s*)?\d{4}/.test(y)) return esc('อิงเหตุการณ์ '+(/^พ\.ศ\./.test(y)?y:'พ.ศ. '+y)); return esc(y); }
function ngoTagify(root){ if(!root) return; root.querySelectorAll('.ngoline,.ngobox .prow b,.ngobox b').forEach(n=>{ if(n._tg) return; n._tg=1; NGOS.forEach(N=>{ const t=NGOTAG[N.id]; if(!t) return; const w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT); let x; while((x=w.nextNode())){ const k=x.nodeValue.indexOf(N.n); if(k>=0&&x.nodeValue.indexOf(t)<0&&!(x.nodeValue.slice(k+N.n.length).startsWith(' ('))){ x.nodeValue=x.nodeValue.slice(0,k+N.n.length)+` (${t})`+x.nodeValue.slice(k+N.n.length); break; } } }); }); }
/* ---- ข้อมูลกระทรวงที่ประเมินความเสี่ยง ---- */
function riskSrc(ev,c){ const t=(c&&c.t||'')+' '+(c&&c.h||''); if(c&&c.k==='grey'||/ไอโอ|IO|ปล่อยข่าว|ใส่ร้าย/.test(t)) return 'ทีมยุทธศาสตร์พรรค';
  if(c&&['force','mil'].includes(c.k)) return 'กลาโหมและหน่วยความมั่นคง'; if(c&&c.k==='foreign') return 'กระทรวงการต่างประเทศ'; if(c&&c.k==='law'&&(c.legis||/กฎหมาย|พ\.ร\.บ|แก้รัฐธรรมนูญ/.test(t))) return 'สำนักงานคณะกรรมการกฤษฎีกา'; if(c&&c.k==='populist') return 'กระทรวงการคลัง'; if(c&&c.k==='royal') return 'สำนักเลขาธิการนายกฯ';
  try{ const M=minsOf(ev||{}); if(M&&M[0]) return 'กระทรวง'+M[0].n.replace(/^กระทรวง/,''); }catch(e){} return 'สภาพัฒน์และสำนักงบประมาณ'; }
/* ---- แท็บปีงบประมาณ: จัดระเบียบหลังเพิ่มระบบใหม่ ---- */
function yearTidy76(){ const tb=$app.querySelector('.tabbody'); if(!tb) return;
  // 1) คำแนะนำการเล่นแบบลอย → กล่อง tip ในหน้า
  document.querySelectorAll('.pagetip').forEach(p=>{ const k=p.dataset.k; p.remove(); if(k!==yearTab||tb.querySelector('.tip.ptip')) return; let T={}; try{ T=JSON.parse(localStorage.getItem('pm_pagetip')||'{}'); }catch(e){} if(T[k]) return;
   tb.insertAdjacentHTML('afterbegin',`<div class="tip ptip">${/^ลองทำ/.test(PAGETIP[k])?"🎮 ":""}${PAGETIP[k]}<button data-ptx="${k}">เข้าใจแล้ว</button></div>`); tb.querySelector('[data-ptx]').onclick=e=>{ T[k]=1; try{ localStorage.setItem('pm_pagetip',JSON.stringify(T)); }catch(x){} e.target.closest('.tip').remove(); }; });
  // 2) กล่อง "ต้องดูในแท็บนี้" ซ้ำกับแฟ้มเลขาพาทำ → เหลือที่แฟ้มเลขาที่เดียว
  if(!G.secDead&&typeof secReady==='function'&&secReady()) tb.querySelectorAll('.todo').forEach(x=>x.remove());
  // 3) สารบัญหมวดซ้ำกับ "ทำได้ตอนนี้"
  tb.querySelectorAll('.secnav').forEach(x=>x.remove());
  // 4) งบกระทรวง: ตั้งได้ที่เดียว (หน้าจัดงบทั้งหมด)
  if(yearTab==='bud'){ const bm=tb.querySelector('.ptable.bm'); if(bm){ const sum=document.createElement('div'); sum.className='budmini'; const mins=allMinis(); const up=mins.filter(m=>(G.bud[m.id]||0)>0), dn=mins.filter(m=>(G.bud[m.id]||0)<0), low=mins.filter(m=>Math.round(G.dev[m.id])<=40);
     sum.innerHTML=`<div><b>ตอนนี้</b> เพิ่ม/ทุ่ม ${up.length} · ตัด ${dn.length} · คงเดิม ${mins.length-up.length-dn.length} กระทรวง</div>${low.length?`<div class="noq">⚠️ พัฒนาต่ำ (40 ลงมา): ${low.map(m=>m.i+' '+m.n).join(' · ')}</div>`:''}`; bm.replaceWith(sum); }
   const ba=tb.querySelector('[data-budall]'); if(ba){ ba.textContent='📋 จัดงบทุกกระทรวง (ตั้งค่าได้ที่นี่ที่เดียว)'; const sm=ba.closest('summary'); if(sm) sm.after(ba); ba.classList.add('budallbtn'); } }
  // 5) มาราธอนอยู่ในหมวดเทศกาลประจำชาติ (แท็บนโยบาย)
  if(yearTab==='inv'){ [...tb.querySelectorAll('details')].filter(d=>/^🏃/.test((d.querySelector('summary')||{}).textContent||'')).forEach(d=>d.remove()); tb.querySelectorAll('.qbtn').forEach(b=>{ if(/มาราธอน/.test(b.textContent)) b.remove(); }); }
  if(yearTab==='pol'&&!tb.querySelector('.marasub')){ const fe=[...tb.querySelectorAll('details')].find(d=>/^🎉 เทศกาลประจำชาติ/.test(((d.querySelector('summary')||{}).textContent||'').trim())); /* b203: ตัดระบบจัดวิ่งมาราธอน */ }
  // 6) อันดับอาเซียน 11 ประเทศ: เปิดให้เห็นเลย
  tb.querySelectorAll('details.lbfold').forEach(d=>d.open=true);
  // 6b) ของที่แทรกไว้ในหัวหมวด (summary) ทำให้ชื่อหมวดถูกบีบ → ย้ายออกมาไว้ใต้หัวหมวด
  tb.querySelectorAll('details.sec>summary').forEach(sm=>{ [...sm.children].filter(c=>!c.matches('h2,h3,h4,small,.hsub,span,b,i')).reverse().forEach(c=>sm.after(c)); });
  // 7) บ้านพักที่เพิ่มวาระ
  const nx=document.getElementById('nx'); const hx=(G.turnEvents||[]).filter(e=>e.houseX).length; if(nx&&hx&&!document.querySelector('.hxnote')) nx.insertAdjacentHTML('beforebegin',`<p class="sechint hxnote">${HOUSES[PL().house]?HOUSES[PL().house].i:'🏠'} ในแฟ้มปีนี้มีวาระเพิ่มจากบ้านพัก ${hx} เรื่อง (นับรวมในเพดาน ${AGCAP} วาระต่อปี) ดูป้ายบนหัววาระ</p>`);
  ngoTagify(tb);
}
/* ---- ทำได้ตอนนี้: ชื่อหมวดสั้น ตัดด้วย … ---- */
function secTitle76(d){ const h=d.querySelector('summary h3')||d.querySelector('summary'); if(!h) return ''; const c=h.cloneNode(true); c.querySelectorAll('small,.hsub,button').forEach(x=>x.remove()); const t=(c.textContent||'').trim().replace(/\s+/g,' '); return t.length>24?t.slice(0,23)+'…':t; }

/* ---- แฟ้มเลขาพาทำ: แยก ต้องทำ / ควรทำ / แนะนำ ---- */
function flowLvl(x){ const t=(x&&x.t||''); if(/ปีงบประมาณใหม่|ครบกำหนด|เส้นตาย|ต้องทำให้เสร็จ|ต้องตัดสินใจ|ใกล้หมด|ติดลบ|ไม่พอจ่าย|ล้มละลาย|ไม่ไว้วางใจ|ถอนตัว|ทุนการเมืองไม่พอ|เงินคลัง.{0,6}ต่ำ/.test(t)) return 'must';
  if(/เสี่ยง|ต่ำ|ระวัง|ไม่พอใจ|ใกล้|เตือน|ลดลง|ค้าง|ยังไม่|ผิดหวัง|เครียด|โกรธ|กดดัน/.test(t)||/⚠️|🚨|❗/.test(x&&x.i||'')) return 'should'; return 'rec'; }
/* ---- จบเกม: คำบอกลาส่วนตัวขึ้นหลังรู้ผล แล้วค่อยเลือกดูชะตากรรมประเทศ ---- */
/* b236 · คำลาของเลขาฯ: เปิดตามเหตุที่จบ → ความทรงจำจากสิ่งที่ท่านเคยทำกับเลขาฯ จริง → ปิดตามความสัมพันธ์ · เลือกคงที่ต่อรัฐบาลหนึ่งชุด */
function byeMems(){ const D=G.secReqs||{}, good=[], bad=[]; const add=(L,t,w)=>{ if(t) L.push({t,w}); }; Object.entries(D).forEach(([k,x])=>{ if(!x||x.pend||!x.ch) return; const ch=String(x.ch);
   if(k==='news'){ const N=SECNEWS.find(n=>String(x.t||'').includes(n.t)); const M=N&&BYE_MEM[N.id]; if(!M) return; if(/^ไปร่วมงาน/.test(ch)) add(good,M.go,10); else if(/^ส่งของขวัญ/.test(ch)) add(good,M.gift,5); else add(bad,M.no,7); return; }
   const M=BYE_MEM[k]; if(!M) return; if(x.ok) add(good,/กระเป๋าตัวเอง/.test(ch)&&M.pocket||M.ok,/กระเป๋าตัวเอง/.test(ch)?9:k==='guard'?8:k==='sick'?8:6); else add(bad,M.no,k==='sick'?10:k==='guard'?9:6); });
  if(G.secKept) add(good,BYE_MEM.kept,9); if(G.secAutoDoneY) add(good,BYE_MEM.trust,4); const o=(p,q)=>q.w-p.w; return {good:good.sort(o).map(x=>x.t),bad:bad.sort(o).map(x=>x.t)}; }
function byeMsg(){ const v=(typeof secRel==='function')?secRel():50, dead=endDied(), at=G.diedAt||{}, yrs=Math.max(1,Math.min(G.year,TOTAL_YEARS)-(G.oppDone?4:0)); let sd=0; [...String((G.name||'')+SEC().name+(G.over||'full')+G.year+v)].forEach(c=>{ sd=(sd*31+c.charCodeAt(0))%99991; }); const pk=(L,i)=>L[(sd+i*7)%L.length];
  const T=v>=75?'hi':v>=45?'mid':'low', ov=G.over, key=dead?(at.n&&BYE_OPEN['d_'+at.k]?'d_'+at.k:'d_any'):!ov?'full':BYE_OPEN[ov]?ov:'fall';
  const M=byeMems(), mem=[]; if(T==='hi') mem.push(...M.good.slice(0,2)); else if(T==='mid'){ if(M.good[0]) mem.push(M.good[0]); if(M.bad[0]&&!dead) mem.push((M.good[0]?'ก็มีวันที่{me}น้อยใจเหมือนกัน ':'')+M.bad[0]); } else { mem.push(...M.bad.slice(0,dead?1:2)); if(M.good[0]) mem.push('แต่{me}ก็ไม่ลืมเรื่องดีๆ นะ{kq} '+M.good[0]); }
  if(!mem.length){ const F=BYE_FILL.filter(([k])=>ov==='neverpm'?k==='late':k==='trip'?(G.trips||[]).length>=3:k==='late'?(typeof stressV==='function'&&stressV()>=60):true); mem.push(pk(F.length?F:BYE_FILL.slice(2),1)[1]); }
  const P=[pk(BYE_OPEN[key],2),...mem,pk(BYE_END[(dead?'d':'')+T],3)].map(t=>t.replace(/\{y\}/g,yrs).replace(/\{n\}/g,at.n||'')); return [v,P]; }
/* b128: วาระมาตรฐานตอนเปิดปี = 10 (ส่วนเกินเลื่อนไปปีหน้า) */
/* b212 · Batch01-T4: ร่างตามสัญญาหาเสียงที่ผู้เล่นยื่นหลังชนะเลือกตั้ง (billOf) เป็นข้อยกเว้นของเพดานแฟ้ม: ไม่ถูกเลื่อนไปปีหน้า
   เพดานยังใช้กับวาระปกติ (agEnforce เลื่อนวาระปกติเรื่องอื่นแทน) */
function agHard(e){ return !!(e&&(e.billOf||e.refOf||e._usr||e.mission||e.project||e.opening||e.chain||e.follow||e.planA||e.nmOf||e.legacy||e.gigopen||e.campaign||e.coup||e.urgent||e.gcr||e.secdeath||e.upr||e.mob||e._deferred||(typeof isElecEv==='function'&&isElecEv(e))||/^(nc|align|house_pick|camp_out|snap|reb)/.test(e.id||''))); }
/* ---- พ.ศ. คู่ "ปีที่" เสมอ ---- */
function beTagText(s){ return String(s).replace(/ปีที่ (\d{1,2})(?![\d\/–\-]| ?· ?พ\.ศ\.| ?\(พ\.ศ\.| ?ของ| ?–)/g,(m,n)=>{ const y=+n; if(!(y>=1&&y<=TOTAL_YEARS+4)) return m; return `ปีที่ ${y} (พ.ศ. ${realY(y)})`; }); }
function beTag(root){ if(!root||typeof document==='undefined') return; const W=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement&&n.parentElement.closest('script,style,.hud,.yrpill,input,textarea')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT}); const L=[]; let n; while((n=W.nextNode())) if(/ปีที่ \d/.test(n.nodeValue)) L.push(n); L.forEach(n=>{ const v=beTagText(n.nodeValue); if(v!==n.nodeValue) n.nodeValue=v; }); }
/* ---- HUD: 12 ค่าเป็นการ์ดรูปแบบเดียวกัน · หน้าปีงบประมาณใช้แบบย่ออัตโนมัติ ---- */
function hudFix(h){ if(!h||h._b78) return; h._b78=1; const S=h.querySelector('.stats'), S2=h.querySelector('.stats2'); if(S&&S2){ [...S2.querySelectorAll('.st2')].forEach(x=>{ const ic=(x.querySelector('span')||{}).textContent||'', v=(x.querySelector('em')||{}).textContent||'', n=(x.querySelector('small')||{}).textContent||'', w=(x.querySelector('i b')||{style:{}}).style.width||'0%'; const d=document.createElement('div'); d.className='st x2 '+(x.classList.contains('bad')?'lv-bad':''); d.title=x.title||n; d.innerHTML=`<span class="si">${ic}</span><em>${v}</em><span class="sn">${n}</span><div class="bar"><i style="width:${w}"></i></div>`; S.appendChild(d); }); S2.remove(); }
  if(document.getElementById('ytabs')&&typeof hudOpen!=='undefined'&&!hudOpen) h.classList.add('mini'); }
function hostTransOk(at){ const pd=['airport','expressway','transit'].some(id=>G.pDone&&G.pDone[id]&&G.pDone[id].q>=0); const pr=(G.projects||[]).some(p=>['airport','expressway','transit'].includes(p.id)&&PD[p.id]&&p.start+PD[p.id].years<=at); const inf=(G.infra||[]).some(x=>!x.collapsed&&(x.done||x.at<=at)); return pd||pr||inf; }
/* ---- หน้าวาระ: คำอธิบายยาว แยกใจความหลักกับรายละเอียด · ตัวเลือกยาว แยกชื่อกับเงื่อนไข ---- */
/* b233: ตัดชื่อยาวที่อยู่ในเครื่องหมายคำพูด โดยไม่ทิ้งวงเล็บหรือคำพูดค้างครึ่งเดียว และไม่ตัดสระ/วรรณยุกต์ */
function cutQ(t,n){ t=String(t||'').replace(/"([^"]*)"/g,'‘$1’').replace(/"/g,''); let s=t; if(t.length>n){ let k=n; while(k<t.length&&/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e\ufe0f\u200d]/.test(t[k])) k++; s=t.slice(0,k); if(/[\ud800-\udbff]$/.test(s)) s=s.slice(0,-1); const sp=s.lastIndexOf(' '); if(sp>n*.6) s=s.slice(0,sp); }
  for(const [a,b] of [['(',')'],['‘','’']]) if(s.split(a).length!==s.split(b).length) s=s.slice(0,s.lastIndexOf(a)); s=s.trim().replace(/[·,:]$/,'').trim(); return s===t.trim()?s:s+'…'; }
function splitTop(s){ const out=[]; let d=0, cur=''; for(let i=0;i<s.length;i++){ const ch=s[i]; if(ch==='('||ch==='（') d++; if(ch===')'||ch==='）') d=Math.max(0,d-1); if(d===0&&s.startsWith(' · ',i)){ out.push(cur); cur=''; i+=2; continue; } cur+=ch; } out.push(cur); return out.map(x=>x.trim()).filter(Boolean); }
function descTidy(){ const d=$app.querySelector('.ev-desc'); if(!d||d._t) return; d._t=1; if(d.children.length>2) return; const txt=d.textContent.trim(); if(txt.length<170) return; let parts=splitTop(txt); let notes=[];
  parts=parts.flatMap((p,i)=>{ const m=p.match(/^(.*?)\s*\((📏[^)]*|ค่า[^)]*|หมายเหตุ[^)]*)\)\s*$/); if(m){ notes.push(m[2]); return [m[1]]; } return [p]; });
  if(parts.length<2&&!notes.length){ const S=txt.split(/(?<=[^\d]) (?=(?:แต่|ขณะที่|ทั้งนี้|โดย|ส่วน|ล่าสุด|หาก|ถ้า)\S)/); if(S.length<3) return; parts=[S[0],...S.slice(1)]; }
  const lead=parts.shift(); d.innerHTML=`<p class="dlead">${esc(lead)}</p>${parts.length?`<ul class="dpts">${parts.map(p=>`<li>${esc(p)}</li>`).join('')}</ul>`:''}${notes.map(n=>`<p class="dnote">${esc(n)}</p>`).join('')}`; d.classList.add('dfmt'); }
function choiceNotes(){ $app.querySelectorAll('.choices .ch').forEach(b=>{ if(b._n) return; b._n=1; const br=b.querySelector('br'); let tn=br&&br.nextSibling; if(!tn||tn.nodeType!==3) return; const t=tn.nodeValue; const m=t.match(/^(.*?)\s*\(([^()]{40,})\)\s*$/); if(!m||!/ · /.test(m[2])) return; const items=m[2].split(' · ').map(x=>x.trim()).filter(Boolean);
  const tt=document.createElement('span'); tt.className='chtitle'; tt.textContent=m[1]; const ul=document.createElement('ul'); ul.className='chnote'; ul.innerHTML=items.map(x=>`<li class="${/ไม่จบ|ทันที|พอใจ|ได้/.test(x)&&!/ไม่ได้|โกรธ|ไม่พอใจ/.test(x)?'g':/ครั้งเดียว|ไม่เกิน|ต้อง|โกรธ|ไม่พอใจ|ไม่ได้|เสี่ยง/.test(x)?'b':''}">${esc(x)}</li>`).join(''); tn.replaceWith(tt); tt.after(ul); }); }
/* ===================== ชุด 79: เลขาพาทำ · HUD · แท็บ · ข้อความ · ระบบ ===================== */
/* ---- 2 · 3) สรุปกติกาพิเศษ → "สถานะพิเศษที่มีผลต่อท่านตอนนี้" อ่านง่าย · สมัยแรกยังลาพักร้อนไม่ได้ ---- */
function secStatTidy(h){ if(!h||/secstat dead/.test(h)) return h;
  h=h.replace('<li>🏖️ ใช้สิทธิ์ลาพักร้อนช่วงนี้แล้ว</li>',G.year<=4?'<li>🏖️ ลาพักร้อน: เริ่มใช้ได้ปีแรกของสมัยที่ 2 (ปีที่ 5) · สมัยละ 1 ครั้ง</li>':'<li>🏖️ ลาพักร้อน: ใช้สิทธิ์ของสมัยนี้ไปแล้ว</li>');
  h=h.replace(/<summary>([\s\S]*?) สรุปกติกาพิเศษที่มีผลกับท่านตอนนี้ \((\d+)\)<\/summary>/,(m,a,n)=>`<summary>${a.split(' ')[0]} สถานะพิเศษที่มีผลต่อท่านตอนนี้ (${n})<small class="sshint">เงื่อนไขที่ไม่แสดงในแถบค่าด้านบน แต่มีผลกับรัฐบาล</small></summary>`);
  return h.replace(/<li>([^<]*?)<\/li>/g,(m,t)=>{ const i=t.indexOf(':'); if(i<0) return `<li><b>${t}</b></li>`; const head=t.slice(0,i), rest=splitTop(t.slice(i+1).trim()); return `<li><b>${head}</b>${rest.length>1?`<ul>${rest.map(x=>`<li>${x}</li>`).join('')}</ul>`:`<span>${rest[0]||''}</span>`}</li>`; }); }
function secSugFix(o){ if(!o||G.secDead) return; const sh=o.querySelector('.sheet'); if(!sh) return; const head=sh.querySelector(':scope > .memo-head'); if(!head) return;
  const t=sh.querySelector(':scope > .tripsug'); if(t){ const b=t.querySelector('b'), go=t.querySelector('[data-tsug]'); const txt=(b?b.textContent:'').replace(/^💡\s*/,'').replace(new RegExp('^'+secNm()+'\\s*'),''); t.style.display='none'; t.classList.add('ssdone'); head.after(t);
    if(!sh.querySelector('[data-ss="trip"]')){ head.insertAdjacentHTML('afterend',secSugBox(esc(txt)+'<small class="ssn">หรือเลือกเองด้านล่างก็ได้</small>','ใช้แพ็กเกจนี้','trip')); sh.querySelector('[data-ssgo="trip"]').onclick=()=>go&&go.click(); } }
  const sp=sh.querySelector('[data-secpick]'); if(sp&&!sh.querySelector('[data-ss="cab"]')){ sp.style.display='none'; head.insertAdjacentHTML('afterend',secSugBox('จัดแบบคุ้มทุน: โควตาพรรคร่วมครบ ใช้มืออาชีพเฉพาะตำแหน่งที่เก่งกว่าชัดเจน','ใช้ชุดที่แนะนำ','cab')); sh.querySelector('[data-ssgo="cab"]').onclick=()=>sp.click(); }
  const pb=sh.querySelector(':scope > .pmbubble:not(.ssok)'); if(pb&&sh.classList.contains('cabsheet')){ pb.classList.add('ssok'); const txt=pb.innerHTML.replace(/^\s*\S+\s*/,''); pb.style.display='none'; head.insertAdjacentHTML('afterend',secSugBox(txt,'','bub')); } }

/* ---- 10) เลขาฯ เลื่อนหน้า: หัวข้อหยุดใต้แถบหมวด (รองรับแถบ 2 แถว) ---- */
function stickyOff(){ let y=0; const h=document.querySelector('.hud'); const t=document.getElementById('ytabs'); [h,t].forEach(e=>{ if(!e) return; const cs=getComputedStyle(e); if(cs.position==='sticky'||cs.position==='fixed'){ const b=e.getBoundingClientRect().bottom; if(b>y) y=b; } }); if(t){ const top=parseFloat(getComputedStyle(t).top)||0; y=Math.max(y,top+t.offsetHeight); } return Math.round(y+10); }
function scrollUnder(el){ if(!el) return; const y=el.getBoundingClientRect().top+window.scrollY-stickFor(el); window.scrollTo({top:Math.max(0,y),behavior:'smooth'}); }

/* ---- 9) หัวข้อที่ข้างในมีปุ่มเดียว: วางปุ่มไว้บนหัวข้อ ไม่ต้องกางดู ---- */
function sumActFix(){ document.querySelectorAll('#app .tabbody details').forEach(D=>{ const S=D.querySelector(':scope > summary'); if(!S||S.querySelector('.sumact')) return;
  let btn=null; if(D.querySelector('[data-budall]')) btn=D.querySelector('[data-budall]'); else { const B=[...D.querySelectorAll(':scope > button.btn, :scope > .row > button.btn')].filter(b=>!b.disabled); const all=D.querySelectorAll('button:not(summary button), a.btn'); if(B.length===1&&all.length===1) btn=B[0]; }
  if(!btn) return; const lab=(btn.textContent||'').replace(/\s*\(.*\)\s*$/,'').trim(); const a=document.createElement('button'); a.className='sumact'; a.type='button'; a.textContent=lab.length>26?lab.slice(0,26)+'…':lab; a.onclick=e=>{ e.preventDefault(); e.stopPropagation(); btn.click(); }; const box=document.createElement('div'); box.className='sumactrow'; box.appendChild(a); S.appendChild(box); D.classList.add('hasact'); btn.classList.add('sumsrc'); a._src=btn; }); }

/* ---- 14) สัญญาคาราวานหาเสียง: ไฮไลต์ตัวเลือกในภาคที่สัญญาไว้ ---- */
function carPromOn(){ const P=G&&G.carProm; if(!P||P.done||P.checked||G.preElection) return null; const R=typeof CARREG!=='undefined'&&CARREG[P.r]; return R?{P,R}:null; }
function promHL(o){ const C=carPromOn(); if(!C||!o) return; const sh=o.querySelector('.sheet'); const head=sh&&sh.querySelector('.memo-head'); if(!head) return; if(!/มอเตอร์เวย์|รถไฟ|ท่าเรือ|คมนาคม|โครงสร้างพื้นฐาน|ระบบน้ำ|รากฐาน|เมกะ/.test(head.textContent)) return;
  const rs=C.R.rs; let n=0;
  sh.querySelectorAll('button.opt,button.cchip').forEach(b=>{ let regs=[]; if(b.dataset.rp){ const D=(typeof MWAYS!=='undefined'&&MWAYS[b.dataset.rp])||(typeof CITYRAIL!=='undefined'&&CITYRAIL[b.dataset.rp]); if(D) regs=[D.r]; } else if(b.dataset.rt&&HSR_ROUTES[b.dataset.rt]) regs=HSR_ROUTES[b.dataset.rt].reg||[]; else regs=Object.keys(RG).filter(r=>b.textContent.includes(RG[r].n));
    if(regs.some(r=>rs.includes(r))){ n++; if(!b.classList.contains('promhl')){ b.classList.add('promhl'); b.insertAdjacentHTML('afterbegin','<span class="prombadge">🚌 ตรงสัญญาคาราวานหาเสียง</span>'); } } });
  if(n&&!sh.querySelector('.promnote')) head.insertAdjacentHTML('afterend',`<div class="promnote">🚌 ท่านสัญญากับ${C.R.n}ไว้ตอนหาเสียง: ต้องอนุมัติโครงสร้างพื้นฐานในภาคนี้ภายในปีที่ ${C.P.by} · ตัวเลือกที่ตรงสัญญามีกรอบสีม่วง</div>`); }

/* ---- 6) กล่อง "ใหม่" กับ "ลองทำ" ใช้รูปแบบเดียวกัน ---- */
/* b208: ป้ายทิปใช้คำกลาง "💡 ทิป" ทุกฝ่าย (ผู้เล่นขอ ไม่ต้องให้ตัวละครเป็นคนพูด) */
function coachWho(){ return '💡 ทิป'; }
function coachFix(){ [...document.querySelectorAll('.newtip,.tip:not(li)')].filter(d=>!d.querySelector(':scope > .ctl')).forEach(d=>{ d.classList.add('ct','coach'); const btn=d.querySelector('button'); const tn=[...d.childNodes].filter(n=>n!==btn); /* b180: ป้าย "ลองทำ" เฉพาะเคล็ดลับที่ชวนลงมือจริง กล่องแนะนำระบบใช้ "รู้จักระบบนี้" (#38) */ const isNew=d.classList.contains('newtip')||!/^\s*🎮\s*ลองทำ/.test(tn.map(n=>n.textContent).join('')); const txt=tn.map(n=>n.textContent).join('').trim().replace(/^🆕\s*/,'').replace(/^🎮\s*ลองทำ:\s*/,'').replace(/^💡\s*/,''); tn.forEach(n=>n.remove());
  d.insertAdjacentHTML('afterbegin',`<span class="ctl">${coachWho()}</span><span class="ctt">${esc(txt)}</span>`); if(btn){ btn.textContent='เข้าใจแล้ว'; d.appendChild(btn); } }); }

/* ---- 28) จุดลำดับวาระ: ข้อความ "วาระ n/nn" และป้ายแทรก รวมเป็นแถวเดียวเหนือจุด ---- */
function dotsFix(){ const d=document.querySelector('#app .memo-head .dots:not(.elecdots)'); if(!d||d.dataset.fx===d.innerHTML.length+'') return; let lab=d.previousElementSibling; if(!lab||!lab.classList.contains('dotlab')){ lab=document.createElement('div'); lab.className='dotlab'; d.before(lab); } const mv=[...d.children].filter(x=>x.tagName!=='I'); if(mv.length){ lab.innerHTML=''; mv.forEach(x=>lab.appendChild(x)); } d.dataset.fx=d.innerHTML.length+''; }

/* ---- 30) ตัวเลข 0.x ล้าน แสดงเป็นแสน/หมื่น ---- */
function thUnit(s){ return String(s).replace(/(^|[^\d.,])(0\.\d+)\s?ล้าน/g,(m,a,n)=>{ const v=Math.round(parseFloat(n)*1e6); const f=x=>String(Math.round(x*10)/10); if(v>=1e5) return `${a}${f(v/1e5)} แสน`; if(v>=1e4) return `${a}${f(v/1e4)} หมื่น`; if(v>=1e3) return `${a}${f(v/1e3)} พัน`; return m; }); }

/* ---- 3 · 7 · 8) กล่องสอนเล่นทุกแบบ: ป๊อปอัปชี้ที่จุดที่สอน ธีมเดียวกัน หายเมื่อกด "เข้าใจแล้ว" เท่านั้น ---- */
function tipKey(t){ return t.dataset.tip?'t:'+t.dataset.tip:t.querySelector('[data-ptx]')?'p:'+t.querySelector('[data-ptx]').dataset.ptx:'n:'+(t.textContent||'').slice(0,40); }
function coachPop(){ if(typeof document!=='undefined'&&(!_cp||!document.body.contains(_cp.box))) document.querySelectorAll('.coachpin').forEach(x=>x.classList.remove('coachpin')); if(typeof document==='undefined'||(!_cp&&Notify.bigOn())) return; const tips=[...document.querySelectorAll('.tip[data-tip], .tip.ptip, .newtip')].filter(t=>!t.closest('.coachpop')&&!t.closest('.overlay'));
  if(_cp&&!document.body.contains(_cp.box)) _cp=null;
  if(_cp&&!_cp.box.querySelector('.tip,.newtip')){ _cp.box.remove(); _cp=null; }
  tips.forEach(t=>{ const k=tipKey(t); if(_cp&&_cp.key===k){ _cp.anchor=t.nextElementSibling||t.parentElement; t.remove(); } });
  const left=[...document.querySelectorAll('.tip[data-tip], .tip.ptip, .newtip')].filter(t=>!t.closest('.coachpop')&&!t.closest('.overlay'));
  if(document.querySelector('.overlay')){ if(_cp) _cp.box.style.display='none'; return; } if(_cp) _cp.box.style.display='';
  if(!_cp&&left.length){ const t=left[0]; const fixed=t.classList.contains('fixedtip'); const anchor=fixed?document.querySelector('.hud'):(t.nextElementSibling||t.parentElement); const box=document.createElement('div'); box.className='coachpop'+(fixed?' fx':''); box.innerHTML='<i class="cparr"></i>'; t.classList.remove('fixedtip'); t.classList.add('coach','ct'); box.appendChild(t); document.body.appendChild(box); _cp={box,anchor,key:tipKey(t)}; try{ coachFix(); }catch(e){} }
  left.forEach(t=>{ if(!_cp||!_cp.box.contains(t)) t.style.display='none'; });
  if(_cp) placeCoach(); }
function placeCoach(){ if(!_cp) return; const b=_cp.box, a=_cp.anchor; document.querySelectorAll('.coachpin').forEach(x=>{ if(x!==a) x.classList.remove('coachpin'); }); if(a&&!b.classList.contains('fx')) a.classList.add('coachpin'); if(!a||!document.body.contains(a)){ return; } const r=a.getBoundingClientRect(); const W=Math.min(360,window.innerWidth-24); b.style.width=W+'px'; const left=Math.max(12,Math.min(window.innerWidth-W-12,r.left+12));
  if(b.classList.contains('fx')){ b.style.position='fixed'; b.querySelector('.cparr').style.left='24px'; b.style.top=(r.bottom+10)+'px'; b.style.left=left+'px'; b.classList.add('down'); return; }
  b.style.position='absolute'; const h=b.offsetHeight; const top=r.top+window.scrollY; const st=(typeof stickyOff==='function'?stickyOff():120)+window.scrollY; let y=top-h-12; let down=false; if(y<st){ y=r.top+window.scrollY+Math.min(r.height,60)+12; down=true; } b.style.top=y+'px'; b.style.left=left+'px'; b.classList.toggle('down',down); b.querySelector('.cparr').style.left=Math.max(16,Math.min(W-28,r.left+24-left))+'px'; }
function catGrid(grid,CATS,kind){ if(!grid||grid.dataset.cat) return; const cards=[...grid.children].filter(c=>c.classList.contains('mcard')); if(cards.length<6) return; const G2={}; cards.forEach(c=>{ const tt=(c.querySelector('b,h4,strong')||c).textContent; const t=kind==='m'?tt:tt+' '+c.textContent.slice(0,200); const k=(CATS.find(([n,re])=>re.test(t))||CATS[CATS.length-1])[0]; (G2[k]=G2[k]||[]).push(c); }); grid.dataset.cat=1; CATS.forEach(([n])=>{ const L=G2[n]; if(!L||!L.length) return; const h=document.createElement('div'); h.className='catdiv'; h.textContent=`${n} · ${L.length}`; grid.appendChild(h); L.forEach(c=>grid.appendChild(c)); }); }
function invTidy(){ if(yearTab!=='inv') return; const tb=$app.querySelector('.tabbody'); if(!tb) return;
  tb.querySelectorAll('details').forEach(D=>{ const h=(D.querySelector('summary')||{}).textContent||''; const grid=D.querySelector('.mgrid'); if(!grid) return; if(/โครงการพัฒนาชาติ/.test(h)) catGrid(grid,PJCAT); else if(/ภารกิจใหญ่/.test(h)) catGrid(grid,MSCAT,'m'); });
  tb.querySelectorAll('button.btn.red').forEach(b=>{ if(/วางแผน|ประกาศอุทยาน/.test(b.textContent)) b.classList.add('invgo'); });
  if(!tb.querySelector('.capline')){ const v=capV(); const first=tb.querySelector('.tabdiv'); const html=`<div class="capline ${v<45?'bad':''}">🏛️ ประสิทธิภาพรัฐบาล <b>${v}/100</b> · ${v<45?'ต่ำกว่า 45: โครงการที่ใกล้เสร็จเสี่ยงช้า 1 ปีและงบบานปลาย ยกระดับได้ที่แท็บการปกครอง':'45 ขึ้นไป: โครงการเดินตามกำหนด ถ้าต่ำกว่า 45 จะเสี่ยงช้าและงบบานปลาย'}</div>`; if(first) first.insertAdjacentHTML('afterend',html); else tb.insertAdjacentHTML('afterbegin',html); } }
function headline(t){ for(const [re,s] of HEADL){ if(re.test(t)) return t.replace(re,s); } return t.replace(/\s*\(ดู[^)]*\)\s*$/,''); }
function slogDue(){ return G&&!G.over&&!G.preElection&&Math.ceil(G.year/4)===2&&!(G.slogans||[]).some(s=>s.term===2)&&!G.secDead; }
function sloganMemo(next){ const ex=shuffle(SLOGEX.slice()).slice(0,2); const o=document.createElement('div'); o.className='overlay';
  o.innerHTML=`<div class="sheet modal pmemo slogmemo"><div class="pmhead"><span class="pmav">${SEC().i}</span><div><b>${secTitle()}</b><small>เรื่องส่วนตัวนอกวาระ · ปีละไม่เกินหนึ่งเรื่อง</small></div></div>
   <div class="pmcard"><div class="pmico">🧒</div><h2>วันเด็กปีนี้ ท่านต้องมอบคำขวัญวันเด็ก</h2><p>คำขวัญจะติดอยู่ในตำราและป้ายทุกโรงเรียน คนจะจำและเอามาเทียบกับผลงานจริงของรัฐบาล ถ้าทำได้ตรงกันจะถูกชม ถ้าย้อนแย้งจะถูกขุดมาแขวะ</p></div>
   <div class="slogex"><small>ตัวอย่างคำขวัญของนายกฯ ในอดีต</small>${ex.map(([y,n,t])=>`<div>"${t}"<small>${n} · พ.ศ. ${y}</small></div>`).join('')}</div>
   <div class="pmq">${sx('ท่านแต่งเองเลย{k} 👇')}</div><input id="slogin2" maxlength="80" placeholder="พิมพ์คำขวัญวันเด็กของท่าน" autocomplete="off">
   <button class="u-w100 btn pmbtn" id="slogok" disabled>✅ มอบคำขวัญนี้</button></div>`;
  document.body.appendChild(o); const inp=o.querySelector('#slogin2'), ok=o.querySelector('#slogok'); inp.insertAdjacentHTML('afterend','<small class="slogerr"></small>'); const er=o.querySelector('.slogerr'); inp.oninput=()=>{ const w=typeof slogCheck==='function'?slogCheck(inp.value):(inp.value.trim().length<4?'สั้นเกินไป':''); er.textContent=inp.value.trim()&&w?'⚠️ '+w:''; ok.disabled=!!w; };
  ok.onclick=()=>{ const text=inp.value.trim().slice(0,80); if(typeof slogCheck==='function'&&slogCheck(text)) return; const th=slogTheme(text); (G.slogans=G.slogans||[]).push({term:2,y:G.year,text,th}); G.s.img=clamp(G.s.img+1); PL().lastY=G.year;
    o.querySelector('.sheet').innerHTML=`<div class="pmhead"><span class="pmav">${SEC().i}</span><div><b>${secTitle()}</b><small>ปิดแฟ้มเรียบร้อย</small></div></div><div class="pmface">🎉</div><div class="pmcard"><h2>คำขวัญวันเด็กปีที่ ${G.year}</h2><p>"${esc(text)}"</p><p class="sechint">${th?'สื่อจะเอาคำขวัญนี้ไปเทียบกับผลงาน: '+SLOG[th].i+' '+SLOG[th].good:'คำขวัญกว้างจนไม่มีใครเอาไปเทียบผลงานได้'} · ภาพลักษณ์ +1</p></div><button class="u-w100 btn red" id="slogx">ปิดแฟ้ม →</button>`;
    o.querySelector('#slogx').onclick=()=>{ o.remove(); next&&next(); }; }; }

/* ---- 38) ร่างกฎหมาย: บอกโอกาสเป็นกฎหมายตัวเลขเดียว ---- */
function legNums(ev,c){ const kd=(ev.cat||'').includes('รัฐธรรมนูญ')||c.charter?'charter':undefined; if(kd==='charter') return null; const o=G._senSkip; G._senSkip=true; let h; try{ h=passChance(kd); } finally{ G._senSkip=o; } const hasSen=G.sen&&G.sen.type!=='none'&&!c.noSen; const v=hasSen?senVetoP(c):0; return {h:Math.round(h*100),s:Math.round((1-v)*100),t:Math.round(h*(1-v)*100),sen:hasSen}; }
function legTidy(){ const ev=G.turnEvents&&G.turnEvents[evIndex]; if(!ev||!ev.c) return; $app.querySelectorAll('.choices .ch').forEach(b=>{ if(b._lg) return; b._lg=1; const c=ev.c[+b.dataset.i]; if(!c||!c.legis||ev.system) return; const N=legNums(ev,c); if(!N) return; b.dataset.leg=N.t; b.dataset.legh=N.h; b.dataset.legs=N.s; b.dataset.lsen=N.sen?1:0;
  const st=b.querySelector('.sentag'); if(st) st.remove(); const lf=b.querySelector('.lftag'); if(lf) lf.textContent=lf.textContent.replace(/\s*ต้องผ่านสภา$/,'');
  b.querySelectorAll('.cost span').forEach(s=>{ if(/ต้องผ่านสภา \d+%/.test(s.textContent)){ const p=s.parentElement; s.remove(); if(p&&!p.textContent.trim()) p.remove(); } });
  let lc=b.querySelector('.legchip'); if(!lc){ lc=document.createElement('div'); lc.className='legchip'; const pr=b.querySelector('.pros'); pr?pr.before(lc):b.appendChild(lc); }
  lc.classList.toggle('bad',N.t<75); lc.innerHTML=`🏛️ โอกาสผ่านเป็นกฎหมาย <b>~${N.t}%</b> <small>${N.sen?`สภาผู้แทนฯ ${N.h}% แล้ววุฒิสภาไม่ยับยั้ง ${N.s}%`:`สภาผู้แทนฯ ${N.h}%`} · ถ้าแพ้ เสียทุนและเสถียรภาพ</small>`; }); }

/* ---- 22) วาระการเมืองต้องสอดคล้องกับสถานการณ์ในเกม ---- */
function evCtxOk(e){ if(!e) return true; const t=(e.title||'')+' '+(e.d||'')+' '+((e.c||[]).map(c=>c.t).join(' ')); const st=G.sen&&G.sen.type; if(/ส\.ว\. ?แต่งตั้ง|ส\.ว\.ลากตั้ง|ส\.ว\. ลากตั้ง|วุฒิสภาแต่งตั้ง/.test(t)&&st!=='junta') return false; if(/วุฒิสภา|ส\.ว\./.test(t)&&st==='none'&&!/ยกเลิกวุฒิสภา|สภาเดี่ยว/.test(t)) return false; return true; }
/* b165: วาระที่ไม่เข้ากับสถานการณ์ถูกสลับเป็นเรื่องอื่น → ถ้าเป็นวาระพิเศษจากบ้านพัก (houseX) ต้องคงป้ายและสถานะพิเศษไว้ (เดิมหายไป ทำให้ปีที่ได้วาระพิเศษบางปีไม่มี) */
function keepHX(e,alt){ const tag=String(e.yr||'').split(' · ')[0]; const x={...alt,c:(alt.c||[]).map(c=>({...c})),yr:`${tag} · ${alt.yr||''}`,houseX:e.houseX}; return typeof markLegis==='function'?markLegis(x):x; }
function ptAnchor(k){ try{ const e=PTANCH[k]&&PTANCH[k](); if(!e) return null; const D=e.closest('details'); return D&&!D.open?D.querySelector('summary'):(e.closest('details')?e.closest('details').querySelector('summary'):e); }catch(x){ return null; } }

/* ---- 11) ประมูลซ้ำ: เคยยื่นแล้วแพ้ ได้ประสบการณ์ +4 ต่อครั้ง (สูงสุด +12) ---- */
function bidExp(id){ const H=((G.bidHist||{})[id]||[]).filter(x=>x.r==='แพ้').length; return Math.min(12,H*4); }

/* ---- 20 · 21) ชื่อภาษาอังกฤษตามด้วยภาษาไทย: เว้นวรรค 1 ช่อง · ชื่อองค์กรแตะดูได้ทุกหน้า ---- */
function enSpace(s){ return s.replace(/([A-Za-z]{2,}\)?)(?=[ก-๙])/g,'$1 '); }

/* ---- 24) ขั้นตอนเยือน/ลาพักร้อน/คำขอเลขาฯ: ปุ่มยืนยันขึ้นตั้งแต่แรก กดได้เมื่อเลือกแล้ว ---- */
function gateEnsure(){ document.querySelectorAll(GATESEL).forEach(b=>{ const box=b.closest('.tripopts,.pmopts')||b.parentElement; if(box._g) return; box._g=1; if((box.parentElement&&box.parentElement.querySelector(':scope > .gateok'))||box.querySelector(':scope > .gateok')) return; let ok=document.createElement('button'); ok.className='btn red gateok'; ok.disabled=true; ok.textContent='แตะเลือกก่อน แล้วกดยืนยัน'; ok.onclick=()=>{ const s=box.querySelector(GATESEL.split(',').map(x=>x.trim()+'.on').join(',')); if(!s||ok._busy) return; ok._busy=1; ok.disabled=true; s._go=1; s.click(); setTimeout(()=>{ ok._busy=0; if(ok.isConnected&&box.querySelector('.on')) ok.disabled=false; },400); }; /* b214: กันกดยืนยันซ้ำ */ if(b.classList.contains('sropt')){ const L=[...box.querySelectorAll('.sropt')].pop(); L.after(ok); } else box.after(ok); }); }

/* ===================== ชุด 82 ===================== */
/* ---- 1 · 2) อภิปรายไม่ไว้วางใจ: ใช้เฉพาะเรื่องในสมัยนี้ · รายการอ่านง่าย ---- */
function termStartY(){ return Math.floor((G.year-1)/4)*4+1; }

/* ---- 3) b228 · ปุ่มยืนยันทุกจุด: ยังกดไม่ได้ → บอกว่าต้องเลือกอะไร · กดได้ → "✅ ยืนยัน…" (เดิมชุด 82 เป็นแค่สีเทา) ---- */
const CFM_NEED={qzcf:'เลือกคำตอบก่อน',slogok:'พิมพ์คำขวัญก่อน',jqok:'เลือกคำตอบก่อน',npok:'เลือกภาคและรูปแบบก่อน'};
function confLabelFix(b){ if(!b||!b.disabled) return; const t=(b.textContent||'').trim(); if(b._need&&b._need===t) return; let ok=null, need=null;
  const m=t.match(/^(?:แตะ)?เลือก(.*?)ก่อน(?: แล้วกดยืนยัน)?$/);
  if(m){ const w=m[1].trim(), gen=!w||w==='1 ทาง'; need=gen?'เลือก 1 ทางก่อน':'เลือก'+(/^\d/.test(w)?' ':'')+w+'ก่อน'; ok=gen?'✅ ยืนยันการตัดสินใจ':'✅ ยืนยัน'+w+'นี้'; }
  else if(/^✅ (ยืนยัน(การตัดสินใจ|คำตอบ|ตัวเลือกนี้|ขั้นนี้)|มอบคำขวัญนี้)$/.test(t)){ ok=t; need='เลือก 1 ทางก่อน'; }
  else if(b._ok&&t===b._ok){ ok=t; need=b._need; }
  if(!ok) return; b._ok=ok; b._need=CFM_NEED[b.id]||need; b.textContent=b._need; }
function confLabelOk(b){ if(b&&!b.disabled&&b._need&&b._need!==b._ok&&(b.textContent||'').trim()===b._need) b.textContent=b._ok; }

/* ---- 4 · 9) ช่วงเลือกตั้ง: หัวข้อไม่ย้ำว่ายังไม่ใช่นายกฯ · ทุกขั้นมีป้ายขั้นตอนแบบเดียวกัน ---- */
/* b239 · เดิมเป็นแบนเนอร์ "ขั้นที่ N จาก 4" กินที่และซ้ำกับหัวข้อ → เหลือแถบจุดบรรทัดเดียว · หน้าประกาศผลไม่ต้องบอกขั้นแล้ว · หมายเหตุที่จำเป็นจริง (ทุนพรรคช่วงเลือกตั้ง) อยู่ใต้แถบ */
const ELST=['','คาราวานหาเสียง','ประกาศนโยบาย','วันเลือกตั้ง'];
function elStep(n,t,sub){ if(n>=4) return ''; return `<div class="elstep"><span role="img" aria-label="ช่วงเลือกตั้ง ขั้นที่ ${n} จาก 4">${[1,2,3,4].map(k=>`<i class="${k<n?'done':k===n?'on':''}"></i>`).join('')}</span><small>ขั้น ${n}/4 · ${ELST[n]}</small></div>`; }
function invRegroup(){ const tb=$app.querySelector('.tabbody'); if(!tb||tb._rg) return; tb._rg=1; const D=[...tb.querySelectorAll(':scope > details')]; if(!D.length) return; const first=tb.querySelector(':scope > .tabdiv')||D[0]; const anchor=document.createElement('div'); first.before(anchor); tb.querySelectorAll(':scope > .tabdiv').forEach(x=>x.remove());
  const order=['โครงการพัฒนาชาติ','โครงข่ายคมนาคม','เมกะโปรเจกต์','สวนสนุก','ภารกิจใหญ่','โปรเจ็กต์สร้างความนิยม']; const key=d=>{ const s=(d.querySelector('summary')||{}).textContent||''; const i=order.findIndex(k=>s.includes(k)); return i<0?99:i; };
  let at=anchor; INVGRP.forEach(([n,re])=>{ const L=D.filter(d=>re.test((d.querySelector('summary')||{}).textContent||'')).sort((a,b)=>key(a)-key(b)); if(!L.length) return; const h=document.createElement('div'); h.className='tabdiv'; h.textContent=n; at.after(h); at=h; L.forEach(d=>{ at.after(d); at=d; }); });
  D.filter(d=>!INVGRP.some(([n,re])=>re.test((d.querySelector('summary')||{}).textContent||''))).forEach(d=>{ at.after(d); at=d; }); anchor.remove(); }
function catNav(){ document.querySelectorAll('#app .mgrid').forEach(g=>{ const C=[...g.querySelectorAll(':scope > .catdiv')]; if(C.length<2||g.previousElementSibling&&g.previousElementSibling.classList.contains('catnav')) return; C.forEach((c,i)=>c.id=c.id||('cat_'+Math.random().toString(36).slice(2,8))); const nav=document.createElement('div'); nav.className='catnav'; nav.innerHTML='<small>ไปที่หมวด</small>'+C.map(c=>`<button type="button" data-cj="${c.id}">${esc(c.textContent.replace(/\s*\(.*?\)/,''))}</button>`).join(''); g.before(nav); nav.querySelectorAll('[data-cj]').forEach(b=>b.onclick=()=>scrollUnder(document.getElementById(b.dataset.cj))); }); }
function tabGroupFix(){ const G2=TABGRP[yearTab]; const tb=$app.querySelector('.tabbody'); if(!G2||!tb||tb._tg) return; tb._tg=1; const D=[...tb.querySelectorAll(':scope > details')];
  if(yearTab==='intl'&&!tb.querySelector(':scope > .tabdiv')){ let at=D[0]&&D[0].previousElementSibling; const mk=n=>{ const h=document.createElement('div'); h.className='tabdiv'; h.textContent=n; return h; }; let ref=D[0]; if(!ref) return; const start=document.createElement('div'); ref.before(start); at=start; G2.forEach(([n,re])=>{ const L=D.filter(d=>re.test((d.querySelector('summary')||{}).textContent||'')); if(!L.length) return; const h=mk(n); at.after(h); at=h; L.forEach(d=>{ at.after(d); at=d; }); }); D.filter(d=>!G2.some(([n,re])=>re.test((d.querySelector('summary')||{}).textContent||''))).forEach(d=>{ at.after(d); at=d; }); start.remove(); }
  if(yearTab==='gov'){ const d=D.find(x=>/ประสิทธิภาพรัฐบาล/.test((x.querySelector('summary')||{}).textContent||'')); if(d&&!(d.previousElementSibling&&d.previousElementSibling.classList.contains('tabdiv'))){ const h=document.createElement('div'); h.className='tabdiv'; h.textContent='📈 ภาพรวมรัฐบาล'; d.before(h); } } }

/* ===================== ชุด 83 ===================== */
/* ---- 1) โครงการพัฒนาชาติทุกโครงการ → เสนอเข้าแฟ้มวาระ · สภาอนุมัติแล้วเริ่มก่อสร้างอัตโนมัติ ---- */
function projQueued(){ return (G.turnEvents||[]).filter(e=>e.projOf&&!e._done).map(e=>e.projOf); }
function projFree(){ return 3-G.projects.length-projQueued().length; }
function projBillEvent(id){ const P=PD[id], pc=P.cost.pc, end=G.year+P.years;
  return {id:'pbill_'+id,projOf:id,cat:'สภา · งบผูกพันข้ามปี',yr:`วาระสภาปีที่ ${G.year} · กระทรวงเจ้าของเรื่องเสนอโครงการ`,title:`${P.icon} สภาพิจารณางบผูกพันโครงการ "${P.title}"`,
   d:`${P.d} โครงการที่ใช้เงินหลายปีต้องตั้งเป็นงบผูกพันข้ามปีหรือกู้เงินผ่านกฎหมาย สภาจึงลงมติได้ · ถ้าสภาอนุมัติจะ${pjVerb(P)}ทันที ใช้ 🎖️${pc} · 💸${P.cost.cash} + ปีละ 1 สร้าง ${P.years} ปี เสร็จปีที่ ${end} แล้วให้ผลตามโครงการโดยอัตโนมัติ${HOSTREQ[id]?' (หลังอนุมัติจะให้เลือกพื้นที่และรูปแบบการลงทุนต่อทันที)':''}`,
   c:[{t:'เสนอเข้าสภา ชี้แจงความคุ้มค่าให้ผ่านตามขั้นตอน',k:'law',pc,legis:true,fx:{},projPass:1,h:`สภาอนุมัติโครงการ "${P.title}"`,r:'เริ่มก่อสร้างทันทีตามระบบรัฐสภา'},
      {t:'ดีลเก้าอี้และงบให้พรรคร่วม การันตีว่าผ่าน',k:'grey',pc:pc+3,legis:false,fx:{cor:3,law:-1},projPass:1,h:`โครงการ "${P.title}" ผ่านฉลุยหลังดีลลับ`,r:'ผ่านแน่นอน แต่สื่อเริ่มขุดว่าแลกอะไรไป'},
      {t:'ยังไม่อนุมัติ ชะลอโครงการไว้ก่อน',k:'nation',pc:0,legis:false,fx:{},h:'รัฐบาลชะลอโครงการออกจากวาระ',r:'ยังกดเริ่มก่อสร้างเองได้จากแท็บลงทุน หรือรอสภาหยิบมาพิจารณาใหม่'}]}; }
function projBillAdd(id){ const P=PD[id]; if(!P||P.park||projStatus(P)!=='ok') return false; const E=G.turnEvents||[]; if(E.some(e=>e.projOf===id&&!e._done)) return false; if(projFree()<=0) return false;
  const ev=projBillEvent(id); let at=E.findIndex((e,i)=>i>=evIndex&&(e.campaign||/การเลือกตั้ง/.test(e.cat||''))); if(at<0) at=E.length; E.splice(at,0,ev); G.turnEvents=E; return true; }
function projSiteFlow(){ const id=G.projFlow; if(!id||typeof document==='undefined') return; G.projFlow=null;
  siteModal(id,site=>{ assignSite(id,site); modelModal(id,site,m=>{ applyModel(id,m); if(G.flash){ toast(G.flash); G.flash=null; } }); });
  const o=[...document.querySelectorAll('.overlay')].pop(); if(o){ o.querySelectorAll('[data-close]').forEach(x=>x.remove()); o.addEventListener('click',e=>{ if(e.target===o) e.stopImmediatePropagation(); },true);
    const h=o.querySelector('.memo-head small'); if(h) h.textContent='สภาอนุมัติแล้ว · ขั้นต่อไปของการก่อสร้าง: เลือกพื้นที่'; } }
function projInvUI(){ const tb=$app.querySelector('.tabbody'); if(!tb) return; const Q=projQueued();
  Q.forEach(id=>{ const P=PD[id], b=tb.querySelector(`.pbtn[data-p="${id}"]`); if(!P||!b||b.parentNode.querySelector('.pqnote')) return; const m=document.createElement('div'); m.className='mst pqnote'; m.textContent='🏛️ โครงการนี้อยู่ในวาระสภาปีนี้ด้วย · กดเริ่มก่อสร้างเองตอนนี้ก็ได้ (วาระในสภาจะถูกถอนออกให้อัตโนมัติ)'; b.after(m); }); }
/* b84: สภาสุ่มหยิบโครงการพัฒนาชาติเข้าวาระ · ไม่สุ่มโครงการที่ท่านกดสร้างเองแล้ว (projStatus ไม่ใช่ ok) */
function projRandomBill(){ if(G.preElection||G.year<2||G.projects.length>=3) return null; const E=G.turnEvents||[]; if(E.some(e=>e.projOf)) return null;
  const L=PROJECTS.filter(P=>!P.park&&projStatus(P)==='ok'&&!(G.projTry&&G.projTry[P.id]>=G.year-1)); if(!L.length) return null; return projBillEvent(L[Math.floor(Math.random()*L.length)].id); }
function mkSec(title,nodes,open){ const d=document.createElement('details'); d.className='sec'; if(open) d.open=true; d.innerHTML=`<summary><h3></h3></summary>`; d.querySelector('h3').textContent=title; nodes[0].before(d); nodes.forEach(n=>d.appendChild(n)); return d; }
function tabStd(){ const tb=$app.querySelector('.tabbody'); if(!tb||tb._std) return; tb._std=1; const kids=()=>[...tb.children];
  // 3a) กล่องที่ลอยอยู่ (h3 + เนื้อหา / กล่องสรุป) → ห่อเป็นกล่องพับได้แบบเดียวกับหัวข้ออื่น
  kids().forEach(x=>{ if(x.tagName==='H3'&&x.parentNode===tb){ const nodes=[x.nextElementSibling].filter(n=>n&&n.tagName!=='DETAILS'&&n.tagName!=='H3'&&!n.classList.contains('tabdiv')); const t=x.textContent.trim(); const s=x.querySelector('small'); const title=(s?t.replace(s.textContent,'').trim():t); if(nodes.length){ const d=mkSec(title,nodes,true); if(s){ const p=document.createElement('p'); p.className='sechint'; p.textContent=s.textContent.trim(); d.querySelector('summary').after(p); } x.remove(); } } });
  kids().forEach(x=>{ const k=Object.keys(BOXNAME).find(c=>x.classList.contains(c)); if(k&&x.parentNode===tb) mkSec(BOXNAME[k],[x],true); });
  // 3b) ย้ายหัวข้อที่อยู่ผิดกลุ่ม / เพิ่มหัวกลุ่มที่ขาด
  (TAB_FIX[yearTab]||[]).forEach(([n,re])=>{ const D=kids().filter(d=>d.tagName==='DETAILS'&&re.test((d.querySelector('summary')||{}).textContent||'')); if(!D.length) return;
    let h=kids().find(x=>x.classList.contains('tabdiv')&&x.textContent.trim()===n);
    if(h){ let at=h; while(at.nextElementSibling&&!at.nextElementSibling.classList.contains('tabdiv')) at=at.nextElementSibling; D.forEach(d=>{ at.after(d); at=d; }); }
    else { h=document.createElement('div'); h.className='tabdiv'; h.textContent=n; let last=kids().filter(x=>x.tagName==='DETAILS').pop(); D.forEach(d=>tb.appendChild(d)); D[0].before(h); } });
  // 3b2) แท็บส่วนตัว: รวมกลุ่มเล็กๆ ที่มีหัวข้อเดียว ให้เหลือ 3 กลุ่มชัดเจน
  if(yearTab==='me'){ const RG=[['🧘 สุขภาพ พักผ่อน และเวลาส่วนตัว',/ความเครียด|ลาพักร้อน|เทศกาลดัง/],['💼 การเงินและจริยธรรม',/กระเป๋าเงิน|ใบเตือนจริยธรรม/],['🤝 คนรอบตัวและขั้วอำนาจ',/เลขาฯ|ฝ่ายสำคัญ|ขั้วอำนาจ/]];
    const D=kids().filter(x=>x.tagName==='DETAILS'); if(D.length){ const first=kids().find(x=>x.classList.contains('tabdiv'))||D[0]; const mark=document.createElement('i'); first.before(mark); kids().filter(x=>x.classList.contains('tabdiv')).forEach(x=>x.remove()); let at=mark;
      RG.forEach(([n,re])=>{ const L=D.filter(d=>re.test((d.querySelector('summary')||{}).textContent||'')&&!d._rg); if(!L.length) return; const h=document.createElement('div'); h.className='tabdiv'; h.textContent=n; at.after(h); at=h; L.forEach(d=>{ d._rg=1; at.after(d); at=d; }); });
      D.filter(d=>!d._rg).forEach(d=>{ at.after(d); at=d; }); mark.remove(); } }
  // 3c) ลำดับหัวแท็บเดียวกันทุกแท็บ: ทำได้ตอนนี้ → แถบกาง/พับ → คำอธิบายแท็บ → ไปที่หมวด
  const qa=tb.querySelector(':scope > .qact'), sb=tb.querySelector(':scope > .secbar'); let at=qa||null;
  const put=n=>{ if(!n) return; if(at) at.after(n); else tb.prepend(n); at=n; };
  put(sb); let hint=tb.querySelector(':scope > p.sechint'); const mn=tb.querySelector(':scope > .moneynote'); if(!hint&&TAB_HINT[yearTab]){ hint=document.createElement('p'); hint.className='sechint'; hint.textContent=TAB_HINT[yearTab]; } put(hint); put(mn);
  const nS=tb.querySelectorAll(':scope > details.sec').length; if(sb){ const sp=sb.querySelector('span'); if(sp) sp.textContent=`${nS} หัวข้อ · แตะหัวข้อเพื่อขยายหรือย่อ`; }
  const T=kids().filter(x=>x.classList.contains('tabdiv')); if(T.length>=2&&!tb.querySelector(':scope > .catnav.tabnav')){ T.forEach(t=>t.id=t.id||('tg_'+Math.random().toString(36).slice(2,8)));
    const nav=document.createElement('div'); nav.className='catnav tabnav'; nav.innerHTML='<small>ไปที่หมวด</small>'+T.map(t=>{ let n=0, x=t.nextElementSibling; while(x&&!x.classList.contains('tabdiv')){ if(x.tagName==='DETAILS') n++; x=x.nextElementSibling; } return `<button type="button" data-tj="${t.id}">${esc(t.textContent.split('·')[0].trim())}</button>`; }).join(''); put(nav);
    nav.querySelectorAll('[data-tj]').forEach(b=>b.onclick=()=>{ const t=document.getElementById(b.dataset.tj); let x=t.nextElementSibling; while(x&&!x.classList.contains('tabdiv')){ if(x.tagName==='DETAILS'&&x.querySelector(':scope > summary > .secdot')) x.open=true; x=x.nextElementSibling; } scrollUnder(t); }); } }

/* ===================== ชุด 85 ===================== */
/* ---- 7) งบกระทรวงปีแรกของทุกสมัย: ค่าเดิมจากรัฐบาลชุดก่อน ไม่นับว่าท่านจัดแล้ว ---- */
function budFirstY(){ return !G.preElection && G.year===termStartY(); }
function budSig(){ try{ return JSON.stringify([G.bud,G.tax,G.inc,G.soc]); }catch(e){ return ''; } }

/* ---- 10) ความเสี่ยงอื้อฉาว รวมในระบบเลือก ครม. · ปุ่มเปลี่ยนคนพาเข้าระบบเดียวกันและชี้ตำแหน่งนั้น ---- */
function cabScFix(o){ if(!o||!G.cabCands) return; o.querySelectorAll('.cchip[data-post]').forEach(b=>{ if(b.querySelector('.csc')) return; const t=b.dataset.t, p=b.dataset.post; const c=t==='keep'?G.cab[p]:(G.cabCands.c[p]||{})[t]; if(!c||c.sc===undefined) return; const sc=Math.round(c.sc*100); const i=document.createElement('i'); i.className='csc '+(c.sc>=.25?'noq':c.sc<=.1?'okq':''); i.textContent=`เสี่ยงอื้อฉาว ${sc}%`; b.appendChild(i); });
  const sum=o.querySelector('.cabsum'); if(sum&&!sum.querySelector('.cscsum')&&typeof cabSel!=='undefined'&&cabSel){ const hi=POSTS.map(P=>{ const t=cabSel[P.id]; return t==='keep'?G.cab[P.id]:(G.cabCands.c[P.id]||{})[t]; }).filter(c=>c&&c.sc>=.25); const dv=document.createElement('div'); dv.className='cscsum '+(hi.length?'noq':'okq'); dv.textContent=hi.length?`⚠️ เสี่ยงอื้อฉาวสูง (25% ขึ้นไป) ${hi.length} คน: ดันคอร์รัปชันขึ้นทุกปี และอาจถูกแฉ`:'✅ ไม่มีรัฐมนตรีที่เสี่ยงอื้อฉาวสูง'; const btn=sum.querySelector('#cabok'); if(btn) btn.before(dv); else sum.appendChild(dv); } }
function cabFocus(post){ setTimeout(()=>{ const o=document.querySelector('.overlay.cabform'); if(!o) return; const b=o.querySelector(`.cchip[data-post="${post}"]`); const p=b&&b.closest('.cabpost'); if(!p) return; p.classList.add('cabfocus'); const sh=o.querySelector('.sheet'); if(sh) sh.scrollTop=p.offsetTop-80; },60); }

/* ---- 9) ลำดับตัวอักษร/ปุ่มตามความสำคัญ: ปุ่มนำทางเป็นปุ่มรอง · ปุ่มที่กดไม่ได้เป็นสีเทา ---- */
function btnTidy(){ const tb=$app.querySelector('.tabbody'); if(!tb) return; tb.querySelectorAll('button.btn.red').forEach(b=>{ if(/^\s*ไปที่แท็บ/.test(b.textContent)) b.classList.add('navbtn'); }); }
/* ===================== ชุด 90: แท็บสรุปจัดระเบียบ ===================== */
function sumTidy(){ const tb=$app.querySelector('.tabbody'); if(!tb||tb._st) return; tb._st=1;
  const goal=tb.querySelector(':scope > .goal');
  // อุดมการณ์: จากบรรทัดจางด้านบน → การ์ดสรุปตัวเลขใต้เป้าหมาย
  const ip=[...tb.querySelectorAll(':scope > p.sechint')].find(p=>/อุดมการณ์/.test(p.textContent));
  if(ip){ const t=ip.textContent; const name=(t.match(/🗳️\s*(อุดมการณ์[^:]+):/)||[])[1]||'อุดมการณ์พรรค'; const ok=+(t.match(/ตรงอุดมการณ์มาแล้ว (\d+)/)||[])[1]||0, bad=+(t.match(/ขัด (\d+) ครั้ง/)||[])[1]||0; const pm=t.match(/ปีนี้ขัดไปแล้ว (\d+)\/(\d+)/); const p=pm?+pm[1]:0, P=pm?+pm[2]:5;
    const c=document.createElement('div'); c.className='ideocard '+(p>=P-1?'bad':p>=2?'warn':''); c.innerHTML=`<div class="ichead">🗳️ ${esc(name)}</div><div class="icrow"><span class="ok">✅ ตรงอุดมการณ์ <b>${ok}</b> ครั้ง</span><span class="no">❌ ขัด <b>${bad}</b> ครั้ง</span></div><div class="icbar"><span>แต้มขัดปีนี้ <b>${p}/${P}</b></span><div><i style="width:${Math.min(100,p/P*100)}%"></i></div></div><small>ขัดรุนแรงนับ 2 แต้ม · ครบ ${P} ฐานเสียงลุกขึ้นต่อต้าน · ทำตรง 3 ครั้งและขัดไม่เกิน 1 แต้ม ได้ความน่าเชื่อถือและทุนเพิ่ม</small>`;
    (goal||ip).after(c); ip.remove(); }
  sumAlerts(); }
function sumAlerts(){ const tb=$app.querySelector('.tabbody'); if(!tb) return;
  // 3) สิ่งที่ต้องระวัง: กล่องทุกแบบใช้ดีไซน์เดียว · งบทุนการเมือง + เตือนปีงบประมาณ เข้ามาอยู่ในรายการนี้
  const sec=[...tb.querySelectorAll(':scope > details.sec')].find(d=>/สิ่งที่ต้องระวัง/.test((d.querySelector('summary')||{}).textContent||''));
  if(sec){ let list=sec.querySelector('.alerts'); if(!list){ list=document.createElement('div'); list.className='alerts'; sec.appendChild(list); }
    const fy=tb.querySelector('.fybox.remind:not(.fyfirst)'); if(fy){ fy.className='al bad fyal'; fy.querySelectorAll('.btn').forEach(b=>{ b.removeAttribute('style'); b.classList.add('albtn'); }); list.prepend(fy); }
    const pc=tb.querySelector(':scope > .pcplan'); if(pc){ const lv=pc.classList.contains('bad')?'bad':pc.classList.contains('warn')?'warn':'info'; pc.className='al '+lv+' pcal'; list.appendChild(pc); }
    list.querySelectorAll('.al').forEach(a=>a.classList.add('al2')); } }

/* ---- 3/5/6) วาระจัดตั้งรัฐบาล: ที่นั่งเป็นแถบ · ตัวเลือกจัดรูปแบบเดียวกับวาระอื่น ไม่ซ้ำข้อมูล · บอกว่าเงินคลังคืองบตามเงื่อนไขพรรคร่วม ---- */
function seatBars(){ const L=['gov',...OPP].map(id=>[id,G.seats[id]||0]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
  return `<div class="pollbars seatbars"><div class="dlabel">🏛️ ผลที่นั่ง ส.ส. (ต้องได้ 251 จาก 500 เพื่อตั้งรัฐบาล)</div>${L.map(([id,v])=>`<div class="pbrow ${id==='gov'?'me':''}"><span>${PT[id].icon} ${PT[id].name}${G.pty&&G.pty[id]&&G.pty[id].h>=80&&id!=='gov'?' <small class="nok">ไม่คุยด้วย</small>':''}</span><div class="pbtrack"><i style="width:${Math.round(v/500*100*2)}%;background:${PT[id].color||'#888'}"></i></div><b>${v}</b></div>`).join('')}</div>`; }
function coalOpts(ev){ const box=$app; ev.c.forEach((c,i)=>{ const b=box.querySelector(`.ch[data-i="${i}"]`); if(!b||b._co) return; b._co=1;
    if(c.coal&&c.coal.length){ const D=coalDemands(c.coal); const seats=G.seats.gov+c.coal.reduce((a,id)=>a+(G.seats[id]||0),0);
      const rows=c.coal.map(id=>{ const post=Object.keys(D).find(p=>D[p]===id); return `<li><div class="chlh"><b>${PT[id].icon} ${PT[id].name}</b><small>${G.seats[id]||0} ที่นั่ง</small></div>${post?`<span class="chseat">🪑 ได้ ${POSTS.find(P=>P.id===post).n}</span>`:''}<span class="chcond">📝 ${esc(DEMAND[id].t.replace(/^ขอ/,''))}</span>${demandFxLine(id)}</li>`; }).join('');
      const keep=[...b.childNodes].filter(n=>n.nodeType===1&&(n.classList.contains('tag')||n.classList.contains('cost')||n.classList.contains('pros')||n.classList.contains('cons')||n.classList.contains('lawnote')||n.tagName==='BR'));
      [...b.childNodes].forEach(n=>{ if(!keep.includes(n)) n.remove(); });
      const br=b.querySelector('br'); const html=`<span class="cht">🤝 จับมือ ${c.coal.map(id=>PT[id].name.replace(/^พรรค/,'')).join(' + ')}</span>${coalSeatBar(c.coal,seats)}<ul class="chlist">${rows}</ul>`;
      if(br) br.insertAdjacentHTML('afterend',html); else b.insertAdjacentHTML('afterbegin',html);
      const m=b.querySelector('.cost .mout'); if(m&&/เงินคลัง/.test(m.textContent)) m.textContent=m.textContent.replace(/จ่ายเงินคลัง/,'งบตามเงื่อนไขพรรคร่วม'); } }); }
/* ---- 5) ตัวเลือกที่ยังเขียนทุน/เงินไว้ในวงเล็บท้ายข้อความ → ย้ายขึ้นเป็นชิปด้านบนเหมือนตัวเลือกอื่น ---- */
function pcChipify(){ $app.querySelectorAll('.ch').forEach(b=>{ if(b._pcc) return; b._pcc=1; const tw=document.createTreeWalker(b,NodeFilter.SHOW_TEXT); let n; const hits=[]; while(n=tw.nextNode()){ if(n.parentElement.closest('.tag,.cost,.pros,.cons')) continue; const m=n.textContent.match(/\s*\((🎖️\s*\d+[^)]*)\)/); if(m) hits.push([n,m]); }
  hits.forEach(([n,m])=>{ n.textContent=n.textContent.replace(m[0],''); const cap=b.querySelector('.tag.pccap'); const txt=m[1].replace(/\s+/g,' ').trim(); if(cap){ if(/^🎖️\s*\d+/.test(txt)) cap.textContent=txt.replace(/^🎖️\s*/,'🎖️ '); else if(/💸/.test(txt)&&!/💸/.test(cap.textContent)) cap.textContent+=' · '+txt.replace(/^🎖️\s*\d+\s*·?\s*/,''); } else b.insertAdjacentHTML('afterbegin',`<span class="tag pccap">${esc(txt)}</span>`); }); }); }

/* ---- 9) b241 · ตัวเลือกจุดยืนระหว่างประเทศ: การ์ดและชิปแบบเดียวกับตัวเลือกในวาระ สร้างจากข้อมูลจริง (ALIGN) โดยตรง ไม่แปลงจากข้อความ ---- */
function alignFmt(o){ let ev=null; try{ ev=alignEvent(true); }catch(e){} o.querySelectorAll('.opt[data-al]').forEach(b=>{ if(b._af) return; b._af=1; const c=ev&&ev.c[+b.dataset.al], A=c&&ALIGN[c.align]; if(!A) return;
  const Y=Object.keys(A.yb||{}).filter(k=>A.yb[k]).map(k=>[fxGood(k,A.yb[k]),`${fxNum(k,A.yb[k])} ทุกปี`]), g=Y.filter(x=>x[0]).map(x=>x[1]), bd=Y.filter(x=>!x[0]).map(x=>x[1]); if(c.alClash) bd.push(fxNum('pop',-3),fxNum('stab',-2));
  const tag=c.alClash?'<span class="tag ideobad">⚠️ ขัดอุดมการณ์</span>':G.ideo&&G.ideo!=='prag'?'<span class="tag ideook">🗳️ ตรงอุดมการณ์</span>':'';
  b.classList.add('ch','alch'); b.innerHTML=`<span class="cht">${esc(c.t)}</span><div class="alfx">${tag}${g.length?`<div class="pros">${g.join(' · ')}</div>`:''}${bd.length?`<div class="pros neg">${bd.join(' · ')}</div>`:''}</div><small class="alnote"><b>ได้</b> ${esc(A.s)}</small><small class="alnote"><b>เสี่ยง</b> ${esc(A.w)}</small>`; }); }

/* ---- 12/16) แถวที่เลื่อนข้างได้ทุกจุด: ขอบฝั่งที่ยังมีของจางลง + ขยับให้ดูครั้งแรก (เหมือนกันทุกจอ) ---- */
/* b214 · B03-T2/T4: แถบชิปหมวด (catnav) แยกเป็น "กรอบ" (พื้นทึบ ติดหัวจอได้) กับ "แถวเลื่อน" ด้านใน (มีเงาจางบอกว่ามีต่อ) · เดิมเงาจาง (mask) ใส่ที่กรอบ ทำให้พื้นหลังกรอบโปร่งตาม เนื้อหาด้านหลังโผล่ทะลุตอนเลื่อนจอ */
function hsInit(el){ if(!el||el._hs) return; el._hs=1; if(el.classList.contains('catnav')){ let row=el.querySelector(':scope > .hsrow'); if(!row){ row=document.createElement('div'); row.className='hsrow'; [...el.children].filter(c=>c.tagName!=='SMALL').forEach(c=>row.appendChild(c)); el.appendChild(row); } el.classList.add('hswrap'); el=row; el._hs=1; } el.classList.add('hs'); const upd=()=>{ const max=el.scrollWidth-el.clientWidth; el.classList.toggle('hs-l',el.scrollLeft>4); el.classList.toggle('hs-r',el.scrollLeft<max-4); }; el.addEventListener('scroll',upd,{passive:true}); window.addEventListener('resize',upd); upd(); setTimeout(upd,200);
  try{ const k='pm_hsnudge_'+(el.id||el.className.split(' ')[0]); if(el.scrollWidth>el.clientWidth+8&&!sessionStorage.getItem(k)){ sessionStorage.setItem(k,'1'); setTimeout(()=>{ const x=el.scrollLeft; el.scrollTo({left:x+48,behavior:'smooth'}); setTimeout(()=>el.scrollTo({left:x,behavior:'smooth'}),550); },700); } }catch(e){} }
function hsAll(){ document.querySelectorAll('#ytabs, .catnav.catrow').forEach(hsInit); }

/* ---- 13) สัญญาหาเสียง: แถวที่เสนอร่างได้อยู่บนสุด · แถวที่มีแค่ปุ่มไปแท็บอื่นอยู่ถัดไป · ที่เสร็จแล้วอยู่ล่าง ---- */
function promSort(){ const s=[...$app.querySelectorAll('.tabbody details')].find(d=>/สัญญาหาเสียง/.test((d.querySelector('summary')||{}).textContent||'')); const t=s&&s.querySelector('.ptable'); if(!t||t._ps) return; t._ps=1;
  const rank=r=>{ const bs=[...r.querySelectorAll('button')]; if(bs.some(b=>/เสนอร่าง/.test(b.textContent)&&!b.classList.contains('cant'))) return 0; if(bs.some(b=>/เสนอร่าง/.test(b.textContent))) return 1; if(bs.length) return 2; return 3; };
  [...t.children].map((r,i)=>[r,rank(r),i]).sort((a,b)=>a[1]-b[1]||a[2]-b[2]).forEach(([r])=>t.appendChild(r));
  t.querySelectorAll(':scope > .prow').forEach(r=>{ const bs=[...r.querySelectorAll(':scope button')]; const nav=bs.filter(b=>/ไปที่แท็บ/.test(b.textContent)); const act=bs.filter(b=>!nav.includes(b)); if(nav.length&&act.length){ const row=act[0].parentElement; nav.forEach(n=>{ n.classList.add('navbtn'); row.appendChild(n); }); } }); }

/* ---- 14) แท็บงบ: กล่องปีแรกของสมัย ย้ายไปอยู่ในหัวข้องบกระทรวง ---- */
function budFirstPlace(){ const f=$app.querySelector('.tabbody .fyfirst'); if(!f||f._pl) return; const s=[...$app.querySelectorAll('.tabbody details')].find(d=>/งบประมาณ \d+ ส่วนราชการ/.test((d.querySelector('summary')||{}).textContent||'')); if(!s) return; f._pl=1; s.open=true; s.querySelector('summary').after(f); }

/* ---- 17) การ์ดข้อมูล vs การ์ดที่กดได้ · ปุ่มอยู่ท้ายการ์ดหลังข้อมูลเสมอ ---- */
function actTidy(){ $app.querySelectorAll('.tabbody .mcard').forEach(c=>{ if(c._at) return; c._at=1; const A=[...c.querySelectorAll(':scope > .mbtn, :scope > .kbtn, :scope > button.btn, :scope > .mst')]; if(!A.length) return; c.classList.add('hasact'); A.forEach(a=>c.appendChild(a)); }); }

/* ---- 19) ทุกจุดที่เลขาฯ ไฮไลต์แนะนำ ใช้สีธีมเลขาฯ ---- */
function secTheme(){ $app.querySelectorAll('.sechint, .hsug, .advr, .advhead').forEach(p=>{ if(!p.matches('.tipln')&&/เลขาฯ|แนะนำ/.test(p.textContent)&&/เลขา|🧑‍💼|👩‍💼/.test(p.textContent)) p.classList.add('secnote'); }); }
/* b237 · ทิปทุกแบบใช้หน้าตาเดียวกัน: พื้นฟ้าอ่อน + ป้าย "💡 ทิป" · บรรทัดที่ขึ้นต้นด้วย 💡 และไม่ได้มาจากเลขาฯ กลายเป็นแถบทิปแบบเดียวกัน */
/* b247 · บรรทัดทิปในหัวข้อ: ไม่เป็นกล่องแทรกในเนื้อหาอีก เก็บข้อความไว้เป็นหมุด แล้ว tipFloat ยกขึ้นลอยเมื่อผู้เล่นเปิดหัวข้อนั้นครั้งแรก */
function tipLines(){ document.querySelectorAll('.sechint,.promnote').forEach(p=>{ if(p.dataset.tl||p.closest('.coach,.ssb,.sait')) return; const f=p.firstChild; if(!f||f.nodeType!==3||!/^\s*💡/.test(f.data)) return; p.dataset.tl='1'; if(/เลขา/.test(p.textContent.slice(0,40))) return; f.data=f.data.replace(/^\s*💡\s*(แนะนำ:\s*)?/,''); if(p.closest('.overlay')||!p.closest('#app .tabbody')){ return; } const m=document.createElement('i'); m.className='tipmk'; m.hidden=true; m.dataset.t=p.textContent.trim(); p.replaceWith(m); }); }
const tipRead=()=>{ try{ return JSON.parse(localStorage.getItem('pm_tipln')||'{}'); }catch(e){ return {}; } }, tipId=t=>'k'+hsh(String(t).replace(/[\d\s.,%–−+-]/g,''));
if(typeof document!=='undefined'&&document.addEventListener) document.addEventListener('toggle',()=>{ try{ tipFloat(); }catch(e){} },true); /* กางหัวข้อไม่ได้เปลี่ยนโครงหน้า จึงต้องฟังเอง */
/* ทิปทุกชนิดในหน้าปี: ลอยเหนือข้อมูลทีละอัน · กด เข้าใจแล้ว แล้วไม่กลับมาอีก · ไม่ซ้อนกับหน้าต่างอื่นหรือจุดที่เลขาฯ กำลังชี้ */
function tipFloat(){ if(typeof document==='undefined') return; let B=document.querySelector('.tipfl'); const tb=$app&&$app.querySelector('.tabbody'), busy=!tb||document.querySelector('.overlay')||[...tb.querySelectorAll('.sa-target')].some(e=>{ const r=e.getBoundingClientRect(); return r.height>0&&r.height<160&&r.top>100&&r.top<360; }); if(B&&(!B.firstElementChild||B._tb!==tb)){ B.remove(); B=null; }
  if(!tb) return; if(B){ if(B.classList.contains('noinfo')!==!!busy) { B.classList.toggle('noinfo',!!busy); tipPoint(); } return; } if(busy) return;
  let at=null; const seen=tipRead(), shown=e=>{ const d=e.closest('details'); return (!d||d.open)&&e.parentElement.getClientRects().length>0; }; let t=[...tb.querySelectorAll('.tip.ptip,.tip[data-tip],.newtip')].find(shown), k='';
  if(t) at=t.matches('.ptip')?null:t.nextElementSibling;
  if(!t){ const m=[...tb.querySelectorAll('.tipmk')].find(x=>!seen[tipId(x.dataset.t)]&&x.closest('details[open]')&&shown(x)); if(!m) return; k=tipId(m.dataset.t); at=m.closest('details').querySelector('summary'); t=document.createElement('div'); t.className='newtip'; t.innerHTML=`${esc(m.dataset.t)}<button type="button">เข้าใจแล้ว</button>`; t.querySelector('button').onclick=()=>{ const o=tipRead(); o[k]=1; try{ localStorage.setItem('pm_tipln',JSON.stringify(o)); }catch(e){} t.remove(); }; }
  B=document.createElement('div'); B.className='tipfl'; B.setAttribute('role','status'); B._tb=tb; t.classList.remove('fixedtip'); t.classList.remove('pinned'); const pg=t.matches('.ptip'); B.appendChild(t); t.hidden=false; document.body.appendChild(B); try{ coachFix(); }catch(e){} B._at=()=>pg?(yearTab==='sum'&&document.querySelector('#app .tabbody .ovsec > summary')||document.querySelector('#ytabs .tab.on')):at; tipPoint(); setTimeout(tipPoint,450); }
/* b257 · ทิปชี้ไปที่สิ่งที่พูดถึงเสมอ: หน้าสรุปชี้หัวข้อสถานการณ์ · ทิปของแท็บชี้ชื่อแท็บ · ทิปในหัวข้อชี้หัวข้อนั้น */
function tipPoint(){ const B=document.querySelector('.tipfl'), a=B&&B._at&&B._at(); document.querySelectorAll('.tippin').forEach(x=>{ if(x!==a) x.classList.remove('tippin'); }); if(!B||!a||!a.isConnected) return; const r=a.getBoundingClientRect(), h=B.offsetHeight, bw=B.offsetWidth; if(!r.height||!h) return;
  /* อยู่ในพิกัดของหน้า จึงเลื่อนไปพร้อมเรื่องที่ชี้ ลอยทับเนื้อหา ไม่ดันเนื้อหา · เลือกข้างครั้งเดียวตอนเปิด */ if(!B.dataset.pin) B.dataset.pin=r.bottom+h+110>innerHeight&&r.top-h>130?'down':'up'; a.classList.add('tippin'); const yt=a.closest('#ytabs'), stuck=!!yt&&getComputedStyle(yt).position==='sticky'&&Math.abs(yt.getBoundingClientRect().top-parseFloat(getComputedStyle(yt).top))<1.5; /* แถบแท็บค้างบนจอแล้ว ป้ายค้างตามโดยไม่สั่น */ B.style.position=stuck?'fixed':''; B.style.top=Math.round((B.dataset.pin==='down'?r.top-h-14:r.bottom+14)+(stuck?0:window.scrollY))+'px'; const x=Math.max(bw/2+8,Math.min(document.documentElement.clientWidth-bw/2-8,r.left+r.width/2)); B.style.left=x+'px'; B.style.setProperty('--ax',Math.max(18,Math.min(bw-18,r.left+Math.min(r.width/2,90)-x+bw/2))+'px'); }
if(typeof window!=='undefined'&&window.addEventListener){ let q=0; const go=()=>{ if(!q){ q=1; requestAnimationFrame(()=>{ q=0; tipPoint(); }); } }; window.addEventListener('scroll',go,{passive:true,capture:true}); /* รวมแถวแท็บที่เลื่อนแนวนอน */ window.addEventListener('resize',go); { const A=document.getElementById('app'); if(typeof ResizeObserver!=='undefined'&&A) new ResizeObserver(go).observe(A); } if(typeof MutationObserver!=='undefined'&&document.body) new MutationObserver(go).observe(document.body,{childList:true}); }

/* ---- 24) แท็บส่วนตัว: แยกพักสุดสัปดาห์ออกจากความเครียด · เรียง ความเครียด → พักสุดสัปดาห์ → เทศกาล → ลาพักร้อน ---- */
function meTidy(){ const tb=$app.querySelector('.tabbody'); if(!tb||tb._me) return; tb._me=1; const secs=()=>[...tb.querySelectorAll(':scope > details.sec')]; const by=re=>secs().find(d=>re.test((d.querySelector('summary')||{}).textContent||''));
  const st=by(/ความเครียดของนายกฯ/); if(!st) return; const box=st.querySelector('.strbox'); const lab=box&&[...box.querySelectorAll(':scope > .dlabel')].find(x=>/พักสุดสัปดาห์/.test(x.textContent));
  let wk=null; if(lab){ const parts=[lab]; let x=lab.nextElementSibling; while(x){ parts.push(x); x=x.nextElementSibling; } wk=document.createElement('details'); wk.className='sec'; wk.open=true; const m=lab.textContent.match(/^\s*(\S+)\s*พักสุดสัปดาห์ในไทย\s*\((.*)\)\s*$/); wk.innerHTML=`<summary><h3>🏡 พักสุดสัปดาห์ในไทย</h3></summary>`; const w=document.createElement('div'); w.className='wkbox'; if(m){ lab.textContent='ปีละครั้ง · '+m[2].replace(/^ปีละครั้ง\s*·\s*/,''); lab.className='sechint'; } parts.forEach(p=>w.appendChild(p)); wk.appendChild(w); st.after(wk); }
  let at=wk||st; [by(/เทศกาลดัง/),by(/ลาพักร้อน/)].forEach(d=>{ if(d){ at.after(d); at=d; } });
  const tg=[...tb.querySelectorAll(':scope > .tabdiv')].find(x=>/สุขภาพ/.test(x.textContent)); if(tg) tg.textContent='🌿 สุขภาพ พักผ่อน และเวลาส่วนตัว';
  const nav=tb.querySelector('.tabnav'); if(nav){ const b=[...nav.querySelectorAll('button')].find(x=>/สุขภาพ/.test(x.textContent)); if(b){ const n=[...(function*(){ let x=tg&&tg.nextElementSibling; while(x&&!x.classList.contains('tabdiv')){ if(x.tagName==='DETAILS') yield x; x=x.nextElementSibling; } })()].length; b.textContent='🌿 สุขภาพ พักผ่อน และเวลาส่วนตัว'; } }
  const sb=tb.querySelector('.secbar span'); if(sb) sb.textContent=`${secs().length} หัวข้อ · แตะหัวข้อเพื่อขยายหรือย่อ`; }

/* ===================== ชุด 92: กล่องที่สีพื้นต่างจากพื้นหลังต้องมีเส้นขอบเสมอ (กันอาการ "ลอย") ===================== */
function _rgb(s){ const m=s&&s.match(/rgba?\(([^)]+)\)/); if(!m) return null; const p=m[1].split(',').map(Number); return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}; }
function _effBg(e){ let x=e; while(x&&x.nodeType===1&&x!==document.documentElement){ const c=_rgb(getComputedStyle(x).backgroundColor); if(c&&c.a>0.5) return c; x=x.parentElement; } return {r:255,g:250,b:240,a:1}; }
function autoBorder(root){ if(typeof document==='undefined'||!root) return; root.querySelectorAll('div,span,li,p,section,details,summary,ul,a,i,b,small').forEach(e=>{ if(e._ab) return; e._ab=1; if(e.closest('button,.tag,.pbtrack,.strbar,.g2bar,.icbar,svg,[data-noab]')||e.matches(AB_SKIP)) return; const c=getComputedStyle(e); if(c.display==='none'||c.display==='inline'||c.position==='fixed'||c.backgroundImage!=='none') return; const bg=_rgb(c.backgroundColor); if(!bg||bg.a<0.5) return; const r=e.getBoundingClientRect(); if(r.width<40||r.height<22) return;
  const nB=['Top','Right','Bottom','Left'].filter(s=>parseFloat(c['border'+s+'Width'])>0&&c['border'+s+'Style']!=='none'&&(_rgb(c['border'+s+'Color'])||{a:0}).a>0.2).length; if(nB>=2) return;
  const pb=_effBg(e.parentElement); if(Math.abs(bg.r-pb.r)+Math.abs(bg.g-pb.g)+Math.abs(bg.b-pb.b)<=18) return;
  const k=.82, col=`rgb(${Math.round(bg.r*k)},${Math.round(bg.g*k)},${Math.round(bg.b*k)})`; if(nB===1){ ['Top','Right','Bottom','Left'].forEach(s=>{ if(!(parseFloat(c['border'+s+'Width'])>0&&c['border'+s+'Style']!=='none')) e.style['border'+s]=`1px solid ${col}`; }); } else e.style.border=`1px solid ${col}`; }); }
/* ===================== ชุด 93 ===================== */
/* ปุ่มรอง (พาไปแท็บอื่น) อยู่เหนือปุ่มหลักที่เป็นแถบใหญ่ · จัดเป็นแถวเล็กชิดขวา */
function navAbove(){ $app.querySelectorAll('.tabbody button').forEach(b=>{ if(b._na||!/^\s*ไปที่แท็บ/.test(b.textContent)) return; b._na=1; const box=b.closest('.prow,.mcard,.al,.fybox,.relcard,.refcard'); if(!box) return; const prim=[...box.querySelectorAll('button')].find(x=>x!==b&&!/^\s*ไปที่แท็บ/.test(x.textContent)&&(x.classList.contains('mbtn')||x.classList.contains('btn'))&&x.offsetWidth>box.clientWidth*.6); if(!prim) return; b.classList.add('navbtn','navsm'); let row=prim.previousElementSibling; if(!row||!row.classList.contains('navrow')){ row=document.createElement('div'); row.className='navrow'; prim.before(row); } row.appendChild(b); }); }
/* แท็บงบ: ปุ่ม "จัดงบทุกกระทรวง" เป็นปุ่มหลักเต็มแถบ วางท้ายข้อมูลของหัวข้อ */
function budAct(){ const r=$app.querySelector('.tabbody .sumactrow'); if(!r||r._ba) return; r._ba=1; const d=r.closest('details'); if(!d) return; const sum=d.querySelector('.budmini'); const b=r.querySelector('.sumact'); if(b){ b.className='btn mbtn sumact2'; b.textContent='📋 จัดงบทุกกระทรวง →'; } (sum||d.lastElementChild).after(r); }
function greyFix(ev){ (ev&&ev.c||[]).forEach(c=>{ if(c._gf||c.k!=='grey'||!c.fx||!(c.fx.cash>0)) return; c._gf=1; const t=(c.t||'')+' '+(c.h||'');
  if(GREY_TREASURY.test(t)){ c.k='tech'; if(/สัมปทาน/.test(t)){ const f={...c.fx}; delete f.cor; c.fx=f; } }
  else { const f={...c.fx}; c.kickX=Math.round(f.cash*.5*10)/10; delete f.cash; c.fx=f; } }); }
function rpEvent(R){ return {id:'rp_'+R.id,rpOf:R.id,cat:'โครงการพัฒนาชาติระยะยาว',yr:'ยังเป็นแค่แนวคิด · ไม่มีแผนแม่บท',title:`${R.i} ${R.n}: ศึกษาต่อ หรือยกเลิก?`,
  d:`${R.d} สื่อถามว่ารัฐบาลนี้จะเอาอย่างไร`,
  c:[{t:'ตั้งงบศึกษาความเป็นไปได้ อีก 2 ปีผลออกแล้วค่อยตัดสินว่าจะสร้างไหม',k:'tech',pc:2,fx:{cash:-1},rpStudy:1,h:`ตั้งงบศึกษา${R.n}`,r:'นักวิชาการเห็นด้วย อีก 2 ปีจะได้ผลศึกษามาตัดสินใจ'},
     {t:'ชะลอไว้ก่อน ยังไม่ใช้งบ',k:'nation',pc:0,fx:{},h:`รัฐบาลชะลอ${R.n}`,r:'ไม่เสียอะไร แต่เรื่องยังค้างอยู่ในกระแส'},
     {t:'ประกาศยกเลิกแนวคิดนี้ให้ชัด จะได้ไม่มีการเก็งกำไรที่ดิน',k:'law',pc:1,fx:{img:1},grp:{[R.grp]:4},rpCancel:1,h:`รัฐบาลยกเลิก${R.n}`,r:'ราคาที่ดินที่ถูกปั่นไว้ร่วงลง คนที่หวังโครงการผิดหวัง'}]}; }
function rpResult(R){ return {id:'rpr_'+R.id,rpOf:R.id,follow:true,cat:'โครงการพัฒนาชาติระยะยาว',yr:`ผลศึกษาที่สั่งไว้ปีที่ ${(G.rproj[R.id]||{}).y}`,title:`${R.i} ผลศึกษา${R.n}ออกแล้ว`,
  d:`ทีมศึกษาสรุปว่าโครงการทำได้จริง ถ้าเดินหน้าจะใช้งบก้อนใหญ่ แต่ได้เศรษฐกิจและฐานเสียงในพื้นที่ที่ผ่าน`,
  c:[{t:'อนุมัติเดินหน้า บรรจุในแผนลงทุนระยะยาว',k:'tech',pc:6,fx:{cash:-6,eco:3},reg:R.reg,h:`อนุมัติ${R.n}`,r:'นักลงทุนตอบรับ คนในพื้นที่รอใช้'},
     {t:'เก็บผลศึกษาเข้าลิ้นชัก ยังไม่ถึงเวลา',k:'nation',pc:0,fx:{img:-1},h:`ผลศึกษา${R.n}ถูกเก็บเข้าลิ้นชัก`,r:'ประหยัดงบ แต่ถูกวิจารณ์ว่าเสียงบศึกษาเปล่า'}]}; }
/* ---- เลขาฯ พาทำ: เรื่องสัญญาหาเสียงค้าง → เลขาฯ แทรกร่างเข้าแฟ้มวาระให้เลย แล้วแจ้ง (ทุนจ่ายตอนตัดสินในวาระ) ---- */
function promBillable(){ const Q=(G.turnEvents||[]).map(e=>e.billOf).filter(Boolean); return (G.promises||[]).filter(p=>{ const P=PRD[p.id]; return P&&!p.done&&!P.nobtn&&!Q.includes(p.id)&&!(G.promBill&&G.promBill[p.id]===G.year)&&!(G.promTry&&G.promTry[p.id]===G.year); }); }

/* b96: ตัวเลขหลายรายการเป็นแถบ (ผลเลือกตั้ง: ที่นั่งแต่ละพรรค · ส.ส.เขตรายภาค) */
function barify(root){ if(typeof document==='undefined'||!root) return;
  root.querySelectorAll('.dlabel').forEach(l=>{ const d=l.nextElementSibling; if(!d||!d.classList.contains('deltas')||d._bz) return; const L=[...d.querySelectorAll('.d')].map(x=>{ const m=x.textContent.match(/^(.*?)\s*(\d+)\/(\d+)\s*$/); return m&&{n:m[1],a:+m[2],b:+m[3]}; }); if(L.length<4||L.some(x=>!x)) return; d._bz=1;
    const w=document.createElement('div'); w.className='pollbars rgbars'; w.innerHTML=L.map(x=>`<div class="pbrow"><span>${esc(x.n)}</span><div class="pbtrack"><i style="width:${Math.round(x.a/x.b*100)}%"></i></div><b>${x.a}<small>/${x.b}</small></b></div>`).join(''); d.replaceWith(w); });
  /* ชุด 98: ไม่แสดงแถบใต้ชื่อพรรคในตารางผลเลือกตั้ง */ }
function rulesGroup(){ const ul=document.querySelector('ul.rules'); if(!ul||ul._rg) return; const L=[...ul.querySelectorAll(':scope > li')].filter(li=>li.querySelector('details.rule')); if(L.length<10) return; ul._rg=1;
  const tail=[...ul.querySelectorAll(':scope > li')].filter(li=>!L.includes(li)); const used=new Set(); const frag=[];
  RULECAT.forEach(([n,re],i)=>{ const G2=L.filter(li=>!used.has(li)&&re.test(li.querySelector('summary').textContent.trim())); if(!G2.length) return; G2.forEach(li=>used.add(li)); frag.push([n,G2,i]); });
  const rest=L.filter(li=>!used.has(li)); if(rest.length) frag.push(['📚 อื่นๆ',rest,9]);
  ul.innerHTML=''; frag.forEach(([n,G2,i])=>{ const h=document.createElement('li'); h.className='rcat'; h.id='rcat'+i; h.innerHTML=`<div class="catdiv">${n} · ${G2.length}</div>`; ul.appendChild(h); G2.forEach(li=>ul.appendChild(li)); }); tail.forEach(li=>ul.appendChild(li));
  const nav=document.createElement('div'); nav.className='catnav catrow rulenav'; nav.innerHTML='<small>ไปที่หมวด</small>'+frag.map(([n,G2,i])=>`<button type="button" data-rc="rcat${i}">${n}</button>`).join(''); ul.before(nav);
  nav.querySelectorAll('[data-rc]').forEach(b=>b.onclick=()=>{ const t=document.getElementById(b.dataset.rc); if(t) t.scrollIntoView({behavior:'smooth',block:'start'}); }); try{ hsInit(nav); }catch(e){} }
function rpReady(){ return G.s.cash>=RPREADY.cash&&G.s.eco>=RPREADY.eco; }
function rpPlanEv(R){ return {id:'rpb_'+R.id,rpOf:R.id,follow:true,cat:'โครงการพัฒนาชาติระยะยาว',yr:`อยู่ในแผนแม่บทตั้งแต่ปีที่ ${(G.rproj[R.id]||{}).y} · ปีนี้คลังและเศรษฐกิจพร้อม`,title:`${R.i} ถึงเวลาอนุมัติก่อสร้าง${R.n}หรือยัง?`,
  d:`โครงการผ่านการศึกษาและบรรจุในแผนแม่บทแล้ว ปีนี้เงินคลัง ${Math.round(G.s.cash)} และเศรษฐกิจ ${Math.round(G.s.eco)} ถึงเกณฑ์ที่สำนักงบประมาณบอกว่าลงทุนได้ ถ้าอนุมัติจะใช้เวลาสร้าง 3 ปี`,
  c:[{t:`อนุมัติก่อสร้าง (สร้าง 3 ปี เสร็จปีที่ ${G.year+3})`,k:'tech',pc:R.cost.pc,legis:true,fx:{cash:-R.cost.cash},rpBuild:1,h:`อนุมัติก่อสร้าง${R.n}`,r:'ผู้รับเหมาเริ่มลงพื้นที่ คนในพื้นที่ตื่นตัว'},
     {t:'ยังไม่อนุมัติ รอปีหน้า',k:'nation',pc:0,fx:{},rpWait:1,h:`${R.n} ยังรออยู่ในแผนแม่บท`,r:'ไม่เสียงบ แต่ท้องถิ่นเริ่มทวงถาม'}]}; }
function rpDoneEv(R){ return {id:'rpd_'+R.id,rpOf:R.id,follow:true,raw:true,cat:'โครงการพัฒนาชาติระยะยาว',yr:`อนุมัติสร้างปีที่ ${(G.rproj[R.id]||{}).y}`,title:`${R.i} ${R.n} สร้างเสร็จ พร้อมเปิดใช้`,
  d:'ผู้รับเหมาส่งมอบงานครบ ท้องถิ่นเตรียมพิธีเปิด ประชาชนรอใช้',
  c:[{t:'เป็นประธานพิธีเปิดเอง',k:'tech',pc:0,fx:{...R.fx},reg:R.reg,rpOpen:1,h:`🎉 เปิดใช้${R.n}`,r:`ผลถาวร และได้ ${Object.entries(R.yb).map(([k,v])=>STATS[k].i+'+'+v).join(' ')} ทุกปี`},
     {t:'ให้รัฐมนตรีคมนาคมเปิดแทน',k:'nation',pc:0,fx:{...R.fx,pop:0},reg:R.reg,rpOpen:1,h:`🎉 ${R.n} เปิดใช้งาน`,r:'ผลต่อประเทศเท่าเดิม แต่ภาพนายกฯ ไม่ได้อยู่ในข่าว'}]}; }
function rpStatus(R){ const st=(G.rproj||{})[R.id]; if(!st) return ['💭','ยังเป็นแค่ข่าว','รอสภาหยิบเข้าวาระ'];
  return {study:['🔬','กำลังศึกษา',`ผลศึกษาออกปีที่ ${st.due}`],hold:['⏸️','ชะลอไว้','อาจถูกหยิบกลับเข้าวาระอีก'],cancel:['🚫','ยกเลิกแล้ว',''],shelf:['🗄️','เก็บเข้าลิ้นชัก',''],
   plan:['📘','อยู่ในแผนแม่บท',rpReady()?'ปีหน้าเข้าวาระอนุมัติก่อสร้าง':`รอคลัง ≥${RPREADY.cash} และเศรษฐกิจ ≥${RPREADY.eco} (ตอนนี้ ${Math.round(G.s.cash)} / ${Math.round(G.s.eco)})`],
   build:['🏗️','กำลังก่อสร้าง',`เสร็จปีที่ ${st.due}`],open:['✅','เปิดใช้แล้ว',`ได้ ${Object.entries(R.yb).map(([k,v])=>STATS[k].i+'+'+v).join(' ')} ทุกปี`]}[st.s]||['💭','',''];
}
function pillsOf(str,cls){ return splitTop(String(str||'').replace(/\s*·\s*/g,' · ')).map(x=>`<span class="cpill ${cls||''}">${x}</span>`).join(''); }
function fxTxt(o,dec){ return Object.entries(o||{}).filter(([k,v])=>v&&STATS[k]).map(([k,v])=>`${STATS[k].i}${v>0?'+':''}${dec?v:Math.round(v)}`).join(' '); }

/* ---- เมกะโปรเจกต์: สุ่มเข้าวาระสภาด้วย (นอกจากกดประกาศเองตอนความนิยมต่ำ) ---- */
function megaBillEvent(M){ const pc=Math.round(M.pc*seatMult()); return {id:'mgbill_'+M.id,megaOf:M.id,cat:'สภา · เมกะโปรเจกต์',yr:`ข้อเสนอจาก${MEGA_MIN[M.id]||'กระทรวงเจ้าของเรื่อง'} · โครงการใน${RGN(M.r)}`,title:`${M.i} สภาเสนอ: เดินหน้า${M.n}?`,
  d:`${M.d} · ${M.side} ถ้าอนุมัติจะได้ฐานเสียงภาคที่ได้โครงการ และผลรายปี ${fxTxt(M.yb,1)} (ถ้าอนุมัติ จะใช้โควตาเมกะโปรเจกต์ของสมัยนี้ ซึ่งมีสมัยละ 1 โครงการ)`,
  c:[{t:`อนุมัติเดินหน้า (🎖️${pc} · 💸${M.cash} · หนี้ +${M.debt}%)`,k:'tech',pc:0,fx:{},megaGo:1,h:`อนุมัติ${M.n}`,r:'สภาเห็นชอบ ผู้รับเหมาเตรียมเข้าพื้นที่'},
     {t:'ยังไม่อนุมัติ ชะลอโครงการนี้ไว้ก่อน (ยังไม่ใช้โควตาเมกะโปรเจกต์ของสมัยนี้)',k:'nation',pc:0,fx:{},h:`รัฐบาลชะลอ${M.n}`,r:`ยังไม่เสียเงินหรือทุน · โควตาเมกะโปรเจกต์ของสมัยที่ ${Math.ceil(G.year/4)} (สมัยละ 1 โครงการ) ยังว่าง เลือกโครงการใดก็ได้ รวมทั้งโครงการนี้ จากแท็บลงทุนก่อนจบสมัย · ถ้าไม่ใช้ โควตาหมดเมื่อจบสมัย ไม่ทบไปสมัยหน้า`}]}; } /* จำนวนวาระต่อปีอยู่ที่ AGMIN/AGCAP/BASECAP ใน data.js */
function agKeep(e){ return !!(e&&(e.houseX||e._deferred||e.campaign||e.coup||e.urgent||e.mission||e.project||e.gcr||e.secdeath||e.opening||e.upr||e.planA||e.nmOf||e.chain||e.follow||e.legacy||(typeof isElecEv==='function'&&isElecEv(e))||/^(carry_|sclate_|nc|align|leg_|nmbill_|reb|house_pick|camp_out|bill|prom|px|snap)/.test(e.id||''))); }


function buildTurn(){
  G.minLog=[];
  if(G.yearSnap) G.lastYearDelta=Object.fromEntries(Object.keys(G.s).map(k=>[k,Math.round(G.s[k]-G.yearSnap[k])])); G.yearSnap={...G.s};
  const core = [], opt = [];
  const s=G.s;
  if(G.year===1){ core.push(campaignEvent(true)); core.push(electionEvent(false,true)); core.push(alignEvent(true)); legacyEvents().forEach(e=>core.push(e)); }
  if(!G.oppElec&&!G.oppMode) G.promises.forEach(p=>{ if(!p.done && !p.warned && !(G.promBillOk||{})[p.id] && G.year-p.made>=2){ /* b213: ช่วงฝ่ายค้านไม่มีอำนาจรัฐ ไม่นับว่าค้างสัญญา */ p.warned=true; G.log.push({year:G.year, ev:'สัญญาหาเสียงปี '+p.made, ch:'ยังไม่ทำตามสัญญา: '+PRD[p.id].n, k:'broken', ok:false, harm:[{key:'broken',amt:1,w:2}]}); } });
  const due = G.queue.filter(q=>q.due<=G.year);
  G.queue = G.queue.filter(q=>q.due>G.year);
  due.forEach(q=>{ if(!G.used.has(q.id)){ const e = FOLLOW[q.id] || MAIN.find(m=>m.id===q.id); if(e) core.push({...e,id:q.id}); }});
  const coupRisk = (s.mil<28 || (s.stab<25 && s.mil<50) || (G.pty.mil.h>85 && s.mil<45)) ? 0.75 : (G.milRoy>=70 ? 0.4 : 0);
  const cr = Math.min(.9, coupRisk + (G.coupHeat||0)) * (1 - Math.max(0,((G.milGov??40)-50)/100));
  if(G.year>1 && !G.milReform && Math.random() < cr*(1-0.6*G.antiCoup)*(G.loyal>=G.year?0.5:1)) core.unshift(coupEvent());
  statTurn(core);
  if(G.year>1 && G.sen.type!=='none' && Math.random()<.22) core.push(senateEvent());
  if(G.year>1 && Math.random()<.2) core.push(summitEvent());
  if(G.year>1 && !G.rtourEv && Math.random()<.1){ G.rtourEv=G.year; core.push(royalTourEvent()); }
  if(G.year>=2 && (G.rcerN||0)<2 && Math.random()<.12){ G.rcerN=(G.rcerN||0)+1; core.push(royalCeremonyEvent()); }
  if(G.year>1 && Math.random()<.18){ const e=coopEvent(); if(e) core.push(e); }
  if(G.year>1 && Math.random()<.3){ const e=taxEvent(); if(e) core.push(e); }
  if(!(G.trips||[]).some(x=>x.y===G.year)){ let nAdd=0; core.forEach(e=>{ if(nAdd<1 && Math.random()<.5){ const n0=(e.c||[]).length; addTripChoice(e); if((e.c||[]).length>n0) nAdd++; } }); }
  if(G.year>1 && G.year<TOTAL_YEARS-1 && Math.random()<.25){ const e=infraEvent(); if(e) core.push(e); }
  if(G.year>1 && Math.random()<.3){ const e=emergencyEvent(); if(e) core.splice(Math.min(1,core.length),0,e); }
  if(G.year>1 && Math.random()<0.35) core.push(reshuffleEvent());
  if(G.scandalQ.length){ const e=scandalEvent(G.scandalQ.shift()); if(e) core.push(e); G.scandalQ=G.scandalQ.slice(0,2); }
  if(G.year>1){ const lowF=FACS.find(f=>G.fac[f.id]<30 && G.facShare[f.id]>.1); if(lowF && Math.random()<0.6) core.push(rebelEvent(lowF.id)); }
  if(G.ioLeak){ G.ioLeak=false; core.push(ioLeakEvent()); }
  if(G.year>1 && Math.random()<0.25){ const e=ethicsEvent(); if(e) core.push(e); }
  if(G.strikes>=2 && G.courtAt<G.strikes){ G.courtAt=G.strikes; core.push(courtOustEvent()); }
  if(G.year===15 && !G.heir) core.push(heirEvent());
  if(G.year>1 && Math.random()<0.3){ const e=khDispEvent(); if(e) core.push(e); }
  if(G.year>1 && !G.milReform && G.rel.kh<25 && Math.random()<0.35) core.push(khClashEvent());
  if(G.year>1 && Math.random()<Math.min(.6,.2+.1*RIVALS.filter(r=>G.rival[r.id]>thaiComp()).length)){ const e=rivalEvent(); if(e) core.push(e); }
  protestTurn(core);
  advTurn(core);
  if(G.year>1 && Math.random()<.5){ const fe=facDemandEvent(); if(fe) core.push(fe); }
  if(G.ideoRev===G.year){ core.unshift(ideoRevoltEvent()); G.ideoRev=0; }
  if(G.year>1 && Math.random()<(GENDERS[G.gender||'m'].atk)) core.push(genderEvent());
  if(G.year>1 && G.milRoy>=55 && Math.random()<0.5) core.push(milRoyEvent());
  { const e=typeof bargeEvent==='function'?bargeEvent():null; if(e) core.push(e); }
  if(G.year>1){
    const angry = G.coalition.find(id=>G.pty[id].h>=80);
    if(angry) core.push(leaveEvent(angry));
    const margin = coalSeats()-250, mat = ncMaterial();
    const _op=OPP.filter(id=>!G.coalition.includes(id)), _ow=_op.reduce((a,id)=>a+Math.max(1,(G.seats&&G.seats[id])||1),0); const oppH = _op.reduce((a,id)=>a+G.pty[id].h*Math.max(1,(G.seats&&G.seats[id])||1),0)/Math.max(1,_ow);
    if(false && mat.length>=2 && (margin<40 || oppH>60)) core.push(noconfEvent());
    else if(G.year%4!==0 && Math.random()<0.7){
      const pool = OPP.filter(id=>!G.coalition.includes(id) && attackable(id,3).length); let tot=0; pool.forEach(id=>tot+=G.pty[id].h*G.seats[id]);
      let r=Math.random()*tot; const pid = pool.find(id=>(r-=G.pty[id].h*G.seats[id])<=0) || pool[0];
      if(pid){ const e=attackEvent(pid); if(e) core.push(e); }
    }
  }
  if(G.year>1){
    const hot = GROUPS.filter(g=>G.grp[g.id]>=60);
    if(hot.length && Math.random()<0.6){ let tot=hot.reduce((a,g)=>a+G.grp[g.id],0), r=Math.random()*tot; const g=hot.find(g=>(r-=G.grp[g.id])<=0)||hot[0]; core.push(GRPEV[g.id]()); }
  }
  G.missions.forEach(m=>core.push(stageEvent(m)));
  G.projects.forEach(p=>{ if(!p.midDone && G.year>=p.start+1) core.push(projEvent(p)); });
  const gigNow = G.year>1 && Math.random()<rivalFx().gig;
  if(G.year>1 && Math.random()<0.35) core.push(royalEvent());
  if(G.year>1 && Math.random()<0.22) core.push(worldEvent());
  const nextMain = ()=>{ let guard=G.deck.length; while(G.deck.length && guard-->0){ const c=G.deck.shift(); if(G.used.has(c.id)) continue; const why=policyWhy(c.id); if(why===false){ G.deck.push(c); continue; } return why?{...c,yr:why+' · '+c.yr}:c; } };
  const m1=nextMain(); if(m1) core.push(m1);
  if(Math.random()<0.5){ const m2=nextMain(); if(m2) opt.push(m2); }
  if(Math.random()<0.45 && G.shock.length) opt.push(G.shock.shift());
  if(G.year>1 && Math.random()<0.35){ const t=treatyEvent(); if(t) opt.push(t); }
  if(G.year>1 && Math.random()<0.35){ const h=heritageEvent(); if(h) opt.push(h); }
  if(Math.random()<0.6) core.push(liveEvent());
  if(Math.random()<0.3) opt.push(liveEvent());
  if(gigNow) core.splice(Math.min(core.length,3),0,gigEvent());
  if(G.year>1 && Math.random()<0.3) opt.push(secEvent());
  if(G.year>1 && Math.random()<0.2) opt.push(fakeNewsEvent());
  let evs = core.slice(0,8);
  opt.forEach(e=>{ if(evs.length<8) evs.push(e); });
  if(G.year%4===0 && G.year<TOTAL_YEARS && typeof document==='undefined'){ evs.push(campaignEvent()); evs.push(electionEvent()); }
  G.turnEvents = evs;
}

function successChance(p){
  if(typeof p==='number') return p;
  return Math.max(.1, Math.min(.9, G.s[p]/100));
}

function choose(ev, ch){
  if(ch&&ch.refGo&&ev&&ev.refOf) return refChoose(ev,ch);
  const before = {...G.s}, pcBefore = G.pc, relB = G.rel?{...G.rel}:null;
  let voteNote = null; const legAsk=!!((ch.legis||ch.senOnly)&&!ev.system); /* b212 · Batch01-T3: สถานะกฎหมายเก็บใน res.leg (pass/fail/senveto/pending) ไม่อ่านจากพาดหัว */
  if(ch.legis && !ev.system){
    const kind=(ev.cat||'').includes('รัฐธรรมนูญ')||ch.charter?'charter':undefined, hc=houseChance(), sf=senFactor(kind);
    const houseFail=Math.random()>hc, senFail=!houseFail && Math.random()>sf;
    if(houseFail||senFail){
      const e=effSeats();
      voteNote = {orig:ch.t, sen:senFail};
      const cost0 = costOf(ch);
      ch = {k:ch.k, t:ch.t, pc:cost0, fx:{stab:-3,pop:-1}, h:senFail?'วุฒิสภายับยั้งร่าง!':'สภาตีตกร่าง!', r:senFail?`ร่างผ่านสภาผู้แทนฯ แล้ว แต่${SENT[G.sen.type].n}ยับยั้งไว้ (สนับสนุนรัฐบาลแค่ ${Math.round(senS()*100)}%) ต้องรอปีหน้าหรือเจรจากับ ส.ว. ก่อน`:`สภาลงมติคว่ำร่าง ${G.coalition.some(id=>G.pty[id].h>65)?'พรรคร่วมบางส่วนแตกแถวโหวตสวน ':''}นโยบายนี้จึงไม่เกิดขึ้น ทุนการเมืองที่ใช้ไปสูญเปล่า`};
    }
  }
  // จ่ายทุนการเมือง
  const cost = voteNote ? ch.pc : costOf(ch); let over = 0;
  if(G.pc >= cost) G.pc -= cost;
  else { over = cost - G.pc; G.pc = 0; G.overreachTotal += over;
    G.s.stab = clamp(G.s.stab - Math.ceil(over/2)); G.s.pop = clamp(G.s.pop - Math.ceil(over/3)); }
  const hBefore = {...G.s};
  let ok = true;
  if(ch.p!==undefined) ok = Math.random() < successChance(ch.p);
  if(ch.trip){ const TC=TRIPC.find(x=>x.id===ch.trip.c); ok=Math.random()<tripChance(TC,false); G.s.cash=clamp(G.s.cash-tripCost(TC).cash); if(!ch.trip.rev){ (G.trips=G.trips||[]).push({y:G.year,c:ch.trip.c,g:ch.trip.g,ok,ev:1}); promiseTrigger('trip'); } }
  const fx = ok ? ch.fx : ch.ff;
  let end = null;
  for(const k in fx){ if(k==='END'){ end=fx[k]; continue; } G.s[k]=clamp(G.s[k]+fx[k]); }
  const amod = ALIGNMOD[ev.id] && ALIGNMOD[ev.id][G.align]; if(amod && ok) for(const k in amod) G.s[k]=clamp(G.s[k]+amod[k]);
  if(ok){ const mr = ch.mr!==undefined ? ch.mr : (MILROY_TAG[ch.k]||0); G.milRoy=Math.max(0,Math.min(100,G.milRoy+mr)); }
  if(ok && ch.set) Object.assign(G, ch.set);
  if(ok && ch.al && ch.al[G.align]) for(const k in ch.al[G.align]) G.s[k]=clamp(G.s[k]+ch.al[G.align][k]);
  if(ok && ch.legHsr) legacyHsr();
  if(ok && ch.facSeat){ const fp=POSTS.find(P=>P.id===ch.facSeat.post), old=G.cab[ch.facSeat.post]; G.cab[ch.facSeat.post]=ch.facSeat.cand; G.taxNote=(G.taxNote?G.taxNote+' · ':'')+`${fp.n}: ${old?old.name+' ออก · ':''}${ch.facSeat.cand.name} (★${ch.facSeat.cand.sk}) เข้ารับตำแหน่งแล้ว`; }
  if(ok && ch.coop){ const Rc=REGCOOP.find(r=>r.id===ch.coop); if(Rc && G.pc>=Rc.cost.pc){ const fl=G.flash; startCoop(ch.coop); G.flash=fl; } }
  if(ok && ch.sen && G.sen) G.sen.mood=Math.max(-40,Math.min(40,G.sen.mood+ch.sen));
  if(ok && ch.tax){ const tm=applyTaxSet(...ch.tax); if(tm) G.taxNote=tm; }
  if(ok && ev.id==='marriage' && ev.c.indexOf(ch)===0) G.ssm=true;
  if(ok && ch.rj) bumpRegion(ch.rj);
  if(ok && ch.rel) relAdd(ch.rel);
  if(ok && ch.rival && ev.rv) G.rival[ev.rv]=Math.max(30,G.rival[ev.rv]-ch.rival);
  if(ok && /^khd_/.test(ev.id)){ const cb=CULTBONUS[G.cult]&&CULTBONUS[G.cult][ch.k]; if(cb) for(const k in cb) G.s[k]=clamp(G.s[k]+cb[k]); }
  if(ok) facReact(ch.k);
  if(ok && ch.facSwap) setMinister(ch.facSwap.post, ch.facSwap.cand);
  if(ok && ch.ioLeak) G.ioLeak=true;
  if(ok && ch.infra){ G.infraPend=ch.infra; G._infraRegPaid=ch.infra.join(':'); } /* b212 · Batch01-T8: ฐานเสียงภาคที่ได้โครงการให้ตอนอนุมัติในวาระ (เห็นในตัวเลือก) buildInfra จึงไม่บวกซ้ำ */
  if(ok && ch.budSet) G.bud[ch.budSet[0]]=ch.budSet[1];
  if(ok && ch.minQuit){ const nc=cabCands(ch.minQuit).close; setMinister(ch.minQuit,nc); }
  if(ok && ch.coalH) G.coalition.forEach(id=>G.pty[id].h=clamp(G.pty[id].h+ch.coalH));
  if(ok && ch.debtAdd) G.debt+=ch.debtAdd;
  if(ok && ch.budShift){ const [a,b]=ch.budShift; G.bud[a]=Math.max(-1,(G.bud[a]||0)-1); G.bud[b]=Math.min(2,(G.bud[b]||0)+1); }
  if(ok && ch.fac) for(const f in ch.fac) G.fac[f]=Math.max(0,Math.min(100,G.fac[f]+ch.fac[f]));
  if(ok && ch.bur) G.bureau=Math.max(0,Math.min(100,G.bureau+ch.bur));
  if(ok && ch.loyal) G.loyal=G.year+ch.loyal;
  if(ok && ch.media) G.media=ch.media;
  if(ok && ch.press) G.press=Math.max(0,Math.min(100,G.press+ch.press));
  if(!ok && ch.strikeF){ G.strikes+=ch.strikeF; if(ch.unjust) G.unjust=(G.unjust||0)+ch.unjust; ach('เรื่องจริยธรรมของนายกฯ ถูกตั้งคำถาม', false); }
  if(ok && ch.strike){ G.strikes+=ch.strike; }
  if(ok && ch.trustG) G.trust=clamp(G.trust+ch.trustG);
  if(ok && ch.setIdeo) G.ideo=ch.setIdeo;
  const ideoNote = ev.campaign ? '' : ideoApply(ch);
  if(!ok && ch.trustF) G.trust=clamp(G.trust+ch.trustF);
  if(ok && ch.sack){ setMinister(ch.sack, mkCand('pro')); }
  if(ok && ch.swap){ const fr=G.cab[ch.swap].from; G.cab[ch.swap]=mkCand(fr); }
  if(ok && ch.defect) defect(ch.defect);
  if(ok && ch.heir){ G.heir=ch.heir; ach(`ประกาศทายาททางการเมือง: ${ch.heir}`); }
  if(ok && ch.achT) ach(ch.achT);
  let provIdx;
  if(ok && ch.prov){ G.provs.push({...ch.prov, name:ch.prov.n, year:G.year}); provIdx=G.provs.length-1; G.provDemand++; G.provQ.push({type:'budget',i:provIdx,due:G.year+1}); ach(`ตั้งจังหวัดที่ ${77+G.provs.length}: จังหวัด${ch.prov.n} แยกจาก${ch.prov.from}`); G.provs[provIdx].achI=G.ach.length-1; }
  if(ch.debtX) G.debt=Math.max(20,G.debt+ch.debtX);
  if(ok && ch.provDelay) G.provQ.push({type:'again',c:ch.provDelay,due:G.year+(ch.provWait||2)});
  if(ch.align){ G.align=ch.align; ach(`ประกาศจุดยืนต่างประเทศ: ${ALIGN[ch.align].n}`); }
  if(ok && ch.cap){ G.capital=ch.cap; ach(`ย้ายเมืองหลวง: ${ch.t}`); }
  if(ev.trt && ch.tr){ G.treaty[ev.trt]=ch.tr; if(ch.tr==='ratify') ach(`ให้สัตยาบัน${TREATIES.find(t=>t.id===ev.trt).n}`); }
  if(ok && ch.pcg) G.pc=pcClamp(G.pc + ch.pcg);
  partyReact(ok?ch:{k:ch.k,pty:ch.fpty});
  const gBefore={...G.grp}; grpReact(ok?ch:{k:ch.k,grp:ch.fgrp});
  const rBefore={...G.rp}; applyRegion(ok?ch.reg:ch.freg);
  const harmNow = computeHarm(hBefore, G.s, gBefore, G.grp, ok?ch.reg:ch.freg, ch.k);
  let ovH=null, ovR=null, elRes=null;
  if(ch.coal) G.cabPending=true;
  if(ch.coal){ G.coalition = ch.coal.slice(); ch.coal.forEach(id=>G.pty[id].h=clamp(G.pty[id].h-25)); }
  if(ch.cobra) G.cabPending=true;
  if(ch.cobra){ const need=251-G.seats.gov; G.cobra=need; let rest=need; OPP.forEach(id=>{ const take=Math.min(G.seats[id]-1, Math.ceil(need/4)); const t=Math.min(take,rest); G.seats[id]-=t; G.seats.gov+=t; rest-=t; }); G.coalition=[]; }
  if(ch.leave){ G.coalition = G.coalition.filter(id=>id!==ch.leave); }
  if(ch.snap || ch.nc==='dissolve'){ insertAfter(ev, electionEvent(true)); insertAfter(ev, campaignEvent()); }
  if(ch.elec!==undefined){
    const evb = G.evote ? ((45-G.grp.youth)/8 + (ch.k==='grey'?-ch.elec*0.5:0)) : 0; if(G.evote){ G.s.cash=clamp(G.s.cash+3); if(ch.k==='grey') G.s.pop=clamp(G.s.pop-3); }
    const elecV=(ch.p!==undefined&&!ok)?0:ch.elec; const parts=elecParts({...ch,elec:elecV},evb); const es=electionSeats(elecV + G.campBonus + G.revBonus + evb); es.parts=parts; G.campBonus=0; G.revBonus=0;
    G.seats=es.tot; G.regSeats=es.byReg; G.coalition=[]; G.focus={}; G.lastEl=es;
    const regTxt = REGIONS.map(R=>`${R.icon}${R.n} ${es.byReg[R.id].gov}/${R.seats}`).join(' · ');
    const tbl=['gov',...OPP].map(id=>`${PT[id].icon} ${PT[id].name} ${G.seats[id]} (เขต ${es.dist[id]} + บัญชีรายชื่อ ${es.list[id]})`).join(' · ');
    if(G.seats.gov>=251){ G.cabPending=true; G.pc=pcClamp(G.pc+(ch.k==='law'?22:10)); ovH=`${elecTier(G.seats.gov)[0]} ${G.seats.gov} ที่นั่ง!`; ovR=`ตั้งรัฐบาลพรรคเดียวได้ ไม่ต้องพึ่งพรรคร่วม`; }
    else { G.pc=pcClamp(G.pc+(ch.k==='law'?12:5)); ovH=`${elecTier(G.seats.gov)[0]}: พรรคของท่านได้ ${G.seats.gov} ที่นั่ง ไม่ถึงครึ่งสภา`; ovR=`ต้องหาพรรคร่วมให้ได้ 251 เสียงขึ้นไปเพื่อจัดตั้งรัฐบาล`; insertAfter(ev, coalitionEvent(false)); }
    elRes = es; G.preElection=false;
    if(ch.k==='grey') ovR += ' · กกต. รับเรื่องร้องเรียนการซื้อเสียงนับพันเรื่อง';
    if(ch.p!==undefined&&!ok){ ovR += /📱/.test(ch.t)?' · 🚨 ผู้เชี่ยวชาญตรวจพบการแทรกแซงระบบเลือกตั้งดิจิทัล คะแนนที่ปรับถูกยกเลิก ทั่วโลกประณาม':' · 🚨 ไอโอถูกแฉ คนหันหลังให้พรรค'; if(ch.failStrike) G.strikes+=1; }
    if(ok && ch.press) G.press=Math.max(0,Math.min(100,(G.press??50)+ch.press));
  }
  if(ch.cc){ if(ch.cc==='none'){ const gr=resolveGig(ev,ch); ovH=gr.h; ovR=gr.r; } else { const g=ev.gig, at=G.year+gigLead(g); (G.gigs=G.gigs||[]).push({gig:g,title:ev.title,ch:{...ch},site:ch.site||null,venue:ch.venue||null,at,made:G.year}); ovH=`รับเป็นเจ้าภาพ ${g.n} จัดจริงปีที่ ${at}`; ovR=`ผู้จัดให้เวลาเตรียมตัว ${gigLead(g)} ปี ติดตามความพร้อมได้ในแท็บลงทุน หัวข้อ 🎤 ถ้าถึงปีงานแล้วยังไม่พร้อม งานอาจถูกยกเลิก`; } }
  if(ch.bb!==undefined || ch.bb2){
    if(ch.trim) allMinis().forEach(m=>{ if(G.bud[m.id]===2) G.bud[m.id]=1; });
    if(ch.bb2==='same' && G.budDraft) G.bud={...G.budDraft};
    const pr = ch.bb2==='same' ? bbChance(.1) : ch.bb2 ? bbChance(0) : bbChance(ch.bb);
    if(!ch.bb2) G.budDraft={...G.bud};
    if(Math.random()<pr){ ovH='ร่าง พ.ร.บ.งบประมาณผ่านสภา'; const chg=allMinis().filter(m=>(G.bud[m.id]||0)!==0).map(m=>`${m.n} ${G.bud[m.id]>0?'เพิ่ม':'ลด'}`); ovR=`งบมีผลกับการบริหารปีนี้ทันที: ${chg.length?chg.join(' · '):'ทุกกระทรวงระดับปกติ'}${ch.trim?'':''}${ch.bb2==='normal'?' (ร่างใหม่ตัดส่วนที่ขอเพิ่มทิ้งทั้งหมดแล้ว)':''} · โอกาสผ่าน ${Math.round(pr*100)}%`; G.s.stab=clamp(G.s.stab+2); }
    else { allMinis().forEach(m=>{ G.bud[m.id]=0; }); G.s.stab=clamp(G.s.stab-4); G.s.pop=clamp(G.s.pop-2);
      ovH = ch.bb2 ? 'ร่างงบประมาณถูกตีตกซ้ำ!' : 'ร่าง พ.ร.บ.งบประมาณถูกสภาตีตก!';
      ovR = 'ทุกกระทรวงต้องใช้งบระดับปกติไปพลางๆ ความชอบธรรมของรัฐบาลสั่นคลอน';
      if(ch.bb2){ if(effSeats()<251) insertAfter(ev, noconfEvent()); else { G.s.stab=clamp(G.s.stab-4); ovR+=' ฝ่ายค้านเตรียมยื่นอภิปรายไม่ไว้วางใจ'; } } else insertAfter(ev, budgetFailEvent()); }
  }
  if(ev.her && ch.hp){ const H=ev.her, win=Math.random()<herChance(ch.hp);
    if(win){ G.herDone.push(H.n); const fx2={img:5,eco:2,intl:2,pop:2}; for(const k in fx2) G.s[k]=clamp(G.s[k]+fx2[k]); bumpRegion({[H.r]:7}); ach(`"${H.n}" ได้ขึ้นทะเบียนเป็น${H.t}`); ovH=`"${H.n}" ได้เป็น${H.t}!`; ovR=`คนใน${RG[H.r].n}ฉลองกันทั้งภาค และคนทั้งประเทศภูมิใจ เพราะเป็นหน้าตาของประเทศ นักท่องเที่ยวต่างชาติสนใจมากขึ้น (งบท่องเที่ยวและวัฒนธรรมช่วยให้สำเร็จ)`; }
    else { ovH=`"${H.n}" ยังไม่ผ่านการพิจารณา`; ovR=`คณะกรรมการขอให้ปรับปรุงเอกสารและพื้นที่เพิ่มเติม ถ้าเพิ่มงบกระทรวงการท่องเที่ยวและกีฬา และกระทรวงวัฒนธรรม โอกาสครั้งหน้าจะสูงขึ้น`; } }
  if(ch.nc && ch.nc!=='dissolve'){
    let swing = ch.nc==='speech' ? (G.s.law+G.s.pop-100)/2.5 + Math.max(0,(55-G.s.cor)/1.5) + ((G.trust??50)-50)/3 : ch.nc==='buy' ? 30 : 25;
    if(ch.nc==='deal') G.coalition.forEach(id=>G.pty[id].h=clamp(G.pty[id].h-20));
    const defect = G.coalition.reduce((a,id)=>a+(G.pty[id].h>65?G.seats[id]*0.6:0),0);
    const mat = ncMaterial().slice(0,5).reduce((a,l)=>a+l.sev,0);
    const margin = coalSeats()-250-defect+swing-Math.min(45,mat*4)+rand(-25,25);
    const forV = Math.round(Math.max(0,250-margin/2)), againstV=500-forV;
    if(margin<0){ end='noconf'; ovH='สภาลงมติไม่ไว้วางใจ! นายกฯ พ้นตำแหน่ง'; ovR=`เสียงไม่ไว้วางใจ ${forV} ต่อ ${againstV}`; }
    else { G.s.stab=clamp(G.s.stab+5); G.pc=pcClamp(G.pc+5); OPP.forEach(id=>{ if(!G.coalition.includes(id)) G.pty[id].h=clamp(G.pty[id].h-5); });
      ovH='รัฐบาลรอดมติไม่ไว้วางใจ'; ovR=`ไว้วางใจ ${againstV} ต่อไม่ไว้วางใจ ${forV} ฝ่ายค้านเสียหน้า`; }
  }
  if(ok && ch.f){ G.queue.push({id:ch.f[0], due:G.year+ch.f[1]}); }
  G.used.add(ev.id);
  G.tags[ch.k]=(G.tags[ch.k]||0)+1;
  const L={year:G.year, ev:ev.title, ch:ch.t, k:ch.k, ok, noatk:!!ev.noatk, harm:harmNow, evId:ev.id||null, billOf:ev.billOf||null}; G.log.push(L); /* b212 · Batch01-T9: เก็บ id วาระ/นโยบาย ให้วาระที่อ้างถึงภายหลังผูกกับนโยบายเดียวกันได้ */
  let mres = null;
  if(ev.mission){
    const m = G.missions.find(x=>x.id===ev.mission);
    if(m){ m.mp += ok ? (ch.mp||0) : (ch.fmp!==undefined?ch.fmp:(ch.mp||0)); m.stage++;
      if(m.stage>=MD[m.id].stages.length) mres = resolveMission(m); }
  }
  if(ev.project){
    const p = G.projects.find(x=>x.id===ev.project);
    if(p){ p.q += ok ? (ch.q||0) : (ch.fq!==undefined?ch.fq:(ch.q||0)); p.midDone=true; }
  }
  const kept = checkPromiseLinks(ev, ch);
  if(kept.length){ ovR = (ovR || (ok?ch.r:(ch.fr||ch.r))) + ` · ✅ ทำตามสัญญาหาเสียง: ${kept.map(p=>p.n).join(', ')}`; }
  const _tn=G.taxNote; const res = {ok, h: ovH || (ok?ch.h:(ch.fh||ch.h)), r: (ovR || (ok?ch.r:(ch.fr||ch.r)))+(ideoNote||'')+(G.taxNote?' · 🧾 '+G.taxNote:''), before, after:{...G.s}, risky: ch.p!==undefined, leg: voteNote?(voteNote.sen?'senveto':'fail'):(legAsk?'pass':null), over, cost, pcBefore, mres, gBefore, gAfter:{...G.grp}, rBefore, rAfter:{...G.rp}, el:elRes, relB, relA:G.rel?{...G.rel}:null, provIdx}; G.taxNote=null;
  if(end==='coup' && G.antiCoup && Math.random()<0.6*G.antiCoup){ end=null; G.milRoy=Math.max(0,G.milRoy-20); G.pty.mil.h=clamp(G.pty.mil.h-15); G.s.stab=clamp(G.s.stab-5); G.s.law=clamp(G.s.law+5);
    ovH='รัฐประหารล้มเหลว!'; ovR='ศาล ข้าราชการ และประชาชนไม่ยอมรับคณะรัฐประหาร เพราะรัฐธรรมนูญระบุว่าการยึดอำนาจคือกบฏแผ่นดิน แกนนำถูกจับกุม'; ach('รัฐธรรมนูญต้านรัฐประหารหยุดการยึดอำนาจได้'); res.h=ovH; res.r=ovR; res.after={...G.s}; }
  if(end) G.over = end; else checkCollapse();
  return res;
}

function bidRival(id){ if(!['olympic','worldcup','expo'].includes(id)) return null; const t=thaiComp(); const L=RIVALS.filter(r=>r.id!=='ph'&&G.rival[r.id]>t-5).sort((a,b)=>G.rival[b.id]-G.rival[a.id]); return L[0]||null; }
function bidPenalty(id){ const r=bidRival(id); return r?Math.max(0,(G.rival[r.id]-thaiComp())/10):0; }
function missionScore(m){
  const M=MD[m.id]; let sc=m.mp - bidPenalty(m.id);
  for(const k in M.req) sc += (G.s[k]-M.req[k])/8;
  return sc + (G.s.img-50)/10 + synBonus(m.id);
}
function synBonus(id){
  let b=0;
  for(const pid in G.pDone){ const v=PD[pid].syn[id]; if(v) b += G.pDone[pid].q<0 ? v/2 : v; }
  for(const mid in G.mDone){ if(G.mDone[mid]==='win' && MSYN[mid] && MSYN[mid][id]) b += MSYN[mid][id]; }
  return b;
}
function resolveMission(m){
  const M=MD[m.id]; const before={...G.s};
  const hc=hostCheck(m.id);
  const win = hc.lv!=='cancel' && missionScore(m) + (hc.lv==='down'?-1.5:0) + rand(-1.5,1.5) >= M.need;
  const o = win ? M.win : M.lose;
  for(const k in o.fx) G.s[k]=clamp(G.s[k]+o.fx[k]);
  if(win && o.pc) G.pc=pcClamp(G.pc+o.pc);
  G.missions = G.missions.filter(x=>x!==m);
  G.mDone[m.id] = win?'win':'lose'; ach(`${M.title}: ${win?'สำเร็จ':'ล้มเหลว'}`, win);
  G.log.push({year:G.year, ev:'ภารกิจ: '+M.title, ch:win?'สำเร็จ':'ล้มเหลว', k:'mission', ok:win});
  return {win, icon:M.icon, title:M.title, h:hc.lv==='cancel'?`${M.title}: ถูกยกเลิกสิทธิ์เจ้าภาพ`:o.h, r:(hc.note?hc.note+' · ':'')+o.r, before, after:{...G.s}};
}
function missionStatus(M){
  if(G.mDone[M.id]) return G.mDone[M.id];
  if(G.missions.some(m=>m.id===M.id)) return 'active';
  const miss = Object.keys(M.req).filter(k=>G.s[k]<M.req[k]);
  if(miss.length) return 'locked';
  if(G.year > TOTAL_YEARS - M.stages.length + 1) return 'late';
  if(G.missions.length>=2) return 'busy';
  if(G.pc < M.cost.pc) return 'nopc';
  return 'ok';
}
function launchMission(id){
  const M=MD[id]; if(missionStatus(M)!=='ok') return false;
  G.pc -= M.cost.pc; G.s.cash = clamp(G.s.cash - M.cost.cash); G.s.img = clamp(G.s.img + 2);
  const m={id,stage:0,mp:0}; G.missions.push(m); promiseTrigger('mis:'+id);
  G.turnEvents.push(stageEvent(m));
  G.log.push({year:G.year, ev:'ภารกิจ: '+M.title, ch:'ประกาศเสนอตัว', k:'mission', ok:true});
  checkCollapse();
  return true;
}

function projStatus(P){
  if(G.pDone[P.id]) return 'done';
  if(G.projects.some(p=>p.id===P.id)) return 'active';
  if(P.req && Object.keys(P.req).some(k=>G.s[k]<P.req[k])) return 'locked';
  if(G.year + P.years > TOTAL_YEARS + 1) return 'late';
  if(G.projects.length>=3) return 'busy';
  if(G.pc < P.cost.pc) return 'nopc';
  return 'ok';
}
function startProject(id){
  const P=PD[id]; if(projStatus(P)!=='ok') return false;
  G.pc -= P.cost.pc; G.s.cash = clamp(G.s.cash - P.cost.cash); G.s.img = clamp(G.s.img + 1);
  G.projects.push({id, start:G.year, q:0, midDone:false});
  G.log.push({year:G.year, ev:'โครงการ: '+P.title, ch:'เริ่มก่อสร้าง', k:'project', ok:true});
  promiseTrigger('proj:'+id);
  checkCollapse(); return true;
}
function parkCost(id,loc,model){ const P=PD[id],M=PMODELS[model],L=PLOCS[loc]; return {pc:P.cost.pc+M.cost.pc, cash:P.cost.cash+M.cost.cash+L.cost}; }
function startPark(id,loc,model){
  const P=PD[id],M=PMODELS[model],L=PLOCS[loc]; const c=parkCost(id,loc,model);
  if(projStatus(P)!=='ok' || G.pc<c.pc) return false;
  G.pc-=c.pc; G.s.cash=clamp(G.s.cash-c.cash); G.s.img=clamp(G.s.img+2); promiseTrigger('park');
  for(const k in M.fx) G.s[k]=clamp(G.s[k]+M.fx[k]); for(const k in L.fx) G.s[k]=clamp(G.s[k]+L.fx[k]);
  partyReact({k:M.k, pty:Object.assign({}, M.pty||{}, L.pty||{})});
  G.tags[M.k]=(G.tags[M.k]||0)+1;
  applyRegion(LOCREG[loc]);
  G.projects.push({id,start:G.year,q:0,midDone:false,loc,model});
  G.log.push({year:G.year, ev:'โครงการ: '+P.title, ch:`ลงทุน${M.n} ที่${L.n}`, k:'project', ok:true});
  checkCollapse(); return true;
}
function parkScore(p){
  const M=PMODELS[p.model], L=PLOCS[p.loc]; let sc = M.base + L.fit + p.q;
  L.syn.forEach(pid=>{ if(G.pDone[pid] && G.pDone[pid].q>=0) sc+=0.7; });
  const other = p.id==='disney'?'universal':'disney';
  if((G.pDone[other] && G.pDone[other].loc===p.loc) || G.projects.some(x=>x.id===other && x.loc===p.loc)) sc+=1;
  sc += (G.s.img-50)/12 + (G.s.eco-50)/20;
  if(M.need) for(const k in M.need) if(G.s[k]<M.need[k]) sc-=1.5;
  return sc;
}
function resolvePark(p){
  const P=PD[p.id],M=PMODELS[p.model],L=PLOCS[p.loc], before={...G.s};
  const win = parkScore(p)+rand(-2.5,2.5) >= 1.5;
  const fx = win ? {img:12,eco:5,pop:4,intl:3} : Object.assign({img:-3}, M.failfx);
  for(const k in fx) G.s[k]=clamp(G.s[k]+fx[k]);
  G.pDone[p.id]={q:win?Math.max(0,p.q):-1, yb:win?{...M.yb, eco:(M.yb.eco||0)*2, img:1.2, intl:.3}:{}, loc:p.loc, model:p.model, win}; ach(`${P.title} ที่${L.n}: ${win?'เปิดตัวสำเร็จ':'คนเที่ยวต่ำกว่าเป้า'}`, win);
  G.log.push({year:G.year, ev:'โครงการ: '+P.title, ch:win?'เปิดตัวสำเร็จ':'คนเที่ยวต่ำกว่าเป้า', k:'project', ok:win});
  return {P, q:win?0:-1, before, after:{...G.s},
    h: win ? `${P.title} เปิดแล้ว! คิวยาวทั้งวัน` : `${P.title} เปิดแล้ว แต่คนเที่ยวต่ำกว่าเป้าครึ่งหนึ่ง`,
    r: win ? `ทำเล${L.n} กับการลงทุน${M.n}ได้ผล ${M.yb.cash?'รัฐได้ส่วนแบ่งกำไรทุกปี':'เศรษฐกิจท่องเที่ยวได้แรงหนุนทุกปี'}` : `ทำเลและรูปแบบการลงทุนไม่ลงตัว ${p.model==='statejv'?'รัฐต้องอัดเงินช่วยพยุงบริษัทร่วมทุน':p.model==='paris'?'หุ้นของนักลงทุนรายย่อยร่วงหนัก':p.model==='crony'?'เจ้าของแบรนด์ไม่พอใจมาตรฐานของผู้รับสัมปทาน':'ผลตอบแทนต่ำกว่าที่หวัง'}`};
}
function completeProjects(){
  const out=[];
  G.projects.filter(p=>G.year>=p.start+PD[p.id].years).forEach(p=>{
    if(PD[p.id].park){ out.push(resolvePark(p)); return; }
    if(G.bureau<35 && Math.random()<.4) p.q-=1;
    const P=PD[p.id], before={...G.s}, hc=hostCheck(p.id);
    if(hc.lv==='cancel'){ G.pDone[p.id]={q:-2,canceled:true}; ach(`${P.title} ถูกยกเลิกกลางคัน`, false); G.log.push({year:G.year, ev:'โครงการ: '+P.title, ch:'ถูกยกเลิก', k:'project', ok:false}); out.push({P,q:-1,before,after:{...G.s},h:`${P.title} ถูกยกเลิกกลางคัน`,r:hc.note}); return; }
    if(hc.lv==='down'||hc.lv==='sue') p.q=Math.min(p.q,-1);
    for(const k in P.done.fx){ let v=P.done.fx[k]; if(p.q<0 && v>0) v=Math.round(v/2); G.s[k]=clamp(G.s[k]+v); }
    if(p.q>0) G.s.img=clamp(G.s.img+2);
    if(p.q>=0) applyRegion(PROJREG[p.id]);
    G.pDone[p.id]={q:p.q}; ach(`${P.title}${p.q<0?' สร้างเสร็จแบบมีปัญหา':' สร้างเสร็จ'}`, p.q>=0);
    G.log.push({year:G.year, ev:'โครงการ: '+P.title, ch:p.q<0?'เสร็จแบบมีปัญหา':'สร้างเสร็จ', k:'project', ok:p.q>=0});
    out.push({P, q:p.q, before, after:{...G.s}, r:hc.note||undefined});
  });
  G.projects = G.projects.filter(p=>!G.pDone[p.id]);
  return out;
}
function yearBonus(k){ let b=0; for(const pid in G.pDone){ if(G.pDone[pid].q>=0){ const y=G.pDone[pid].yb||PD[pid].done.yb; if(y&&y[k]) b+=y[k]*(G.pDone[pid].yb?1:1.5); } } return b; }

function checkCollapse(){
  const s=G.s;
  if(s.eco<=0) G.over='eco';
  else if(s.cash<=0) G.over='cash';
  else if(s.stab<=0) G.over='stab';
  else if(s.pop<=0) G.over='pop';
  else if(s.intl<=0) G.over='intl';
  else if(s.cor>=100) G.over='cor';
}

function yearDrift(){
  const s=G.s, before={...s}, pcBefore=G.pc;
  if(G.ideo) ideoYearEnd();
  s.eco = clamp(s.eco + (s.stab-50)/14 + (s.intl-50)/18 + (s.law-50)/22 - (s.cor-40)/12 + (s.img-50)/30 + yearBonus('eco') + rand(-2,2));
  s.cash = clamp(s.cash + (s.eco-50)/10 + 0.5 - G.missions.length*0.5 - G.projects.length + yearBonus('cash'));
  s.cash = clamp(s.cash - 0.4*(G.provs||[]).length - agingCost());
  lbSnap(); G.legFx = runLegacy(); G.infraOpen = runInfra(); if(G.pppShare) s.cash=clamp(s.cash+G.pppShare); runSites(); G.loanMsg = runLoans(); G.tripMsg = runTrips(); G.vacMsg = [...runVacation(), ...runStress(), ...runFDI(), ...runRegInv(), ...runTaxNext(), ...runSlogans(), ...runPressRel(), ...runReforms(), ...runFailState(), ...runCrime(), ...runEnv(), ...runBalance(), ...runProphecy(), ...runWallet(), ...(G.prestigeMsg?[G.prestigeMsg]:[])]; G.prestigeMsg=null; G.gigMsg = runGigs(); G.senMsg = runSenate(); G.worldMsg = runWorldRivals(); G.plMsg = runPersonal(); s.intl = clamp(s.intl + yearBonus('intl'));
  OPP.forEach(id=>{ const pt=G.pty[id]; pt.h = clamp(pt.h + (G.coalition.includes(id)?1:1.5)); pt.m *= 0.85; });
  REGIONS.forEach(R=>{ G.rp[R.id]*=0.93; });
  GROUPS.forEach(g=>{ let v=G.grp[g.id]-4; if(g.id==='env') v+=2.5+(s.cor-50)/25; if(g.id==='indep') v+=(s.cor-45)/10;
    G.grp[g.id]=clamp(v);
    if(G.grp[g.id]>=75){ s.stab=clamp(s.stab-1.5); if(g.id==='biz') s.eco=clamp(s.eco-1.5); else s.pop=clamp(s.pop-1);
      if(G.pty[g.ally]){ G.pty[g.ally].h=clamp(G.pty[g.ally].h+3); G.pty[g.ally].m=Math.min(15,G.pty[g.ally].m+0.8); } } });
  s.pop = clamp(s.pop + (s.eco-50)/14 - (s.cor-50)/25 - 1 + yearBonus('pop'));
  s.img = clamp(s.img - 1 + yearBonus('img') + (s.intl-50)/30);
  s.cor = clamp(s.cor + 1.8 - (s.law-50)/25);
  s.stab = clamp(s.stab + (s.pop-50)/20);
  const pcClean=Math.max(0,Math.round((55-s.cor)/2.5)), pcTrust=Math.round(((G.trust??50)-50)/8);
  G.pcGain={base:PCBASE,pop:Math.round((s.pop-50)/8),stab:Math.round((s.stab-50)/10),clean:pcClean,trust:pcTrust};
  G.pc=pcClamp(Math.round(G.pc + PCBASE + (s.pop-50)/8 + (s.stab-50)/10 + pcClean + pcTrust));
  const fest = runFestivals();
  const bud = runBudget();
  const tax = runTax();
  runCabinet(); runFactions(); runDebt(); runMedia(); runNeigh(); runRival();
  G.bureau += (50-G.bureau)*0.03;
  calcInd(before.eco);
  const A=ALIGN[G.align]; for(const k in A.yb) G.s[k]=clamp(G.s[k]+A.yb[k]);
  G.milRoy += (40-G.milRoy)*0.03; runMilGov();
  checkCollapse();
  return {before, pcBefore, fest, bud, tax};
}

function wins(){ return Object.values(G.mDone).filter(v=>v==='win').length; }
function devIndex(){
  const s=G.s;
  return Math.round(.25*s.eco + .2*s.law + .15*s.stab + .15*s.intl + .1*s.pop + .15*s.cash - .3*(s.cor-20) + .1*(s.img-50) + 3*wins());
}
function isDeveloped(){
  const s=G.s;
  return !G.over && devIndex()>=55 && s.eco>=62 && s.law>=55 && s.cor<=45 && s.intl>=50;
}
function alerts(){
  const a=[], s=G.s, cov=new Set(advIssues().map(I=>I.id));
  KEYS.forEach(k=>{ const v=s[k]; if(k==='img') return;
    if((k==='cor'? v>=75 : v<=20) && !cov.has(k)) a.push({l:'bad',t:`${STATS[k].i} ${STATS[k].n} ${v} ใกล้ถึงจุดล่มสลาย`});
    else if(k==='cor'? v>45 : false) a.push({l:'warn',t:`🕳️ คอร์รัปชัน ${v} เกิน 45 แล้ว วาระทุจริตจะแทรกเข้ามาบ่อยขึ้น`}); });
  if(!cov.has('mil') && (s.mil<28 || (G.pty.mil.h>85 && s.mil<45))) a.push({l:'bad',t:'🪖 เสี่ยงรัฐประหาร: กองทัพหรือพรรคทหารไม่พอใจหนัก'});
  if(G.milRoy>=70 && G.antiCoup<1) a.push({l:'bad',t:'👑 กองทัพใกล้ชิดสถาบันมาก เสี่ยงรัฐประหารโดยอ้างการปกป้องสถาบัน'});
  else if(G.milRoy>=55) a.push({l:'warn',t:'👑 ความใกล้ชิดกองทัพกับสถาบันเริ่มสูง ควรถ่วงดุล'});
  else if(G.pty.mil.h>70) a.push({l:'warn',t:'🎖️ พรรคทหารเริ่มโกรธ ระวังกระแสรัฐประหาร'});
  const mat=ncMaterial().length; if(!G.preElection && effSeats()<251) a.push({l:'bad',t:'🏛️ รัฐบาลเสียงข้างน้อย ผลักดันกฎหมายยากและเสี่ยงถูกล้ม'});
  if(mat>=2 && G.year%4!==0) a.push({l:effSeats()<300?'bad':'warn',t:`🗳️ ฝ่ายค้านมีแฟ้มพร้อมอภิปรายไม่ไว้วางใจ ${mat} เรื่อง`});
  G.coalition.forEach(id=>{ if(G.pty[id].h>=70) a.push({l:'warn',t:`${PT[id].icon} ${PT[id].name} ไม่พอใจ อาจถอนตัวจากรัฐบาล`}); });
  const pend=G.promises.filter(p=>!p.done).length; if(pend && G.year%4>=3) a.push({l:'warn',t:`📜 ยังไม่ทำตามสัญญาหาเสียง ${pend} ข้อ ใกล้เลือกตั้งแล้ว`});
  GROUPS.forEach(g=>{ if(G.grp[g.id]>=75) a.push({l:'warn',t:`${g.icon} ${g.name} กดดันหนัก (${Math.round(G.grp[g.id])})`}); });
  if(s.cash<30) a.push({l:s.cash<15?'bad':'warn',t:'🏦 คลังร่อยหรอ ลองใช้มาตรการภาษีในแท็บงบ หรือตัดงบกระทรวงที่ไม่จำเป็น'});
  if(G.tax && Object.values(G.tax).includes(3)) a.push({l:'warn',t:'🧾 มีภาษีระดับหน้าเลือด ความนิยมและฐานภาษีจะหดลงทุกปี'});
  if(G.year>2 && rivalRank()>=4) a.push({l:'warn',t:`🏁 ไทยอยู่อันดับ ${rivalRank()} จาก 6 ในกลุ่มคู่แข่งการพัฒนา ทุนต่างชาติไหลไปประเทศอื่น`});
  if(G.rel.kh<25) a.push({l:'bad',t:`🇰🇭 ความสัมพันธ์กับกัมพูชาวิกฤต (${Math.round(G.rel.kh)}) เสี่ยงปะทะชายแดน`}); else if(G.rel.kh<35) a.push({l:'warn',t:`🇰🇭 ความสัมพันธ์กับกัมพูชาตึงเครียด (${Math.round(G.rel.kh)})`});
  if(G.debt>70) a.push({l:'bad',t:`💳 หนี้สาธารณะ ${Math.round(G.debt)}% เกินเพดาน ถูกลดอันดับเครดิต`}); else if(G.debt>63) a.push({l:'warn',t:`💳 หนี้สาธารณะ ${Math.round(G.debt)}% ใกล้เพดาน 70%`});
  if(G.strikes>=2) a.push({l:'bad',t:'📛 เรื่องจริยธรรมของนายกฯ สะสม เสี่ยงถูกศาลสั่งพ้นตำแหน่ง'});
  FACS.forEach(f=>{ if(G.fac[f.id]<35) a.push({l:'warn',t:`${f.i} ${f.n} ไม่พอใจ ส.ส.เริ่มโหวตแตกแถว`}); });
  G.coalition.forEach(id=>{ const have=POSTS.filter(P=>G.cab[P.id]&&G.cab[P.id].from===id).length; if(have<quotaNeed(id)) a.push({l:'warn',t:`👔 ${PT[id].name} ได้เก้าอี้รัฐมนตรีไม่ครบโควตา (${have}/${quotaNeed(id)})`}); });
  if(G.bureau<35) a.push({l:'warn',t:'🏢 ข้าราชการเกียร์ว่าง งบและโครงการได้ผลไม่เต็มที่'});
  if(G.pc<10) a.push({l:'warn',t:'🎖️ ทุนการเมืองเหลือน้อย เลือกนโยบายที่ใช้ทุนต่ำไว้ก่อน'});
  return a;
}


function accordionRules(){
  document.querySelectorAll('ul.rules > li').forEach(li=>{
    const b=li.querySelector(':scope > b'); if(!b) return;
    const d=document.createElement('details'); d.className='rule';
    const sm=document.createElement('summary'); sm.textContent=b.textContent.replace(/[:：]\s*$/,''); b.remove();
    const body=document.createElement('div'); while(li.firstChild) body.appendChild(li.firstChild);
    d.appendChild(sm); d.appendChild(body); li.appendChild(d);
  });
}
function costLine(c, ev){
  const cost=costOf(c), cash=c.fx&&c.fx.cash<0?-c.fx.cash:0;
  const short = cost>G.pc;
  const bbl = c.bb!==undefined||c.bb2 ? ` · 🏛️ ถ้าเลือกข้อนี้ โอกาสงบผ่าน ${Math.round(bbChanceFor(c)*100)}% รู้ผลทันทีหลังยืนยัน · ผ่านแล้วงบมีผลปีนี้ทันที` : '';
  const leg = bbl || c.legis && !(ev&&ev.system) ? bbl || ` · 🏛️ ต้องผ่านสภา ${Math.round(((c.charter||(ev&&String(ev.cat||'').includes('รัฐธรรมนูญ')))?passChance('charter'):houseChance())*100)}%${baseCost(c)!==cost?` · 🎖️ ใช้ทุน ${cost} จากปกติ ${baseCost(c)} (${cost>baseCost(c)?'แพงขึ้น':'ถูกลง'}ตามเสียงในสภาและสถานการณ์)`:''}` : '';
  return `<div class="cost">🎖️ ${cost}${cash?` · 💸 งบ ${cash}`:''}${leg}${short?` <span class="warn">⚠️ ทุนไม่พอ ฝืนแล้วเสถียรภาพจะลด</span>`:''}</div>`;
}

function elecWhy(es){ if(!es.parts) return ''; const tot=es.parts.reduce((a,p)=>a+p[1],0), T=elecTier(es.tot.gov);
  return `<div class="elwhy"><div class="dlabel">🧮 ที่มาของคะแนนเสียงพรรค</div>${es.parts.filter(p=>p[1]).map(p=>`<div class="ewr"><span>${p[0]}</span><b class="${p[1]>=0?'okq':'noq'}">${p[1]>0?'+':''}${p[1]}</b></div>`).join('')}<div class="ewr tot"><span>รวม (สัดส่วนเสียงเฉลี่ยในแต่ละเขต %)</span><b>${Math.round(tot*10)/10}</b></div>
   <p class="sechint">คะแนนนี้ใช้คำนวณทั้ง ส.ส.เขต (สุ่มตามความนิยมในแต่ละเขต และพรรคที่มีบ้านใหญ่ได้เปรียบ) และบัญชีรายชื่อ · ผลครั้งนี้: <b>${T[0]}</b> (${T[1]}) · เกณฑ์: 320+ ถล่มทลาย · 251+ ชนะเด็ดขาด · 180–250 ต้องหาพรรคร่วม · ต่ำกว่า 180 เสียงน้อย</p></div>`; }
function electionTable(es){
  const ids=['gov',...OPP].sort((a,b)=>es.tot[b]-es.tot[a]);
  return `${elecWhy(es)}<div class="eltable"><div class="dlabel">ผลการเลือกตั้ง (ต้องได้ 251 เสียง)</div>${parlBar()}
   <table><tr><th>พรรค</th><th>เขต</th><th>บัญชีฯ</th><th>รวม</th><th>คะแนน%</th></tr>${ids.map(id=>`<tr class="${id==='gov'?'me':''}"><td><span class="pdot" style="background:${PT[id].color}"></span> ${PT[id].icon} ${PT[id].name}</td><td>${es.dist[id]}</td><td>${es.list[id]}</td><td><b>${es.tot[id]}</b></td><td>${es.pct[id].toFixed(1)}</td></tr>`).join('')}</table>
   <div class="dlabel">ส.ส.เขตของท่านรายภูมิภาค</div><div class="deltas">${REGIONS.map(R=>`<span class="d">${R.icon} ${R.n} ${es.byReg[R.id].gov}/${R.seats}</span>`).join('')}</div></div>`;
}
function newsVoices(res){
  const d=k=>Math.round((res.after[k]||0)-(res.before[k]||0)); const out=[];
  const VK={force:'"ส่งเจ้าหน้าที่มาจัดการ แทนที่จะมานั่งคุยกับเรา"',mil:'"เอาทหารมาแก้ปัญหาชาวบ้าน มันใช่เหรอ"',grey:'"ข้างบนได้ประโยชน์ ชาวบ้านรับกรรม"',gamble:'"เอาอนาคตลูกหลานไปเสี่ยงดวง"',populist:'"แจกวันนี้ แล้วใครจ่ายหนี้พรุ่งนี้"',tech:'"ตัวเลขสวยบนกระดาษ แต่ปากท้องเรายังเหมือนเดิม"'};
  if(res.late) out.push(['👩‍🌾','ชาวบ้าน','"รอแล้วรออีก กว่ารัฐจะสั่งการ ทุกอย่างก็สายไปแล้ว"']);
  else if(res.hear) out.push(['👩‍🌾','ชาวบ้าน',d('pop')<0?'"ไม่ได้อย่างที่ขอทั้งหมด แต่อย่างน้อยรัฐบาลก็เปิดเวทีให้เราพูด"':'"ดีที่รัฐบาลมาฟังพวกเราก่อนตัดสินใจ"']);
  else if(d('pop')>=3) out.push(['👩‍🌾','ชาวบ้าน','"เรื่องนี้รัฐบาลทำถูกใจพวกเรา"']); else if(d('pop')<=-3&&/ฟ้อง|หมิ่น|ดำเนินคดี|แจ้งความ/.test((res.chT||'')+' '+(res.h||''))) out.push(['🧑‍🎓','คนรุ่นใหม่','"ใช้คดีความปิดปากคนวิจารณ์ แบบนี้ต่อไปใครจะกล้าพูด"']); else if(d('pop')<=-3) out.push(['👩‍🌾','ชาวบ้าน',VK[res.k]||(res.major?'"เรื่องใหญ่ขนาดนี้ ไม่เปิดประชาพิจารณ์ถามพวกเราเลย"':'"ตัดสินใจแบบนี้ เดือดร้อนกันทั้งบาง"')]);
  if(d('eco')>=2) out.push(['💼','นักธุรกิจ','"ตลาดตอบรับดี นักลงทุนเริ่มกลับมา"']); else if(d('eco')<=-2) out.push(['💼','นักธุรกิจ','"ต้นทุนพุ่ง ยอดขายหาย ใครจะรับผิดชอบ"']);
  if(d('law')>=3) out.push(['⚖️','นักวิชาการกฎหมาย','"เป็นบรรทัดฐานที่ดีของนิติรัฐ"']); else if(d('law')<=-3) out.push(['⚖️','นักวิชาการกฎหมาย','"นี่คือการเหยียบกฎหมายต่อหน้าประชาชน"']);
  if(d('cor')>=3) out.push(['🔎','องค์กรต้านโกง','"กลิ่นไม่ดีเลย เราจะยื่นตรวจสอบ"']); else if(d('cor')<=-3) out.push(['🔎','องค์กรต้านโกง','"ก้าวสำคัญ ขอให้ทำจริงจนสุดทาง"']);
  if(d('intl')>=3) out.push(['🌏','สื่อต่างชาติ','"ไทยกำลังส่งสัญญาณบวกให้โลก"']); else if(d('intl')<=-3) out.push(['🌏','สื่อต่างชาติ','"ไทยถอยหลังอีกก้าว"']);
  if(d('mil')<=-4) out.push(['🎖️','นายทหาร','"รัฐบาลกำลังเล่นกับไฟ"']);
  return out.length?`<div class="nvoices">${out.slice(0,3).map(v=>`<div><span>${v[0]}</span><b>${v[1]}</b> ${v[2]}</div>`).join('')}</div>`:'';
}

function endYear(){
  const d = yearDrift();
  if(G.over) return renderEnd();
  try{ newsArcPut(G.year); }catch(e){} G.year++; if(typeof snapJumpApply==='function') snapJumpApply();
  d.done = completeProjects();
  checkCollapse();
  if(G.over || G.year>TOTAL_YEARS) return renderEnd();
  buildTurn(); evIndex=0; yearTab='sum';
  if((G.year-1)%4===0) return renderTermReport((G.year-1)/4, d);
  renderYear(d); window.scrollTo({top:0,behavior:'smooth'});
}
function budgetReminder(d){
  const tf=taxFlow();
  const o=document.createElement('div'); o.className='overlay';
  o.innerHTML=`<div class="sheet modal"><div class="memo-head"><div><small>สำนักงบประมาณ</small><h2>📅 เริ่มปีงบประมาณที่ ${G.year}</h2></div></div>
   <p>ท่านยังไม่ได้ทบทวนงบกระทรวงและภาษีของปีนี้ ถ้าไม่ปรับ จะใช้ของเดิมต่อ</p>
   <div class="fybox"><span>ประมาณการเงินคลังจากงบและภาษี: <b class="${tf.net<0?'noq':'okq'}">${tf.net>0?'+':''}${tf.net} 💸/ปี</b></span><small>เงินคลังตอนนี้ ${G.s.cash}${G.s.cash<30?' · ⚠️ คลังร่อยหรอ ลองดูมาตรการภาษี':''}</small></div>
   <div class="row"><button class="u-f1 btn ghost" data-k="keep">ใช้ของเดิม</button><button class="u-f1 btn red" data-k="go">ไปปรับงบและภาษี</button></div></div>`;
  document.body.appendChild(o);
  o.querySelector('[data-k=keep]').onclick=()=>{ o.remove(); G.budYear=G.year; const n=document.getElementById('nx'); if(n) n.click(); };
  o.querySelector('[data-k=go]').onclick=()=>{ o.remove(); yearTab='bud'; renderYear(d); const t=document.getElementById('ytabs'); if(t) window.scrollTo({top:t.getBoundingClientRect().top+window.scrollY-120}); };
}
function yearRecs(al, nPromPend){
  if(G.secDead) return [];
  const r=[], s=G.s;
  if(G.budYear!==G.year) r.push({tab:'bud',sec:'💰',el:'[data-budall]',i:'📅',t:`ปีงบประมาณใหม่ ทบทวนงบ ${allMinis().length} กระทรวงและภาษี`});
  else if(s.cash<25) r.push({tab:'bud',sec:'🧾',el:'[data-tx]',i:'🏦',t:'คลังร่อยหรอ ลองตัดงบกระทรวงที่ทุ่มไว้ หรือปรับภาษี'});
  const vr=visitRec(); if(vr) r.push(vr);
  if((G.promises||[]).some(p=>p.id==='evote'&&!p.done) && !G.evote) r.push({tab:'pol',sec:'🗳️',el:'[data-evote]',i:'📱',t:`สัญญาเลือกตั้งออนไลน์: ตอนนี้ระบบมีโอกาสทำงานได้ ${Math.round(evoteChance()*100)}% ดูว่าต้องเพิ่มอะไรก่อนเสนอ`});
  if(s.cor>=55 && !G.newMin.includes('nanticor') && G.newMin.length<MAXNEWMIN) r.push({tab:'bud',sec:'➕',el:'[data-nm=nanticor]',i:'🧹',t:`คอร์รัปชัน ${s.cor} ตั้งกระทรวงธรรมาภิบาลในแท็บงบ จะลดคอร์รัปชันเองทุกปีและพาวาระทุจริตลดลง`});
  if(s.cash<30) r.push({tab:'bud',el:'[data-loan]',i:'🏦',t:`เงินคลังเหลือ ${s.cash} ดูแหล่งเงินกู้ฉุกเฉินในแท็บงบ หรือถ้าจะลงทุนเป็นเจ้าภาพ เลือกแบบ PPP ที่หักเงินจากเอกชนเข้าคลังได้ แต่เสี่ยงถูกแฉ`,sec:'🏦'});
  (G.loans||[]).filter(x=>!x.closed && G.year>=x.due-1 && !x.c.every(k=>LCOND[k].ok())).forEach(x=>r.push({tab:'bud',el:'[data-loan],[data-repay]',i:'⏰',t:`เงินกู้${LENDERS.find(l=>l.id===x.lid).n} ครบกำหนดปีที่ ${x.due} แต่ยังทำเงื่อนไขไม่ครบ`,sec:'🏦'}));
  (G.hosts||[]).filter(h=>!h.closed && siteReady(h.site)<h.need && sitePace(h.site,h.item,h.due)>6).forEach(h=>r.push({tab:'inv',el:'[data-acc]',i:'🏟️',t:`${SITES[h.site].n}พัฒนาไม่ทัน${HOSTN[h.item]} (${siteReady(h.site)}/${h.need}) เสี่ยงถูกยกเลิกหรือฟ้อง`,sec:'🏟️'}));
  const late=G.promises.filter(p=>!p.done && G.year-p.made>=1);
  if(late.length) r.push({tab:'pol',sec:'📜',el:`[data-prid="${late[0].id}"]`,i:'📜',t:`สัญญาหาเสียงค้าง ${late.length} ข้อ ถ้าเกิน 2 ปีจะถูกทวงว่าผิดสัญญา`});
  const fyl=fiscalYearsLeft(); if(fyl && fyl<=4 && !r.some(x=>x.tab==='bud')) r.push({tab:'bud',sec:'🧾',el:'[data-tx]',i:'📉',t:`ภาระสังคมสูงวัยและสัญญาหาเสียงกินคลัง ถ้าไม่ปรับภาษีหรืองบ คลังจะหมดในราว ${fyl} ปี`});
  const unhappyF=FACS.filter(f=>G.fac[f.id]<45), quota=G.coalition.filter(id=>POSTS.filter(P=>G.cab[P.id]&&G.cab[P.id].from===id).length<quotaNeed(id));
  const weak=POSTS.filter(P=>G.cab[P.id]&&G.cab[P.id].sk<=2);
  if(unhappyF.length||quota.length||weak.length) r.push({tab:'cab',i:'👔',t:unhappyF.length?`${unhappyF.map(f=>f.n+' (พอใจ '+Math.round(G.fac[f.id])+')').join(', ')} เริ่มไม่พอใจ (ต่ำกว่า 45) ถ้าต่ำกว่า 35 จะโหวตสวน`:quota.length?'พรรคร่วมได้โควตารัฐมนตรีไม่ครบ ความไม่พอใจจะเพิ่มทุกปี':`${weak.map(P=>P.n).join(', ')} ฝีมือต่ำ ทำให้ค่าของกระทรวงลดลงทุกปี`});
  (G.promises||[]).filter(p=>!p.done && PRD[p.id].tab && !PRD[p.id].auto && p.id!=='evote').forEach(p=>{ const P=PRD[p.id]; if(!r.some(x=>x.tab===P.tab&&x.prom)) r.push({tab:P.tab,el:promEl(p.id),sec:{inv:P.id==='themepark'?'🎢':(P.id==='hsrp'||P.id==='citytrain')?'🚄':'🏗️',bud:(promEl(p.id)&&!/data-nm/.test(promEl(p.id)))?undefined:'➕',pol:'📜',gov:'✈️',intl:'✈️'}[P.tab],i:P.icon,prom:1,t:`สัญญาหาเสียง "${P.n}" ${P.how}`}); });
  const canBuild=PROJECTS.some(P=>projStatus(P)==='ok') && s.cash>=50 && G.pc>=pcNeedClean()+25 && G.projects.length<2;
  if(canBuild) r.push({tab:'inv',sec:'🏗️',el:'.pbtn[data-p]',i:'🏗️',t:'เงินและทุนการเมืองพอ เริ่มโครงการพัฒนาชาติหรือภารกิจใหญ่ได้'});
  const hotP=G.coalition.filter(id=>G.pty[id].h>=65), hotG=GROUPS.filter(g=>G.grp[g.id]>=65);
  if(hotP.length) r.push({tab:'gov',sec:'🏛️ สภา',el:`[data-pty="${hotP.slice().sort((a,b)=>G.pty[b].h-G.pty[a].h)[0]}"]`,i:'🤝',t:`พรรคร่วม ${hotP.map(id=>PT[id].name).join(', ')} ไม่พอใจหนัก อาจถอนตัว`});
  else if(hotG.length) r.push({tab:'gov',sec:'📢',el:`[data-grp="${hotG.slice().sort((a,b)=>G.grp[b.id]-G.grp[a.id])[0].id}"]`,i:'📢',t:`${hotG.map(g=>g.name).join(', ')} กดดันสูง`});
  if(G.year>2 && rivalRank()>=5) r.push({tab:'gov',sec:'🏁',i:'🏁',t:`ไทยรั้งอันดับ ${rivalRank()} จาก 6 ในกลุ่มคู่แข่ง`});
  if(!G.preElection && G.year>=2 && !tripsThisTerm().length && !(G.trips||[]).some(x=>x.y===G.year) && (G.year%4===2||G.year%4===3||G.year%4===0||(G.noTripStreak||0)>0)) r.push({tab:'gov',sec:'✈️',el:'[data-trip]',i:'✈️',t:`สมัยนี้นายกฯ ยังไม่เคยเยือนต่างประเทศ ถ้าไม่ไปเลย ตอนจบสมัยความเชื่อมั่นโลกจะลด −${tripPenaltyNext()}${(G.noTripStreak||0)>0?` (×${(G.noTripStreak||0)+1} เพราะสมัยก่อนก็ไม่ได้ไป)`:''} ไปแค่ครั้งเดียวก็พอ`});
  (G.tripConds||[]).filter(x=>!x.done && G.year>=x.due-1).forEach(x=>{ const C=TRIPC.find(c=>c.id===x.c); r.push({tab:'gov',sec:'✈️',el:'[data-trip]',i:'⏰',t:`เงื่อนไขจาก${C.n} ครบกำหนดปีที่ ${x.due}: ${C.cond.t}`}); });
  { const P=G.pl||{}; const L=P.last; if(L&&L.y===G.year&&!L.done&&(L.img||L.pop)) r.unshift({tab:'pol',sec:'🎙️',el:'[data-prdc]',i:'📸',t:`ข่าวส่วนตัวหลุด: "${L.h}" ไปเลือกวิธีรับมือในกลยุทธ์สื่อสาร แถลงขอโทษจะได้ภาพลักษณ์คืนมากที่สุด`});
    else if((P.risk||[]).filter(x=>x.secret!==false).length && (P.risk||[]).some(x=>leakP(x)>=.35) && !['open','io'].includes(G.media)) r.push({tab:'pol',sec:'🎙️',el:'[data-media]',i:'🕶️',t:`มีความลับที่เสี่ยงหลุดสูง (${(P.risk||[]).map(x=>Math.round(leakP(x)*100)+'%').join(', ')}) กลยุทธ์สื่อสารเปลี่ยนโอกาสหลุดและความเสียหายได้ ลองดูก่อนเปิดแฟ้ม`}); }
  (G.gigs||[]).filter(x=>!x.done).forEach(x=>{ const S=gigStatus(x); if(S.rd<S.need) r.push({tab:'inv',sec:'🎤',el:`[data-gigboost="${G.gigs.indexOf(x)}"]`,i:x.gig.icon,t:`${x.gig.n} จะจัดปีที่ ${x.at} แต่ยังไม่พร้อม (${S.label} · โอกาสพลาด ${Math.round(S.pf*100)}%) เร่งเตรียมก่อนถึงวันงาน`}); });
  if(stressV()>=STRESS_HI) r.unshift({tab:'me',sec:'😵',el:!vacUsed()?'[data-vac]':'[data-wk]',i:stressLv().i,t:`นายกฯ ${stressLv().n} (${stressV()}/100) ${stressV()>=STRESS_MAX?'ตอนนี้เห็นทางเลือกแค่ 2 ทางต่อวาระ':'ถ้าเกิน 85 ทางเลือกจะเหลือ 2 ทาง'} · เลขาฯ แนะนำให้${!vacUsed()?'ลาพักร้อน':'พักสุดสัปดาห์'}`});
  if(megaOk()) r.unshift({tab:'inv',sec:'🏗️',el:'[data-mega]',i:'🏗️',t:`ความนิยมต่ำมาก (${s.pop}) เลขาฯ แนะนำประกาศเมกะโปรเจกต์ระดับประเทศ ฐานเสียงขึ้นทุกภาคทันที แต่กระทบกลุ่มผลประโยชน์`});
  if(s.cash<NOSAL_CASH && G.nosalT!==nosalTerm()) r.push({tab:'bud',el:'[data-nosal]',i:'🙏',t:`คลังเหลือ ${s.cash} นายกฯ งดรับเงินเดือนได้ ได้ใจประชาชน ช่วยคลังเล็กน้อย`});
  if(s.eco<48 && FESTS.some(F=>!(G.festSel[F.id]))) r.push({tab:'pol',sec:'🎉',el:'[data-fe]',i:'🎉',t:`เศรษฐกิจซบเซา (${Math.round(s.eco)}) จัดเทศกาลใหญ่ช่วยกระตุ้นท่องเที่ยวและเม็ดเงินได้มากเป็นพิเศษตอนนี้ ผลด้านเศรษฐกิจ ×${festSlump().toFixed(1)}`});
  return r;
}

function pcNeedClean(){ return G.turnEvents.filter(e=>!e.campaign&&e.c&&e.c.length).reduce((a,e)=>{ const C=e.c.filter(c=>['law','tech','foreign'].includes(c.k)).map(costOf); return a+(C.length?Math.min(...C):Math.min(...e.c.map(costOf))); },0); }
function pcPlan(){
  const evs=G.turnEvents.filter(e=>!e.campaign && e.c && e.c.length);
  if(!evs.length) return '';
  const lo=evs.reduce((a,e)=>a+Math.min(...e.c.map(costOf)),0);
  const clean=evs.reduce((a,e)=>{ const C=e.c.filter(c=>['law','tech','foreign'].includes(c.k)).map(costOf); return a+(C.length?Math.min(...C):Math.min(...e.c.map(costOf))); },0);
  const st = G.pc>=clean ? 'ok' : G.pc>=lo ? 'warn' : 'bad';
  return `<div class="pcplan ${st}">🎖️ <b>งบทุนการเมืองปีนี้</b> มีอยู่ ${G.pc} · วาระ ${evs.length} เรื่อง ถ้าเลือกทางนิติรัฐ เทคโนแครต หรือการทูตที่ถูกที่สุดทุกเรื่อง จะใช้ราว ${clean} (ทางที่ถูกที่สุดรวม ${lo})<br><small>${st==='ok'?'พอสำหรับทั้งปี ถ้าใช้ในแท็บอื่นด้วย ให้เผื่อไว้':st==='warn'?'ไม่พอถ้าเลือกทางสะอาดทุกเรื่อง ควรเลือกเรื่องที่สำคัญจริง และอย่าใช้ทุนในแท็บอื่นมาก':'ไม่พอแม้เลือกทางถูกที่สุด ถ้าทุนหมด ยังเลือกได้ แต่เสถียรภาพและความนิยมจะลดตามส่วนที่ขาด'}</small></div>`;
}

/* ===================== UX: บอกเหตุผลเวลากดไม่ได้ ===================== */
function pcNextEst(){ const s=G.s; return Math.round(PCBASE+(s.pop-50)/8+(s.stab-50)/10+Math.max(0,(55-s.cor)/2.5)+((G.trust??50)-50)/8); }
/* b231 · ข้อความสั้นบนปุ่ม (รายละเอียดเต็มใช้ whyPC ในข้อความแจ้ง) */
function lockPC(need){ return `🔒 ทุนไม่พอ ขาดอีก 🎖️${need-G.pc}`; }
function whyPC(need){ return `ทุนการเมืองไม่พอ: ต้องใช้ 🎖️${need} มีอยู่ ${G.pc} ขาดอีก ${need-G.pc} · ต้นปีหน้าจะได้คืนราว +${pcNextEst()}`; }
function whyReq(req){ return Object.entries(req).filter(([k,v])=>G.s[k]<v).map(([k,v])=>`ต้องมี ${STATS[k].i}${STATS[k].n} ≥${v} (ตอนนี้ ${G.s[k]} ขาดอีก ${v-G.s[k]})`).join('<br>'); }
function projWhy(P,st){
  if(st==='locked') return lockBox(whyReq(P.req||{}));
  if(st==='late') return lockBox(`เวลาไม่พอ: ต้องสร้าง ${P.years} ปี แต่เหลือเวลาในตำแหน่ง ${TOTAL_YEARS-G.year+1} ปี`);
  if(st==='busy') return lockBox(`สร้างพร้อมกันได้สูงสุด 3 โครงการ ตอนนี้กำลังสร้าง ${G.projects.map(p=>{const Q=PROJECTS.find(x=>x.id===p.id);return `${Q.title} (เสร็จปี ${p.start+Q.years})`}).join(', ')}`);
  if(st==='nopc') return lockBox(whyPC(P.cost.pc));
  return `<div class="mst">${PST[st]||''}</div>`;
}
function misWhy(M,st){
  if(st==='locked') return lockBox(whyReq(M.req));
  if(st==='late') return lockBox(`เวลาไม่พอ: ภารกิจใช้ ${M.stages.length} ปี แต่เหลือเวลาในตำแหน่ง ${TOTAL_YEARS-G.year+1} ปี`);
  if(st==='busy') return lockBox(`ทำพร้อมกันได้สูงสุด 2 ภารกิจ ตอนนี้กำลังทำ ${G.missions.map(m=>MISSIONS.find(x=>x.id===m.id).title).join(', ')}`);
  if(st==='nopc') return lockBox(whyPC(M.cost.pc));
  return `<div class="mst">${MST[st]||''}</div>`;
}

/* ---- ผลสภาตีตก: ผลโหวตแยกบรรทัด ---- */
function voteTally(v){ const row=(i,n,x,c)=>`<div class="vtrow ${c}"><span>${i} ${n}</span><div class="vtbar"><i style="width:${Math.round(x/5)}%"></i></div><b>${x}</b></div>`;
  return `<div class="votetally"><div class="dlabel">🗳️ ผลการลงมติ</div>${row('✅','เห็นด้วย',v.yes,'y')}${row('❌','ไม่เห็นด้วย',v.no,'n')}${row('⚪','งดออกเสียง',v.abst,'a')}${v.absent?`<small>ไม่มาประชุม/ไม่ลงคะแนน ${v.absent} · ต้องได้เห็นด้วยมากกว่าไม่เห็นด้วยจึงผ่าน</small>`:''}</div>`; }

/* ---- ฉลองความสำเร็จ: คอนเฟตติ + แถบข่าวดี (คู่กับแถบระทึกของวาระฉุกเฉิน) ---- */
function confetti(host){ if(typeof document==='undefined') return; try{ if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches) return; }catch(e){} const w=document.createElement('div'); w.className='confetti'; const C=['#c9a24a','#e4572e','#2e86c1','#6fae6a','#d94a72','#f2c14e'];
  for(let i=0;i<70;i++){ const s=document.createElement('i'); s.style.left=Math.random()*100+'%'; s.style.background=C[i%C.length]; s.style.animationDelay=(Math.random()*.9)+'s'; s.style.animationDuration=(2.2+Math.random()*1.6)+'s'; s.style.transform=`rotate(${Math.random()*360}deg)`; if(i%3===0) s.style.borderRadius='50%'; w.appendChild(s); }
  document.body.appendChild(w); setTimeout(()=>w.remove(),4600); }

/* ---- ไปที่หมวด: หัวข้อหยุดใต้แถบแท็บที่ตรึงไว้เสมอ ---- */
function stickVar(){ try{ document.documentElement.style.setProperty('--stickoff',stickyOff()+'px'); }catch(e){} }
function burTips(){ const B=b10(); B.capY=B.capY||{}; const A=CAPACT.find(x=>x.id==='bur'); const done=B.capY.bur===G.year;
  const L=[['🏢','ปฏิรูประบบราชการ','+3 ต่อปี นาน 3 ปี',`<button class="lvb${done?cant('ทำไปแล้วปีนี้'):G.pc<A.pc?cant(whyPC(A.pc)):''}" data-cap10="bur">ทำเลย <small>🎖️${A.pc} 💸${A.cash}</small></button>`],
   ['🗂️','แต่งตั้งปลัดและอธิบดีตามผลงาน','+6 (วาระแต่งตั้งประจำปี)',''],['💻','ปฏิรูปสู่รัฐบาลดิจิทัล','สูงสุด +14 (เมื่อวาระนี้มา)',''],['👟','ลงพื้นที่แบบเต็มรูปแบบ','+1 ต่อครั้ง (แท็บนโยบาย)',''],['🧾','เลือกตัวเลือกที่ติดป้าย 🏢 ราชการ','ดูผลในการ์ดตัวเลือก','']];
  return `<div class="burtips"><div class="dlabel">💡 วิธีเพิ่มประสิทธิภาพราชการ${B.burPlan>0?` · กำลังปฏิรูปอีก ${B.burPlan} ปี`:''}</div>${L.map(([i,n,e,b])=>`<div class="btrow"><span class="bti">${i}</span><div><b>${n}</b><small>${e}</small></div>${b}</div>`).join('')}<p class="sechint">⚠️ ลดลงเมื่อวางคนของพรรคคุมกระทรวง หรือเลือกทางลัดที่ข้ามขั้นตอนราชการ</p></div>`; }
function pjVerb(P){ return PJVERB[P&&P.id]||'เริ่มก่อสร้าง'; }

/* ---- ประมูล: กล่องยื่นประมูลใช้สีพื้นเดียวกับหน้า · ปุ่มรองโปร่งใส ---- */
function bidTidy(){ try{ const sh=$app.querySelector('.plansheet'), bs=sh&&sh.querySelector('.bidsum'); if(bs){ const bg=getComputedStyle(sh).backgroundColor; bs.style.setProperty('background',bg&&bg!=='rgba(0, 0, 0, 0)'?bg:'#fbf7ee','important'); const x=bs.querySelector('#hpx'); if(x) x.classList.add('ghost'); }
  const o=document.querySelector('.bidmodal'); if(o) o.querySelectorAll('.row .btn:not(.red)').forEach(b=>b.classList.add('ghost')); }catch(e){} }
function dsThemeOfClass(el){ if(!el||!el.classList) return null; for(const t of DS_THEMES) if(t!=='office'&&(DS_THEME_MAP[t]||[]).some(c=>el.classList.contains(c))) return t; return null; }
function dsThemeOfEvent(ev){ if(!ev) return 'office'; const c=(ev.cat||'')+' '+(ev.yr||'');
  if(/ราชสำนัก|เฉลิมพระเกียรติ|พระราชพิธี/.test(c)&&!ev.urgent) return 'royal';
  if(ev.urgent||/วิกฤต|ภัยพิบัติ|ฉุกเฉิน|ม็อบ/.test(c)) return 'crisis';
  if(ev.campaign||/เลือกตั้ง|หาเสียง|จัดตั้งรัฐบาล/.test(c)) return 'election';
  if(ev.mission||ev.project||ev.rpOf||ev.megaOf||/โครงการ|ลงทุน|เจ้าภาพ/.test(c)) return 'invest';
  if(/สภา|กฎหมาย|รัฐธรรมนูญ|วุฒิสภา/.test(c)) return 'parliament';
  if(/งบประมาณ|การคลัง|ภาษี/.test(c)) return 'finance';
  if(/ต่างประเทศ|การทูต|อาเซียน|เพื่อนบ้าน/.test(c)) return 'diplomacy';
  if(/เลขา|ส่วนตัว/.test(c)) return 'secretary';
  return 'office'; }
function dsApplyThemes(){ if(typeof document==='undefined') return;
  document.querySelectorAll('.overlay').forEach(o=>{ const sh=o.querySelector(':scope > .sheet'); const t=dsThemeOfClass(o)||dsThemeOfClass(sh)||(sh&&sh.dataset.theme)||'office'; if(o.dataset.theme!==t) o.dataset.theme=t; });
  const sh=document.querySelector('#app > .sheet'); if(sh){ let t=dsThemeOfClass(sh); if(t){ if(!sh.dataset.dsfull) sh.dataset.dsfull='1'; } else if(sh.dataset.dsfull) delete sh.dataset.dsfull; if(!t){ let pre=false; try{ pre=!!(G&&G.preElection); }catch(e){} if(pre||sh.querySelector('.campsel,.csrch')) t='election'; else if(sh.querySelector('.memo-head')||sh.querySelector('.paper')){ try{ t=dsThemeOfEvent(G.turnEvents&&G.turnEvents[evIndex]); }catch(e){ t='office'; } } else t='office'; } if(sh.dataset.theme!==t) sh.dataset.theme=t; } }

/* b100-71) นโยบายพรรคร่วมตามดีลเก้าอี้: ปีละ 1 ร่าง ต้องผ่านสภา · ไม่ผ่านกลับมาปีถัดไป · ไม่ผ่านครบ 4 ปี พรรคนั้นไม่ร่วมรัฐบาลอีกตลอดไป */
function cpolPending(){ const D=coalSync(); return (G.coalition||[]).filter(id=>D[id]&&D[id].must&&PRD[D[id].must]&&!mustDone(D[id].must)&&!(G.coalBan||{})[id]); }
function cpolEvent(id){ const D=coalSync()[id], P=PT[id], pid=D.must, e=billEvent(pid); D.cf=D.cf||0;
  e.id='cpol_'+id+'_'+G.year; e.cpolOf=id; e.follow=true; e.cat='สภา · นโยบายพรรคร่วมตามดีลเก้าอี้'; e.yr=`${P.icon} ${P.name} · ไม่ผ่านมาแล้ว ${D.cf}/4 ปี`;
  e.title=`${P.icon} ร่างนโยบายของ${P.name}: "${PRD[pid].n}"`; e.d=`ข้อตกลงตอนแบ่งเก้าอี้ ครม. คือรัฐบาลต้องผลักดันนโยบายนี้ของ${P.name}ให้ผ่านสภา ปีละ 1 ครั้ง · ถ้าไม่ผ่านจะกลับมาปีหน้า · ถ้าไม่ผ่านครบ 4 ปี ${P.name}จะไม่ร่วมรัฐบาลกับท่านอีกตลอดไป (ตอนนี้ ${D.cf}/4)`;
  return e; }

/* b100-51) แอนิเมชันสั้นเมื่อกลับเข้าทำเนียบ: เค้กหลังวันเกิด · เครื่องบินหลังเยือน/พักร้อน · โรงพยาบาลหลังลาป่วย */
function backAnim(ic,t){ const k=ic==='🎂'?'bday':ic==='🏥'?'sick':'vac'; Motion.play(k,2,{ic,t,key:'back_'+k+'_'+G.year+'_'+t}); }

/* b101) วาระที่แทรกเกิน 12 เรื่อง: บอกผู้เล่นทุกครั้งว่าแทรกเพราะอะไร
   b234 · วาระที่วนกลับมา (ส่งไปศึกษา · เลื่อนจากปีก่อน · ยื่นซ้ำ) บอกด้วยชิปแบบเดียวกัน ไม่ใช้กล่องยาว */
function backWhy(e){ const y=String(e&&e.yr||''); return e&&e.restudy?'🔁 กลับมาหลังศึกษาเสร็จ รอบนี้ต้องตัดสินใจ':/^⏪ เลื่อนพิจารณา/.test(y)?'⏪ เลื่อนมาจากปีก่อน (ลาพักร้อน)':/^⏩ เลื่อนมาจากปีก่อน/.test(y)?'⏩ เลื่อนมาจากปีก่อน (แฟ้มเต็ม)':/^⏪ ยื่นซ้ำอัตโนมัติ/.test(y)?y.replace(/อัตโนมัติ /,''):''; }
function insWhy(e){ if(!e||isElecEv(e)||e.coalUI||G.elecMode) return ''; { const b=backWhy(e); if(b) return b; } if(e.houseX==='phit') return '🏛️ วาระพิเศษจากการพักบ้านพิษณุโลก (+1 วาระ ใน 2 ปีของสมัย)'; if(e.houseX) return '🪖 วาระพิเศษจากการพักในค่ายทหาร';
  if(e._base) return ''; if(e.visit||/^vis_|^visit/.test(e.id||'')||/ลงพื้นที่/.test(e.cat||'')) return '🚐 เรื่องจากการลงพื้นที่';
  if(e.splaw) return '↪️ ต่อจากเรื่องที่เพิ่งตัดสินใจ'; if(e.billOf||e.nmOf||e.cpolOf) return '📥 เรื่องที่ท่านเสนอไว้'; if(e.megaOf) return ''; if(e.urgent||e.crisis) return '🚨 เหตุด่วน'; return '↪️ ผลจากเรื่องที่เคยตัดสินใจ'; }
function ptySync(){ try{ if(G&&G.partyName&&PT.gov){ PT.gov.name='พรรค'+G.partyName; PT.gov.icon=G.partyIcon||'⭐'; } else if(PT.gov){ PT.gov.name='พรรคของท่าน'; PT.gov.icon='⭐'; } }catch(e){} }

/* b101) นิติสงคราม: ถ้าพรรคท่านขัดแย้งหนักกับพรรคอนุรักษ์และพรรคสายทหาร (ที่ใกล้ชิดฝ่ายอนุรักษ์) มีโอกาสถูกยื่นคำร้องยุบพรรค → ศาลตัดสินปีถัดไป */
function lawfareRisk(){ const ph=id=>(G.pty&&G.pty[id]?G.pty[id].h:50); const c=ph('con'), m=ph('mil'); if(c<65||m<65) return 0; return Math.min(.35,.06+(c-65)/200+(m-65)/200+(G.s.mil<35?.06:0)); }
function lawfareEvent(){ const ph=id=>Math.round(G.pty[id].h); return {id:'lawfare_'+G.year,cat:'ตุลาการ · นิติสงคราม',yr:`${PT.con.icon||''} ${PT.con.name} ขัดแย้งกับท่าน ${ph('con')} · ${PT.mil.icon||''} ${PT.mil.name} ${ph('mil')}`,follow:true,
  title:`${PT.con.name}และ${PT.mil.name}ยื่นคำร้องให้ยุบพรรคของท่าน`,d:'ทั้งสองพรรคร่วมกันยื่นหลักฐานต่อ กกต. ว่าพรรคของท่านทำผิดกฎหมายพรรคการเมือง และส่งเรื่องให้ศาลรัฐธรรมนูญวินิจฉัย ศาลจะตัดสินปีหน้า',c:[
  {t:'ตั้งทีมกฎหมายสู้คดีเต็มที่',k:'law',pc:4,legis:false,fx:{cash:-1,law:1},lfP:.35,h:'รัฐบาลตั้งทีมกฎหมายสู้คดียุบพรรค',r:'ทีมกฎหมายเตรียมหลักฐานหักล้าง'},
  {t:'ไปพบผู้ใหญ่ทั้งสองพรรค ขอปรับความสัมพันธ์',k:'nation',pc:5,legis:false,fx:{pop:-2},pty:{con:{h:-15},mil:{h:-15}},lfP:.2,h:'นายกฯ เดินสายปรับความสัมพันธ์กับฝ่ายอนุรักษ์',r:'บรรยากาศดีขึ้น แต่ฐานเสียงบางส่วนมองว่ายอมจำนน'},
  {t:'ประกาศว่าเป็นนิติสงคราม ปลุกกระแสหนุนพรรค',k:'populist',pc:2,legis:false,fx:{pop:3,stab:-3},pty:{con:{h:8},mil:{h:8}},lfP:.6,h:'นายกฯ ประกาศว่าพรรคถูกเล่นงานด้วยนิติสงคราม',r:'ฐานเสียงฮึกเหิม แต่อีกฝ่ายยิ่งเดินหน้าเต็มที่'}]}; }
function evadeOf(c){ if(!c||c.k!=='grey') return false; const t=(c.t||'')+' '+(c.h||''); if(GREYMONEY.test(t)||(c.fx&&(c.fx.cash||0)>0)||c.kickX||c.cobra||c.dmStrike||/เงิน|ทุน|หุ้น|สัมปทาน|เก้าอี้|ตำแหน่ง|ไอโอ|ซื้อ|จ่าย|กล้วย|ใกล้ชิด|พวกพ้อง|ผู้มีอำนาจ/.test(t)) return false; return EVADE_RE.test(t); }
function reEvade(e){ (e&&e.c||[]).forEach(c=>{ if(evadeOf(c)){ c.k='evade'; c._wasGrey=1; } }); return e; }

/* b101) คำเชิญเป็นประธานเทศกาล: เลขาฯ ยื่นบัตรเชิญปีละครั้งที่หน้าทำเนียบ (ไม่นับเป็นวาระ) บอกว่าทำไมควรไป · ยังเลือกผ่านแท็บส่วนตัว/เลขาพาทำได้เหมือนเดิม */
function festWhy(i){ const F=FESTP[i], R=[]; const rp=(G.rp||{})[F[0]]; if(typeof rp==='number'&&rp<0) R.push(`ฐานเสียง${RG[F[0]]?RG[F[0]].n:'ภาคนี้'}ติดลบ (${Math.round(rp)})`); else if(typeof rp==='number'&&rp<8) R.push(`ฐานเสียง${RG[F[0]]?RG[F[0]].n:'ภาคนี้'}ยังไม่แน่น`); if(stressV()>=45) R.push(`ความเครียด ${stressV()} ลดได้ −10`); if(G.s.pop<45) R.push('ความนิยมต่ำ ได้ +1'); if(G.year%4===0) R.push('ปีสุดท้ายของสมัย ใกล้เลือกตั้ง'); return R; }
function festInvite(){ if(typeof document==='undefined'||G.festInvY===G.year||!restOk()||G.preElection||G.over||G.secDead||document.querySelector('.overlay')) return; const L=festYear(); if(!L||!L.length) return; G.festInvY=G.year;
  const i=L.slice().sort((a,b)=>festWhy(b).length-festWhy(a).length)[0], F=FESTP[i], W=festWhy(i), S=SEC(), o=document.createElement('div'); o.className='overlay secwork festinv';
  o.innerHTML=`<div class="sheet modal pmemo"><div class="pmhead"><span class="pmav">${S.i}</span><div><b>${secTitle()}</b><small>📨 บัตรเชิญประธานเทศกาล</small></div></div><div class="pmcard"><div class="pmico">${F[2]}</div><h2>${esc(F[3])}</h2><p>จ.${esc(F[1])} เชิญนายกฯ เป็นประธานเปิดงานด้วยตัวเอง</p>${festPFid(F)&&(G.festSel||{})[festPFid(F)]?'<p class="sechint">🎉 ปีนี้รัฐบาลโปรโมตงานนี้ระดับประเทศแล้ว ไปเป็นประธานนับเป็นงานเดียวกัน ได้พักและลดความเครียด ส่วนฐานเสียงและความนิยมคิดครั้งเดียว</p>':'<p class="sechint">คนละเรื่องกับงบโปรโมตเทศกาลประจำชาติในแท็บนโยบาย</p>'}</div>
   ${W.length?`<div class="al secnote">⭐ เลขาฯ แนะนำให้ไป: ${W.map(esc).join(' · ')}</div>`:''}<div class="sechint">ไปแล้วนับเป็นการพักของปีนี้ (ใช้แทนพักสุดสัปดาห์) · 🎖️ ทุน 2 · ความเครียด −10 · ฐานเสียงภาคนี้ +7 · ความนิยม +1</div>
   <div class="ptable"><button class="opt" data-fi="go"><b>🎉 ไปเป็นประธานเปิดงาน</b><span class="mini">🎖️ 2 · ใช้สิทธิ์พักของปีนี้</span></button><button class="opt" data-fi="later"><b>📌 เก็บไว้ก่อน ดูในแท็บส่วนตัวภายหลัง</b><span class="mini">ยังเลือกได้ทั้งปี</span></button></div></div>`;
  document.body.appendChild(o);
  o.querySelector('[data-fi="go"]').onclick=()=>{ o.remove(); const pc=G.pc; doFestPres(i); if(G.pc<pc) toast(`🎉 เป็นประธาน${F[3]} · ความเครียด −10 · ฐานเสียงภาค +7`); else if(G.flash){ toast(G.flash); G.flash=null; } try{ renderYear(null); }catch(x){} };
  o.querySelector('[data-fi="later"]').onclick=()=>{ o.remove(); toast('📌 คำเชิญอยู่ในแท็บส่วนตัว › เทศกาลดังที่ได้รับเชิญปีนี้'); }; }
/* L2/L3 ตามระบบ: ผลวาระ */
function motionOfResult(ev,res){ try{ const pp=$app.querySelector('.paper'); if(pp&&!Motion.reduced()&&Motion.once('pp_'+(ev&&ev.id)+'_'+G.year+'_'+evIndex)){ pp.classList.add('mo-open'); pp.addEventListener('animationend',()=>pp.classList.remove('mo-open'),{once:true}); } }catch(e){} if(!ev||!res||res.ok===false) return; const ch=G._moCh||{}, h=res.h||'', key='res_'+(ev.id||'')+'_'+G.year+'_'+(evIndex||0);
  if(isElecEv(ev)&&/^(🏆 ชนะถล่มทลาย|✅ ชนะเด็ดขาด|🎉)/.test(h)) return Motion.play('election',3,{ic:'🗳️',t:'ชนะเลือกตั้ง!',sub:h.replace(/^\S+\s*/,''),key});
  if(/จัดตั้งสำเร็จ|จัดตั้งรัฐบาล/.test(h)) return Motion.play('gov',2,{ic:'🤝',t:'จัดตั้งรัฐบาลสำเร็จ',key});
  if((res.mres&&res.mres.win)||/ได้เป็นเจ้าภาพ|^ไทยชนะประมูล/.test(h)) return Motion.play('diplo',3,{seal:'🏆',t:'ไทยได้เป็นเจ้าภาพ',sub:h,key});
  const legOk=res.leg==='pass'; /* สถานะจริงจากผลลัพธ์ (ประชามติ/สภาไม่ผ่าน = fail, รอ ส.ว. = pending) */
  if(/มีผลบังคับใช้|รัฐธรรมนูญ/.test((res.r||'')+h)&&(legOk||ev.splaw)){ Motion.stamp('ประกาศใช้',true); return Motion.play('law',3,{ic:'📜',t:'กฎหมายสำคัญมีผลบังคับใช้',sub:h,key}); }
  if(legOk){ Motion.stamp('ผ่านสภา'); return; }
  if(ev.urgent||/^em_/.test(ev.id||'')||ev.gcr||ev.crisis){ const gain=Object.keys(res.after||{}).some(k=>STATS[k]&&((k==='cor'?-1:1)*((res.after[k]||0)-((res.before||{})[k]||0)))>0); if(gain) return Motion.play('crisis',/^em_/.test(ev.id||'')?3:2,{ic:'🛡️',t:/^em_/.test(ev.id||'')?'ผ่านวิกฤตระดับชาติได้':'คุมสถานการณ์ได้',sub:h,key}); } }
function demandFxLine(id){ const D=DEMAND[id]; if(!D||!D.fx) return ''; const L=Object.entries(D.fx).map(([k,v])=>`${STATS[k]?STATS[k].i+' '+STATS[k].n:k} ${v>0?'+':'−'}${Math.abs(v)}`); return `<span class="advfx">${typeof fxKxs==='function'?fxKxs(D.fx):L.join(' · ')}</span>`; /* b243: ร่างนโยบายปีละ 1 ร่างเป็นกติกาของทุกพรรค บอกครั้งเดียวด้านบน */ }
function saHeadOf(it){ const h=saHead(it.t); return (h.split(',').length>=3||h.length<6)&&SA_GENERIC[it.tab]?SA_GENERIC[it.tab]:h; }
function saHead(t){ t=String(t||'').replace(/^[^\wก-๙]+/,'').trim(); const m=t.match(/^(.{6,60}?)(?::| · | ถ้า| แต่| เพื่อ| ทาง| ลอง| ดู| \()/); let h=m?m[1]:t; if(h.length>62){ const k=h.lastIndexOf(' ',58); h=h.slice(0,k>20?k:58); } return h.trim(); } /* b223 · 5.3: ตัดหัวเรื่องตรงช่องว่างโดยไม่ใส่ … เพราะส่วนที่เหลือแสดงต่อในบรรทัดอธิบาย (saWhy) · เดิมมี … ทำให้ดูเหมือนข้อความขาด */
function saWhy(t,h){ t=String(t||'').replace(/^[^\wก-๙]+/,'').trim(); let w=t.startsWith(h.replace(/…$/,''))?t.slice(h.replace(/…$/,'').length):t; return w.replace(/^\s*[:·,]\s*/,'').trim(); }
function saAuto(it){ const t=it.t||''; try{
  if(/ปีงบประมาณใหม่/.test(t)&&G.s.cash>=35) return {lb:'ใช้งบและภาษีเดิม',fx:'คลังยังสมดุล ไม่ต้องรื้อ',run:()=>{ G.budYear=G.year; }};
  if(it.el==='[data-nosal]'&&G.nosalT!==nosalTerm()) return {lb:'งดรับเงินเดือนนายกฯ',fx:Object.entries(NOSAL.pm.fx).map(([k,v])=>(STATS[k]?STATS[k].i:k)+(v>0?'+':'')+v).join(' '),run:()=>doNosal('pm')};
  const P=secAutoPlan();
  if(/เครียด/.test(t)&&restOk()){ const w=P.find(x=>/พักสุดสัปดาห์/.test(x.t)); if(w) return {lb:'จองพักสุดสัปดาห์ให้',fx:'เครียด −'+wkBase()+' · 🎖️2',run:w.run}; }
  if(it.tab==='cab'){ const c=P.find(x=>/ปรับ ครม/.test(x.t)); if(c) return {lb:'ปรับ ครม. แบบคุ้มทุนให้',fx:c.t.replace(/^ปรับ ครม\. แบบคุ้มทุน\s*/,''),run:c.run}; }
  if(it.fest!==undefined&&restOk()&&G.pc>=2) return {lb:'ตอบรับเป็นประธาน',fx:'🎖️2 · เครียด −10 · ฐานเสียงภาค +7',run:()=>doFestPres(it.fest)};
  }catch(e){} return null; }
function saItems(){ if(!G||G.secDead||G.preElection||G.elecMode||G.over) return []; let L=[]; try{ L=(flowItems()||[]).map(x=>({...x})); }catch(e){}
  L.forEach(x=>{ const m=String(x.el||'').match(/data-fpres="(\d+)"/); if(m) x.fest=+m[1]; });
  const O={must:0,know:1,should:2,rec:3}; return L.map(it=>{ let lv=flowLvl(it); if(it.tab==='sum'&&!it.el&&lv!=='rec') lv='know'; const head=saHeadOf(it); return {...it,lv,head,why:saWhy(it.t,head),auto:saAuto(it)}; }).sort((a,b)=>O[a.lv]-O[b.lv]||saTabOrd(a.tab)-saTabOrd(b.tab)||(b.pr||0)-(a.pr||0)||String(a.head).localeCompare(String(b.head),'th')); }
/* b223 · 5.4: ลำดับคงที่ · ระดับความสำคัญก่อน (ต้องทำ → ต้องรู้ → ควรทำ → แนะนำ) แล้วจัดกลุ่มตามแท็บเดียวกัน แล้วตามความเร่งด่วน (pr) แล้วตามชื่อ · เดิมเรียงแค่ระดับ ที่เหลือตามลำดับปุ่มบนหน้า ซึ่งเปลี่ยนไปตามหน้าที่เปิด */
function saTabOrd(t){ const K=Object.keys(typeof SA_TN!=='undefined'?SA_TN:{}); const i=K.indexOf(t); return i<0?K.length:i; }
function saState(){ if(!G.sa||G.sa.y!==G.year) G.sa={y:G.year,st:{},ttl:{},cur:null,back:false}; return G.sa; }
function saSync(){ const S=saState(); if(!saAvail()) return {S,L:[],fresh:[]}; const L=saItems(), now=new Set(L.map(x=>x.key)); const fresh=[]; S.touch=S.touch||{};
  /* b156: เรื่องหายจากรายการ ≠ ทำเสร็จ · นับว่า "ทำแล้ว" เฉพาะเรื่องที่ท่านลงมือ (พาไปทำ/สั่งทำ) แล้วเงื่อนไขหมดจริง · หายเองโดยท่านไม่ได้แตะ = "คลี่คลายเอง" */
  Object.keys(S.st).forEach(k=>{ if(S.st[k]==='todo'&&!now.has(k)){ S.st[k]=S.autoMark?'auto':(S.touch[k]||S.cur===k)?'done':'resolved'; if(S.st[k]!=='resolved') fresh.push(S.ttl[k]); if(S.cur===k) S.curDone=k; } });
  S.nw=S.nw||{}; L.forEach(x=>{ if(!S.st[x.key]){ S.st[x.key]='todo'; if(S.init) S.nw[x.key]=1; } S.ttl[x.key]=x.head; }); Object.keys(S.nw).forEach(k=>{ if(S.st[k]!=='todo') delete S.nw[k]; }); S.init=true; S.autoMark=false;
  return {S,L,fresh}; }
function saCount(){ const S=saState(); const v=Object.values(S.st); return {todo:v.filter(x=>x==='todo').length,done:v.filter(x=>x==='done'||x==='auto'||x==='ack').length,gone:v.filter(x=>x==='resolved').length,skip:v.filter(x=>x==='skip').length,tot:v.length}; }
function saAvail(){ return !!(G&&!G.secDead&&!G.preElection&&!G.elecMode&&!G.over&&(typeof secReady!=='function'||secReady())); }
function saFind(it){ let el=null; try{ if(it.el){ el=document.querySelector(it.el); if(el&&el.matches('button.on')) el=[...document.querySelectorAll(it.el)].find(x=>!x.matches('.on,.cant,[disabled]'))||el; } }catch(e){} if(!el&&it.sec){ const h=[...document.querySelectorAll('.tabbody details.sec > summary, .tabbody h3')].find(x=>x.textContent.trim().startsWith(it.sec)); el=h; }
  if(el){ const d=el.closest('details'); if(d&&!d.open){ d.open=true; } } return el; }
function saBandBase(it){ const S=saState(); if(S.curDone===it.key) return; const el=saFind(it); if(!el) return; let box=el.closest('.prow,.mcard,.relcard,.opt,.cabpost,.lvrow,.wkb,.ministry,.mrow,details.sec,button')||el; if(!box.matches('button')&&(box.matches('details.sec')||box.offsetHeight>window.innerHeight*.6)){ const b=box.querySelector('.btn.red:not(.cant):not([disabled]),.fbtn:not(.cant),.mbtn:not(.cant):not([disabled]),button.lvb:not(.cant):not(.on),button.opt:not(.cant)'); if(b) box=b; } box.classList.add('sa-target'); if(box.matches('button')){ box.dataset.satag='👇 '+secN()+': กดที่นี่'; } else if(!box.querySelector(':scope > .satag')) box.insertAdjacentHTML('afterbegin','<span class="satag">👩 เลขาฯ: ตรงนี้</span>'); }
/* b163 · ระบบที่ 2: รวมชั้นครอบ saBand เป็นฟังก์ชันเดียว (เดิม: ฟังก์ชันแรก → แทนทั้งตัว → ครอบอีกชั้น) */
function saBand(it){ const r=saBandBase(it); try{ const f=it&&typeof saFind==='function'?saFind(it):null, t0=document.querySelector('.sa-target'); if(f&&t0&&f!==t0&&!f.contains(t0)&&!/BUTTON/.test(f.tagName)&&f.offsetParent){ document.querySelectorAll('.sa-target').forEach(x=>{ x.classList.remove('sa-target'); delete x.dataset.satag; }); f.classList.add('sa-target'); f.dataset.satag='📌 ข้อมูลที่ควรดู'; } } catch(e){} try{ const t=document.querySelector('.sa-target'); const v=visTwin(t); if(t&&v!==t){ t.classList.remove('sa-target'); v.classList.add('sa-target'); v.dataset.satag='👇 '+secN()+': กดที่นี่'; } }catch(e){} return r; }
/* b163 · ระบบที่ 2: saDock เหลือนิยามเดียว (เดิม 5 ชั้น ชั้นที่ใช้จริงคือชั้นสุดท้าย) */
function saDock(L,back){ if(typeof document==='undefined') return; document.querySelectorAll('.secdock,.sadock').forEach(x=>x.remove()); if(!$app||!$app.querySelector('.tabbody')||G.secDead||G.preElection||G.elecMode) return; /* b180: แสดงทุกแท็บรวมสรุป (#42) */
  const S=saState(), items=saItems(), todo=items.filter(x=>S.st[x.key]==='todo'), n=todo.length; let head='', title='', btns='', cls='', note='';
  if(S.cur&&S.curDone===S.cur){ const nx=todo.find(x=>x.key!==S.cur); cls='ok'; head=`✅ เรียบร้อยแล้วค่ะ${nx?` · เหลือ ${n} เรื่อง`:''}`; title=esc(S.ttl[S.cur]||'');
    btns=nx?`<button class="btn red" data-sa-next="1">➜ เรื่องถัดไป</button>`:`<button class="btn red" data-sa-close="1">✓ สะสางครบแล้ว</button>`; }
  else { const cur=S.cur&&S.st[S.cur]==='todo'?items.find(x=>x.key===S.cur):null, here=cur&&(cur.tab===yearTab||(cur.tab==='intl'&&yearTab==='gov'));
    const it=here?cur:((yearTab==='sum'&&todo.find(x=>x.key===S.pin))||todo.find(x=>x.tab===yearTab)||todo[0]); if(!it) return; const conf=S.dconf===it.key; title=`${it.i||'📌'} ${esc(it.head)}`;
    if(here&&!document.querySelector('.sa-target')&&!saFind(it)){ cls='cur'; head='เลขาฯ หาจุดนี้ไม่เจอค่ะ'; note='<p class="sdnote">ในหน้านี้ไม่มีปุ่มของเรื่องนี้แล้ว อาจจัดการไปแล้ว หรือปีนี้ยังทำไม่ได้</p>'; btns=`<button class="btn ghost" data-sa-dskip="${esc(it.key)}">${conf?'ยืนยันข้าม':'ข้าม'}</button><button class="btn red" data-sa-ok="1">${saReview(it)?'👌 ดูแล้ว':'✓ ทำแล้ว'}</button>`; }
    else if(here){ cls='cur'; const rv=saReview(it), ny=S.notyet===it.key; head=ny?'เลขาฯ ยังเห็นเรื่องนี้ค้างอยู่ค่ะ ถ้าตั้งใจไม่ทำ กดข้ามได้':`กำลังทำ · เหลือ ${n} เรื่อง`; btns=ny?`<button class="btn ghost" data-sa-show="1">📍 พาไปที่ปุ่ม</button><button class="btn red" data-sa-dskip="${esc(it.key)}">${conf?'ยืนยันข้าม':'ข้ามเรื่องนี้'}</button>`:`<button class="btn ghost" data-sa-show="1">📍 พาไปที่ปุ่ม</button><button class="btn ghost" data-sa-dskip="${esc(it.key)}">${conf?'ยืนยันข้าม':'ยังไม่ทำปีนี้'}</button><button class="btn red" data-sa-ok="1">${rv?'👌 ดูแล้ว':'✓ ทำแล้ว'}</button>`; }
    else { head=`เลขาฯ แนะนำ · เหลือ ${n} เรื่อง`; const go=it.auto?`<button class="btn red" data-sa-auto="${esc(it.key)}">⚡ ${esc(it.auto.lb)}</button>`:it.adv?`<button class="btn red" data-sa-adv="${esc(it.adv)}" data-sa-k="${esc(it.key)}">📂 เปิดแฟ้ม</button>`:it.tab==='sum'&&!it.el?`<button class="btn red" data-sa-ack="${esc(it.key)}">👌 รับทราบ</button>`:`<button class="btn red" data-sa-go="${esc(it.key)}">📍 พาไปที่ปุ่ม</button>`;
      btns=(it.lv==='know'?'':`<button class="btn ghost" data-sa-dskip="${esc(it.key)}">${conf?'ยืนยันข้าม':'ข้าม'}</button>`)+go; } }
  const lvIt=(cls==='ok')?null:(items.find(x=>x.key===S.cur&&S.st[x.key]==='todo')||(yearTab==='sum'&&todo.find(x=>x.key===S.pin))||todo.find(x=>x.tab===yearTab)||todo[0]); const lv=lvIt&&FLVN[lvIt.lv]?lvIt.lv:''; if(lv) head=`<em class="sdlv">${FLVN[lv][0]} ${FLVN[lv][1].replace(/ ไม่บังคับ$/,'')}</em>${lv==='should'||lv==='rec'?'<span class="sdop" title="ความเห็นเลขาฯ ไม่ใช่ข้อเท็จจริงของระบบ">💬<span class="sdopt"> ความเห็นเลขาฯ</span></span> ':''} ${head}`;
  const d=document.createElement('section'); d.className='secdock '+cls+(lv?' lv-'+lv:''); d.dataset.theme='secretary'; d.setAttribute('role','status'); d.setAttribute('aria-label','เลขาฯ ผู้ช่วย');
  d.innerHTML=`<div class="sdh"><span class="pmav" aria-hidden="true">${SEC().i}</span><small>${head}</small><button class="sdlist" data-sa-list="1" aria-label="ดูงานที่ต้องสะสางทั้งหมด">☰</button></div><b class="sdt">${title}</b>${note}<div class="sdb">${btns}</div>`;
  const cta=$app.querySelector('.cta'); if(cta){ cta.before(d); const sh=cta.closest('.sheet'); if(sh) sh.style.setProperty('--cta-h',cta.offsetHeight+'px'); } else $app.querySelector('.sheet')?.append(d);
  if(cls==='ok') Motion.play('sec',1,{key:'sadone_'+S.cur}); }
function saRender(back){ if(typeof document==='undefined'||!$app||!$app.querySelector('.tabbody')){ document.querySelectorAll('.sadock').forEach(x=>x.remove()); return; }
  document.querySelectorAll('.flowbar').forEach(x=>x.remove());
  const {S,L,fresh}=saSync(); if(fresh.length&&!G.secDead&&yearTab==='sum'){ Motion.play('sec',2,{ic:SEC().i,t:'✅ เรียบร้อยค่ะ',key:'sa_'+G.year+'_'+fresh.join('|')}); }
  if(yearTab==='sum'&&!G.secDead&&!G.preElection&&!G.elecMode){ const tb=$app.querySelector('.tabbody'); /* b254: รายการงานอยู่ที่แถบเลขาฯ ล่างจอที่เดียว (ปุ่ม ☰) · หน้าสรุปเหลือเฉพาะเรื่องที่เลขาฯ ทำแทนไปแล้ว */
    if(tb&&!tb.querySelector('.sadone')){ const m=saCard(L).match(/<div class="sanote"[\s\S]*?<\/small><\/div>/); if(m) tb.insertAdjacentHTML('afterbegin',`<section class="sacard sadone" data-theme="secretary" aria-label="เลขาฯ ทำให้แล้ว">${m[0]}</section>`); } }
  else if(S.cur){ const it=L.find(x=>x.key===S.cur)||(S.curDone===S.cur?{key:S.cur,head:S.ttl[S.cur],tab:yearTab}:null); if(it&&(it.tab===yearTab||(it.tab==='intl'&&yearTab==='gov'))) saBand(it); }
  saDock(L,back); }
function saGo(key){ const S=saState(), it=saItems().find(x=>x.key===key); if(!it) return renderYear(null); S.cur=key; S.curDone=null; S.notyet=null; S.goT=Date.now(); (S.touch=S.touch||{})[key]=1;
  if(it.fest!==undefined){ /* บัตรเชิญ: เปิดบัตรให้ดูเลย */ festInvite(true); return; }
  /* b234 · แฟ้มด่วน/ข่าวในแท็บสรุปไม่มีปุ่มให้ชี้: แฟ้มด่วนเปิดแฟ้มเลย ข่าวให้กดรับทราบที่แถบเลขาฯ (เดิมค้างที่ "หาจุดนี้ไม่เจอ" และกดทำแล้วก็อยู่หน้าเดิม) */
  if(it.tab==='sum'&&!it.el&&!it.sec){ S.cur=null; S.pin=key; yearTab='sum'; renderYear(null); if(it.adv) advModal(it.adv,key); else window.scrollTo(0,0); return; }
  yearTab=(it.tab==='sum'?'sum':it.tab)||'sum'; renderYear(null); window.scrollTo(0,0); }
function saOverview(){ let T=[]; try{ T=taskBook(); }catch(e){} const run=T.filter(x=>x.g==='run'), idle=T.filter(x=>x.g==='idle'), done=T.filter(x=>x.g==='done'); if(!run.length&&!idle.length&&!done.length) return '';
  const grp=(t,L,cls)=>L.length?`<div class="saov ${cls}"><div class="saovh">${t} <small>${L.length}</small></div><ul>${L.map(x=>`<li>${x.i||'•'} ${esc(String(x.t).replace(/^จัดการแล้วปีนี้: /,''))}</li>`).join('')}</ul></div>`:'';
  return `<details class="samore saovw"><summary>📊 ภาพรวมงานทั้งหมด · กำลังทำ ${run.length} · สัญญายังไม่เริ่ม ${idle.length} · สำเร็จ ${done.length}</summary>${grp('📜 สัญญาหาเสียงที่ยังไม่เริ่ม',idle,'idle')}${grp('🏗️ กำลังดำเนินการ',run,'run')}${grp('🏆 สำเร็จแล้ว',done,'done')}</details>`; }

/* =================== b106: รีเช็ก UX เลขาฯ ผู้ช่วย ===================
   - รายการเดียว: กล่อง "สิ่งที่ต้องระวังตอนนี้" ไม่ซ้ำงานในการ์ด (งบปีใหม่) และบอกว่าเป็นข้อมูลประกอบ
   - ด่านก่อนเปิดแฟ้มวาระ: ถ้ายังมีเรื่องต้องทำ/ต้องรู้ค้าง เลขาฯ เตือนครั้งเดียวในป๊อปอัพเดียว (แทนป๊อปอัพงบ/แฟ้มด่วนแยกกัน) ผู้เล่นเลือกเองว่าจะกลับไปทำหรือเปิดแฟ้มเลย */
function saTidySum(){ const tb=$app&&$app.querySelector('.tabbody'); if(!tb||yearTab!=='sum'||!saAvail()) return;
  tb.querySelectorAll('.alerts .al.fyal, :scope > .fybox.remind').forEach(x=>x.remove()); tb.querySelectorAll('.tip[data-tip="year"]').forEach(x=>{ x.remove(); try{ const t=JSON.parse(localStorage.getItem('pm_tips')||'{}'); t.year=1; localStorage.setItem('pm_tips',JSON.stringify(t)); }catch(e){} });
  [...tb.querySelectorAll('h3, summary')].filter(h=>!(h.tagName==='H3'&&h.closest('summary'))&&/^สิ่งที่ต้องระวังตอนนี้/.test(h.textContent.trim())).forEach(h=>{ const n=h.childNodes[0]; if(n&&n.nodeType===3) n.textContent=n.textContent.replace('สิ่งที่ต้องระวังตอนนี้','สถานการณ์ที่ควรรู้'); else h.insertAdjacentText('afterbegin',''); });
  tb.querySelectorAll('.alerts').forEach(a=>{ if(!a.children.length){ const h=a.previousElementSibling; a.remove(); if(h&&h.tagName==='H3') h.remove(); } }); }
function saGate(g){ document.querySelectorAll('.sagate').forEach(x=>x.remove()); const o=document.createElement('div'); o.className='overlay sagate';
  o.innerHTML=`<div class="sheet modal pmemo" data-theme="secretary"><div class="pmhead"><span class="pmav">${SEC().i}</span><div><b>${esc(secNm())} · ก่อนเปิดแฟ้มวาระ</b><small>ท่านจะกลับไปจัดการหรือเปิดแฟ้มเลยก็ได้ค่ะ</small></div></div>
   <ul class="sagl">${g.hard.map(x=>`<li class="lv-${x.lv}">${FLVN[x.lv][0]} <b>${FLVN[x.lv][1]}</b> ${esc(x.head)}${x.lv==='must'&&x.why?`<small>${esc(x.why)}</small>`:''}</li>`).join('')}${g.adv.map(I=>`<li class="lv-must">🚨 <b>แฟ้มด่วน</b> ${esc(I.t)}<small>${esc(I.why)}</small></li>`).join('')}</ul>
   ${g.soft?`<p class="sechint">และอีก ${g.soft} เรื่องควรทำ (ไม่เร่ง ข้ามได้)</p>`:''}${g.bud?'<p class="sechint">ถ้าเปิดแฟ้มเลย งบกระทรวงและภาษีจะใช้ของเดิมต่อ</p>':''}
   <button class="u-w100 btn red" data-g="back">กลับไปจัดการก่อน</button><button class="u-w100 u-mt6 btn ghost" data-g="go">เปิดแฟ้มวาระเลย</button></div>`;
  document.body.appendChild(o);
  o.querySelector('[data-g=back]').onclick=()=>{ o.remove(); const S=saState(); S.cur=null; yearTab='sum'; renderYear(null); window.scrollTo(0,0); };
  o.querySelector('[data-g=go]').onclick=()=>{ o.remove(); G._saGateY=G.year; if(g.bud) G.budYear=G.year; if(g.adv.length) G.advSeen=G.year; const n=document.getElementById('nx'); if(n) n.click(); }; }
function saNextItem(){ const S=saState(); return saItems().find(x=>S.st[x.key]==='todo'&&x.key!==S.cur); }

/* =================== b109: ข้อมูลประกอบการตัดสินใจแบบนายกฯ จริง (ต่อยอดระบบข่าวกรอง relV / สั่งตรวจสอบ I.v เดิม) ===================
   ปัญหา: ตัวเลือกบอกแต่ข้อดี ไม่บอกข้อเสีย → ผู้เล่นนับ 👍 แล้วกดข้อที่ดูดีสุดได้ทุกครั้ง
   1) ผลประเมินสองด้าน: ข้อดีและข้อเสีย บอกเป็นระดับ (เล็กน้อย/ปานกลาง/มาก) ไม่ใช่ตัวเลข · ความครบถ้วนขึ้นกับความน่าเชื่อถือของรายงาน (relV)
      สูง ≥70 หรือสั่งตรวจสอบแล้ว = เห็นครบ · กลาง = ข้อเสียเห็นเฉพาะเรื่องใหญ่สุด · ต่ำ = เห็นแค่บางส่วน
   2) ความเห็นในทำเนียบ: รมว.คลัง / วิปรัฐบาล / เลขาฯ มองคนละมุม แนะนำคนละทางได้ (เลขาฯ แม่นขึ้นตามความสนิท)
   3) หน้าผล: บอกผลเสียที่รายงานไม่ได้เตือนไว้ → ผู้เล่นเห็นคุณค่าของการลงทุนในข้อมูล
   ไม่เปลี่ยนตัวเลขผลลัพธ์ใดๆ (แค่สิ่งที่แสดงก่อนตัดสินใจ) · โหมดมือใหม่ = แสดงแบบเดิม */
function imReal(){ return true; } /* b180: ใช้ข้อมูลแบบนายกรัฐมนตรีจริงเท่านั้น ไม่มีโหมดมือใหม่ (#35) */
function fxWord(v){ const a=Math.abs(v); return a>=8?'มาก':a>=4?'':'เล็กน้อย'; }
function fxGood(k,v){ return k==='cor'?v<0:v>0; }
function fxAll(c){ const fx={...(c&&c.fx||{})}; try{ if(typeof anticorOf==='function'&&anticorOf(c)) fx.cor=(fx.cor||0)-2; const o=typeof overOf2==='function'?overOf2(c):null; if(o&&o.sure) fx.cor=(fx.cor||0)+1; }catch(e){} return fx; }
function fxNum(k,v){ return `${STATS[k].i} ${STATS[k].n} ${v>0?'+':'−'}${Math.round(Math.abs(v)*10)/10}`; }
/* b257 · ทุนไม่พอ: ความนิยมและเสถียรภาพที่ต้องเสียแทนทุน รวมเข้าผลของตัวเลือกเป็นค่าเดียว การ์ดจึงไม่บอกทั้งขึ้นและลดพร้อมกัน (สูตรตอนเกิดผลจริงคงเดิม) */
function pcOver(c){ return G?Math.max(0,costOf(c)-G.pc):0; }
function asmtOf(ev,c,i,rel,ver){ const fx=fxAll(c), G1=[], B=[], ov=pcOver(c); if(ov){ fx.pop=(fx.pop||0)-Math.ceil(ov/3); fx.stab=(fx.stab||0)-Math.ceil(ov/2); } for(const k in fx){ if(k==='END'||!STATS[k]||!fx[k]) continue; const v=fx[k], o={k,v,t:fxNum(k,v)}; (fxGood(k,v)?G1:B).push(o); }
  B.sort((a,b)=>Math.abs(b.v)-Math.abs(a.v)); G1.sort((a,b)=>Math.abs(b.v)-Math.abs(a.v));
  const lv=ver||rel>=70?2:rel>=50?1:0; let g=G1, b=B.filter(x=>x.k!=='cash'), hid=[];
  if(lv===1){ hid=b.slice(1); b=b.slice(0,1); }
  if(lv===0){ const h=hsh(ev.id+'|'+i); g=G1.filter((x,j)=>j===0||(h>>j)%2===0).slice(0,2); hid=b; b=[]; }
  if(ov){ const K=['pop','stab'], up=G1.filter(x=>K.includes(x.k)&&!g.includes(x)); g=[...g,...up]; const dn=hid.filter(x=>K.includes(x.k)); b=[...b,...dn]; hid=hid.filter(x=>!dn.includes(x)); }
  const ho=(a,b)=>HUD_ORD.indexOf(a.k)-HUD_ORD.indexOf(b.k); g=g.slice().sort(ho); b=b.slice().sort(ho);
  return {lv,g,b,hid,more:hid.length>0||g.length<G1.length}; }
/* ความเห็นในทำเนียบ: แต่ละฝ่ายให้น้ำหนักต่างกัน */
function advScore(c,w){ const fx=c.fx||{}; let s=0; for(const k in w) if(fx[k]) s+=w[k]*(k==='cor'?-fx[k]:fx[k]); return s; }
function advOf(ev){ const C=ev.c.map((c,i)=>({c,i})).filter(x=>x.c&&!x.c.trip); if(C.length<2) return '';
  const like=c=>G.ideo&&IDEO[G.ideo]&&IDEO[G.ideo].like.includes(c.k)?1:0, sc=c=>c.p!==undefined?successChance(c.p):1;
  const best=f=>C.reduce((a,x)=>{ const v=f(x.c,x.i); return v>a.v+0.01?{v,x}:a; },{v:-1e9,x:null}).x;
  /* b140: รมว.คลังและวิปฯ อ่านจากรายงานเดียวกับท่าน จึงคลาดตามความน่าเชื่อถือของรายงาน (สั่งตรวจสอบแล้วแม่นขึ้น) */
  const I=(typeof b10==='function'&&b10().intel&&b10().intel[ev.id])||{}, er=((100-(typeof relV==="function"?relV():50))/100)*(I.v?.15:1), nz=(i,t)=>((hsh(ev.id+t+i)%201)-100)/100*er; /* คลาดเป็นสัดส่วน: ±er ของคะแนน */
  const fz=(v,i,t)=>v+Math.abs(v)*nz(i,t)*3+nz(i,t+'+')*5; const fin=best((c,i)=>fz(advScore(c,{cash:1.2,eco:.8,cor:.4})*sc(c),i,'$')), whip=best((c,i)=>fz(advScore(c,{pop:1,stab:.8})*sc(c),i,'@')+like(c)*4-(c.pc||0)*.6),
    e=Math.round((100-secRel())/12), sec=G.secDead?null:best((c,i)=>advScore(c,{eco:1,cash:.7,pop:1,stab:1,mil:.6,law:.8,intl:.8,cor:.8})*sc(c)+like(c)*2-(c.pc||0)*.5+((hsh(ev.id+'#'+i)%(2*e+1))-e));
  /* b140b: รัฐมนตรีเจ้าของเรื่อง มองจากงานของกระทรวงตัวเอง · ฝีมือน้อยอ่านรายงานพลาดง่ายกว่า */
  const mm=(typeof minsOf==='function'?minsOf(ev):[]).find(m=>m&&!['fin','opm'].includes(m.id)), mc=mm&&G.cab&&G.cab[mm.id], msk=mc?mc.sk:3;
  const mw=mm?Object.keys({...(mm.now||{}),...(mm.long||{})}).reduce((W,k)=>(W[k]=(W[k]||0)+1.5,W),{eco:.5,pop:.5,stab:.5,law:.5,intl:.5,cor:.5}):null;
  const mn=mm?best((c,i)=>{ const v=advScore(c,mw)*sc(c), k=1.4-msk*.12; return v+Math.abs(v)*nz(i,'#'+mm.id)*3*k+nz(i,'#+'+mm.id)*5*k; }):null;
  const nm=x=>`"${esc(String(x.c.t||'').replace(/\s*\(.*$/,'').slice(0,42))}${(x.c.t||'').length>42?'…':''}"`;
  const fc=G.cab&&G.cab.fin, L=[];
  if(mn) L.push(`<li><b>${mm.i} ${mc&&mc.name?'รมว.'+esc(mm.n)+' '+esc(mc.name):'กระทรวง'+esc(mm.n)}</b> แนะนำ ${nm(mn)}<small>มองจากงานของกระทรวง${esc(mm.n)}</small></li>`);
  if(fin) L.push(`<li><b>💰 ${fc&&fc.name?'รมว.คลัง '+esc(fc.name):'กระทรวงการคลัง'}</b> แนะนำ ${nm(fin)}<small>มองจากเงินคลังและเศรษฐกิจ</small></li>`);
  if(whip) L.push(`<li><b>🎖️ วิปรัฐบาล</b> แนะนำ ${nm(whip)}<small>${like(whip.c)?'ตรงอุดมการณ์ ฐานเสียงพรรคชอบ':'มองจากเสียงในสภาและความนิยม'}</small></li>`);
  if(sec) L.push(`<li><b>${SEC().i} ${esc(secNm())}</b> แนะนำ ${nm(sec)}<small>${secRel()>=70?'ชั่งทุกด้านแล้วคุ้มที่สุดค่ะ':secRel()>=45?'รวมๆ แล้วน่าจะคุ้มที่สุดค่ะ':'หนิงยังไม่ค่อยแน่ใจนะคะ ลองดูความเห็นอื่นประกอบ'}</small></li>`);
  const n=new Set([mn,fin,whip,sec].filter(Boolean).map(x=>x.i)).size;
  if(n===1){ const x=mn||fin||whip||sec; return `<div class="advbox advone"><span>🗣️ <b>ความเห็นในทำเนียบ</b> ทุกฝ่ายเห็นตรงกัน: ${nm(x)}</span><small>ทุกฝ่ายอ่านจากรายงานชุดเดียวกับท่าน ถ้ารายงานพลาดก็พลาดด้วยกัน</small></div>`; }
  return `<details class="advbox"><summary>🗣️ ความเห็นในทำเนียบ · ${n===1?'ทุกฝ่ายเห็นตรงกัน':`แนะนำ ${n} ทางต่างกัน`}</summary><ul>${L.join('')}</ul><small>แต่ละฝ่ายมองจากมุมของตัวเอง ท่านเป็นคนตัดสิน</small></details>`; }
function oppLeader(){ const L=OPP.filter(id=>!G.coalition.includes(id)&&(G.seats[id]||0)>0).sort((a,b)=>(G.seats[b]||0)-(G.seats[a]||0)); const pid=L[0]; if(!pid) return null; G.oppLd=G.oppLd||{}; if(!G.oppLd[pid]){ const used=Object.values(G.oppLd); G.oppLd[pid]=OPPLD_N.find(n=>!used.includes(n))||pick(OPPLD_N); } return {pid,name:G.oppLd[pid],P:PT[pid]}; }
function newsBuild(Y){ const L=(G.log||[]).filter(l=>l.year===Y&&l.k!=='campaign'&&!(l.k==='broken'&&promLogDone(l))); if(!L.length) return null;
  const w=l=>(l.harm||[]).reduce((a,x)=>a+(x.w||0),0)*2+(['broken','promise','grey','force','populist','shady'].includes(l.k)?3:0)+(l.ok===false?3:0);
  const S=[...L].sort((a,b)=>w(b)-w(a)); const main=S[0], subs=S.filter(l=>l!==main&&l.ev!==main.ev).slice(0,2);
  const cnt={}; L.forEach(l=>{ const k=l.ok===false&&/สัญญา/.test(l.ev)?'broken':l.k; if(STYLE[k]||NEWS_TOON[k]) cnt[k]=(cnt[k]||0)+1; }); const dom=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];
  const prev=G.ys&&G.ys.y===Y?G.ys.s:null; const ds=prev?Object.keys(STATS).map(k=>({k,d:Math.round((G.s[k]||0)-(prev[k]||0))})).filter(x=>Math.abs(x.d)>=2).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)).slice(0,6):[];
  const O=oppLeader(), broken=L.find(l=>l.ok===false&&/สัญญา/.test(l.ev)), grey=L.some(l=>['grey','shady','gamble','traffic'].includes(l.k));
  const q=broken?`สัญญาไว้ว่า${String(broken.ch).replace(/^ผิดสัญญา:\s*/,'')} แล้วไปไหน? ประชาชนจำได้นะครับ`:grey?'ดีลใต้โต๊ะแบบนี้ ประชาชนไม่ลืมแน่นอน':G.s.pop>=60?'ความนิยมสูงไม่ได้แปลว่าทำถูกทุกเรื่องนะครับ':G.s.eco<40?'เศรษฐกิจแบบนี้ รัฐบาลจะโทษใครอีก?':'ปีหน้าเจอกันในสภาครับ เตรียมคำตอบไว้ให้ดี';
  const isB=broken&&main===broken; return {Y,main:{k:main.k,t:`${NEWS_HEADK[isB?'broken':main.k]||''} ${String(main.ch||main.ev).replace(/^ผิดสัญญา:\s*/,'')}`.trim(),ev:isB?'สัญญาหาเสียงที่ยังไม่ได้ทำ':String(main.ev).replace(/ปี \d+$/,'').trim()},subs:subs.map(l=>`${String(l.ev).replace(/ปี \d+$/,'').trim()}: ${String(l.ch).replace(/^ผิดสัญญา:\s*/,'ผิดสัญญา ')}`),nick:STYLE[dom]||'นายกฯ สายกลาง ไม่สุดทางไหน',toon:NEWS_TOON[dom]||['🧑‍💼☕📰','"ปีนี้ขอเงียบๆ บ้าง"'],ds,opp:O?{name:O.name,party:O.P.name,icon:O.P.icon,q}:null}; }
/* b213: เก็บผลงานรายปีทุกปีไว้ถาวร (ไม่ถูกแทนที่เมื่อเข้าปีใหม่หรือช่วงเลือกตั้ง) · ปี สมัย ปีในสมัย บทบาท ผูกกับปีจริง */
function prevPlayedY(y){ const sk=(G&&G.skipped)||[]; let v=(y===undefined?G.year:y)-1; while(v>=1&&sk.includes(v)) v--; return v>=1?v:0; }
function newsArcPut(Y,N){ if(!G||!(Y>=1)||(G.skipped||[]).includes(Y)) return; G.yrRec=G.yrRec||{}; if(!G.yrRec[Y]) G.yrRec[Y]=tlInfo(Y); if(N&&N.Y===Y) (G.newsArc=G.newsArc||{})[Y]=N; }
/* b241 · ผลงานรายปี: การ์ดแบบเดียวกับการ์ดอื่น บอกฉายาและตัวชี้วัดที่เปลี่ยนมากสุดของปีนั้น แตะเปิดฉบับเต็ม (เดิมเป็นลิงก์เรียงกัน และ พ.ศ. ซ้ำ 2 ครั้งเพราะตัวเติมปีจริงทำงานซ้ำกับที่เขียนไว้) */
function newsArcHtml(){ const A=G&&G.newsArc||{}, ys=Object.keys(A).map(Number).filter(y=>y<G.year).sort((a,b)=>b-a); if(!ys.length) return '';
  return `<section class="newsarc"><b class="nah">📚 ผลงานรายปี</b><div class="nagrid">${ys.map(y=>{ const N=A[y]||{}, L=(N.ds||[]).filter(x=>STATS[x.k]&&x.d).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)).slice(0,3); return `<button type="button" class="naitem" data-newsy="${y}"><b>ปีที่ ${y}</b><small>${esc(N.nick||'ดูสรุปข่าวรอบปี')}</small><span class="nafx">${L.map(x=>`<span class="kx ${fxGood(x.k,x.d)?'good':'bad'}">${STATS[x.k].i} ${x.d>0?'+':'−'}${Math.abs(Math.round(x.d))}</span>`).join('')}</span></button>`; }).join('')}</div></section>`; }
function newsOpen(N){ if(!N||typeof document==='undefined') return; document.querySelectorAll('.newsov').forEach(x=>x.remove()); const o=document.createElement('div'); o.className='overlay newsov'; o.innerHTML=newsHtml(N); document.body.appendChild(o); o.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>o.remove()); }
/* 2) นักข่าวทำเนียบถามย้อนเรื่องปีก่อน */
/* b216 · B05-T1: นักข่าวถามตรงตามบริบทจริง · สถานที่ตามเรื่อง (ทำเนียบ/ตึกสันติไมตรี/สัปปายะสภาสถาน/ลงพื้นที่/ตรวจงาน/สนามบิน/หารือพรรคร่วม) · คำตอบตามชนิดเรื่อง · ผลกระทบเฉพาะที่เกี่ยว
   ความน่าเชื่อถือ (trust) และความสัมพันธ์สื่อ (prel) ใช้ระบบเดิม · สั่งสอบแล้วปีหน้านักข่าวตามถามผล (jqProbe) */
const JQ_POST=[['moph',/สาธารณสุข|โรงพยาบาล|โรค|ยา|หมอ|สุขภาพ|ระบาด/],['mot',/รถไฟ|ถนน|มอเตอร์เวย์|สนามบิน|ขนส่ง|คมนาคม|ทางด่วน/],['agr',/ข้าว|เกษตร|ชาวนา|ยาง|ปาล์ม|ประมง|ภัยแล้ง|ชลประทาน/],['fin',/ภาษี|งบประมาณ|เงินกู้|หนี้|คลัง|ดิจิทัล|แจกเงิน/],['moc',/ราคา|ค้าขาย|ส่งออก|สินค้า|พาณิชย์|FTA/],['mfa',/ต่างประเทศ|เยือน|ทูต|ชายแดน|เพื่อนบ้าน/],['def',/ทหาร|กองทัพ|ความมั่นคง|เกณฑ์/],['moi',/ผู้ว่า|ท้องถิ่น|ตำรวจ|มหาดไทย|น้ำท่วม|ภัยพิบัติ/]];
function jqPost(t){ const x=JQ_POST.find(([,re])=>re.test(t)); return x&&G.cab&&G.cab[x[0]]?{id:x[0],M:G.cab[x[0]],n:(POSTS.find(p=>p.id===x[0])||{}).n||'รัฐมนตรี'}:null; }
function jqPlace(m,topic){ const t=String((m.ev||'')+' '+(m.ch||'')), tr=(G.trips||[]).filter(x=>x.y>=G.year-1).slice(-1)[0], C=tr&&typeof TRIPC!=='undefined'&&TRIPC.find(x=>x.id===tr.c), a=typeof cbAngry==='function'&&cbAngry(), V=G.visit&&G.visit.year===G.year&&(G.visit.log||[]).slice(-1)[0];
  if(m.follow) return {k:'gh',at:'หลังประชุม ครม. ที่ทำเนียบรัฐบาล'};
  if(m.crisis||G.s.stab<35||m.k==='force') return {k:'crisis',at:'แถลงข่าวด่วนที่ตึกสันติไมตรี ทำเนียบรัฐบาล'};
  if(m.billOf||topic==='promise'&&(G.promBill||{})[m.pid]||/ร่าง|พ\.ร\.บ\.|กฎหมาย|ญัตติ|สภา|รัฐธรรมนูญ|งบประมาณ/.test(t)) return {k:'parl',at:'ทางเดินหน้าห้องประชุมสภาผู้แทนราษฎร อาคารรัฐสภา (สัปปายะสภาสถาน) หลังตอบกระทู้'};
  if(C&&(m.k==='foreign'||/เยือน|ต่างประเทศ|การค้า|ลงทุน|ทูต/.test(t))) return {k:'air',at:`ห้องรับรองพิเศษ ท่าอากาศยานดอนเมือง หลังกลับจากเยือน${C.n}`};
  if(/โครงการ|ก่อสร้าง|รถไฟ|มอเตอร์เวย์|เขื่อน|สนามบิน|ท่าเรือ|อาคาร/.test(t)) return {k:'site',at:'ระหว่างลงพื้นที่ตรวจความคืบหน้าโครงการของรัฐ'};
  if(a&&G.pty[a]&&G.pty[a].h>60) return {k:'coal',at:`หน้าห้องประชุมหลังหารือแกนนำ${PT[a].name}ที่ทำเนียบรัฐบาล`,pid:a};
  if(V&&RG[V.r]) return {k:'visit',at:`ระหว่างลงพื้นที่${RG[V.r].n}`};
  return {k:'gh',at:'หลังประชุม ครม. ที่ทำเนียบรัฐบาล'}; }
/* b217: วิกฤตที่กำลังเกิดอยู่ตอนนี้ (ห่วงโซ่วิกฤตที่ยังไม่จบ · ผลลากยาวจากวิกฤตโลก · ม็อบยืดเยื้อ) ใช้เป็นหัวข้อนักข่าวถามตรงได้ */
function jqCrisis(){ const B=G.b10, ch=B&&(B.chains||[]).filter(c=>!c.end&&CHAINS[c.type]), L=[];
  (ch||[]).forEach(c=>{ const C=CHAINS[c.type]; L.push({key:'ch_'+c.type,n:C.n,now:(C.st||[])[Math.min(c.stage,(C.st||[]).length-1)]||'',i:C.i,reg:C.reg}); });
  if(G.gcrLin&&G.gcrLin.until>=G.year&&G.gcrLin.n) L.push({key:'gcr',n:String(G.gcrLin.n),now:`ผลกระทบยังลากต่อถึงปี ${realY(G.gcrLin.until)}`,i:'🌍'});
  if(G.mobStuck&&realY()<=G.mobStuck.until) L.push({key:'mob',n:'การชุมนุมยืดเยื้อ',now:'ผู้ชุมนุมยังปักหลักและเศรษฐกิจรอบพื้นที่ชะงัก',i:'📢'});
  return L.filter(x=>!(G.jqCr&&G.jqCr.key===x.key&&G.jqCr.y===G.year-1))[0]||null; }
function jqMaterial(){ if(G.jqProbe&&G.jqProbe.y<G.year&&!G.jqProbe.asked) return {follow:true,ev:G.jqProbe.ev,ch:G.jqProbe.ch,k:G.jqProbe.k,year:G.jqProbe.y};
  { const Pl=G.jqPledge; if(Pl&&Pl.y<G.year&&!Pl.asked){ const p=(G.promises||[]).find(x=>x.id===Pl.pid); if(p&&!p.done&&!((G.promBill||{})[Pl.pid]>=Pl.y)) return {pledge:true,ev:'คำมั่นต่อสื่อ',ch:Pl.ch,k:'broken',ok:false,year:Pl.y,pid:Pl.pid}; Pl.asked=1; } }
  { const X=jqCrisis(); if(X) return {crisis:X,ev:X.n,ch:X.n,k:'crisis',year:G.year}; }
  const L=(G.log||[]).filter(l=>l.year===G.year-1&&!l.noatk&&l.k!=='campaign'&&!(l.k==='broken'&&promLogDone(l))); const sc=l=>(l.ok===false?6:0)+(['grey','shady','gamble','traffic','force'].includes(l.k)?4:0)+(l.harm||[]).reduce((a,x)=>a+(x.w||0),0); const m=L.filter(l=>sc(l)>=2).sort((a,b)=>sc(b)-sc(a))[0]; return m||null; }
function jqEvent(m){ const J=JOURNO, broken=m.ok===false&&/สัญญา/.test(m.ev||''), grey=['grey','shady','gamble','traffic'].includes(m.k), raw=String(m.ch||'').replace(/^(ผิดสัญญา|ยังไม่ทำตามสัญญา):\s*/,''), ch=cutQ(raw,70); if(m.pledge) m.pid=m.pid;
  const topic=m.follow?'follow':m.crisis?'crisis':m.pledge?'pledge':broken?'promise':grey?'grey':m.ok===false?'fail':'harm', P=broken?PROMISES.find(x=>raw.includes(x.n)||x.n.includes(raw)):null; if(P) m.pid=P.id;
  const place=jqPlace(m,topic), mn=jqPost(String((m.ev||'')+' '+ch)), st=P?promStatus((G.promises||[]).find(x=>x.id===P.id)||{id:P.id,made:0}):'', low=G.s.pop<35, hot=typeof stressV==='function'&&stressV()>=60;
  const lead=low?`โพลล่าสุดความนิยมรัฐบาลเหลือ ${Math.round(G.s.pop)} `:'';
  const Q={pledge:`ปีที่แล้วท่านให้คำมั่นกับสื่อว่าจะยื่นร่าง "${ch}" ภายในปี จนวันนี้ยังไม่ยื่น ท่านจะว่าอย่างไรคะ?`,follow:`ปีที่แล้วท่านสั่งตั้งกรรมการสอบเรื่อง "${ch}" ผลสอบออกมาเป็นอย่างไรคะ ใครต้องรับผิดชอบ?`,
   promise:st==='submitted'?`${lead}เรื่อง "${ch}" ที่ท่านหาเสียงไว้ ร่างยังค้างอยู่ จะผ่านเมื่อไรคะ?`:`${lead}ท่านสัญญาเรื่อง "${ch}" ไว้ แต่ยังไม่เริ่มเลย ยังจะทำอยู่ไหมคะ?`,
   grey:`มีเอกสารหลุดว่าเรื่อง "${ch}" เป็นดีลใต้โต๊ะ ท่านจะชี้แจงอย่างไรคะ?`,
   fail:`เรื่อง "${ch}" ไม่เป็นไปตามที่รัฐบาลบอกไว้ ใครต้องรับผิดชอบคะ?`,
   harm:`${lead}"${ch}" ทำให้หลายคนเดือดร้อน รัฐบาลจะเยียวยาอย่างไรคะ?`,
   crisis:m.crisis?`${lead}เรื่อง${m.crisis.n} ล่าสุด${m.crisis.now} รัฐบาลมีแผนรับมือตอนนี้อย่างไรคะ?`:''}[topic];
  const c=[];
  if(topic==='follow'){ c.push({t:'แถลงผลสอบ ลงโทษคนผิด แม้จะเป็นคนในรัฐบาล',k:'law',pc:3,fx:{law:2,img:2},trust:3,prel:1,coalH:6,jqA:'report',h:'นายกฯ แถลงผลสอบตรงไปตรงมา',r:'สังคมชื่นชม แต่พรรคร่วมบางพรรคไม่พอใจ'},
     {t:'ยอมรับว่าผลสอบยังไม่เสร็จ และบอกกำหนดเสร็จที่ชัดเจน',k:'tech',pc:0,fx:{img:-1},trust:-1,jqA:'delay',h:'นายกฯ ยอมรับผลสอบล่าช้า',r:'สื่อจะนับวันรอ'},
     {t:'บอกว่าผลสอบเป็นความลับทางราชการ',k:'nation',pc:0,fx:{img:-2},trust:-3,prel:-2,jqA:'secret',h:'นายกฯ ปัดตอบผลสอบ',r:'สื่อตั้งคำถามว่ากรรมการสอบเป็นแค่การซื้อเวลา'}); }
  else if(topic==='crisis'){ c.push({t:'บอกสถานการณ์ตามจริง และแถลงแผนรับมือเป็นขั้นตอน',k:'law',pc:2,fx:{img:2,stab:1},trust:2,prel:1,jqA:'admit',h:'นายกฯ แถลงสถานการณ์ตามจริงพร้อมแผน',r:'คนเห็นว่ารัฐบาลไม่ปิดบัง'},
     {t:'ตั้งศูนย์บัญชาการเฉพาะกิจ นายกฯ คุมเอง',k:'nation',pc:3,fx:{stab:2,img:1},trust:1,jqA:'command',h:'นายกฯ ตั้งศูนย์บัญชาการเฉพาะกิจ',r:'ภาพผู้นำชัด แต่ถ้าสถานการณ์ไม่ดีขึ้น นายกฯ รับผิดเต็มๆ'});
   if(mn&&mn.M) c.push({t:`ให้${mn.n} ${mn.M.name} แถลงรายละเอียด`,k:'tech',pc:0,fx:mn.M.sk>=4?{img:1}:{img:-1},jqA:'refer',h:`${mn.n}แถลงแทนนายกฯ`,r:mn.M.sk>=4?'รัฐมนตรีตอบได้ละเอียด':'รัฐมนตรีตอบไม่ชัด สื่อกลับมาถามนายกฯ ซ้ำ'});
   c.push({t:'ยืนยันว่าสถานการณ์ควบคุมได้แล้ว ไม่ต้องกังวล',k:'populist',pc:0,p:.35,fx:{pop:1},ff:{img:-3},trust:-2,prel:-1,jqA:'downplay',h:'คนเชื่อว่าสถานการณ์คลี่คลาย',fh:'นายกฯ พูดว่าคุมได้ แต่สถานการณ์จริงยังไม่จบ',r:'วิกฤตยังไม่จบจริง ถ้าข่าวร้ายออกมาอีก คำพูดนี้จะถูกเอามาย้อน',fr:'สื่อเทียบคำพูดนายกฯ กับภาพจากพื้นที่ทั้งวัน'});
   c.push({t:'ตอบด้วยผลงานภาพรวมของรัฐบาลแทน',k:'populist',pc:0,fx:{pop:1,img:-1},prel:-2,jqA:'rhetoric',h:'นายกฯ เลี่ยงไปพูดเรื่องผลงาน',r:'นักข่าวเขียนว่านายกฯ ไม่ตอบเรื่องวิกฤต'});
   if(hot) c.push({t:'ย้อนถามนักข่าวว่าใครส่งมาถาม',k:'populist',pc:0,fx:{pop:1,img:-3},prel:-4,jqA:'snap',h:'นายกฯ ฉุนนักข่าว',r:'แฟนคลับชอบ แต่สื่อทั้งวงการไม่ปลื้ม'}); }
  else {
   c.push(topic==='grey'?{t:'ยอมรับว่ามีข้อบกพร่อง และสั่งเปิดเอกสารสัญญาทั้งหมด',k:'law',pc:2,fx:{img:2,cor:-1},trust:2,prel:2,jqA:'admit',h:'นายกฯ สั่งเปิดเอกสารสัญญา',r:'สื่อได้เอกสารครบ ฝ่ายค้านเล่นต่อยากขึ้น'}
     :{t:topic==='promise'?'ยอมรับตรงๆ ว่ายังไม่ทัน และบอกแผนกับกำหนดเวลา':'ยอมรับตรงๆ และบอกแผนแก้ไขที่ชัดเจน',k:'law',pc:2,fx:{img:2,pop:1},trust:2,prel:1,jqA:'admit',h:'นายกฯ ยอมรับตรงๆ กลางวงนักข่าว',r:'คนชื่นชมความกล้า ฝ่ายค้านหาจังหวะเล่นยากขึ้น'});
   if(topic==='promise'&&st==='submitted') c.push({t:'ชี้แจงว่าร่างเข้าสภาแล้ว และไล่ขั้นตอนที่เหลือ',k:'tech',pc:1,fx:{img:1},trust:1,prel:1,jqA:'clarify',h:'นายกฯ ไล่ขั้นตอนร่างกฎหมายให้ฟัง',r:'คำตอบมีข้อมูล คนเข้าใจว่าติดที่สภา'});
   if(topic==='promise'&&st!=='submitted') c.push({t:'ยืนยันว่ายังทำแน่ และให้คำมั่นว่าจะยื่นร่างภายในปีนี้',k:'nation',pc:1,fx:{pop:1},trust:1,jqA:'pledge',h:'นายกฯ ให้คำมั่นกลางวงนักข่าว',r:'ถ้าปีนี้ไม่ยื่นจริง ปีหน้าจะถูกทวงคำพูดนี้'});
   if(topic==='promise'&&G.s.cash<35) c.push({t:'ชี้แจงว่าคลังตึงตัว ต้องเรียงลำดับเรื่องเร่งด่วนก่อน',k:'tech',pc:0,fx:{img:1},trust:1,prel:1,jqA:'budget',h:'นายกฯ ชี้แจงเรื่องฐานะการคลัง',r:'คนเข้าใจเหตุผล แต่ฐานเสียงที่รอนโยบายนี้ผิดหวัง'});
   if(topic==='pledge') c.push({t:'ยอมรับว่าทำไม่ได้ตามที่พูดไว้ และขอโทษ',k:'law',pc:0,fx:{img:-1},trust:-1,prel:1,jqA:'sorry',h:'นายกฯ ขอโทษที่ทำไม่ได้ตามคำมั่น',r:'คนให้อภัยได้ แต่ความน่าเชื่อถือลดลง'},{t:'อ้างว่าติดขั้นตอนของสภา ไม่ใช่ความผิดรัฐบาล',k:'nation',pc:0,p:.4,fx:{},ff:{img:-2},trust:-2,prel:-1,jqA:'blame',h:'นายกฯ โยนให้สภา',fh:'สื่อตรวจพบว่ารัฐบาลยังไม่เคยยื่นร่าง',r:'',fr:'ถูกจับได้ว่ายังไม่เคยยื่นร่างเลย'});
   if(topic==='grey'||topic==='fail'||topic==='harm') c.push({t:'สั่งตั้งกรรมการสอบข้อเท็จจริง รายงานภายใน 30 วัน',k:'law',pc:2,fx:{law:1,img:1},trust:1,jqA:'probe',h:'นายกฯ สั่งตั้งกรรมการสอบ',r:'นักข่าวจดวันไว้ ปีหน้าจะตามถามผล'});
   if(mn&&mn.M) c.push({t:`ให้${mn.n} ${mn.M.name} ชี้แจงรายละเอียดเอง`,k:'tech',pc:0,fx:mn.M.sk>=4?{img:1}:{img:-1},prel:0,jqA:'refer',h:`${mn.n}ชี้แจงแทนนายกฯ`,r:mn.M.sk>=4?'รัฐมนตรีตอบได้ละเอียด เรื่องเงียบลง':'รัฐมนตรีตอบไม่ชัด สื่อกลับมาถามนายกฯ ซ้ำ'});
   if(topic==='grey') c.push({t:'ขอไม่ก้าวล่วง เพราะเรื่องอยู่ในกระบวนการตรวจสอบ',k:'nation',pc:0,fx:{img:-1},trust:-1,prel:-1,jqA:'nocomment',h:'นายกฯ ขอไม่ให้ความเห็น',r:'ปลอดภัยทางกฎหมาย แต่ดูเหมือนมีอะไรซ่อน'});
   if(topic==='harm'&&!grey) c.push({t:'แย้งว่าตัวเลขที่ถามคลาดเคลื่อน และยกข้อมูลอีกชุดมาแสดง',k:'tech',pc:1,p:.5,fx:{img:1},ff:{img:-3},trust:0,prel:-1,jqA:'challenge',h:'นายกฯ แย้งข้อมูลนักข่าวได้',fh:'ข้อมูลที่นายกฯ ยกมาถูกจับผิด',r:'',fr:'ภาพการแก้ตัวถูกแชร์ทั้งวัน'});
   if(place.k==='coal') c.push({t:`ยืนยันว่า${PT[place.pid].name}ยังร่วมรัฐบาลเหนียวแน่น และจะคุยเรื่องนี้ในพรรคร่วม`,k:'nation',pc:1,fx:{stab:1},pty:{[place.pid]:{h:-4}},jqA:'coal',h:'นายกฯ ยืนยันพรรคร่วมเหนียวแน่น',r:'พรรคร่วมได้หน้า แต่คนยังรอคำตอบเรื่องที่ถาม'});
   c.push({t:'ตอบด้วยผลงานภาพรวมของรัฐบาลแทน',k:'populist',pc:0,fx:{pop:1,img:-1},prel:-2,jqA:'rhetoric',h:'นายกฯ เลี่ยงไปพูดเรื่องผลงาน',r:'กองเชียร์ชอบ แต่นักข่าวเขียนว่านายกฯ ไม่ตอบคำถาม'});
   if(place.k==='air'||place.k==='site'||place.k==='visit') c.push({t:'ขอตัวไปภารกิจต่อ แล้วจะให้โฆษกตอบภายหลัง',k:'tech',pc:0,fx:{img:-1},prel:-1,jqA:'leave',h:'นายกฯ ขอตัวไปภารกิจต่อ',r:'โฆษกต้องรับหน้าแทน'});
   if(hot) c.push({t:'ย้อนถามนักข่าวว่าใครส่งมาถาม',k:'populist',pc:0,fx:{pop:1,img:-3},prel:-4,jqA:'snap',h:'นายกฯ ฉุนนักข่าว',r:'แฟนคลับชอบ แต่สื่อทั้งวงการไม่ปลื้ม'}); }
  const keep=c.slice(0,1).concat(c.slice(1).filter(x=>x.jqA!=='rhetoric').slice(0,2)); const rh=c.find(x=>x.jqA==='rhetoric'); if(keep.length<4&&rh) keep.push(rh); for(const x of c) if(keep.length<3&&!keep.includes(x)) keep.push(x);
  return {id:'jq'+G.year,cat:'สื่อมวลชน',yr:m.follow?`ตามต่อจากปี ${realY(m.year)}`:m.crisis?'วิกฤตที่กำลังเกิดอยู่':`ต่อเนื่องจากปี ${realY(G.year-1)}`,title:`${J.i} ${J.name} ถามตรง`,noatk:true,jqTopic:topic,jqPlace:place.k,jqPid:m.pid||null,jqCr:m.crisis?m.crisis.key:null,jqSrc:{ev:m.ev,ch:m.ch,k:m.k,y:m.year},
   d:`${place.at} ${J.name} นักข่าว${J.outlet} ยื่นไมค์ถาม: ${Q} กล้องทุกตัวหันมาที่ท่าน`,c:keep}; }
function jqAfter(ev,c,res){ if(c.trust) G.trust=clamp((G.trust??50)+c.trust); if(c.prel&&typeof prelAdd==='function') prelAdd(c.prel); if(c.coalH) (G.coalition||[]).forEach(id=>{ if(G.pty[id]) G.pty[id].h=clamp(G.pty[id].h+c.coalH/((G.coalition||[]).length||1)); });
  const S=ev.jqSrc||{}; if(c.jqA==='probe') G.jqProbe={y:G.year,ev:S.ev,ch:S.ch,k:S.k}; if(ev.jqTopic==='follow'&&G.jqProbe) G.jqProbe.asked=1; if(c.jqA==='pledge'&&ev.jqPid) G.jqPledge={y:G.year,pid:ev.jqPid,ch:S.ch}; if(ev.jqTopic==='pledge'&&G.jqPledge) G.jqPledge.asked=1; if(ev.jqTopic==='crisis'&&ev.jqCr) G.jqCr={key:ev.jqCr,y:G.year};
  (G.jqHist=G.jqHist||[]).push({y:G.year,t:ev.jqTopic,a:c.jqA,p:ev.jqPlace}); if(G.jqHist.length>12) G.jqHist.shift(); }
/* 3) ทางพลิกสถานการณ์ */
function cbAngry(){ return (G.coalition||[]).filter(id=>G.pty[id]).sort((a,b)=>G.pty[b].h-G.pty[a].h)[0]; }
function cbDanger(){ if(!G||G.preElection||G.over) return false; const a=cbAngry(); return G.s.pop<35||ncMaterial().length>=3||(a&&G.pty[a].h>60)||G.s.img<30; }
function cbTalkP(){ return Math.max(25,Math.min(80,Math.round(40+(G.trust??50)/4+(G.s.img-50)/5))); }
function cbDo(kind,i){ if(G.cbY===G.year) return; if(kind==='heal'){ const l=G.log[i]; if(!l) return; const sev=(ncMaterial().find(x=>x.i===i)||{sev:2}).sev, c=2+Math.round(sev); if(G.s.cash<c||G.pc<4) return; G.s.cash=clamp(G.s.cash-c); G.pc-=4; l.noatk=true; G.s.pop=clamp(G.s.pop+2); G.flash=`🩹 เยียวยาเรื่อง "${cutQ(String(l.ch),40)}" แล้ว ฝ่ายค้านหยิบมาโจมตีไม่ได้อีก · ความนิยม +2`; }
  else if(kind==='talk'){ const a=cbAngry(); if(!a||G.pc<6) return; G.pc-=6; G.pty[a].h=Math.max(0,G.pty[a].h-20); G.flash=`🤝 คุยกับ${PT[a].name}แล้ว ความไม่พอใจลดลง`; }
  else if(kind==='speech'){ if(G.pc<8) return; G.pc-=8; G.cbTalkT=Math.ceil(G.year/4); if(Math.random()*100<cbTalkP()){ G.s.pop=clamp(G.s.pop+6); G.s.img=clamp(G.s.img+4); G.flash='📣 แถลงได้ผล! ความนิยม +6 ภาพลักษณ์ +4'; } else { G.s.img=clamp(G.s.img-2); G.flash='📣 แถลงไม่ค่อยได้ผล คนยังไม่เชื่อ · ภาพลักษณ์ −2'; } }
  G.cbY=G.year; G.log.push({year:G.year,ev:'ทางพลิกสถานการณ์',ch:{heal:'เยียวยาแผลเก่า',talk:'เปิดโต๊ะคุยพรรคร่วม',speech:'แถลงต่อหน้าประชาชน'}[kind],k:'law',ok:true,noatk:true,harm:[]}); }
function nickYear(dom,ds){ const P=[]; if(dom&&NICK_POOL[dom]) P.push(...NICK_POOL[dom]); const d=k=>(ds.find(x=>x.k===k)||{d:0}).d;
  if(G.s.pop>=65||d('pop')>=8) P.push(...NICK_POOL.high); if(G.s.pop<35||d('pop')<=-8) P.push(...NICK_POOL.low); if(d('eco')>=6) P.push(...NICK_POOL.eco); if(!P.length) P.push(...NICK_POOL.mid);
  G.nickUsed=G.nickUsed||[]; let C=P.filter(n=>!G.nickUsed.includes(n)); if(!C.length) C=NICK_POOL.mid.filter(n=>!G.nickUsed.includes(n)); if(!C.length) C=['tech','law','promise','eco','high','foreign','nation'].flatMap(k=>NICK_POOL[k]).filter(n=>!G.nickUsed.includes(n)); if(!C.length) C=P; const n=pick(C); G.nickUsed.push(n); return n; }
function fakeName(F,Ln,used){ for(let i=0;i<40;i++){ const n=pick(F)+' '+pick(Ln); if(!used.includes(n)&&!used.some(u=>u.split(' ')[1]===n.split(' ')[1])) return n; } return pick(F)+' '+pick(Ln); }
function journo(){ if(!G.journo) G.journo=fakeName(JR_FN,JR_LN,Object.values(G.oppLd||{})); JOURNO.name=G.journo; return JOURNO; }

/* =================== b114 ===================
   1) ก่อนเป็นรัฐบาล (เลือกตั้งครั้งแรก/ช่วงหาเสียง) ยังไม่มี "หน่วยงาน" → รายงานมาจากทีมยุทธศาสตร์พรรค ความน่าเชื่อถือคงที่ปานกลาง ปุ่ม = จ้างโพลสำรวจเพิ่ม
   2) การ์ดเลขาฯ: เรื่องที่ชี้ไปยังปุ่มเฉพาะ (เช่น เสนอสัญญาหาเสียงเข้าสภา) กด "▶ ทำเลย" จากแท็บสรุปได้ทันที ไม่ต้องไปหาในแท็บอื่น
   3) เงินในกระเป๋าไม่พอ → ยืนยันตัวเลือกไม่ได้ (ตรวจซ้ำตอนกด เผื่อหน้าค้างจากก่อนจ่ายเงินที่อื่น) */
function intelRel(){ return G&&(G.preElection||(G.elecMode&&G.elecMode.first))?55:relV(); }
function saDirect(it){ const el=it&&it.el; return !!(el&&it.tab&&it.tab!=='sum'&&it.tab!=='bud'&&/=/.test(el)&&!/,/.test(el)); }
function saDo(key){ const S=saState(), it=saItems().find(x=>x.key===key); if(!it) return; (S.touch=S.touch||{})[key]=1; const back=()=>{ yearTab='sum'; S.cur=null; renderYear(null); window.scrollTo(0,0); };
  yearTab=it.tab; renderYear(null); let el=null; try{ el=document.querySelector(it.el); }catch(e){} const btn=el&&(el.matches('button,[data-i],[role=button]')?el:el.querySelector('button[data-f]:not(.cant),.mbtn:not(.cant),button[data-f],.mbtn,button'));
  if(!btn||btn.disabled){ return saGo(key); }
  if(btn.classList.contains('cant')){ const why=btn.dataset.why||btn.title||'ยังทำไม่ได้ตอนนี้'; back(); toast('⚠️ '+why); return; }
  /* b180: ปุ่มที่ต้องยืนยันหรือเปิดหน้าวางแผน ให้พาไปที่ปุ่มแทนการกดให้ แล้วไม่ดึงกลับหน้าสรุประหว่างทำ (#7) */
  try{ if(typeof CONF_SEL!=='undefined'&&btn.matches(CONF_SEL)) return saGo(key); }catch(e){}
  btn.click(); setTimeout(()=>{ if(document.querySelector('.overlay')) return; if(document.getElementById('ytabs')&&yearTab!=='sum') back(); },60); }

/* =================== b115 ===================
   1) ปุ่มในการ์ดเลขาฯ ใช้คำเดียวกับปุ่มจริงในแท็บ (เช่น ▶ เสนอเข้าสภา) + บรรทัดเดียวบอกว่า ▶ = สั่งจากตรงนี้ ผลเหมือนกดในแท็บ
   2) ตัวเลือกที่ทำไม่ได้: คงไว้แต่ล็อก ย้ายไปท้ายรายการ และบอกเหตุผลสั้นๆ บนการ์ดเลย (ไม่ต้องแตะถึงจะรู้) */
function saVerb(it){ const el=it.el||''; let m=el.match(/data-prid="?([\w]+)/); if(m){ const P=PRD[m[1]]||{}; return /ครม\. อนุมัติ/.test(P.how||'')?'เสนอ ครม. อนุมัติ':'เสนอเข้าสภา'; } if(/data-p=/.test(el)) return 'เริ่มโครงการ'; if(/data-visit/.test(el)) return 'ลงพื้นที่'; return 'ทำเลย'; }

/* =================== b117: ย่อแถบสถานะ (HUD) ให้เหลือ 3 แถว — ทุกหน้า ยกเว้นหน้าพิจารณาวาระ ===================
   แถว 1: ปี/สมัย + ปุ่ม · แถว 2: 12 ค่าเป็นชิปไอคอน+ตัวเลข (ค่าที่อันตรายเป็นสีแดง) เลื่อนแนวนอนได้ · แถว 3: ทุน · ความเครียด · ที่นั่ง
   ผู้เล่นเลือกเอง (ปุ่ม ⤒/⤓) และเกมจำค่าไว้ */
function hudCompactOn(){ try{ return localStorage.getItem('pm_hudc')==='1'; }catch(e){ return false; } }
function hudIsEvent(){ return !!document.querySelector('#app .choices, #app .confirmbar'); }
function hudCompactApply(){ const h=document.querySelector('.hud'); if(!h) return; const ev=hudIsEvent(), on=hudCompactOn()&&!ev; h.classList.toggle('compact',on); const b=h.querySelector('[data-hudc]'); if(b){ b.hidden=ev; b.textContent=on?'⤓':'⤒'; b.setAttribute('aria-label',on?'ขยายแถบสถานะ':'ย่อแถบสถานะ'); } requestAnimationFrame(()=>{ try{ setHudH(); }catch(e){} }); }
function capWeak(){ const P=capParts(); return Object.keys(CAPINFO).sort((a,b)=>P[a]-P[b])[0]; }
function capGo(){ /* b180: ระหว่างพิจารณาวาระไม่พาออกจากแฟ้ม (เดิมกลับมาแล้วเริ่มวาระ 1 ใหม่ #14) */ if(typeof document!=='undefined'&&document.querySelector('#app .pg-event, #app .choices, #app .confirmbar')) return capInfoModal();
  const S=saState(); S.cur=null; yearTab='gov'; renderYear(null); const d=document.querySelector('details.cap10'); if(d){ d.open=true; d.dispatchEvent(new Event('toggle')); setTimeout(()=>scrollToEl(d),40); } }

/* =================== b119: ประสิทธิภาพรัฐใน HUD + ความคืบหน้า/ผลลัพธ์ =================== */
function capLv(v){ return v>=65?'good':v>=45?'':'bad'; }
function capStatus(){ const P=capParts(), B=b10(), S=B.capSnap, wk=capWeak();
  return Object.keys(CAPINFO).map(k=>{ const x=P[k], d=S?x-S[k]:0;
   return `<div class="caprow ${x<40?'bad':x>=65?'good':''}${k===wk&&x<60?' weak':''}"><div class="caph"><span>${GCAPN[k][0]} ${GCAPN[k][1]}${d?` <small class="capd ${d>0?'up':'dn'}">${d>0?'▲':'▼'}${Math.abs(d)}</small>`:''}</span><i><b style="width:${x}%"></b></i><em>${x}</em></div>${k===wk&&x<60?`<small class="capsec">👩 เลขาฯ: ด้านนี้อ่อนที่สุด ควรเริ่มที่นี่</small>`:''}</div>`; }).join(''); }
/* =================== b121: ชื่อย่อบน HUD · ปุ่มช่วยค่าสถานะจาก HUD =================== */
/* ชื่อบนแถบบนสุด: ชื่อ + อักษรแรกของนามสกุล (เล่นในที่สาธารณะ) · ที่อื่นยังเต็มเหมือนเดิม */
function nameShort(n){ const p=String(n||'').trim().split(/\s+/); if(p.length<2) return p[0]||''; const ln=p.slice(1).join(''); const m=ln.match(/[ก-ฮA-Za-z]/); return `${p[0]} ${m?m[0].toUpperCase():ln[0]}.`; }
/* ปุ่มที่ทำได้เลยจากหน้าต่างค่าสถานะ (ปุ่มจริงอยู่ในแท็บ ใช้งานผ่านปุ่มนั้นเพื่อไม่ทำระบบซ้ำ) */
function qaWeakReg(){ return Object.keys(G.rp||{}).sort((a,b)=>G.rp[a]-G.rp[b])[0]; }
function qaOn(){ return typeof document!=='undefined'&&!!document.getElementById('ytabs')&&G&&!G.preElection&&!G.elecMode&&!G.over; }
function qaBlock(key){ const L=(QAOF[key]||[]).filter(id=>QA[id]&&!(id==='eproc'&&G.eproc)); if(!L.length) return '';
  if(!qaOn()) return `<p class="sechint">⚡ มีทางช่วยค่านี้ ทำได้ในหน้าปีงบประมาณ</p>`;
  return `<div class="infobox qablk"><b>⚡ ทำได้เลยตอนนี้</b><div class="qarow">${L.map(id=>{ const Q=QA[id], w=Q.why(); return `<button class="lvb${w?cant(w):''}" data-qa="${id}">${Q.go?'📍':'▶'} ${Q.n()}<small>${w||Q.c()}</small></button>`; }).join('')}</div></div>`; }
function qaRun(id){ const Q=QA[id]; if(!Q||!qaOn()) return; const w=Q.why(); if(w){ toast('⚠️ '+w); return; } document.querySelectorAll('.overlay').forEach(o=>o.remove());
  const back=yearTab, sel=typeof Q.sel==='function'?Q.sel():Q.sel; yearTab=Q.tab; renderYear(null); let el=null; try{ el=document.querySelector(sel); }catch(e){}
  const show=()=>{ if(!el) return; let d=el.parentElement; if(el.tagName==='DETAILS'&&!el.open){ el.open=true; el.dispatchEvent(new Event('toggle')); } while(d){ if(d.tagName==='DETAILS'&&!d.open){ d.open=true; d.dispatchEvent(new Event('toggle')); } d=d.parentElement; } setTimeout(()=>{ scrollToEl(el); el.classList.add('sa-pulse'); setTimeout(()=>el.classList.remove('sa-pulse'),1800); },40); };
  if(Q.go||!el||el.disabled){ show(); return; }
  if(el.classList.contains('cant')){ const why=el.dataset.why||'ยังทำไม่ได้ตอนนี้'; yearTab=back; renderYear(null); toast('⚠️ '+why); return; }
  el.click(); let n=0; const tk=()=>{ if(back===Q.tab||yearTab!==Q.tab||!document.getElementById('ytabs')) return; if(document.querySelector('.overlay')){ if(++n<200) setTimeout(tk,300); return; } yearTab=back; renderYear(null); }; setTimeout(tk,80); }
function x2Info(ic){ const I=X2INFO[ic]; if(!I) return; const v={crimeV,hdiV,envV}[I[2]](), o=document.createElement('div'); o.className='overlay';
  o.innerHTML=`<div class="sheet modal"><div class="memo-head"><div><small>ค่าสถานะ</small><h2>${ic} ${I[0]} ${v}</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div><p>${I[1]}</p>${qaBlock(ic)}</div>`;
  document.body.appendChild(o); o.addEventListener('click',e=>{ if(e.target===o||e.target.dataset.close) o.remove(); }); }
function notice(key,icon,who,text){ if(typeof document==='undefined'||!G) return; G.ntc=G.ntc||{}; if(key&&G.ntc[key]) return; if(key) G.ntc[key]=1; NQ.push({icon,who,text}); clearTimeout(nqT); nqT=setTimeout(noticeShow,500); }
function noticeShow(){ if(!NQ.length) return; if(document.querySelector('.overlay')||document.querySelector('.urgentmode')||Notify.centerOn()){ /* b214 · B03-T9: ป๊อปอัปรับทราบรอป้ายความสำเร็จ */ nqT=setTimeout(noticeShow,800); return; }
  const L=NQ.splice(0), o=document.createElement('div'); o.className='overlay ntcov';
  o.innerHTML=`<div class="sheet modal ntc" role="alertdialog" aria-modal="true" aria-labelledby="ntch"><div class="memo-head"><div><small>บันทึกข้อความ · แจ้งเพื่อทราบ</small><h2 id="ntch">${L.length>1?`เรื่องที่ต้องรับทราบ ${L.length} เรื่อง`:`${L[0].icon} ${esc(L[0].who)}`}</h2></div></div>${L.map(x=>`<div class="ntcitem">${L.length>1?`<b>${x.icon} ${esc(x.who)}</b>`:''}<p>${esc(x.text)}</p></div>`).join('')}<button class="u-w100 btn red" data-ntcok="1">รับทราบ</button></div>`;
  document.body.appendChild(o); const b=o.querySelector('[data-ntcok]'); b.onclick=()=>o.remove(); try{ b.focus({preventScroll:true}); }catch(e){} }
function qaRush(id){ return Math.max(2,Math.ceil(QAPC[id]()*.5)); }
function qaEv(){ const ev=G&&G.turnEvents&&G.turnEvents[evIndex]; return typeof document!=='undefined'&&!document.getElementById('ytabs')&&ev&&document.querySelector('.choices')?ev:null; }
function qaEvDo(id,b){ const ev=qaEv(); if(!ev||ev.urgent||G._qaEv===ev.id) return; const r=qaRush(id), tot=QAPC[id]()+r; if(G.pc<tot){ toast('🔒 '+whyPC(tot)); return; }
  if(!b.dataset.sure){ b.dataset.sure=1; const sm=b.querySelector('small'); if(sm) sm.textContent=`แตะอีกครั้งเพื่อยืนยัน · รวม 🎖️${tot}`; return; }
  const snap=JSON.stringify([G.pc,G.s,G.corSwY,G.eproc,G.prisonLv,G.nosalT,G.mgDone,G.visit,G.debt]); G.flash=null; QAFN[id]();
  const did=snap!==JSON.stringify([G.pc,G.s,G.corSwY,G.eproc,G.prisonLv,G.nosalT,G.mgDone,G.visit,G.debt]);
  if(!did){ toast('⚠️ '+(G.flash||'ยังทำไม่ได้ตอนนี้')); G.flash=null; return; }
  G.pc=Math.max(0,G.pc-r); G._qaEv=ev.id; const f=G.flash; G.flash=null; document.querySelectorAll('.overlay').forEach(o=>o.remove());
  toast(`⚡ สั่งการด่วนแล้ว · ค่าเร่งด่วน 🎖️${r}${f?' · '+f:''}`); checkCollapse(); if(G.over) return renderEnd(); renderEvent(); }
function tourV(){ if(G.tour===undefined) G.tour=50; return Math.round(G.tour); }
function tourInc(v){ return Math.max(-1,Math.min(3,Math.round((v-45)/12))); }
function tourTarget(){ const n=attrN(), stale=n>0&&G.tourNewY!==undefined&&G.year-G.tourNewY>4; return Math.max(15,Math.min(95,42+n*7+(G.s.img-50)*.4-(envV()>60?5:0)-(crimeV()>60?4:0)-(stale?4:0))); }
function tourYear(){ const n=attrN(); if(G.tourN===undefined){ G.tourN=n; if(n) G.tourNewY=G.year; } if(n>G.tourN) G.tourNewY=G.year; G.tourN=n;
  const v0=tourV(); G.tour=v0+(tourTarget()-v0)*.5; const v=tourV(), inc=tourInc(v);
  if(inc) G.s.cash=clamp(G.s.cash+inc); if(v>=65) G.s.eco=clamp(G.s.eco+1);
  const R={}; attrList().forEach(a=>R[a.r]=(R[a.r]||0)+.5); if(Object.keys(R).length) bumpRegion(R);
  const stale=n>0&&G.tourNewY!==undefined&&G.year-G.tourNewY>4, m=`🧳 ททท. รายงาน: นักท่องเที่ยว ${v>v0?'เพิ่มขึ้น':v<v0?'ลดลง':'ทรงตัว'} (ดัชนี ${v}) · ${inc>0?`รายได้เข้าคลัง 🏦+${inc}`:inc<0?'รายได้ท่องเที่ยวไม่พอค่าโปรโมต 🏦−1':'รายได้เท่าค่าใช้จ่าย'}${!n?' · ยังไม่มีแหล่งท่องเที่ยวใหม่ให้ขาย':stale?' · เพื่อนบ้านเปิดของใหม่ นักท่องเที่ยวเริ่มเบื่อของเดิม':''}`;
  b10msg(m); return m; }


/* =================== b128: วาระต่อปี = มาตรฐาน AGMIN + แทรกได้ · รวมไม่เกิน AGCAP =================== */
function agOT(e){ return !!e&&(e.ot||/^⏱️ วาระ OT/.test(e.yr||'')); }
function agReg(e){ return !!e&&!agOT(e)&&!(typeof isElecEv==='function'&&isElecEv(e)); } /* b129: วาระ OT เป็นการตัดสินใจของผู้เล่น ไม่นับในกติกาจำนวนวาระ */
function agTotal(){ return (G.turnEvents||[]).filter(agReg).length; }
function agBase(e){ return agReg(e)&&!(typeof insOf==='function'&&insOf(e))&&!e.houseX; }
/* ระหว่างปี: ถ้าแทรกจนเกิน AGCAP เลื่อนเรื่องที่ยังไม่ได้พิจารณาและเลื่อนได้ไปปีหน้า (เรื่องที่ต้องเกิดตามกฎ เช่น ญัตติ รัฐประหาร วาระต่อเนื่อง ไม่ถูกเลื่อน) */
/* b242: เรื่องที่เลื่อนไปปีหน้าได้ · เรื่องที่เกิดจากการลงพื้นที่ของผู้เล่นเลื่อนเป็นลำดับสุดท้าย · ร่างที่ผู้เล่นยื่นเองไม่ถูกเลื่อน แต่ยื่นเพิ่มไม่ได้เมื่อแฟ้มครบ AGCAP และไม่เหลือเรื่องให้เลื่อน */
function agUsr(e){ return !!e&&!!(e.visit||/^vis_|^visit/.test(e.id||'')); }
function agMov(e,i){ return i>evIndex&&agReg(e)&&!agHard(e)&&!e.secdeath&&!e.system; }
function agFullWhy(){ if(!G||G.elecMode) return ''; const need=agTotal()+1-AGCAP; return need>0&&(G.turnEvents||[]).filter(agMov).length<need?`📂 แฟ้มปีนี้ครบ ${AGCAP} วาระแล้ว ยื่นเรื่องนี้ได้ปีหน้า`:''; }
function agCnt(){ return `${Math.min(agTotal(),AGCAP)}/${AGCAP}`; }
function agEnforce(){ const E=G&&G.turnEvents; if(!E||G.elecMode) return; let over=agTotal()-AGCAP; if(over<=0) return; const moved=[];
  for(const last of [0,1]) for(let i=E.length-1;i>evIndex&&over>0;i--){ const e=E[i]; if(!agMov(e,i)||(!last&&agUsr(e))) continue; E.splice(i,1); over--; moved.push(e); (G.reQ=G.reQ||[]).push({y:G.year+1,ev:{...e,_deferred:1,yr:'⏩ เลื่อนมาจากปีก่อน (แฟ้มเต็ม) · '+(e.yr||'')}}); }
  if(moved.length&&typeof document!=='undefined') toast(`📂 เลขาฯ: แฟ้มปีนี้แน่นแล้ว เลื่อน ${moved.map(e=>`"${cutQ(String(e.title||''),30)}"`).join(', ')} ไปพิจารณาปีหน้า`); }
/* 2) พาไปแล้วบอกว่าทำอะไรต่อ: กล่อง 👉 ทำต่อ เหนือจุดที่ต้องทำ */
function goGuide(el,txt){ try{ document.querySelectorAll('.goguide').forEach(x=>x.remove()); if(!el) return; let t=el.closest('.mcard,.opt,.prow,.lvrow,.row,.capr,.btrow')||el; if(t!==el&&t.getBoundingClientRect().height>160) t=el; const lab=(el.matches('button')?el:el.querySelector('button'))||null, nm=lab?lab.textContent.replace(/\s+/g,' ').trim().slice(0,36):'';
  const msg=txt||(nm?`กด "${nm}" ที่กระพริบอยู่`:'ดูรายการที่กระพริบอยู่ แล้วเลือกทำ'); t.insertAdjacentHTML('beforebegin',`<div class="infobox goguide" role="status"><b>👉 ทำต่อ:</b> ${esc(msg)}</div>`); }catch(e){} }
function hudMode(){ return hudCompactOn()&&!hudIsEvent()?'c':hudOpen?'d':'n'; }
function hudBtnSync(){ const h=document.querySelector('.hud'); if(!h) return; const b=h.querySelector('[data-hud]'); if(!b) return; let m=hudMode(); if(m==='d'&&hudIsEvent()) m='d'; const [i,t]=m==='d'&&hudIsEvent()?['▴','แถบสถานะแบบปกติ']:HUDM[m]; b.textContent=i; b.setAttribute('aria-label',t); b.title=t; }
/* 2) สัญญาหาเสียงที่ยื่นร่างได้: รวมเป็นเรื่องเดียว มีปุ่มยื่นร่างแยกตามชื่อนโยบาย */
function saPromOpen(){ const PB=G.promBill||{}; return (G.promises||[]).filter(p=>!p.done&&PB[p.id]!==G.year&&PRD[p.id]&&!PRD[p.id].nobtn&&!PRD[p.id].auto&&p.id!=='evote'); }
/* ป้ายลอย: ไม่ต้องมีปุ่ม "พาไปที่ปุ่ม" แล้ว เพราะเลื่อนถึงให้เลย */

/* =================== b133: จัดหน้าวาระใหม่ตามลำดับความสำคัญ · HUD 2 ระดับ (ย่อเล็กมาก/ย่อเล็ก) · แจ้งเตือนไม่ซ้ำ · ปุ่มล่างกล่องเต็มกว้างทุกที่ · การ์ดเลขาฯ อ่านง่าย =================== */
/* ---- 1) หน้าวาระ: หัว → ชื่อ/คำอธิบาย → กล่องข้อมูลประกอบวาระ (เช่น ที่มา ส.ว.) → กล่อง "ก่อนตัดสินใจ" (รายงาน · ความเห็น · เลขาฯ ใกล้ตัวเลือกที่สุด) → ตัวเลือก ---- */
function evLayout(){ const s=$app&&$app.querySelector('.sheet.pg-event'); if(!s||s.dataset.lay) return; s.dataset.lay=1; const ch=s.querySelector(':scope > .choices'); if(!ch) return; const desc=s.querySelector(':scope > .ev-desc');
  /* ป้ายบนหัวที่ซ้ำกับกล่อง ส.ว. ให้สั้นลง */
  const yr=s.querySelector(':scope > .yr'); if(yr&&s.querySelector('.senintro')){ yr.textContent=yr.textContent.split(' · ')[0]; }
  /* b180: วาระแทรกจากสัญญาหาเสียง บอกที่มาครั้งเดียวที่หมวด (เดิมซ้ำ 3 ที่ #20) */
  try{ const ev0=G.turnEvents&&G.turnEvents[evIndex]; if(ev0&&ev0.billOf){ const y0=s.querySelector(':scope > .yr'); if(y0) y0.remove(); s.querySelectorAll(':scope > .inswhy').forEach(x=>x.remove()); } }catch(e){}
  /* b180: บรรทัดใต้หมวดที่พูดซ้ำกับหมวด (เช่น "วาระที่แก้ได้ด้วยภาษี" ใต้ "การคลัง: แก้ด้วยนโยบายภาษี") ไม่ต้องแสดง */
  try{ const cat=s.querySelector(':scope > .cat'); if(yr&&cat&&!/\d/.test(yr.textContent)){ const a=yr.textContent.replace(/\s/g,''), b=cat.textContent.replace(/\s/g,''); let dup=false; for(let i=0;i+4<=a.length&&!dup;i++) if(b.includes(a.slice(i,i+4))&&/[ก-๙]{4}/.test(a.slice(i,i+4))) dup=true; if(dup) yr.remove(); } }catch(e){}
  s.querySelectorAll(':scope > .advbox').forEach(x=>x.remove()); /* b237 · ข้อมูลประกอบทุกชนิด (คำเตือน · วิกฤตโลก · รากฐาน · วุฒิสภา · ความน่าเชื่อถือรายงาน · เลขาฯ) อยู่บนพื้นรองเดียวกัน เบากว่าการ์ดตัวเลือก · ส.ว. ย่อเหลือบรรทัดเดียว */ const parts=['.al','.gcrban','.foundbox','.senintro','.intelbar','.nmhint'].flatMap(q=>[...s.querySelectorAll(':scope > '+q)]).filter(x=>x.textContent.trim()); if(!parts.length) return;
  const box=document.createElement('section'); box.className='infobox prebox'; box.setAttribute('aria-label','ข้อมูลก่อนตัดสินใจ'); box.innerHTML='<small class="prebh">ℹ️ ข้อมูลประกอบการตัดสินใจ</small>'; parts.forEach(x=>{ if(x.classList.contains('intelbar')){ x.classList.remove('intelbar'); x.classList.add('intelrow');
    /* b180: แถวเดียว กระชับ · คำอธิบายย้ายไปเป็น title (#15/#50) */ const sm=x.querySelector('small'); if(sm){ x.title=sm.textContent; sm.remove(); } const sp=x.querySelector('span'); if(sp) sp.innerHTML=sp.innerHTML.replace('รายงานจากหน่วยงาน · ความน่าเชื่อถือ','ความน่าเชื่อถือรายงาน'); const ig=x.querySelector('#intelgo'); if(ig) ig.innerHTML=ig.innerHTML.replace('สั่งตรวจสอบเพิ่มเติม','ตรวจสอบเพิ่ม'); }
    box.appendChild(x); }); ch.before(box);
  const cw=box.querySelector('.capwhere'); if(cw) cw.remove(); }
/* ---- 2) HUD เหลือ 2 ระดับ: ย่อเล็กมาก (แถวเดียว) / ย่อเล็ก ใช้ได้ทุกหน้า ---- */
function hudXs(){ try{ if(typeof document!=='undefined'&&document.querySelector('#app .pg-event')) return false; /* b180: หน้าพิจารณาวาระใช้ HUD เต็มพร้อมชื่อเสมอ (#13) */ return localStorage.getItem('pm_hudm')!=='s'; }catch(e){ return true; } }
/* ---- 4) ปุ่มที่เป็นตัวสุดท้ายของกล่อง (ไม่มีอะไรต่อ ไม่มีปุ่มอื่นในแถวเดียวกัน) ยาวเต็มกล่อง ทุกหน้า ทุกป๊อปอัป ---- */
function isBoxEl(el){ const cs=getComputedStyle(el); const bw=parseFloat(cs.borderTopWidth)+parseFloat(cs.borderBottomWidth)+parseFloat(cs.borderLeftWidth); const a=(cs.backgroundColor.match(/[\d.]+/g)||[])[3]; const bg=cs.backgroundColor!=='transparent'&&!(a!==undefined&&+a===0); return (bw>0&&cs.borderStyle!=='none')||bg; }
function fitBottomBtns(root){ if(!root||typeof getComputedStyle==='undefined') return; root.querySelectorAll('button.lvb,button.btn,button.sabtn').forEach(b=>{ try{ if(b.classList.contains('u-btmfull')||b.closest('.hud,.choices,.tabs,#ytabs,.catnav,.qrow,.secbar,.cabquick,.cpills,.saact,.memo-head,.sadock,.secdock,.toast,.coachpop,.bstep.done')||b.matches('.hbtn,.saskip,.cabbtn,[data-close]')) return;
   let el=b, box=null; for(let k=0;k<4;k++){ const p=el.parentElement; if(!p||p.matches('.sheet,#app,.tabbody,.overlay,body,.memo-body')) break; if(p.lastElementChild!==el) return; if(isBoxEl(p)){ box=p; break; } el=p; } if(!box) return;
   const br=b.getBoundingClientRect(); if(!br.width) return; const mates=[...box.querySelectorAll('button,a,input,select')].filter(x=>x!==b&&x.getBoundingClientRect().width&&Math.abs(x.getBoundingClientRect().top-br.top)<8); if(mates.length) return;
   const pcs=getComputedStyle(b.parentElement); if(pcs.display==='grid') return; b.classList.add('u-btmfull'); }catch(e){} }); }
function softGain(b,d){ return (d<=0||b<SOFTAT)?d:d*Math.max(.2,1-(b-SOFTAT)/30); }
/* 3) ความชอบธรรมสูง กองทัพไม่กล้าเคลื่อน */
function legit(){ return Math.round((2*G.s.law+G.s.pop+(G.trust??50))/4); }
function coupDeter(E){ const i=E.findIndex(e=>/^coup/.test(String(e.id||''))); if(i<0) return false; const L=legit(), keep=L>=70?.35:L>=60?.65:1; if(Math.random()>keep){ E.splice(i,1); G.coupDeter=G.year; return true; } return false; }
/* b138 · ความเครียดมีผลทุกระดับ: สดชื่น (<40) · ปกติ · เครียดสะสม (65+) · เครียดจัด (80+) */
function stressFx(){ const v=stressV(), out=[]; if(G.secDead) return out; const co=(G.coalition||[]).filter(id=>G.pty[id]);
  if(v<40){ G.pc=pcClamp(G.pc+3); out.push(`😌 ${secTitle()}: ${sx('"ช่วงนี้ท่านดูสดชื่น ตัดสินใจเฉียบ ทีมงานทำงานลื่น{k}" · ทุนการเมือง +3')}`); }
  else if(v>=STRESS_MAX){ G.pc=Math.max(0,G.pc-8); G.s.stab=clamp(G.s.stab-1); co.forEach(id=>G.pty[id].h=clamp(G.pty[id].h+3));
    out.push(`😵 ${secTitle()}: ${sx('"ท่านหงุดหงิดใส่พรรคร่วมในที่ประชุมหลายครั้ง ทีมงานต้องรับหน้าแทน{k}" · ทุนการเมือง −8 · พรรคร่วมไม่พอใจเพิ่ม')}`);
    if(G.sickY!==G.year+1&&Math.random()<.3+(v-STRESS_MAX)/50){ G.sickY=G.year+1; G.sickDone=0; G.sickStress=1; out.push(`🩺 หมอประจำตัว: "ร่างกายท่านส่งสัญญาณเตือนแล้วครับ ถ้ายังไม่พัก ปีหน้าเสี่ยงล้มป่วย"`); } }
  else if(v>=STRESS_HI){ G.pc=Math.max(0,G.pc-4); co.forEach(id=>G.pty[id].h=clamp(G.pty[id].h+1)); out.push(`😣 ${secTitle()}: ${sx('"ช่วงนี้ท่านเหนื่อยจนงานช้าลง{k}" · ทุนการเมือง −4')}`); }
  return out; }
function reliefOf(ev,ch,res){ if(!ch||!res||G.over) return null; const id=String(ev&&ev.id||'');
  if(ch.elec!==undefined){ if(G.relElecY===G.year) return null;
   /* b223: ข้อความต้องรู้ผลก่อน · ฝ่ายค้านลุ้นผลในชั้นนอก (ตัวห่อท้าย main.js) · แพ้หรือยังรวมเสียงไม่เสร็จ = ไม่โล่งอก · ครั้งแรกกับกลับมาอีกสมัยใช้คำต่างกัน */
   if(G.oppElec) return null; const first=G.elecMode&&G.elecMode.first&&!G.oppDone; if(first&&(G.seats.gov||0)<251) return null;
   const wasPM=G.pmEver||(!first&&!G._oppJustWon); G.relElecY=G.year; G.pmEver=1; return [12,wasPM?'ชนะเลือกตั้ง ได้กลับเข้าทำเนียบอีกสมัย':'ชนะเลือกตั้ง ได้เข้าทำเนียบเป็นครั้งแรก']; }
  if(ch.nc&&ch.nc!=='dissolve') return [10,'รอดมติไม่ไว้วางใจ'];
  if((ev.coup||/^coup/.test(id))&&res.ok) return [8,'ผ่านวิกฤตรถถังมาได้'];
  if(ev.urgent&&res.ok) return [2,'คุมวิกฤตเฉพาะหน้าได้'];
  if(ch.legis&&res.ok&&res.leg!=='fail'&&res.leg!=='pending'&&!LEGFAIL.test(res.h||'')&&(costOf(ch)>=8||ev.big)) return [4,'ผลักร่างสำคัญผ่านสภา']; /* b223c: ร่างถูกตีตก/ยังรอ ส.ว. ไม่ใช่ความโล่งอก (เดิม res.ok ยังเป็นจริงตอนสภาคว่ำร่าง) */
  return null; }
/* วาระที่เห็นได้ตอนเครียดจัด (ใช้ร่วมกับหน้าวาระ) */
function stressKeep(ev){ const sickF=G.sickForce===G.year; if((stressV()<STRESS_MAX&&!sickF)||(ev.system&&typeof stressSysOk==='function'&&!stressSysOk(ev))||ev.coup||ev.urgent||!ev.c||ev.c.length<3) return null;
  if(!ev._sp||ev._sp.y!==G.year){ const idx=ev.c.map((_,i)=>i), gi=idx.filter(i=>GREYK.includes(ev.c[i].k)); let keep; if(gi.length&&Math.random()<.65){ const g=pick(gi); keep=[g,pick(idx.filter(i=>i!==g))]; } else keep=shuffle(idx.slice()).slice(0,2); ev._sp={y:G.year,keep:keep.sort((a,b)=>a-b),all:false}; }
  return ev._sp.all?null:ev._sp.keep; }
/* 4) มติไม่ไว้วางใจ: วิปรัฐบาลประเมินเสียงของแต่ละทาง (สูตรเดียวกับตอนลงมติ ไม่รวมดวง ±25) */
function ncEst(c){ if(!c||!c.nc||c.nc==='dissolve') return null; const mat=ncMaterial().slice(0,5).reduce((a,l)=>a+l.sev,0);
  const sw=c.nc==='speech'?(G.s.law+G.s.pop-100)/2.5+Math.max(0,(55-G.s.cor)/1.5)+((G.trust??50)-50)/3:c.nc==='buy'?30:25;
  const def=G.coalition.reduce((a,id)=>a+(((G.pty[id].h-(c.nc==='deal'?20:0))>65)?G.seats[id]*.6:0),0);
  return Math.round(coalSeats()-250-def+sw-Math.min(45,mat*4)); }
/* b138: วิปฯ นับเสียงได้แค่คร่าวๆ คลาดตามความน่าเชื่อถือของรายงาน (สั่งตรวจสอบเพิ่มเติม = แม่นขึ้น) ไม่ใช่คำใบ้ */
function whipErr(ev){ const rel=typeof relV==='function'?relV():50, I=ev&&typeof b10==='function'&&b10().intel?(b10().intel[ev.id]||{}):{}; const e=Math.round((100-rel)/2.5); return I.v?Math.round(e/3):e; }
function whipEst(ev,c){ const m=ncEst(c); if(m==null) return null; const e=whipErr(ev); if(!e) return m; const h=(typeof hsh==='function'?hsh(String(ev&&ev.id)+c.nc+G.year):7); return m+(h%(2*e+1))-e; }
function ncWhip(c,ev){ if(!c||!c.nc) return null; if(c.nc==='dissolve') return ['info','🗳️ ไม่มีการลงมติ · เลือกตั้งใหม่'];
  const m=ev?whipEst(ev,c):ncEst(c); return m>25?['ok','🗳️ วิปฯ นับได้: น่าจะรอด']:m>-10?['warn','🗳️ วิปฯ นับได้: สูสี']:['bad','🗳️ วิปฯ นับได้: น่าห่วง']; }
/* 6) ระดับผลงาน + แนวทางที่ประเทศเป็น (b246) */
const wayVal=k=>k==='hdi'?hdiV():k==='debt'?(G.debt||0):(G.s[k]??0), wayNm=k=>k==='hdi'?'🎓 การพัฒนาคน':STATS[k].i+' '+STATS[k].n;
/* แนวทางของประเทศตอนนี้: จำนวนที่เลือกจริงเทียบกับโอกาสที่มีให้เลือก (อ่านจาก G.tags เซฟเก่าใช้ได้ทันที) */
function wayState(){ const T=G.tags||{}, L=WAYS.map(W=>{ const v=W.tags.reduce((a,t)=>a+(T[t]||0),0); return {W,v,w:v/W.base}; }), n=L.reduce((a,x)=>a+x.v,0), S=L.reduce((a,x)=>a+x.w,0)||1; L.forEach(x=>x.sh=x.w/S); L.sort((a,b)=>b.w-a.w);
  const sh=L[0].sh, lv=n<WAYMIN?0:sh>=.38?4:sh>=.3?3:sh>=.22?2:1; return {L,n,lv,W:lv<2?WAYMIX:L[0].W,sec:lv>1&&L[1].v?L[1].W:null}; }
function wayMarks(W){ return W.mk.map(([k,c,t])=>{ const v=Math.round(wayVal(k)), gap=c==='≥'?t-v:v-t; return {k,c,t,v,ok:gap<=0,p:Math.max(0,Math.min(1,1-gap/20))}; }); }
function devCrit(){ const s=G.s, di=devIndex(); return [['📊 ดัชนีการพัฒนา',di,'≥',55,di>=55],['📈 เศรษฐกิจ',s.eco,'≥',62,s.eco>=62],['⚖️ นิติธรรม',s.law,'≥',55,s.law>=55],['🕳️ คอร์รัปชัน',s.cor,'≤',45,s.cor<=45],['🌏 ความเชื่อมั่นโลก',s.intl,'≥',50,s.intl>=50]]; }
function wayRows(L){ return L.map(([n,v,c,t,ok])=>`<div class="gi ${ok?'ok':''}"><span class="gs" aria-label="${ok?'ถึงเกณฑ์':'ยังไม่ถึงเกณฑ์'}">${ok?'✅':'⬜'}</span><span class="gl">${n}</span><span class="gv"><b>${Math.round(v)}</b> <small>${c==='≥'?'ควรได้':'ไม่เกิน'} ${t}</small></span></div>`).join(''); }
const wayMkRows=W=>wayRows(wayMarks(W).map(m=>[wayNm(m.k),m.v,m.c,m.t,m.ok]));
const wayDots=lv=>`<span class="waydots" data-l="${lv}" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`;
/* คะแนนผลงานวัดในแบบของแนวทางนั้นเอง: ความชัด 30 · ตัวชี้ผล 45 · มรดก 25 */
function wayScore(){ const X=wayState(), M=wayMarks(X.W), leg=(()=>{ try{ return legacyScore(); }catch(e){ return 50; } })(); return {X,M,leg,v:Math.round(WAYPT[X.lv]+M.reduce((a,m)=>a+m.p*15,0)+leg*.25)}; }
const isDevRun=r=>r.dev===undefined?r.grade==='S':!!r.dev;
/* บรรทัดผลลัพธ์ของรัฐบาล ใช้ร่วมกันทั้งบันทึกประวัติศาสตร์และหน้าจบ */
function endHeadTxt(){ if(isDeveloped()) return '🇹🇭 พาประเทศก้าวสู่ประเทศพัฒนาแล้ว'; if(G.over) return (COLLAPSE[G.over]||{}).t||''; const W=wayState().W; return `${W.i} ทิ้งประเทศไว้ในแบบ ${W.n}`; }
function endGrade(){ const dev=isDeveloped(), full=!G.over&&G.year>TOTAL_YEARS, Z=wayScore(), X=Z.X, met=Z.M.filter(m=>m.ok).length;
  const g=full?(Z.v>=WAYS_S?['S','ไปได้สุดทางในแบบของท่าน']:Z.v>=WAYS_A||dev?['A','แนวทางของท่านออกผลชัด']:['B','ครบ 4 สมัย แต่แนวทางยังออกผลไม่เต็มที่']):met>=2&&X.lv>1?['C','พ้นตำแหน่งกลางทาง แต่แนวทางเริ่มออกผล']:['D','พ้นตำแหน่งกลางทาง'];
  return {g,st:[X.W.i,X.W.n,X.W.d],dev,Z}; }
const WAYS_S=86, WAYS_A=68;
function scStore(){ try{ const o=JSON.parse(localStorage.getItem('pm_scenes')||'null'); if(o&&o.v===1&&o.got) return o; }catch(e){} return {v:1,got:{}}; }
function scSave(o){ try{ localStorage.setItem('pm_scenes',JSON.stringify(o)); }catch(e){} }
function runId(){ if(!G) return ''; if(!G.runId) G.runId='r'+(typeof hsh==='function'?hsh(String(G.name)+'|'+((G.sec||{}).name||'')+'|'+(G.home||'')+'|'+(G.sickY||'')).toString(36):'0')+(G.year>1?'L':''); return G.runId; }
/* ปลดได้ครั้งเดียวต่อรัฐบาล · โหลดเซฟเก่าแล้วเล่นช่วงเดิมซ้ำ จะไม่นับซ้ำและไม่เด้งซ้ำ (ผูกกับรหัสรัฐบาล) */
function sceneGot(id,ctx){ const S=SCMAP[id]; if(!S||!G) return false; G.scenes=G.scenes||[]; if(G.scenes.some(x=>x.id===id)) return false;
  G.scenes.push({id,year:G.year,ctx:String(ctx||'').slice(0,90)}); let fresh=true; if(typeof localStorage!=='undefined'){ const o=scStore(), rid=runId(); let g=o.got[id]; if(!g) g=o.got[id]={n:0,nm:G.name||'',y:typeof realY==='function'?realY(G.year):G.year,at:Date.now(),runs:[]}; g.runs=g.runs||[];
    if(g.runs.includes(rid)) fresh=false; else { g.runs.push(rid); if(g.runs.length>40) g.runs=g.runs.slice(-40); g.n=(g.n||0)+1; } scSave(o); }
  if(fresh){ _scQ.push(id); if(typeof document!=='undefined') setTimeout(scFlush,400); } if(typeof achEval==='function') setTimeout(()=>achEval('live'),0); return true; }
function scSafe(f){ try{ return f(); }catch(e){ return false; } }
function scTarget(){ const H=document.querySelector('.hud'); if(!H) return null; const nm=H.querySelector('.hud-top > b'); if(nm&&nm.offsetParent) return nm; return H.querySelector('.yrpill')||H; }
function scFlush(){ if(typeof document==='undefined'||!_scQ.length||_scBusy>Date.now()) return; if(document.querySelector('.sheet.pg-event .choices')||document.querySelector('.achpop')||Notify.bigOn()){ setTimeout(scFlush,1200); return; } const ids=[...new Set(_scQ.splice(0))].filter(id=>SCMAP[id]); if(!ids.length) return;
  const L=ids.map(id=>SCMAP[id]).sort((a,b)=>b.t-a.t);
  /* ได้หลายรายการพร้อมกัน: ป้ายแรก = ระดับสูงสุด · ป้ายที่สอง = รวมที่เหลือ */
  const show=L.length>2?[[L[0]],L.slice(1)]:L.map(x=>[x]); /* b148: ได้พร้อมกันหลายรายการ แสดงไม่เกิน 2 ป้าย (สูงสุด 1 + รวมที่เหลือ) */
  const step=L.length>1?2300:(L[0].t>=4?5100:L[0].t>=3?4300:3500); _scBusy=Date.now()+show.length*step+900;
  show.forEach((G2,k)=>setTimeout(()=>scCard(Array.isArray(G2[0])?G2[0]:G2,L.length>1),k*step));
  setTimeout(scFlush,show.length*step+950); }
function arcLoad(){ try{ const o=JSON.parse(localStorage.getItem('pm_archive')||'null'); if(o&&o.v===1&&Array.isArray(o.runs)) return o; }catch(e){} return {v:1,runs:[]}; }
function arcSave(o){ try{ localStorage.setItem('pm_archive',JSON.stringify(o)); }catch(e){} }
function achLoad(){ if(typeof localStorage==='undefined'||_achNoStore) return _achMemo||(_achMemo={v:1,got:{}}); try{ const o=JSON.parse(localStorage.getItem('pm_ach')||'null'); if(o&&o.v===1&&o.got) return o; }catch(e){ return _achMemo||(_achMemo={v:1,got:{}}); } return {v:1,got:{}}; }
function achSave(o){ if(typeof localStorage==='undefined'){ _achMemo=o; return; } try{ localStorage.setItem('pm_ach',JSON.stringify(o)); }catch(e){ _achNoStore=true; _achMemo=o; } }
function runHas(id){ return (G.scenes||[]).some(x=>x.id===id); }
function legRank(){ try{ const me=myLegacy(); return LEGENDS.filter(L=>L.sc>me).length+1; }catch(e){ return 99; } }
/* ACHS อยู่ในทะเบียน b144 */
function runSnap(){ const E=endGrade(), N=(()=>{ try{ return pmNick(); }catch(e){ return {n:''}; } })(), C=(()=>{ try{ return legacyCats(); }catch(e){ return []; } })();
  const top=C.filter(c=>!c.neg).sort((a,b)=>b.v-a.v)[0], neg=C.filter(c=>c.neg&&c.v>=55).map(c=>c.n);
  return {id:Date.now().toString(36), at:Date.now(), nm:G.name||'', y0:typeof realY==='function'?realY(1):0, yrs:G.over?Math.max(1,G.year-1):Math.min(G.year,TOTAL_YEARS), over:G.over||'', full:!G.over&&G.year>TOTAL_YEARS,
   grade:E.g[0], gradeN:E.g[1], dev:E.dev?1:0, style:E.st[1], styleI:E.st[0], nick:N.n||'', top:top?top.i+' '+top.n:'', neg, sc:(G.scenes||[]).map(x=>x.id), scY:(G.scenes||[]).map(x=>x.year),
   strikes:(G.strikeLog||[]).length+(G.strikes||0), stMax:G.stMax||0, force:G.forceN||0, kept:(G.kept||0)+(G.promises||[]).filter(p=>p.done).length, broken:G.broken||0,
   loan:(G.ach||[]).some(a=>/^กู้เงินจาก/.test(a.t)), her:(G.herDone||[]).length, rank:legRank(), di:devIndex(), newAch:[]}; }
/* เรียกครั้งเดียวต่อรัฐบาลตอนหน้าจบเกม */
function archiveRun(){ if(!G||G.archived) return G&&G._arc||null; G.archived=1; const r=runSnap(), A=arcLoad(); A.runs.unshift(r); if(A.runs.length>30) A.runs.length=30;
  arcSave(A); G._arc=r; r.newAch=achEval('end',r,A); A.runs[0].newAch=r.newAch; arcSave(A); return r; }
/* ตรวจที่เดียว: live = ระหว่างเกม · end = ตอนจบรัฐบาล (ตรวจทุกข้อ) · ได้แล้วไม่ได้ซ้ำทุกกรณี (บันทึกแยกจากเซฟเกม) */
function achEval(phase,r){ if(!G||G.preElection&&phase==='live') return []; const X=achLoad(), out=[];
  ACHS.forEach(a=>{ if(X.got[a.id]) return; if(phase==='live'&&a.when!=='live') return; if(phase==='live'&&G.over) return; let ok=false; try{ ok=!!a.f(r||{}); }catch(e){} if(!ok) return;
    X.got[a.id]={at:Date.now(),no:typeof govNo==='function'?govNo():0,sx:G.gender||'',nm:G.name||'',y:typeof realY==='function'?realY(Math.min(G.year,TOTAL_YEARS)):G.year,run:typeof runId==='function'?runId():''}; out.push(a.id); });
  if(out.length){ achSave(X); _achQ.push(...out); if(typeof document!=='undefined') setTimeout(achShow,600); } return out; }
function decorYear(){ if(!G||G.over||G.preElection) return null; const lv=G.decor||0; if(lv>=DECOR.length) return null;
  const cap=Math.ceil(Math.min(G.year,TOTAL_YEARS)/4); if(lv>=cap) return null;
  const why=(G.strikes||0)>0?'ระหว่างตรวจสอบเรื่องจริยธรรมของท่าน':(typeof legit==='function'&&legit()<DECOR_LEGIT)?'สังคมยังตั้งคำถามกับความชอบธรรมของรัฐบาล':'';
  if(why) return `🏵️ สำนักเลขาธิการคณะรัฐมนตรีแจ้ง: เรื่องเสนอขอพระราชทานเครื่องราชอิสริยาภรณ์ของท่านปีนี้ถูกพักไว้ ${why}${G.year>=TOTAL_YEARS?'':' · จะเสนอใหม่ปลายปีหน้า'}`;
  G.decor=lv+1; const D=DECOR[lv]; if(G.decor===DECOR.length) sceneGot('mpc');
  return `🏵️ สำนักเลขาธิการคณะรัฐมนตรีแจ้ง: ท่านได้รับพระราชทานเครื่องราชอิสริยาภรณ์ชั้น${D.n} (${D.ab})${(G.royNear??40)>=60?' · พิธีรับพระราชทานจัดอย่างสมพระเกียรติที่ทำเนียบรัฐบาล':''}`; }
function popN(){ return (G.log||[]).filter(l=>l.k==='populist'&&l.ok!==false).length; }
/* b214 · B03-T9: ประตูแจ้งเตือนกลาง (ใช้ร่วมกันทุกชนิด) · ระหว่างป้ายความสำเร็จ/เกียรติประวัติ หรือแอนิเมชันใหญ่กลางจอกำลังแสดง แจ้งเตือนอื่นรอคิวตามลำดับความสำคัญ
   ไม่ทิ้งเงียบ · กันซ้ำด้วย key · รอนานสุด 15 วินาทีแล้วปล่อย (ไม่ค้างวนไม่จบ) · ตั้งค่าลดการเคลื่อนไหวก็ใช้คิวเดียวกัน */
const Notify={ L:[], keys:new Set(), _tm:0,
  centerOn(){ return typeof document!=='undefined'&&!!document.querySelector('.achpop,.scfly'); },
  bigOn(){ return typeof document!=='undefined'&&!!document.querySelector('.mo-layer.mo-l2,.mo-layer.mo-l3'); },
  wait(fn,key,pri,alsoBig){ if(typeof document==='undefined'||this._run) return false; if(!(this.centerOn()||(alsoBig&&this.bigOn()))&&!this.L.length) return false; if(key&&this.keys.has(key)) return true; if(key) this.keys.add(key);
    this.L.push({fn,key,pri:pri||0,at:Date.now(),big:!!alsoBig}); this.L.sort((a,b)=>b.pri-a.pri||a.at-b.at); this.arm(); return true; },
  arm(d){ if(this._tm) return; this._tm=setTimeout(()=>{ this._tm=0; this.pump(); },d||300); },
  pump(){ const it=this.L[0]; if(!it) return; const stale=Date.now()-it.at>15000; if(!stale&&(this.centerOn()||(it.big&&this.bigOn()))){ this.arm(); return; }
    this.L.shift(); if(it.key) this.keys.delete(it.key); this._run=true; try{ it.fn(); }catch(e){} this._run=false; if(this.L.length) this.arm(it.big?400:250); } };
function achShow(){ if(typeof document==='undefined'||!_achQ.length) return; if(_achBusy>Date.now()) return setTimeout(achShow,_achBusy-Date.now()+50);
  if(document.querySelector('.sheet.pg-event .choices')||document.querySelector('.scfly,.endcine')||CUT.on||Notify.bigOn()||_scQ.length||_scBusy>Date.now()) return setTimeout(achShow,1200);
  const a=ACHMAP[_achQ.shift()]; if(!a) return achShow(); const T=SCTIER[a.t], big=a.t>=3||a.hidden, red=typeof Motion!=='undefined'&&Motion.reduced();
  const el=document.createElement('div'); el.className=`achpop${a.hidden?' secret':''}${big?' big':''}`; el.dataset.aid=a.id; el.setAttribute('role','status');
  el.innerHTML=`<span class="achic" aria-hidden="true">${a.i}</span><div><small>${a.hidden?'🏆 ปลดล็อกความสำเร็จลับ!':'🏆 ปลดล็อกความสำเร็จ!'} · ${T[0]} ${T[1]}</small><b>${esc(a.n)}</b></div>`;
  document.body.appendChild(el); _achBusy=Date.now()+(big?7500:6000);
  const close=()=>{ if(!el.isConnected) return; _achBusy=Date.now()+250; if(red){ el.remove(); setTimeout(achShow,300); return; } el.animate([{opacity:1},{opacity:0,transform:'translate(-50%,calc(-50% - 12px))'}],{duration:220,fill:'forwards'}).onfinish=()=>{ el.remove(); setTimeout(achShow,250); }; };
  el.onclick=close; setTimeout(close,big?7000:5500);
  if(!red){ el.animate([{opacity:0,transform:'translate(-50%,calc(-50% + 16px)) scale(.96)'},{opacity:1,transform:'translate(-50%,-50%) scale(1)'}],{duration:320,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'});
    if(big){ const ic=el.querySelector('.achic'); ic.animate([{transform:'scale(.4) rotate(-20deg)'},{transform:'scale(1.25) rotate(6deg)',offset:.6},{transform:'scale(1) rotate(0)'}],{duration:700,easing:'ease-out'});
      el.animate([{boxShadow:'0 0 0 0 rgba(201,162,74,.0)'},{boxShadow:'0 0 0 10px rgba(201,162,74,.35)',offset:.4},{boxShadow:'0 0 0 18px rgba(201,162,74,0)'}],{duration:1400,delay:200});
      const st=el.querySelector('.achstamp'); if(st) st.animate([{opacity:0,transform:'rotate(-14deg) scale(2.2)'},{opacity:1,transform:'rotate(-8deg) scale(1)'}],{duration:420,delay:350,easing:'cubic-bezier(.3,1.6,.6,1)',fill:'backwards'}); } } }
function honFilter(k){ _hf=k; const W=document.querySelector('.honlist'); if(!W) return; W.dataset.hfon=k; document.querySelectorAll('.hfchip').forEach(b=>{ const on=b.dataset.hf===k; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); });
  W.querySelectorAll('[data-hcat]').forEach(e=>{ const c=e.dataset.hcat; e.hidden=!(k==='all'||c===k||(k==='sc'&&c.startsWith('s-'))); });
  W.querySelectorAll('[data-hgrp]').forEach(u=>{ u.hidden=!(k==='all'||k==='sc'); }); const hA=W.querySelector('.honA'); if(hA) hA.hidden=(k==='sc');
  W.querySelectorAll('.achcard').forEach(e=>{ if(k==='sc') e.hidden=true; }); }
function negGot(id,ctx){ if(!G||G.over||!NEGMAP[id]) return false; G.negs=G.negs||[]; if(G.negs.some(x=>x.id===id)) return false; G.negs.push({id,year:G.year,ctx:String(ctx||'').slice(0,90)}); return true; }
function momentOf(e,neg){ const S=neg?NEGMAP[e.id]:SCMAP[e.id]; if(!S) return null; const ctx=e.ctx&&!/^\s*$/.test(e.ctx)?String(e.ctx).replace(/^(ทำตามสัญญาหาเสียง|ผิดสัญญาหาเสียง|ข้อตกลงไทย–|เปิดใช้|ตั้ง|ให้สัตยาบัน): ?/,''):'';
  const lv=neg?0:S.t>=4?3:S.t>=3?2:1; return {id:e.id,y:e.year,i:S.i,n:S.n,cat:S.c,catN:MCAT[S.c]||'',kind:neg?S.k:'honor',lv,t:neg?0:S.t,
   head:ctx&&ctx!==S.n?`${S.n}: ${ctx}`:S.n, desc:S.h, sig:neg?(S.k==='turn'?'จุดเปลี่ยนที่ส่งผลต่อทุกการตัดสินใจหลังจากนั้น':'บทเรียนที่ประวัติศาสตร์จะไม่ลืม'):(S.t>=4?'หมุดหมายระดับประวัติศาสตร์ชาติ · ':S.t>=3?'ผลงานสำคัญของรัฐบาล · ':'')+(MSIG[S.c]||'')}; }
function timelineOf(){ const L=[...(G.scenes||[]).map(e=>momentOf(e,false)),...(G.negs||[]).map(e=>momentOf(e,true))].filter(Boolean); return L.sort((a,b)=>a.y-b.y||b.lv-a.lv); }
function histSummary(r){ const tl=r.tl||[], hon=tl.filter(x=>x.k==='honor').sort((a,b)=>b.t-a.t), neg=tl.filter(x=>x.k==='neg'), turn=tl.filter(x=>x.k==='turn'), y1=r.y0?r.y0+Math.max(0,r.yrs-1):'';
  const L=[`รัฐบาล${r.nm} บริหารประเทศ ${r.yrs} ปี${r.y0?` (พ.ศ. ${r.y0}–${y1})`:''}${r.full?' ครบทั้ง 4 สมัย':` ก่อนต้องพ้นตำแหน่งเพราะ${OVERTXT[r.over]||'วิกฤตการเมือง'}`}`];
  if(r.coal) L.push(r.coal);
  if(hon[0]) L.push(`เหตุการณ์ที่ถูกจดจำที่สุดคือ "${hon[0].n}" ในปี พ.ศ. ${hon[0].by}${hon[1]?` ตามด้วย "${hon[1].n}"`:''}`); else L.push('รัฐบาลนี้ไม่มีผลงานใดถูกยกเป็นหมุดหมายของชาติ');
  if(turn[0]) L.push(`จุดเปลี่ยนสำคัญคือ "${turn[0].n}"`);
  if(neg.length) L.push(`แต่ก็มีบทเรียนราคาแพง${neg.length>2?` ถึง ${neg.length} เรื่อง`:''} โดยเฉพาะ "${neg[0].n}"`);
  if(r.legTop) L.push(`นักประวัติศาสตร์มองว่าเป็น${r.legTop}${r.neg&&r.neg.length?` ขณะที่ฝ่ายวิจารณ์จดจำว่าเป็น${r.neg[0]}`:''}`);
  L.push(isDevRun(r)?'และเป็นรัฐบาลที่พาไทยก้าวพ้นกับดักรายได้ปานกลาง':r.full?(r.style?`ทิ้งประเทศไว้ในแบบ${r.style==='ผสมหลายแนวทาง'?'ที่ผสมหลายแนวทาง':' '+r.style}`:'ประเทศเดินต่อในแบบที่รัฐบาลนี้วางไว้'):'ประเทศยังต้องรอผู้นำคนถัดไปมาสานต่อ');
  return L.join(' · ')+'.'; }
/* จดหมายเหตุ: รายการรัฐบาล → เปิดบันทึกฉบับเต็ม */
function arcRecord(r){ const A=(r.newAch||[]).map(id=>ACHMAP[id]).filter(Boolean);
  return `<p class="arcsum">${esc(r.sum||'')}</p>
   <h4>📜 ไทม์ไลน์</h4>${r.tl&&r.tl.length?`<ol class="govtl">${r.tl.map(m=>`<li class="tl-${m.k}"><span class="tly">พ.ศ. ${m.by}</span><div><b>${m.i} ${esc(m.h||m.n)}</b><small>${m.k==='honor'?'🎖️ เกียรติประวัติ':m.k==='turn'?'🔀 จุดเปลี่ยน':'⚠️ บทเรียน'} · ${esc(m.cat||'')}</small><span>${esc(m.d||'')}</span></div></li>`).join('')}</ol>`:'<p class="sechint">ไม่มีเหตุการณ์ที่บันทึกไว้</p>'}
   <h4>🏆 ความสำเร็จที่ได้ในรัฐบาลนี้</h4>${A.length?`<ul class="arcach">${A.map(a=>`<li>${a.i} <b>${esc(a.n)}</b> · ${SCTIER[a.t][0]} ระดับ${SCTIER[a.t][1]}</li>`).join('')}</ul>`:'<p class="sechint">ไม่ได้ความสำเร็จใหม่ในรัฐบาลนี้</p>'}${r.prevAch!=null?`<p class="sechint">ก่อนรัฐบาลนี้ ท่านมีความสำเร็จสะสมอยู่แล้ว ${Math.max(0,r.prevAch-A.length)} ข้อ</p>`:''}
   ${r.cats?`<h4>🏛️ มรดกทางการเมือง ${r.leg!=null?`· คะแนน ${r.leg}`:''}</h4><ul class="arccats">${r.cats.map(c=>`<li class="${c.neg?'neg':''}">${c.i} ${esc(c.n)} <b>${c.v}</b></li>`).join('')}</ul>`:''}
   ${r.after&&r.after.length?`<h4>🕰️ หลังพ้นตำแหน่ง</h4><ul class="arcach">${r.after.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''}`; }


/* ---- b148 · ลำดับรัฐบาล (pm_archive.seq) · ยุคของความสำเร็จ · ป้ายเกียรติประวัติมาก่อนความสำเร็จ ---- */
function govNo(){ if(!G) return 0; if(G.govNo) return G.govNo; const A=arcLoad(); A.seq=Math.max(A.seq||0,A.runs.length)+1; arcSave(A); G.govNo=A.seq; return G.govNo; }
function eraOf(g){ const sx=GENDERS[g.sx]; let d=''; try{ if(g.at>1e12) d=new Date(g.at).toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'2-digit'}); }catch(e){} return `${g.no?`รัฐบาลที่ ${g.no} · `:''}${sx?sx.i+' ':''}นายกฯ ${g.nm||''}${d?` · เล่นเมื่อ ${d}`:g.y?` · พ.ศ. ${g.y}`:''}`; }
function scrollShow(el,flash){ if(!el||typeof window==='undefined') return; el=visTwin(el); let p=el.parentElement; while(p){ if(p.tagName==='DETAILS'&&!p.open){ p.open=true; p.dispatchEvent(new Event('toggle')); } p=p.parentElement; }
  /* b257 · ปุ่มที่ต้องกดมาอยู่เหนือแถบเลขาฯ พอดี การ์ดของปุ่มจึงอยู่เหนือขึ้นไปให้อ่านครบ · ถ้าเป้าเป็นการ์ดหรือหัวข้อสูงกว่าที่ว่าง ให้เห็นหัวของมันก่อน
     แถบบนและหัวข้อย่อตัวระหว่างเลื่อน จึงวัดซ้ำหลังหยุดแล้วขยับให้พอดี เว้นแต่ผู้เล่นเริ่มเลื่อนเอง */
  const goal=()=>{ const H=window.innerHeight, top=stickyOff()+8, B=[...document.querySelectorAll('#app .cta,#app .secdock,#app #oppnext')].filter(x=>getComputedStyle(x).position==='fixed'||x.offsetParent), low=B.filter(x=>x.matches('.cta,.secdock')).reduce((a,x)=>a+x.offsetHeight+8,0), edge=Math.min(H-low,...B.map(x=>x.getBoundingClientRect().top).filter(t=>t>H*.4))-20, r=el.getBoundingClientRect();
    return Math.max(0,Math.min(document.documentElement.scrollHeight-H,Math.round(window.scrollY+(el.matches('button,.btn')||r.height<=edge-top?r.bottom-edge:r.top-top)))); };
  const beh=typeof Motion!=='undefined'&&Motion.reduced()?'auto':'smooth'; let hands=0; const own=()=>{ hands=1; }; ['wheel','touchstart','keydown'].forEach(e=>window.addEventListener(e,own,{passive:true,once:true}));
  setTimeout(()=>{ const y=goal(); if(Math.abs(y-window.scrollY)>window.innerHeight*2) window.scrollTo({top:y-Math.sign(y-window.scrollY)*window.innerHeight*.5,behavior:'auto'}); /* b160 ระยะไกล: กระโดดใกล้ๆ ก่อน แล้วค่อยเลื่อนช่วงสั้น */ window.scrollTo({top:y,behavior:beh}); if(flash){ el.classList.add('sa-pulse'); setTimeout(()=>el.classList.remove('sa-pulse'),2200); } },60);
  [650,1050,1800].forEach(t=>setTimeout(()=>{ if(hands||!el.isConnected||document.querySelector('.overlay')) return; const y=goal(); if(Math.abs(y-window.scrollY)>5) window.scrollTo({top:y,behavior:beh}); },t)); }
/* ปุ่มจริงถูกซ่อน (มีปุ่มแทนที่มองเห็น เช่น "จัดงบทุกกระทรวง"): ชี้ไปที่ปุ่มที่มองเห็น */
function visTwin(el){ if(!el||el.offsetParent||typeof document==='undefined') return el; const lab=String(el.textContent||'').replace(/\(.*$/,'').replace(/\s+/g,' ').trim().slice(0,14); if(lab.length<4) return el; return [...document.querySelectorAll('#app button,#app .btn')].find(b=>b!==el&&b.offsetParent&&b.textContent.replace(/\s+/g,' ').includes(lab))||el; }
function saClass(it){ const el=String(it.el||''), pr=+it.pr||0, s=G.s||{};
  if(it.tab==='sum'&&!el) return 'know';
  if(el==='[data-budall]'&&it.bm) return it.sec==='🏦'||s.cash<15?'should':'rec';
  if(el==='[data-budall]') return s.cash<15?'must':'should';                                  /* งบใช้ของเดิมต่อได้ · บังคับเฉพาะตอนคลังวิกฤต */
  if(el==='[data-loan]'||/data-loanrow/.test(el)) return it.i==='⏳'?(pr>=99?'must':'should'):(s.cash<15?'should':'rec');  /* ⏳ เงื่อนไขเงินกู้ค้าง: ปีสุดท้าย = ต้องทำ · อย่างอื่นเป็นแค่ทางเลือกหาเงิน */
  if(el==='[data-tx]'||el==='[data-nosal]'||/^\[data-ic=/.test(el)) return s.cash<15?'should':'rec';
  if(el==='.fybox') return s.cash<15?'must':'should';
  if(el==='[data-vac]'){ const st=typeof stressV==='function'?stressV():0; return st>=85?'must':st>=70?'should':'rec'; }
  if(/^\[data-visit=/.test(el)) return pr>=89?'should':'rec';                                 /* ปีเลือกตั้ง */
  if(/data-prid|data-f="/.test(el)) return pr>=90?'should':'rec';
  if(el==='#cbpanel') return 'should';
  if(it.tab==='gov'&&it.i==='🤝') return 'must';                                              /* พรรคร่วมอาจถอนตัว */
  if(it.tab==='cab'&&!el) return 'should';
  if(/^\.?mbtn|data-m=|data-mwplan|data-hsr|data-cityplan|data-p=|kbtn|data-fe|data-study|data-senref|data-prison|data-nm=|data-cult|data-mg=|data-evote|data-prdc/.test(el)) return 'rec';
  return flowLvl(it); }
function saDue(it){ try{ if((it.el==='[data-loan]'||/data-loanrow/.test(it.el||''))&&it.i==='⏳'){ const D=(G.loans||[]).filter(x=>!x.closed&&x.c.some(k=>!LCOND[k].ok())).map(x=>x.due); if(D.length) return Math.min(...D); } if(/data-prid|data-f="/.test(it.el||'')&&(G.year%4)===3) return G.year+1; }catch(e){} return null; }
function introScenes(){ const g=typeof G!=='undefined'&&G?G:null, nm=g&&g.name?g.name:'', s=g&&g.s||{}, sen=g&&g.sen&&SENT[g.sen.type];
  const cashT=!g?'':s.cash>=60?'คลังยังพอประคองได้':s.cash>=40?'คลังเหลือราวครึ่งเดียว':'คลังร่อยหรอ', corT=!g?'':s.cor>=55?'คอร์รัปชันฝังรากลึก':s.cor>=35?'คอร์รัปชันยังเป็นปัญหาเรื้อรัง':'คอร์รัปชันเริ่มลดลง';
  return [
   {i:'⏳',h:'กับดักที่ยาวนาน',p:['ประเทศไทยติดอยู่ในกลุ่มประเทศรายได้ปานกลางมาหลายสิบปี','เศรษฐกิจโตช้ากว่าเพื่อนบ้าน <span class="nw">ค่าครองชีพ</span>ขึ้นเร็วกว่าค่าแรง','คนรุ่นใหม่จำนวนมากเริ่มไม่เชื่อว่าประเทศจะไปต่อได้']},
   {i:'🏚️',h:'สิ่งที่รัฐบาลชุดก่อนทิ้งไว้',p:g?[`${cashT} · ${corT}`,`นายกฯ 39 คนก่อนหน้าส่งต่อปัญหาที่สะสมมาให้คนที่ 40`].filter(Boolean):['รัฐบาลแต่ละชุดส่งต่อทั้งหนี้ คอร์รัปชัน และการเมืองขั้วอำนาจ','วุฒิสภาที่ท่านต้องทำงานด้วยแต่ละครั้งไม่เหมือนกัน และอยู่ยาวจนกว่าจะปฏิรูป'],sen:sen?g.sen.type:null},
   {i:'🕯️',h:'ความหวังของคนทั้งประเทศ',p:[`คนหลายล้านคนกำลังรอใครสักคนที่กล้าเปลี่ยน`,`${nm?`ท่าน${esc(nm)} `:'ท่าน'}คือคนที่จะตัดสินใจว่าประเทศนี้จะเป็นแบบไหน`,'ไม่มีคำตอบเดียวที่ถูก มีแต่ทางที่เลือก และราคาที่ต้องจ่าย']},
   {i:'🎯',h:'ภารกิจของท่าน',p:['🏁 อยู่ให้ครบ 4 สมัย (16 ปี) และนำพาประเทศไปในแบบของท่าน','⚠️ ถ้าถูกรัฐประหารหรือแพ้มติไม่ไว้วางใจ เส้นทางการเมืองจบทันที','🗳️ เลือกตั้งครั้งแรกไม่ได้เป็นรัฐบาล ท่านจะเป็นฝ่ายค้าน 1 สมัยแล้วลุ้นใหม่ แพ้ซ้ำเส้นทางการเมืองจบ'],steps:true}]; }
/* b221: ประเภทวุฒิสภาของเกมนี้ (สุ่มตอนเริ่มเกม · อ่านจาก G.sen.type ไม่สุ่มใหม่) = การ์ดเด่นในบทนำ · เปิดบทนำซ้ำเห็นแบบย่อ */
function senIntroCard(type,compact){ const S=SENT[type]; if(!S) return ''; if(compact) return `<p class="inl senbox sencard sm d2" data-theme="senate"><b>${S.i} วุฒิสภาชุดปัจจุบัน: ${esc(S.n)}</b></p>`;
  const imp=type==='none'?S.d:`ร่างกฎหมายต้องผ่านเสียง ส.ว. ${S.seats} คน ซึ่งมักเอนไปทาง${S.lean}`;
  return `<section class="inl senbox sencard d2" data-theme="senate" aria-label="วุฒิสภาชุดปัจจุบัน"><small class="senkick">วุฒิสภาชุดปัจจุบัน · อยู่ตลอดจนกว่าจะปฏิรูปวุฒิสภา</small><h3><span aria-hidden="true">${S.i}</span> ${esc(S.n)}</h3><p class="sendesc">${esc(S.d)}</p><p class="senimp"><b>ผลต่อการบริหาร:</b> ${esc(imp)}</p><small class="senref">ดูซ้ำได้ที่แท็บ 🏛️ การเมือง ในหน้าบริหารประจำปี</small></section>`; }
function introShow(then){ if(typeof document==='undefined') return then&&then(); document.querySelectorAll('.introov').forEach(x=>x.remove()); const SC=introScenes(); let k=0; const replay=!!(typeof G!=='undefined'&&G&&G.introSeen); const still=typeof Motion!=='undefined'&&Motion.reduced();
  const o=document.createElement('div'); o.className='overlay introov'+(still?' still':''); o.dataset.theme='intro'; o.setAttribute('role','dialog'); o.setAttribute('aria-modal','true'); o.setAttribute('aria-label','บทนำ'); document.body.appendChild(o);
  const done=()=>{ o.remove(); if(typeof G!=='undefined'&&G) G.introSeen=1; then&&then(); };
  const draw=()=>{ const S=SC[k], last=k===SC.length-1;
    o.innerHTML=`<div class="sheet modal intro"><div class="indots" aria-hidden="true">${SC.map((_,i)=>`<i class="${i===k?'on':''}"></i>`).join('')}</div><div class="inic" aria-hidden="true">${S.i}</div><h2>${S.h}</h2>${S.p.map((t,i)=>`<p class="inl d${i}">${t}</p>`).join('')}${S.sen?senIntroCard(S.sen,replay):''}
     ${S.steps?`<ol class="insteps">${INTRO_STEPS.map((x,i)=>`<li class="inl d${i+1}"><span>${x[0]}</span><div><b>${i+1}. ${x[1]}</b><small>${x[2]}</small></div></li>`).join('')}</ol><p class="inl inplay d4">⏱️ เล่นจนจบประมาณ 3–4 ชั่วโมง ขึ้นกับการอ่าน · บันทึกให้อัตโนมัติทุกต้นปี เล่นต่อภายหลังได้</p>`:''}
     <div class="inact">${last?'':`<button class="btn ghost" data-in="skip">ข้ามบทนำ</button>`}<button class="btn red" data-in="next">${last?(then?'🗳️ เริ่มหาเสียง':'ปิด'):'ถัดไป ›'}</button></div></div>`;
    o.querySelector('[data-in=next]').onclick=()=>{ if(last) return done(); k++; draw(); }; const sk=o.querySelector('[data-in=skip]'); if(sk) sk.onclick=()=>{ const si=SC.findIndex(x=>x.sen); if(!replay&&si>k){ k=si; draw(); } else done(); }; o.querySelector('[data-in=next]').focus(); };
  draw(); }

/* ---- b158 · เลขาฯ Stage 3: บทสรุปประจำปีบนการ์ดเลขาฯ (สร้างจากสถานะเกมจริงทุกบรรทัด) ---- */
function saBrief(L){ const S=saState(), C=saCount(), todo=L.filter(x=>S.st[x.key]==='todo'), n=k=>todo.filter(x=>x.lv===k).length, top=todo.find(x=>x.lv!=='rec');
  const term=Math.ceil(Math.min(G.year,TOTAL_YEARS)/4), sub=`ปีงบประมาณ พ.ศ. ${realY()} · สมัยที่ ${term}`; const ln=[]; let act='';
  if(!C.tot) ln.push(['🗂️','ปีนี้ไม่มีเรื่องที่ต้องสะสางเป็นพิเศษค่ะ เปิดแฟ้มวาระได้เลย']);
  else if(!todo.length) ln.push(['✅','เตรียมงานสำคัญของปีครบแล้วค่ะ พร้อมเปิดแฟ้มวาระ']);
  else if(n('must')) ln.push(['🔴',`ปีนี้มีเรื่องที่ต้องจัดการจริงๆ ${n('must')} เรื่องค่ะ`]);
  else if(n('know')) ln.push(['🔵',`ไม่มีเรื่องที่บังคับต้องทำค่ะ แต่มีเรื่องที่ท่านควรรู้ ${n('know')} เรื่องก่อนเปิดแฟ้มวาระ`]);
  else if(n('should')) ln.push(['🟠',`ไม่มีเรื่องเร่งด่วนค่ะ มีเรื่องที่ควรดู ${n('should')} เรื่อง`]);
  else ln.push(['💡',`ไม่มีเรื่องเร่งด่วนค่ะ ที่เหลือ ${todo.length} เรื่องเป็นคำแนะนำ ทำหรือข้ามก็ได้`]);
  try{ const cash=Math.round(G.s.cash), lo=(G.loans||[]).filter(x=>!x.closed).map(x=>({x,miss:x.c.filter(k=>!LCOND[k].ok())})).filter(o=>o.miss.length).sort((a,b)=>a.x.due-b.x.due)[0];
    if(lo){ const Ln=LENDERS.find(l=>l.id===lo.x.lid); ln.push(['🏦',`เงินกู้จาก${Ln?Ln.n:'ผู้ให้กู้'} ยังขาดเงื่อนไข ${lo.miss.length} ข้อ ครบกำหนด${lo.x.due<=G.year?'ปีนี้':`ปีที่ ${lo.x.due}`}`]); act='💰 ดูเงื่อนไขในแท็บงบ'; }
    else if(cash<15) ln.push(['💸',`คลังวิกฤต (เหลือ ${cash}) ก่อนเพิ่มงบหรือลงทุนใหม่ ควรดูรายรับรายจ่ายในแท็บงบก่อนค่ะ`]), act='💰 ดูรายรับรายจ่ายในแท็บงบ';
    else if(cash<35) ln.push(['💰',`คลังเริ่มตึง (เหลือ ${cash}) ถ้าจะเพิ่มงบกระทรวง ดูประมาณการรายรับรายจ่ายก่อนนะคะ`]), act='💰 ดูรายรับรายจ่ายในแท็บงบ';
    else if(G.budAutoY===G.year) ln.push(['💰',`คลังยังสมดุล งบปีนี้ใช้ของเดิมต่อได้ ไม่จำเป็นต้องปรับทุกกระทรวงค่ะ`]), act='✏️ ปรับงบเอง'; }catch(e){}
  const au=Object.values(S.st).filter(v=>v==='auto').length; if(au) ln.push(['⚡',`เลขาฯ จัดการงานประจำให้แล้ว ${au} เรื่อง`]);
  return {sub,ln,top,act}; }

/* ---- b159 · เลขาฯ Stage 4: ที่ปรึกษางบประจำปี — คิดจากตัวคำนวณการคลังเดิม (fiscalNet/taxFlow/runBudget) · ชี้ไปปุ่มจริง · ไม่ปรับงบหรือภาษีเอง ---- */
function saFiscal(){ const tf=taxFlow(), net=fiscalNet(), yl=fiscalYearsLeft(), cash=Math.round(G.s.cash); const st=cash<15?'crisis':(net<0&&(cash<35||(yl&&yl<=4)))?'pressure':'ok';
  const big=allMinis().filter(m=>(G.bud[m.id]||0)===2), low=allMinis().filter(m=>Math.round(G.dev[m.id])<=40&&(G.bud[m.id]||0)<=0&&Object.keys(m.long||{}).length).sort((a,b)=>G.dev[a.id]-G.dev[b.id]);
  const incOn=INCENT.filter(I=>(G.inc[I.id]||0)>0), incCost=Math.round((tf.inc+(tf.revCut||0))*10)/10;
  return {tf,net,yl,cash,st,big,low,incOn,incCost}; }
/* เรื่องประเภท "ให้ดู" (จุดหมายไม่ใช่ปุ่ม เช่น ประมาณการรายรับรายจ่าย) กด "ดูแล้ว" = รับทราบ · เรื่องประเภท "ให้ทำ" นับว่าเสร็จเมื่อเงื่อนไขหมดจริงเท่านั้น */
function saReview(it){ if(!it||it.lv==='must') return false; return it.el==='.fybox'; }
function saReturn(k){ if(typeof window==='undefined') return; const S=saState(), y=S.sumY; setTimeout(()=>{ const c=document.getElementById('sacard'); let row=null; try{ if(k&&c) row=[...c.querySelectorAll('[data-sa-go],[data-sa-ack],[data-sa-undo],[data-sa-auto],[data-sa-skip]')].find(b=>Object.values(b.dataset).includes(k)); row=row&&(row.closest('li,.sarow,.saitem,.satask')||row); }catch(e){}
  if(typeof y==='number') window.scrollTo(0,y); else if(c) scrollShow(c,false); else window.scrollTo(0,0);
  if(row&&!row.offsetParent){ let d=row.parentElement; while(d){ if(d.tagName==='DETAILS'&&!d.open) d.open=true; d=d.parentElement; } }
  if(row&&row.offsetParent){ const b=row.getBoundingClientRect(); if(b.top<0||b.bottom>window.innerHeight) scrollShow(row,false); }
  if(row){ row.classList.add('sa-back-hl'); setTimeout(()=>row.classList.remove('sa-back-hl'),1600); } },40); }

/* ---- b161 · บัตรเชิญเทศกาล: เด้งระหว่างพิจารณาวาระที่ไม่จับเวลา · ตอบรับ = ไปหลังจบวาระ ผลเกิดต้นปีงบหน้า ---- */
function festAgOk(){ if(!G||G.preElection||G.over||G.elecMode||G.festAskY===G.year||G.festGo) return false; if(!G.festRoll||G.festRoll.y!==G.year) G.festRoll={y:G.year,on:G.festAskY!==G.year-1&&G.year>1&&Math.random()<.5}; if(!G.festRoll.on) return false; const ev=G.turnEvents&&G.turnEvents[evIndex]; if(!ev||evIndex<1||ev.urgent||ev.system||ev.campaign||ev.coup||ev.mob) return false; return true; }
function festInviteAg(){ if(typeof document==='undefined'||!festAgOk()||document.querySelector('.overlay')||document.querySelector('.emtimer')) return; const L=festYear(); if(!L||!L.length) return; G.festAskY=G.year;
  const i=L.slice().sort((a,b)=>festWhy(b).length-festWhy(a).length)[0], F=FESTP[i], W=festWhy(i), S=SEC(), o=document.createElement('div'); o.className='overlay secwork festinv'; const low=G.pc<2, rested=!restOk(), rep=F[0]==='bkk'?'ผู้ว่าราชการกรุงเทพมหานคร':`ผู้ว่าราชการจังหวัด${F[1]}`, hd=G.secDead?'<b>สำนักนายกรัฐมนตรี</b>':`<b>${secTitle()}</b>`;
  o.innerHTML=`<div class="sheet modal pmemo" role="dialog" aria-label="บัตรเชิญประธานเทศกาล"><div class="pmhead"><span class="pmav">${G.secDead?'🏛️':S.i}</span><div>${hd}<small>📨 บัตรเชิญประธานเทศกาล</small></div></div><div class="pmcard"><div class="pmico">${F[2]}</div><h2>${esc(F[3])}</h2><p>จ.${esc(F[1])} เชิญนายกฯ เป็นประธานเปิดงานด้วยตัวเอง</p>${festPFid(F)&&(G.festSel||{})[festPFid(F)]?'<p class="sechint">🎉 ปีนี้รัฐบาลโปรโมตงานนี้ระดับประเทศแล้ว ไปเป็นประธานนับเป็นงานเดียวกัน ได้พักและลดความเครียด ส่วนฐานเสียงและความนิยมคิดครั้งเดียว</p>':'<p class="sechint">คนละเรื่องกับงบโปรโมตเทศกาลประจำชาติในแท็บนโยบาย</p>'}</div>
   ${W.length&&!G.secDead?`<div class="al good">⭐ เลขาฯ แนะนำให้ไปเอง: ${W.map(esc).join(' · ')}</div>`:''}<div class="sechint fxline">ไปเองหลังพิจารณาวาระครบ ผลเกิดต้นปีงบหน้า: ความเครียด −10 · ฐานเสียง${RG[F[0]].n} +7 · ความนิยม +1 · ใช้สิทธิ์พักของปีหน้า (ปีหน้าพักสุดสัปดาห์เองไม่ได้)</div>
   <div class="ptable"><button class="opt${low?cant(whyPC(2)):''}" data-fi="go"><b>🎉 ตอบรับ ไปเองหลังจบวาระ</b><span class="mini">🎖️ 2</span></button><button class="opt" data-fi="no"><b>🏛️ มอบ${rep}เป็นประธานแทน</b><span class="mini">🎖️ 0 · ความเครียดและฐานเสียงภาคไม่เปลี่ยน</span></button></div></div>`;
  document.body.appendChild(o);
  o.querySelector('[data-fi="go"]').onclick=e=>{ if(e.currentTarget.classList.contains('cant')){ toast('🔒 '+(e.currentTarget.dataset.why||whyPC(2))); return; } o.remove(); doFestPres(i); if(G.flash){ toast(G.flash); G.flash=null; } try{ if(typeof hudRefresh==='function') hudRefresh(); }catch(x){} };
  o.querySelector('[data-fi="no"]').onclick=()=>{ o.remove(); toast(`🏛️ มอบ${rep}เป็นประธาน${F[3]}แทนแล้ว`); }; }
function vacMoment(C,k){ const A=VACT[k]||{}, b=A.base||k, L=VMOM[b]||VMOM.rest; const seed=(String(C.id)+k+(G.year||0)).split('').reduce((a,c)=>a+c.charCodeAt(0),0); return {i:A.i||'📸',t:L[seed%L.length]}; }

/* ---- b163 · ลาพักร้อนประเทศเดิมซ้ำไม่ได้ทั้งเกม (เยือนต่างประเทศบังคับอยู่แล้วตั้งแต่เดิม) ---- */
function vacVisited(cid){ return (G.vacs||[]).some(v=>v.c===cid); }
function honFoldSync(){ const W=document.querySelector('.honlist'); if(!W) return; W.querySelectorAll('details.honsec').forEach(d=>{ const h=d.querySelector(':scope > summary > .tabdiv'), ul=d.querySelector(':scope > ul'); const vis=!!(h&&!h.hidden&&ul&&!ul.hidden&&[...ul.children].some(li=>!li.hidden)); d.hidden=!vis; if(_hf!=='all'&&vis) d.open=true; }); }
function honFold(){ const W=document.querySelector('.honlist'); if(!W||W.dataset.fold) return; W.dataset.fold=1;
  [...W.querySelectorAll(':scope > .tabdiv')].forEach(h=>{ const ul=h.nextElementSibling; if(!ul||ul.tagName!=='UL') return; const key=h.textContent.replace(/\d+\s*\/\s*\d+/g,'').trim(); const d=document.createElement('details'); d.className='sec honsec'; d.dataset.hk=key; const sm=document.createElement('summary'); h.before(d); const h3=document.createElement('h3'); h3.innerHTML=h.innerHTML.replace(/^\s*🎖️\s*(?=\S+\s)/,''); h3.querySelectorAll('[class]').forEach(x=>x.removeAttribute('class')); sm.appendChild(h3); h.classList.add('honsrc'); sm.appendChild(h); d.appendChild(sm); d.appendChild(ul); d.open=HON_OPEN.has(key); d.addEventListener('toggle',()=>{ if(_hf==='all'){ d.open?HON_OPEN.add(key):HON_OPEN.delete(key); } }); });
  honFoldSync(); }
function errLink(host){ if(!host||host.querySelector('.errlink')) return; const n=errGet().length; if(!n) return; const p=document.createElement('p'); p.className='sechint errlink'; p.innerHTML=`<button class="disclbtn" data-errlog="1">🐞 พบปัญหาในระบบ ${n} รายการ <span>ดู ›</span></button>`; host.appendChild(p); p.querySelector('[data-errlog]').onclick=errModal; }


/* ---- b167 · M5: ด่านตรวจความถูกต้องของวาระประจำปี (ชั้นนอกสุดของ buildTurn) · ดูแผนผังที่ docs/AGENDA_PIPELINE.md
   ซ่อมเฉพาะสิ่งที่ไม่มีทางเป็นเจตนา (ช่องว่าง/วาระชิ้นเดียวกันซ้ำ) · อย่างอื่นแค่บันทึกให้ผู้พัฒนาเห็น ไม่เปลี่ยนตรรกะเกม ---- */
function agCheck(E){ const out=[]; if(!Array.isArray(E)) return ['turnEvents ไม่ใช่รายการ']; const seen=new Set(), ids={};
  E.forEach((e,i)=>{ if(!e||typeof e!=='object'){ out.push('ช่องว่างที่ '+i); return; } if(seen.has(e)) out.push('วาระชิ้นเดียวกันซ้ำ: '+(e.id||e.title)); seen.add(e);
    if(!e.campaign&&(!Array.isArray(e.c)||!e.c.length)) out.push('วาระไม่มีตัวเลือก: '+(e.id||e.title)); if(!e.title) out.push('วาระไม่มีชื่อที่ '+i);
    const k=e.id!=null?String(e.id):''; if(k&&!e.campaign){ ids[k]=(ids[k]||0)+1; if(ids[k]===2) out.push('id ซ้ำ: '+k); } });
  try{ if(G.year===1&&typeof isLegacyEv==='function'){ const lg=E.map((e,i)=>e&&!isElecEv(e)&&isLegacyEv(e)?i:-1).filter(i=>i>=0), first=E.findIndex(e=>e&&!isElecEv(e)&&!isLegacyEv(e)); if(lg.length&&first>=0&&lg.slice(0,4).some(i=>i>first)) out.push('ปีที่ 1: วาระค้างจากรัฐบาลก่อนไม่ได้อยู่ต้น'); } }catch(x){}
  return out; }
function agRepair(E){ const seen=new Set(); return E.filter(e=>{ if(!e||typeof e!=='object'||seen.has(e)) return false; seen.add(e); return true; }); } /* b181: ไม่ต้องเลือกอีโมจิประจำพรรค */
/* b223 · ชื่อพรรค: ตัดช่องว่างหัวท้ายและคำว่า "พรรค" นำหน้า · ห้ามมีช่องว่างข้างใน · ห้าม < > " ' ` · ยาวไม่เกิน 15 ตัวอักษร (วัดจากแถบบนที่ 320px: 15 ตัวยังอยู่ได้โดยไม่ล้น) */
const PTY_MAX=15;
function ptyNorm(v){ return String(v||'').trim().replace(/^พรรค\s*/,''); }
/* b234 · ชื่อพรรคใช้ตัวอักษรไทยเท่านั้น (รวมสระและวรรณยุกต์ · b235 ไม่รับตัวเลขทุกแบบ รวมเลขไทย) ไม่มีช่องว่าง · เซฟเก่าที่ชื่อเป็นภาษาอื่นยังใช้ชื่อเดิมได้ เพราะตรวจเฉพาะตอนตั้งชื่อ */
const PTY_BAD=/[^\u0E01-\u0E3A\u0E40-\u0E4E]/;
function ptyErr(v){ const t=ptyNorm(v); if(!t) return ''; if(/\s/.test(t)) return '⚠️ ชื่อพรรคห้ามเว้นวรรค เขียนติดกัน เช่น "ก้าวใหม่"'; if(/[0-9\u0E50-\u0E59]/.test(t)) return '⚠️ ชื่อพรรคห้ามมีตัวเลข ใช้ตัวอักษรไทยเท่านั้น'; if(PTY_BAD.test(t)) return '⚠️ ชื่อพรรคใช้ตัวอักษรไทยเท่านั้น เช่น "ก้าวใหม่"'; if(!/[\u0E01-\u0E2E]/.test(t)) return '⚠️ ชื่อพรรคต้องมีพยัญชนะไทย เช่น "ก้าวใหม่"'; if(Array.from(t).length>PTY_MAX) return `⚠️ ชื่อพรรคยาวได้ไม่เกิน ${PTY_MAX} ตัวอักษร (ตอนนี้ ${Array.from(t).length})`; return ''; }
function ptyClean(v){ const t=Array.from(ptyNorm(v)).filter(c=>!PTY_BAD.test(c)).join(''); return Array.from(t).slice(0,PTY_MAX).join(''); }
function descParty(){ const n=ptyClean(ptySel.n)||'ฟ้าใหม่'; return `<div class="deltas"><span class="d">${ptySel.i} พรรค${esc(n)}</span></div>`; }
/* ---- b169 · หน้าแรกแบบไม่มีกล่องซ้อน: แบ่งเป็นขั้นตอนมีเลขกำกับ คั่นด้วยเส้นบาง · คำอธิบายเป็นข้อความธรรมดา (ไม่เปลี่ยนตรรกะ) ---- */

/* ---- b173 · คำอธิบายใต้ตัวเลือกหน้าแรก: ฟังก์ชันสร้าง HTML กลาง (ใช้ทั้งแสดงจริงและวัดความสูงสูงสุด) ---- */
function descHome(k){ const R=REGIONS.find(x=>x.id===k)||REGIONS[0]; return `<p>ต้องทำนโยบาย โครงการ หรือเมกะโปรเจกต์ลงภาคนี้ให้สำเร็จอย่างน้อย 1 อย่างภายในปีที่ ${HOMEOK} มิฉะนั้นเลือกตั้งสมัยที่ 4 ฐานเสียงภาคนี้ −${rpD(HOMEPEN)}</p><div class="deltas"><span class="d">${R.icon} ฐานเสียง${R.n} +17</span></div>`; }
function descGender(k){ return `<div class="deltas">${genderChips(k).map(t=>`<span class="d">${t}</span>`).join('')}</div>`; }
function descSec(k,nm){ const D=SECG[k]; nm=nm||D.def; return `<div class="u-my4 pmbubble">${D.i} "สวัสดี${D.k}ท่าน ${nm}เป็นเลขาฯ ส่วนตัวของท่านนะ${D.kq} เรื่องลับๆ ส่วนตัว ${nm}ดูแลให้เอง${D.k} 🤫"</div>`; }
function descIdeo(k){ const D=IDEO[k]; const fit=D.like.length?[`✅ สอดคล้อง: ${D.like.map(x=>TAGS[x]).join(' · ')}`,`⚠️ ขัดหลักการ: ${D.dis.map(x=>TAGS[x]).join(' · ')}`]:[]; return `<div class="deltas">${[...D.tags,...fit].map(t=>`<span class="d">${t}</span>`).join('')}</div>`; }
function descJob(k){ const J=JOBS[k]; const [jd,...jx]=String(J.d).split(' · '); const perk=jx.map(x=>x.replace(/^⭐\s*มีตัวเลือกพิเศษในวาระด้าน/,'⭐ ตัวเลือกพิเศษ: ')); if(/ระดมทุนม็อบ/.test(jd)) perk.push('📣 ระดมทุนม็อบจากเอกชนได้'); return `<div class="deltas"><span class="d">👛 เงินตั้งต้น ${J.w} ล้านบาท</span>${perk.map(x=>`<span class="d">${x}</span>`).join('')}${whoChips(Object.entries(J.grp).map(([g,v])=>[GR[g].icon,GCH_GRP[g]||GR[g].name,-v])).map(t=>`<span class="d">${t}</span>`).join('')}</div>`; }
/* จองความสูงของช่องคำอธิบาย = ตัวเลือกที่ยาวที่สุดของขั้นนั้น · หน้าจะไม่ยืด-หดเมื่อเปลี่ยนตัวเลือก และไม่เผื่อเกินกว่าที่จำเป็น */
function startStable(){ const sh=$app&&$app.querySelector('.startsheet'); if(!sh) return; const sn=(document.getElementById('secname')||{}).value;
  const L=[['gdesc',Object.keys(GENDERS),descGender],['sdesc',Object.keys(SECG),k=>descSec(k,(sn||'').trim())],['idesc',Object.keys(IDEO),descIdeo],['jobdesc',Object.keys(JOBS),descJob]];
  L.forEach(([id,keys,fn])=>{ const el=document.getElementById(id); if(!el||!el.offsetWidth) return; const m=document.createElement('div'); m.className=el.className+' stmeasure'; m.setAttribute('aria-hidden','true'); el.after(m); let mx=0;
    keys.forEach(k=>{ try{ m.innerHTML=fn(k); mx=Math.max(mx,m.offsetHeight); }catch(e){} }); m.remove(); if(mx) el.style.minHeight=mx+'px'; }); }
function startLinks(sh){ if(sh.querySelector('.stlinks')) return; const row=document.createElement('nav'); row.className='stlinks'; row.setAttribute('aria-label','ข้อมูลและหมายเหตุ');
  row.innerHTML=`<button class="stlink" data-stl="rules" aria-label="กติกาแบบละเอียด"><span aria-hidden="true">📖</span>กติกา</button><button class="stlink" data-stl="intro" aria-label="ดูบทนำอีกครั้ง"><span aria-hidden="true">🎬</span>ดูบทนำ</button><button class="stlink" data-stl="discl" aria-label="หมายเหตุและข้อจำกัด"><span aria-hidden="true">📄</span>หมายเหตุ</button><button class="stlink" data-stl="move" aria-label="ย้ายบันทึกไปหรือมาจากเครื่องอื่น"><span aria-hidden="true">📲</span>ย้ายบันทึก</button>`;
  const at=sh.querySelector('.savenote')||sh.querySelector('#startBtn'); at.after(row);
  row.querySelector('[data-stl=rules]').onclick=rulesModal; row.querySelector('[data-stl=intro]').onclick=()=>{ if(typeof introShow==='function') introShow(null); };
  row.querySelector('[data-stl=discl]').onclick=()=>{ if(typeof disclModal==='function') disclModal(); };
  row.querySelector('[data-stl=move]').onclick=()=>{ if(typeof saveMoveModal==='function') saveMoveModal(); }; }
function startTidy(){ const sh=$app&&$app.querySelector(':scope > .sheet'); if(!sh||!document.getElementById('startBtn')) return; sh.classList.add('startsheet');
  const kids=[...sh.children]; let sec=null;
  kids.forEach(c=>{ if(c.classList.contains('stsec')){ sec=null; return; } const head=(c.matches('label.u-fw6')||c.id==='homepick');
    if(head){ sec=document.createElement('section'); sec.className='stsec'; c.before(sec); sec.appendChild(c); return; }
    if(c.id==='startBtn'||c.id==='cloudBox'||c.matches('.savenote,.discllink,.errlink,.title,.startgoal,.rulesbox')){ sec=null; return; }
    if(sec) sec.appendChild(c); });
  startLinks(sh); setTimeout(()=>{ try{ startStable(); }catch(e){} },0); }

/* b180 · ประชาพิจารณ์มีความหมาย: บอกชัดว่าตัวเลือกที่แตะอยู่จะลดผลเสียอะไรได้เท่าไร · ถ้าไม่มีผลเสียให้ลด ปุ่มปิดไว้ (#21) */
/* b232 · จำความตั้งใจของผู้เล่น (_want): เปลี่ยนไปการ์ดที่ไม่มีผลเสียให้ลด จะพักเครื่องหมายไว้ พอกลับมาการ์ดที่ช่วยได้จะติ๊กคืนให้เอง · นับผลเสียตอนพลาด (ff) ด้วย เพราะ applyHearing ลดจากผลจริง */
function hearGain(c){ const L=[], one=(fx,tag)=>{ const p=(fx||{}).pop||0; if(p<0) L.push(`❤️ ${tag}ความนิยม −${-p} เหลือ −${Math.floor(-p/2)}`); }; one(c.fx,''); if(c.p!==undefined) one(c.ff,'ถ้าพลาด ');
  const g=Object.entries(c.grp||{}).filter(([,v])=>v>0); if(g.length) L.push(`${g.map(([k])=>(GR[k]||{}).icon||'').join('')} กลุ่มที่ไม่พอใจ โกรธน้อยลงครึ่งหนึ่ง`); return L; }
function hearSync(){ try{ const hb=document.getElementById('hearb'); if(!hb) return; const ev=G.turnEvents&&G.turnEvents[evIndex], pk=document.querySelector('#app .ch.picked[data-i]'); let sm=hb.querySelector('small'); if(!sm){ hb.insertAdjacentHTML('beforeend','<small></small>'); sm=hb.querySelector('small'); }
  if(!hb._hw){ hb._hw=1; hb._want=hb.classList.contains('on'); hb.addEventListener('click',()=>{ if(!hb._sync) hb._want=hb.classList.contains('on'); }); }
  const flip=on=>{ if(hb.classList.contains('on')===on) return; hb._sync=1; try{ hb.click(); }finally{ hb._sync=0; } };
  if(!ev||!pk){ sm.textContent='แตะตัวเลือกก่อน แล้วจะเห็นว่าช่วยลดผลเสียได้แค่ไหน'; hb.disabled=false; return; }
  const L=hearGain(ev.c[+pk.dataset.i]||{});
  if(!L.length){ flip(false); hb.disabled=true; sm.textContent='ตัวเลือกนี้ไม่มีผลเสียต่อความนิยมหรือกลุ่มคนให้ลด จึงไม่ต้องทำ ไม่เสียทุน'+(hb._want?' · เลือกข้ออื่นแล้วจะติ๊กคืนให้':''); return; }
  hb.disabled=false; if(hb._want&&G.pc>=2) flip(true); sm.textContent='ช่วยลดผลเสีย: '+L.join(' · '); }catch(e){} }

/* b180 · ครั้งแรกที่เลขาฯ พาทำ: การ์ดครึ่งจอแนะนำตัวช่วยด้วยภาษาเลขาฯ คุยกับนายกฯ · แสดงครั้งเดียว (#60) */
function saIntroSeen(){ try{ return localStorage.getItem('pm_saintro')==='1'; }catch(e){ return true; } }

/* b180 · หัวข้อในแท็บติดใต้แถบแท็บขณะเลื่อนอ่านในหัวข้อนั้น (#49) */
function setYtb(){ try{ const w=document.querySelector('#app .ytwrap'), h=document.querySelector('.hud'); if(!w) return; const v=Math.round((h?h.getBoundingClientRect().height:0)+w.getBoundingClientRect().height); document.documentElement.style.setProperty('--ytb',v+'px'); }catch(e){} }

/* b180 · หน้าบทสรุปตอนจบ: ตัดข้อความซ้ำ · เสียงของผู้คนโชว์ 6 คนแรก · คำปิดท้ายซึ้งๆ ย้ายไปเป็นฉากเปิดก่อนหน้าสรุป · เสียชีวิตในตำแหน่งไม่ "เดินออกจากทำเนียบ" (#57 ชุด 7) */
function endDied(){ return G&&(G.over==='assassin'||G.over==='opening'); }
/* b235 · คำปิดท้ายตามตอนจบจริง: เสียชีวิต ถูกยึดอำนาจ หรือถูกดำเนินคดี ไม่ได้ "เดินออกจากทำเนียบ" */
function endLine(t){ const nm=G.name||'นายกรัฐมนตรี'; switch(G.over){
  case 'opening': case 'assassin': { const A=G.diedAt||{}, flag='ธงทั่วประเทศลดลงครึ่งเสา'; if(!A.n) return `${nm} จากไปกลางหน้าที่ ${flag} และแฟ้มงานเล่มสุดท้ายยังเปิดค้างอยู่ที่หน้าเดิม`;
   if(A.k==='open') return `พิธีเปิด${A.n}กลายเป็นวันสุดท้ายของ${nm} ${flag} ${A.fraud?'และคนทั้งประเทศตั้งคำถามเดียวกันว่า เงินค่าก่อสร้างที่หายไปแลกกับกี่ชีวิต':'และทุกคนที่ไปร่วมงานในวันนั้นถูกจดจำไปพร้อมกับท่าน'}`;
   if(A.k==='trip') return `การเยือน${A.n}ครั้งนั้นคือภารกิจสุดท้ายของ${nm} เครื่องบินลำเดิมพาท่านกลับบ้าน ในวันที่${flag}`;
   if(A.k==='vac') return `${nm} ออกเดินทางไปพักผ่อนที่${A.n} และไม่ได้กลับมาอีก ${flag} ในวันที่ควรเป็นวันกลับ`;
   return `เสียงปรบมือในพิธีเปิด${A.n}เงียบลงกลางคัน ${nm} ไม่ได้ลงจากเวทีนั้นอีก ${flag}ในคืนเดียวกัน`; }
  case 'coup': return `${nm} ไม่ได้กลับเข้าทำเนียบอีก คืนนั้นท่านต้องออกจากประเทศ เหลือเพียงแฟ้มงานที่ยังเปิดค้างอยู่บนโต๊ะ`;
  case 'prosecuted': return `${nm} กลับมาเป็นข่าวหน้าหนึ่งอีกครั้ง คราวนี้ไม่ใช่ที่ทำเนียบ แต่เป็นหน้าศาล`; }
  return t; }
/* ตอนจบที่นายกฯ เสียชีวิต: ถ้อยคำที่พูดเหมือนยังมีชีวิตอยู่ เปลี่ยนให้ตรงทุกหน้า (ชะตากรรม · บันทึกประวัติศาสตร์) */
const DIEDTX=[[/ก่อนต้องพ้นตำแหน่งเพราะ(ถึงแก่อสัญกรรมขณะดำรงตำแหน่ง)/g,'ก่อน$1'],[/ก่อนต้องพ้นตำแหน่งเพราะ/g,'ก่อนเสียชีวิตจาก'],[/หลังพ้นตำแหน่ง/g,'หลังการจากไป'],[/หลังท่านลงจากตำแหน่ง/g,'หลังท่านจากไป'],[/ทรัพย์สินส่วนตัวตอนพ้นตำแหน่ง/g,'ทรัพย์สินส่วนตัววันที่จากไป'],[/ป\.ป\.ช\. เตรียมไต่สวนคดีร่ำรวยผิดปกติหลังท่านพ้นตำแหน่ง/g,'ที่มาของเงินก้อนนี้ไม่มีเจ้าตัวอยู่ตอบแล้ว'],[/ขอให้ท่านสุขภาพแข็งแรง ยายจะจำท่านไปตลอด/g,'ยายจุดธูปให้ทุกวันพระ จะจำท่านไปตลอด']];
/* b236 · ป้ายตอนจบบอกที่เกิดเหตุจริง (พิธีเปิดโครงการ · เยือนต่างประเทศ · พักร้อน · งานระดับโลก) ไม่เดาว่าเป็นอาคารหรือพื้นที่ขัดแย้ง */
let _endDef=null; function endPlace(){ if(typeof COLLAPSE==='undefined'||typeof ENDHEAD==='undefined') return; if(!_endDef) _endDef={a:{...COLLAPSE.assassin},o:{...COLLAPSE.opening},ho:ENDHEAD.opening}; const D=_endDef, A=G.diedAt||{}; COLLAPSE.assassin={...D.a,t:'ถึงแก่อสัญกรรมขณะดำรงตำแหน่ง',d:'นายกฯ ถูกลอบสังหาร ประเทศไว้ทุกข์ทั่วแผ่นดิน มาตรการรักษาความปลอดภัยถูกตั้งคำถามอีกหลายปี'}; COLLAPSE.opening={...D.o}; ENDHEAD.opening=D.ho; if(!A.n) return;
  if(G.over==='assassin') COLLAPSE.assassin.d=`นายกฯ ถูกลอบสังหาร${A.k==='trip'?'ระหว่างเยือน'+A.n:A.k==='vac'?'ระหว่างพักผ่อนที่'+A.n:'ระหว่างพิธีเปิด'+A.n} ประเทศไว้ทุกข์ทั่วแผ่นดิน มาตรการรักษาความปลอดภัยถูกตั้งคำถามอีกหลายปี`;
  if(G.over==='opening'){ COLLAPSE.opening.d=`${A.n}ถล่มลงระหว่างที่นายกฯ เป็นประธานพิธีเปิด ${A.fraud?'การสอบสวนชี้ว่าการล็อกสเปกและลดคุณภาพวัสดุคือต้นเหตุ ประเทศสูญเสียผู้นำและความเชื่อมั่นไปพร้อมกัน':'การสอบสวนชี้ไปที่การก่อสร้างที่หละหลวมในยุคที่คอร์รัปชันยังแก้ไม่หมด ประเทศไว้อาลัยทั้งผู้นำและผู้ร่วมงานที่จากไป'}`; if(!A.fraud) ENDHEAD.opening='ถึงแก่อสัญกรรมในพิธีเปิดโครงการ'; } }
function endDiedTx(){ if(typeof document==='undefined'||!endDied()||!$app) return; const w=document.createTreeWalker($app,NodeFilter.SHOW_TEXT); let n; while(n=w.nextNode()){ let s=n.data; DIEDTX.forEach(([a,b])=>{ s=s.replace(a,b); }); if(s!==n.data) n.data=s; } }
function endCine(txt){ if(typeof document==='undefined'||!txt||document.querySelector('.endcine')) return; const o=document.createElement('div'); o.className='overlay endcine'; o.setAttribute('role','dialog'); o.setAttribute('aria-label','ฉากปิดท้าย');
  o.innerHTML=`<div class="cinebox"><div class="cineic" aria-hidden="true">${endDied()?'🕯️':G.over==='neverpm'?'🗣️':'🏛️'}</div><p>${esc(txt)}</p><small>แตะเพื่อไปต่อ</small></div>`; document.body.appendChild(o);
  let t=0; const x=()=>{ clearTimeout(t); o.remove(); }; o.onclick=x; t=setTimeout(x,(typeof Motion!=='undefined'&&Motion.reduced())?12000:7000); }
function divUsed(k){ const t=Math.ceil(G.year/4); return ((G.divUse||{})[k]||0)===t; }
function divApply(o){ if(!o) return; if(o.grp) for(const id in o.grp) if(G.grp[id]!==undefined) G.grp[id]=clamp(G.grp[id]+o.grp[id]); if(o.s) for(const k in o.s) if(G.s[k]!==undefined) G.s[k]=clamp(G.s[k]+o.s[k]); if(o.trust) G.trust=clamp((G.trust??50)+o.trust); }
function divDo(k){ const D=DIVT[k]; if(!D||divUsed(k)||G.pc<D.pc) return false; G.pc-=D.pc; if(D.cash) G.s.cash=clamp(G.s.cash-D.cash); divApply(D.now);
  (G.divUse=G.divUse||{})[k]=Math.ceil(G.year/4); G.divQ=G.divQ||[]; D.yrs.forEach((o,i)=>G.divQ.push({y:G.year+1+i,o})); D.later.forEach((o,i)=>G.divQ.push({y:G.year+1+i,o,cost:1}));
  G.log.push({year:G.year,ev:'กลยุทธ์คุมกระแสต่อต้าน',ch:`${D.i} ${D.n}`,k:'force',ok:true}); return true; }
function divTick(){ if(!G||!G.divQ||G._divY===G.year) return; G._divY=G.year; const now=G.divQ.filter(x=>x.y===G.year); now.forEach(x=>divApply(x.o)); G.divQ=G.divQ.filter(x=>x.y>G.year); }
function divSum(D){ const add=(acc,o)=>{ for(const t of ['s']) for(const k in (o&&o[t])||{}) acc[k]=(acc[k]||0)+o[t][k]; return acc; }; const L=D.later.reduce(add,{}); const ord=Object.keys(STATS);
  const now=Object.keys(D.now.grp).map(g=>`${GR[g].icon} ${GR[g].name} −${-D.now.grp[g]-(D.yrs.reduce((a,o)=>a+((o.grp||{})[g]||0),0))}`);
  const later=Object.keys(L).sort((a,b)=>ord.indexOf(a)-ord.indexOf(b)).map(k=>fxNum(k,L[k])); const tr=D.later.reduce((a,o)=>a+(o.trust||0),0); if(tr) later.push(`🤝 ความเชื่อใจ ${tr}`);
  return {now,later}; }
function divConfirm(k){ const D=DIVT[k], S=divSum(D), o=document.createElement('div'); o.className='overlay confmodal divov';
  o.innerHTML=`<div class="sheet modal"><div class="memo-head"><div><small>ยืนยันการตัดสินใจ</small><h2>${D.i} ${esc(D.n)}</h2></div></div><div class="asmt"><div class="pros">👍 ${D.cash<0?`💰 เงินคลัง +${-D.cash} · `:''}${S.now.join(' · ')}</div><div class="cons">👎 ${S.later.join(' · ')}</div></div><p class="sechint">ผลจะเกิดทันทีหลังกดยืนยัน ย้อนกลับไม่ได้</p><div class="u-gap8 row"><button class="u-f1 btn ghost" id="cfno">ยกเลิก</button><button class="u-f2 btn red" id="cfyes">✅ ยืนยัน</button></div></div>`;
  document.body.appendChild(o); o.querySelector('#cfno').onclick=()=>o.remove(); o.querySelector('#cfyes').onclick=()=>{ o.remove(); if(divDo(k)){ toast(`${D.i} ${D.n}: กลุ่มเคลื่อนไหวแตกแถว แรงกดดันลดลง · ราคาจะตามมาในปีต่อๆ ไป`); const y=window.scrollY; renderYear(null); window.scrollTo(0,y); } }; }

/* b181 · กวาดทุกแท็บ: ลดกล่องซ้อนกล่อง — หัวกลุ่มสีเข้มที่อยู่ในหัวข้อพับได้กลายเป็นหัวข้อย่อย · กล่องข้อมูลที่อยู่ในหัวข้อกลายเป็นบันทึกเส้นข้าง · กล่องข้อมูลที่อยู่ติดกันรวมเป็นกล่องเดียว · ตัดคำแนะนำ "แตะหัวข้อเพื่อขยาย" ที่ไม่จำเป็น */
function tabTidy(){ const tb=$app&&$app.querySelector('.tabbody'); if(!tb) return;
  tb.querySelectorAll('details.sec .tabdiv').forEach(x=>{ x.classList.remove('tabdiv'); x.classList.add('secsub'); });
  tb.querySelectorAll(':scope details.sec > .infobox:not(.flat)').forEach(x=>x.classList.add('flat'));
  tb.querySelectorAll('.al + .al, .infobox + .al, .al + .infobox').forEach(b=>{ const a=b.previousElementSibling; if(!a||a.closest('.infogrp')||b.closest('.infogrp')) return; const g=document.createElement('div'); g.className='infogrp'; a.before(g); g.append(a,b); });
  const sb=$app.querySelector('.secbar > span'); if(sb&&/แตะหัวข้อ/.test(sb.textContent)) sb.textContent=sb.textContent.replace(/\s*·\s*แตะหัวข้อเพื่อขยายหรือย่อ/,''); }
function oppOn(){ return !!(G&&G.oppMode&&G.opp); }
function oppStart(){ const gs=(G.seats&&G.seats.gov)||150; const ids=PROMISES.map(p=>p.id).sort(()=>Math.random()-.5).slice(0,3);
  G.oppMode=1; G.preElection=true; G.turnEvents=[]; evIndex=0;
  G.opp={y:G.year,base:Math.round(gs/5*.8),press:45,fund:15,govPop:62,sc:0,snap:0,used:[],loc:[],
    aud:ids.map(id=>({id,info:0,acc:0,clean:Math.random()<.5,done:{},filed:0})),log:[]};
  oppDeal(); }
function oppDeal(){ const O=G.opp, free=OPP_LOCAL.map((x,i)=>i).filter(i=>!O.used.includes(i)).sort(()=>Math.random()-.5); O.loc=free.slice(0,OPP_YN).map(i=>({i,ch:null})); O.used.push(...O.loc.map(x=>x.i)); }
function oppCost(f,p){ return G.opp.fund>=f&&G.pc>=p; }
function oppLocal(k,ci){ const O=G.opp, L=O.loc[k]; if(!L||L.ch!==null) return false; const D=OPP_LOCAL[L.i], reg=D[0];
  if(ci===3){ L.ch=3; G.rp[reg]=(G.rp[reg]||0)-1; O.base=Math.max(5,O.base-.2); return true; }
  const F=OPP_OFX[ci]; if(!oppCost(F[0],F[1])) return false; O.fund-=F[0]; G.pc-=F[1]; G.rp[reg]=(G.rp[reg]||0)+F[2]; O.base=Math.min(70,O.base+F[3]); O.press=Math.min(100,O.press+F[4]); O.helped=(O.helped||0)+1; if(ci===2) O.govPop=Math.max(5,O.govPop-.3); L.ch=ci; return true; }
function oppAudGain(m){ return m.id==='n'?Math.round(12+G.opp.press*.25):m.info; }
function oppAudit(k,mid){ const O=G.opp, A=O.aud[k], m=OPP_AUD.find(x=>x.id===mid); if(!A||!m||A.filed||(A.done[G.year]||[]).includes(mid)||!oppCost(m.fund,m.pc)) return null;
  O.fund-=m.fund; G.pc-=m.pc; const g=Math.min(100-A.info,oppAudGain(m)); A.acc=A.info+g>0?(A.acc*A.info+m.acc*g)/(A.info+g):0; A.info+=g; (A.done[G.year]=A.done[G.year]||[]).push(mid);
  if(m.id==='n') O.press=Math.min(100,O.press+2);
  let caught=false; if(m.risk&&Math.random()<m.risk){ caught=true; O.sc+=6; O.press=Math.max(0,O.press-5); }
  return {g,caught}; }
/* ผลตรวจที่ฝ่ายค้านเห็น: ถูกต้องตามความจริงด้วยโอกาสเท่ากับความแม่นยำ (สุ่มครั้งเดียวต่อเรื่อง) */
function oppFinding(A){ if(A.seen===undefined) A.seen=(Math.random()<A.acc)?A.clean:!A.clean; return A.seen; }
function oppFile(k,mode){ const O=G.opp, A=O.aud[k]; if(!A||A.filed||!(typeof oppFileReady==='function'?oppFileReady(A):A.info>=60)) return null; const r={fall:false,caught:false,txt:''};
  if(mode==='direct'){ if(!oppSpend(0,10)) return null; A.filed=1;
    if(!A.clean){ if(Math.random()<(typeof oppFallP==='function'?oppFallP(A):.2)){ r.fall=true; O.snap=1; O.base=Math.min(70,O.base+6); r.txt='รัฐบาลแพ้มติไม่ไว้วางใจ ต้องยุบสภาและเลือกตั้งใหม่ปลายปีนี้'; }
      else { O.govPop=Math.max(5,O.govPop-15); O.base=Math.min(70,O.base+5); O.press=Math.min(100,O.press+3); r.txt='รัฐบาลรอดมติ แต่หลักฐานชัด คะแนนนิยมรัฐบาลดิ่งหนัก'; } }
    else { O.govPop=Math.min(95,O.govPop+4); O.base=Math.max(5,O.base-4); O.press=Math.max(0,O.press-6); r.txt='หลักฐานไม่หนักแน่นพอ รัฐบาลชี้แจงได้ ฝ่ายค้านเสียเครดิต'; }
    return r; }
  const S=OPP_SPIN.find(x=>x.id===mode); if(!S||!oppSpend(S.fund,S.pc)) return null; A.filed=1;
  O.govPop=Math.max(5,O.govPop+S.gp); O.base=Math.min(70,O.base+S.base); if(S.press) O.press=Math.min(100,O.press+S.press);
  if(S.fall&&Math.random()<(typeof rcSpinFall==='function'?rcSpinFall(S):S.fall)){ r.fall=true; O.snap=1; }
  if(S.caught&&Math.random()<S.caught){ r.caught=true; O.sc+=S.sc; O.press=Math.max(0,O.press-5); }
  r.txt=S.id==='drop'?'ฝ่ายค้านยอมรับผลตรวจ นักข่าวมองว่าน่าเชื่อถือขึ้น':`${r.fall?'รัฐบาลแพ้มติ ต้องเลือกตั้งใหม่ปลายปีนี้ · ':''}${r.caught?'ถูกจับได้ สื่อตีข่าวว่าฝ่ายค้านเล่นสกปรก':'ยังไม่มีใครจับได้'}`;
  return r; }
function oppScPen(){ const O=G.opp; return Math.round(O.sc*(O.press>=60?.3:1)); }
function oppSeatBase(O,rp){ const W=OPP_SW; return W.k+(O.base-20)*W.base+(50-O.govPop)*W.gov+(O.press-50)*W.press-oppScPen()+(O.snap?W.snap:0)+rp*W.rp; }
function oppTarget(){ const O=G.opp, rp=REGIONS.reduce((a,R)=>a+(G.rp[R.id]||0),0)/REGIONS.length;
  return Math.max(60,Math.min(380,Math.round(oppSeatBase(O,rp)+(Math.random()*30-15)))); }
function oppWinP(gov){ return gov>=251?1:gov<170?0:(gov-170)/81; }
function oppYearEnd(){ const O=G.opp; O.fund=Math.round((O.fund+10+O.base*.2)*10)/10; G.pc=Math.min(100,G.pc+OPP_PCY); O.govPop=Math.max(5,Math.min(95,O.govPop-2+(Math.random()*4-2))); O.press=Math.round(O.press+(50-O.press)*.1);
  O.log.push({y:G.year,base:Math.round(O.base),govPop:Math.round(O.govPop)}); try{ newsArcPut(G.year); }catch(e){}
  if(G.year>=4||O.snap) return 'elec'; G.year++; oppDeal(); return 'next'; }
/* เข้าสู่การเลือกตั้ง (ครบวาระ หรือรัฐบาลแพ้มติ) ใช้เส้นทางเลือกตั้งปกติของเกม */
function oppToElection(){ G.oppMode=0; G.oppElec=1; G.preElection=false; const y=G.year; if(G.opp) G.opp.years=y;
  /* b182/b183: ถ้าเป็นฝ่ายค้าน สมัยที่ 1 นับเป็นสมัยฝ่ายค้าน ถ้าเลือกตั้งใหม่ก่อนครบ 4 ปี ปีที่เหลือของสมัยฝ่ายค้านถูกตัด (ใช้ระบบ G.skipped เดิม ปีจริง/พ.ศ. จึงต่อเนื่อง) รัฐบาลเริ่มสมัยที่ 2 = ปีที่ 5 เสมอ */
  if(y<4){ G.skipped=(G.skipped||[]).concat(Array.from({length:4-y},(_,i)=>y+1+i)); } G.year=5; G.turnEvents=[]; try{ buildTurn(); }catch(e){} elecStart(null);
  try{ const h=typeof document!=='undefined'&&$app.querySelector('.elechead h2'); if(h){ h.textContent=G.opp&&G.opp.snap?'เลือกตั้งใหม่ หลังรัฐบาลแพ้มติไม่ไว้วางใจ':'เลือกตั้ง: จากผู้นำฝ่ายค้านสู่ทำเนียบ'; const p=h.parentElement.nextElementSibling; if(p&&p.tagName==='P') p.textContent=`ผลงานฝ่ายค้านตลอด ${G.opp?G.opp.log.length:4} ปีพาท่านมาถึงวันนี้: ฐานเสียงพรรค ${Math.round(G.opp.base)}% · คะแนนนิยมรัฐบาล ${Math.round(G.opp.govPop)} · ต้องชนะและตั้งรัฐบาลให้ได้`; } }catch(e){} }
/* ---------- หน้าจอ ---------- */
function oppMeters(){ const O=G.opp, m=(i,n,v,s)=>`<div class="oppm"><span>${i}</span><b>${v}</b><small>${n}${s?` · ${s}`:''}</small></div>`;
  return `<div class="oppmeters">${m('🎖️','ทุนพรรค',Math.round(G.pc))}${m('💰','เงินพรรค',Math.round(O.fund))}${m('📊','ฐานเสียงพรรค',Math.round(O.base)+'%')}${m('📰','สัมพันธ์นักข่าว',Math.round(O.press))}${m('🏛️','นิยมรัฐบาล',Math.round(O.govPop))}</div>`; }
function oppPick(o,sel,ok,label){ o.querySelectorAll('[data-pk]').forEach(b=>b.onclick=()=>{ if(b.disabled) return; sel.v=+b.dataset.pk; o.querySelectorAll('[data-pk]').forEach(x=>x.classList.toggle('sel',x===b)); ok.disabled=false; ok.textContent=label; }); }


/* b182 · หลังเป็นฝ่ายค้าน: หัวปีบอกปีของรัฐบาลท่าน · แถบสมัยบอกว่าสมัย 1 เป็นฝ่ายค้าน · หน้าจบนับสมัยรัฐบาลสูงสุด 3 · หน้าจบ "ไม่ได้เป็นนายกรัฐมนตรี" เป็นสรุปฝ่ายค้าน ไม่มีส่วนของรัฐบาล */
function oppGovY(){ return G.year-4; }
function coalRace(ev){ return !!(ev&&ev.cat==='จัดตั้งรัฐบาล'&&ev.yr==='หลังเลือกตั้ง'&&G&&G.elecMode&&G.elecMode.first&&!G.oppDone&&!G.oppMode); }
function coalStop(){ if(_coalT){ clearInterval(_coalT); _coalT=null; } if(typeof document!=='undefined') document.body.classList.remove('coalbody'); }
function coalLose(){ coalStop(); document.querySelectorAll('.overlay').forEach(o=>o.remove()); G.oppPending=1; G.coalLost=1; const o=document.createElement('div'); o.className='overlay oppov';
  o.innerHTML=`<div class="sheet modal" role="dialog" aria-labelledby="clh"><div class="memo-head"><div><small>⏱️ หมดเวลาจัดตั้งรัฐบาล</small><h2 id="clh">พรรคอื่นจับมือกันตั้งรัฐบาลได้ก่อน</h2></div></div>
   <p class="sechint">ระหว่างที่พรรคของท่านยังต่อรองไม่จบ พรรคอันดับรองรวมเสียงข้างมากได้ก่อน ท่านจะเป็นผู้นำฝ่ายค้านตลอดสมัยที่ 1 แล้วต้องชนะเลือกตั้งครั้งหน้าให้ได้</p>
   <button class="u-w100 u-mt10 btn red" id="clgo">🗣️ เข้าสู่บทบาทผู้นำฝ่ายค้าน →</button></div>`;
  document.body.appendChild(o); const go=()=>{ o.remove(); evIndex=G.turnEvents.length; endYear(); }; o.querySelector('#clgo').onclick=go; }

/* ================= b183 · HUMAN EXPERIENCE — ทำให้รัฐบาลมีชีวิต =================
   ชุด 1 สถานการณ์รัฐบาล (สรุปจาก Game State จริง) · ชุด 2 ความทรงจำการตัดสินใจ · ชุด 3 เลขาฯ อธิบายเหตุผล/จำคำแนะนำ
   ชุด 5 หน้าจบเป็นบท (จุดเริ่มต้น → เส้นทาง → ประเทศที่เปลี่ยนไป → มรดก → จดหมายเหตุ) · ชุด 6 จังหวะสำคัญของฝ่ายค้าน */
/* ---------- ชุด 2: ความทรงจำการตัดสินใจ (บันทึกเมื่อผลระยะยาวเกิดขึ้นจริงเท่านั้น) ---------- */
function dmPush(o){ if(!G) return; (G.dmem=G.dmem||[]).push(Object.assign({y:G.year},o)); if(G.dmem.length>80) G.dmem.splice(0,G.dmem.length-80); }
function dmTerm(o){ const d=(o.y||0)-(o.sy||0); return d<=1?'ผลระยะสั้น':d<=3?'ผลระยะกลาง':'ผลระยะยาว'; }
/* ---------- ชุด 3: เลขาฯ อธิบายเหตุผล + จำคำแนะนำเจ้าภาพ ---------- */
function hostAdvice(id){ const M=MD[id]; if(!M) return null; const pct=Math.round((typeof bidPct==='function'?bidPct(id):.5)*100), run=Object.values(G.hostEv||{}).filter(H=>H.state&&H.state!=='done').length, s=G.s;
  const why=[], hold=[]; if(pct>=50) why.push(`โอกาสชนะราว ${pct}% สูงกว่างานอื่นที่ยื่นได้`); else why.push(`โอกาสชนะราว ${pct}%`);
  if(s.cash<35) hold.push(`เงินคลังเหลือ ${Math.round(s.cash)} ยังไม่พร้อมรับความเสี่ยงงานใหญ่`); if(run) hold.push('ยังมีงานเจ้าภาพที่ต้องเตรียมอยู่'); if(G.pc<20) hold.push('ทุนการเมืองไม่พอผลักหลายเรื่องพร้อมกัน');
  return {M,pct,hold,why}; }
/* ---------- ชุด 5: หน้าจบเป็นบท ---------- */
function endChapters(sh){ if(!sh||sh.querySelector('.endch')||G.over==='neverpm') return; const kids=[...sh.children], find=re=>kids.find(c=>c.matches('details.endsec')&&re.test((c.querySelector('summary')||{}).textContent||''));
  const ch=(n,t,sub)=>{ const h=document.createElement('div'); h.className='endch'; h.innerHTML=`<small>บทที่ ${n}</small><h2>${t}</h2>${sub?`<p class="sechint">${sub}</p>`:''}`; return h; };
  const S0=G.govStart, ord=Object.keys(STATS);
  const begin=ch(1,'จุดเริ่มต้น',S0?`รับตำแหน่งปีที่ ${S0.y} (พ.ศ. ${realY(S0.y)})${S0.seats?` ด้วย ${S0.seats} ที่นั่ง`:''}${(S0.coal||[]).length?` ร่วมกับ${S0.coal.map(id=>PT[id].name).join(' และ ')}`:''}`:'');
  const tb=sh.querySelector(':scope > .endgrade')||sh.querySelector('.tenure'); (tb||sh.firstElementChild).after(begin);
  const journey=ch(2,'เส้นทางรัฐบาล'), trans=ch(3,'ประเทศที่เปลี่ยนไป'), legacy=ch(4,'มรดกที่ทิ้งไว้'), rec=ch(5,'จดหมายเหตุ','รายละเอียดเชิงลึก ประวัติการตัดสินใจ และเกียรติยศ');
  const scenes=sh.querySelector(':scope > .endscenes'), works=find(/ผลงาน/), stuck=find(/ติดหล่ม/), style=find(/การเมืองและสไตล์/), country=find(/ไปได้ไกล/), voices=find(/เสียงของผู้คน/), nick=sh.querySelector(':scope > .endnick'), legend=find(/ทำเนียบตำนาน/), path=find(/เส้นทางการตัดสินใจ/), row=sh.querySelector(':scope > .row');
  const put=(anchor,list)=>{ let a=anchor; list.filter(Boolean).forEach(x=>{ a.after(x); a=x; }); return a; };
  let a=put(begin,[S0?(()=>{ const d=document.createElement('div'); d.className='infobox endbefore'; d.innerHTML=`<b>ประเทศที่รับช่วงมา</b><div class="deltas">${ord.filter(k=>S0.s[k]!==undefined).map(k=>`<span class="d">${STATS[k].i||''} ${STATS[k].n||k} ${Math.round(S0.s[k])}</span>`).join('')}</div>`; return d; })():null]);
  a=put(a,[journey,scenes,works,stuck,style]);
  const tr=document.createElement('div'); if(S0){ tr.className='infobox endafter'; tr.innerHTML=`<b>ก่อน → หลัง</b><ul class="ovlist">${ord.filter(k=>S0.s[k]!==undefined&&Math.round(G.s[k])!==Math.round(S0.s[k])).map(k=>{ const d=Math.round(G.s[k]-S0.s[k]), good=k==='cor'?d<0:d>0; return `<li class="${good?'ovk':'ovw'}"><b>${STATS[k].i||''} ${STATS[k].n||k}</b><span>${Math.round(S0.s[k])} → ${Math.round(G.s[k])}</span></li>`; }).join('')}</ul>`; }
  a=put(a,[trans,S0?tr:null,country,voices]);
  const inh=document.createElement('details'); inh.className='endsec'; inh.open=true; const left=[...(G.projects||[]).map(p=>PD[p.id]&&`${PD[p.id].icon||'🏗️'} ${PD[p.id].title}`),...(G.infra||[]).filter(x=>!x.done).map(x=>`🚧 ${x.name}`)].filter(Boolean), mem=(G.dmem||[]).filter(m=>m.y-(m.sy||m.y)>=4);
  inh.innerHTML=`<summary>📦 สิ่งที่รัฐบาลถัดไปต้องรับช่วง</summary>${left.length?`<ul class="ovmem">${left.map(t=>`<li><span>${esc(t)} ยังสร้างไม่เสร็จ</span></li>`).join('')}</ul>`:'<p class="sechint">ไม่มีงานก่อสร้างค้าง</p>'}${mem.length?`<div class="secsub">🧠 ผลระยะยาวจากการตัดสินใจของรัฐบาลนี้</div><ul class="ovmem">${mem.map(m=>`<li class="${m.tone==='bad'?'ovw':'ovk'}"><b>${esc(m.src)}${m.sy?` (ปีที่ ${m.sy})`:''}</b><span>${esc(m.txt)}</span></li>`).join('')}</ul>`:''}`;
  a=put(a,[legacy,nick,inh]); put(a,[rec,legend,path]); if(row) sh.appendChild(row); }
/* b194 · สมัยแรก: ไม่ได้เกินครึ่งสภา มีโอกาสถูกพรรคอื่นชิงตั้งรัฐบาล ยิ่งที่นั่งน้อยยิ่งเสี่ยง (226 ที่นั่ง ≈ ครึ่งต่อครึ่ง · ≥251 ปลอดภัย) · สุ่มครั้งเดียวต่อเกม */
function oppRiskP(gov){ if(gov>=251) return 0; return Math.round(1000/(1+Math.exp((gov-226)/14)))/1000; }
function firstElecLost(gov){ if(G.over==='lost') return true; if(gov>=251) return false; if(G.firstRoll==null) G.firstRoll=Math.random(); return G.firstRoll<oppRiskP(gov); }

/* b184 · ชุด 3 (เสร็จ): เลขาฯ จำคำแนะนำทุกเรื่องข้ามปี · บอกเมื่อแนะนำซ้ำและเหตุผลที่ยังแนะนำ · บอกเรื่องที่เคยแนะนำแต่ไม่อยู่ในรายการแล้ว · แยกความเห็นเลขาฯ จากข้อเท็จจริง · ให้เครดิตเมื่อ State เปลี่ยนจริง */
function saSig(){ try{ return JSON.stringify([G.s,G.pc,G.bud,G.tax,G.budYear,G.nosalT,G.festSel,G.missions,G.projects,G.infra,G.coop,G.cab,G.prisonLv,G.festInvY]); }catch(e){ return String(Math.random()); } }

/* b184 · ชุด 6 (เสร็จ): จังหวะที่ยังไม่มี Motion — งานใหญ่เริ่มจริง (ระดับ 2) · รอดมติไม่ไว้วางใจ (ระดับ 2) · จากฝ่ายค้านสู่นายกฯ (ระดับ 3) · ใช้ key กันเล่นซ้ำ และเล่นหลังสถานะเปลี่ยนจริงเท่านั้น */
function moBig(ic,t,sub,key,lv){ try{ if(typeof document!=='undefined'&&typeof Motion!=='undefined') setTimeout(()=>Motion.play('build',lv||2,{ic,t,sub,key}),300); }catch(e){} }
function styTop(min){ const T=G.tags||{}; const k=Object.keys(T).filter(k=>STY_GROUP[k]&&STYLE[k]&&T[k]>=(min||4)).sort((a,b)=>T[b]-T[a])[0]; return k?{k,g:STY_GROUP[k],n:T[k]}:null; }
function styDeckBias(){ const S=styTop(4); if(!S||!G.deck||!G.deck.length||Math.random()>=.5) return null; const re=STY_RE[S.g]; const lim=Math.min(12,G.deck.length);
  for(let i=1;i<lim;i++){ const c=G.deck[i]; if(c&&!G.used.has(c.id)&&re.test((c.cat||'')+' '+(c.title||''))){ G.deck.splice(i,1); G.deck.unshift(c); return c.id; } } return null; }
function styEvent(g,S){ const E=STY_EV[g]; return {id:'sty_'+g,_base:1,cat:'ผลของแนวทางรัฐบาล',yr:`เพราะรัฐบาลเลือกแนวทาง "${STYLE[S.k]}" มาแล้ว ${S.n} ครั้ง`,title:E.t,d:E.d,styOf:g,styK:S.k,c:E.c.map(c=>({...c,fx:{...c.fx}}))}; }
/* ทุนพรรคไม่พอ → ใช้เงินพรรคแทนส่วนที่ขาด 1:1 */
function oppPay(f,p){ const O=G.opp; if(!O) return null; const usePc=Math.min(p,Math.max(0,Math.floor(G.pc))), short=p-usePc, needF=f+short; return O.fund>=needF?{pc:usePc,fund:needF,short}:null; }
function oppSpend(f,p){ const P=oppPay(f,p); if(!P) return false; G.pc-=P.pc; G.opp.fund=Math.round((G.opp.fund-P.fund)*10)/10; return P; }
function oppCostTxt(f,p){ const P=oppPay(f,p); if(!P) return `ไม่พอ · ต้องใช้ 🎖️${p}${f?` 💰${f}`:''}`; return P.short?`🎖️${P.pc} + 💰${P.fund} (ใช้เงินพรรคแทนทุน ${P.short})`:`🎖️${p}${f?` · 💰${f}`:''}`; }
/* คลังลงพื้นที่: สุ่มภาคละ 10 เรื่องต่อเกม ปีละ OPP_YN เรื่องจากภาคไหนก็ได้ */
function oppPoolInit(){ const O=G.opp; if(O.pool) return; O.pool={}; REGIONS.forEach(R=>{ const ids=OPP_LOCAL.map((x,i)=>x[0]===R.id?i:-1).filter(i=>i>=0).sort(()=>Math.random()-.5).slice(0,10); O.pool[R.id]=ids.map(i=>({i,ch:null,y:null})); }); O.yHelp=0; O.loc=[]; }
/* b242: จำนวนลงพื้นที่ของปีนี้ · เซฟเก่าที่เปิดแฟ้ม 10 เรื่องค้างไว้ เล่นปีนั้นจนครบ 10 แล้วปีถัดไปเป็น OPP_YN */
function oppYN(){ const q=G&&G.opp&&G.opp.queue; return q&&q.length>OPP_YN?q.length:OPP_YN; }
function oppLeft(){ const O=G.opp; const avail=Object.values(O.pool||{}).reduce((a,L)=>a+L.filter(x=>x.ch===null).length,0); return Math.max(0,Math.min(oppYN()-(O.yHelp||0),avail)); }
/* ---------- หน้าจอฝ่ายค้าน ---------- */
function oppHud(){ const O=G.opp, m=(i,n,v)=>`<div class="ohm"><span aria-hidden="true">${i}</span><b>${v}</b><small>${n}</small></div>`;
  return `<div class="opphud" role="status" aria-label="สถานะฝ่ายค้าน"><div class="ohtop"><b>🗣️ ผู้นำฝ่ายค้าน · พรรค${esc(G.partyName||'ฟ้าใหม่')}</b><small>พ.ศ. ${realY()} · ปีที่ ${G.year}/4</small></div><div class="ohrow">${m('🎖️','ทุนพรรค',Math.round(G.pc))}${m('💰','เงินพรรค',Math.round(O.fund))}${m('📊','ฐานเสียง',Math.round(O.base)+'%')}${m('📰','นักข่าว',Math.round(O.press))}${m('🏛️','นิยมรัฐบาลคู่แข่ง',Math.round(O.govPop))}</div></div>`; }
/* b252: หัวกระดาษเดียวกับแฟ้มวาระรัฐบาล (.memo-head) · extra อยู่ก่อนตัวเลือก after คือข้อมูลอ่านเพิ่ม อยู่ท้าย */
function oppMemo(H){ return `<div class="memo-head"><div><small>${esc(H.k)}</small>${H.of?`<div class="dots">${Array.from({length:H.of},(_,i)=>`<i class="${i+1<H.n?'done':i+1===H.n?'now':''}"></i>`).join('')}<span>ขั้น ${Math.min(H.n,H.of)}/${H.of} · ${esc(H.t)}</span></div>`:''}</div><div class="stamp">${esc(H.s)}</div></div>`; }
function oppPage(o){ const sel={v:null}; $app.innerHTML=oppHud()+`<div class="sheet fade oppsheet pg-event">${o.memo?oppMemo(o.memo):`<small class="oppkick">${o.kick}</small>`}<h2 class="ev-title">${esc(o.title)}</h2>${o.desc?`<p class="ev-desc">${esc(o.desc)}</p>`:''}${o.extra||''}
   <div class="choices">${o.opts.map((x,i)=>[x,i]).sort((a,b)=>(a[0].no?1:0)-(b[0].no?1:0)).map(([x,i],pos,L)=>{ const C=(x.chips||[]).map(pcSplit); return `<button class="ch${x.no?' cant':''}" data-pk="${i}"${x.no?` data-why="${esc(x.why||'ยังเลือกไม่ได้ตอนนี้')}"`:''}>${x.rec?'<span class="tag rectag">⭐ แนะนำ</span>':''}${C.map(c=>c.chip).join('')}${C.length?'<br>':''}${esc(x.t)}${C.map(c=>c.line).join('')}${x.html||''}${x.sub?`<small class="oppd">${esc(x.sub)}</small>`:''}${x.note?`<small class="oppd chnote">${esc(x.note)}</small>`:''}<div class="asmt">${x.pros&&x.pros.length?`<div class="pros">👍 ${x.pros.join(' · ')}</div>`:''}${x.cons&&x.cons.length?`<div class="cons">👎 ${x.cons.join(' · ')}</div>`:''}</div></button>`; }).join('')}</div>${o.after||''}
   <div class="confirmbar"><div class="cbrow"><button class="btn ghost" id="oppbk">← กลับ</button><button class="btn red" id="oppok" disabled>✅ ยืนยันการตัดสินใจ</button></div></div></div>`;
  try{ if(typeof hudBtnSync==='function') hudBtnSync(); setHudH(); }catch(e){} window.scrollTo({top:0}); const ok=document.getElementById('oppok');
  lockRule($app.querySelector('.choices')); $app.querySelectorAll('[data-pk]').forEach(b=>b.onclick=()=>{ if(b.classList.contains('cant')) return; sel.v=+b.dataset.pk; $app.querySelectorAll('[data-pk]').forEach(x=>x.classList.toggle('picked',x===b)); ok.disabled=false; $app.querySelector('.confirmbar').classList.add('ready'); if(o.onSel) o.onSel(sel.v); if(o.okTxt){ const t=typeof o.okTxt==='function'?o.okTxt(sel.v):o.okTxt; ok._ok=t; ok.textContent=t; } });
  if(o.fold&&o.opts.length>o.fold+1){ const P=$app.querySelector('.choices'), n=o.opts.length-o.fold, hide=()=>[...P.querySelectorAll(':scope > .ch')].forEach((x,i)=>x.classList.toggle('chfold',i>=o.fold)); hide(); P.classList.add('folded'); P.insertAdjacentHTML('beforeend',`<button class="btn ghost u-w100" type="button" data-chmore="1">${o.foldTxt(n)} ▾</button>`); const m=P.lastElementChild; m.onclick=()=>{ P.classList.remove('folded'); P.querySelectorAll('.chfold').forEach(x=>x.classList.remove('chfold')); m.remove(); }; }
  document.getElementById('oppbk').onclick=()=>renderOpp(); ok.onclick=()=>{ if(sel.v!==null) o.onPick(sel.v); }; }
/* b186 · เลือกบ้านพักหลังจัดตั้งรัฐบาลสำเร็จเท่านั้น · ฝ่ายค้านไม่เลือกบ้าน (เลือกหลังชนะเลือกตั้งครั้งที่ 2) */
function houseReady(){ if(!G||G.preElection||G.oppMode||G.oppPending||G.oppElec) return false; const rest=(G.turnEvents||[]).slice(evIndex); return !rest.some(e=>e&&(e.coalUI||e.cat==='จัดตั้งรัฐบาล'))&&!G.cabPending; }

function oppAutoSave(){ try{ if(typeof saveGame==='function'&&saveGame('year')) ckToast(''); }catch(e){} }
function oppYrTxt(){ const O=G.opp, n=4-G.year; return O&&O.snap?'เลือกตั้งใหม่ปลายปีนี้':n>0?`อีก ${n} ปีถึงเลือกตั้ง`:'เลือกตั้งปลายปีนี้'; }
function oppMediaInit(){ if(!G.mrel) G.mrel=Object.fromEntries(OPP_MEDIA.map(M=>[M.id,50])); }
function oppMediaAvg(){ oppMediaInit(); const v=OPP_MEDIA.map(M=>G.mrel[M.id]||0); return Math.round(v.reduce((a,b)=>a+b,0)/v.length*10)/10; }
/* โค้ดเดิมบวกลบ O.press ตรงๆ (นักข่าวภาพรวม) → กระจายส่วนต่างให้สื่อทุกสำนักเท่ากัน แล้ว O.press คือค่าเฉลี่ยเสมอ */
function oppPressFold(){ const O=G.opp; if(!O) return; oppMediaInit(); const d=O.press-oppMediaAvg(); if(Math.abs(d)>=.05) OPP_MEDIA.forEach(M=>{ G.mrel[M.id]=Math.max(0,Math.min(100,Math.round((G.mrel[M.id]+d)*10)/10)); }); O.press=oppMediaAvg(); }
function oppMediaSeats(){ if(!G.mrel) return 0; return Math.max(-6,Math.min(6,Math.round((oppMediaAvg()-50)/4))); }
/* คิวลงพื้นที่: สุ่ม OPP_YN เรื่องต่อปีจากคลังทุกภาค ผู้เล่นเลือกเรื่องไม่ได้ */
function oppQueue(){ const O=G.opp; if(!O.pool) oppPoolInit(); const all=REGIONS.flatMap(R=>(O.pool[R.id]||[]).map((x,j)=>({reg:R.id,j})).filter(z=>O.pool[z.reg][z.j].ch===null)); O.queue=all.sort(()=>Math.random()-.5).slice(0,OPP_YN); O.qi=0; }
function oppNextVisit(){ const O=G.opp; if(!O.queue) oppQueue(); return O.queue.find(z=>O.pool[z.reg][z.j].ch===null)||null; }
/* การลงพื้นที่ช่วยการตรวจสอบ: ข้อมูลไปที่นโยบายที่รัฐบาลหาเสียงในภาคนั้นมากที่สุด */
function oppFieldTarget(reg,cat){ const O=G.opp, open=O.aud.map((A,k)=>({A,k})).filter(z=>!z.A.filed&&z.A.info<100); if(!open.length) return null; const lk=(cat&&OPP_CATLINK[cat])||[], near=open.filter(z=>oppInScope(z.A.id,reg)); if(near.length) open.splice(0,open.length,...near); /* b254: เลือกเฉพาะนโยบายที่มีงานในภาคนั้น */
  const sc=z=>{ const P=PROMISES.find(p=>p.id===z.A.id); return (lk.includes(PCAT[z.A.id])?80:0)+((P&&P.camp&&P.camp[reg])||0)*10-z.A.info/10; }; return open.sort((a,b)=>sc(b)-sc(a))[0]; }
/* b216 · B05-T2: สร้างเบาะแสที่ผูกกับนโยบาย (หมวด PCAT) + บอกว่าชี้อะไร + ทางตรวจต่อ · ไม่ซ้ำข้อเดิมของนโยบายเดียวกันจนกว่าจะครบ */
function oppTopReg(id){ const P=PROMISES.find(p=>p.id===id); const c=(P&&P.camp)||{}; return Object.keys(c).sort((a,b)=>c[b]-c[a])[0]||'bkk'; }
/* b254: การ์ดมีชื่อนโยบายอยู่แล้ว ประโยคจึงใช้ "นโยบายนี้/โครงการนี้" ให้อ่านลื่น ไม่ยัดชื่อเต็มกลางประโยค */
function evFill(t,k,rn){ const o=k==='trans'||k==='works'?'โครงการนี้':'นโยบายนี้'; return t.replace(/โครงการ\s?\{n\}/g,'โครงการนี้').replace(/นโยบาย\s?\{n\}/g,'นโยบายนี้').replace(/(ดูแล|รับผิดชอบ|ตาม|เรื่อง|จาก|ของ|เกี่ยวกับ)?\s?\{n\}/g,(m,a)=>(a||'')+o).replace(/\s?\{r\}/g,rn).replace(/\s{2,}/g,' ').trim(); }
function oppInScope(id,reg){ const s=OPP_SCOPE[id]; return !s||!reg||s.split(' ').includes(reg); }
/* ภาคที่ใช้เล่าเรื่อง: ถ้าภาคที่ไปไม่มีงานของนโยบายนี้ ให้เป็นคนภาคนั้นที่ไปทำงานในภาคที่มีจริงเล่า */
function oppStoryReg(id,reg){ return oppInScope(id,reg)?(reg||oppTopReg(id)):OPP_SCOPE[id].split(' ')[0]; }
function oppEvidence(A,dirty,src,reg,cat){ const P=PROMISES.find(p=>p.id===A.id)||{n:A.id}, kd=OPP_EVKIND[A.id]||PCAT[A.id], pc=OPP_EVID[kd]?kd:'well', side=dirty?'dirty':'clean', L=OPP_EVID[pc][side], used=(A.evSeen||[]).concat((A.clues||[]).map(c=>c.k));
  let i=L.findIndex((e,j)=>!used.includes(pc+side+j)&&(src==='f'&&reg?e.v:1)); if(i<0) return {none:1,k:null,t:`ไม่มีเบาะแสใหม่เรื่อง${P.n} ข้อมูลที่ได้รอบนี้ซ้ำกับที่พรรคมีอยู่แล้ว แต่ช่วยยืนยันเบาะแสเดิมให้หนักแน่นขึ้น`,w:'',x:'',xn:'',src:'',link:'',d:dirty}; (A.evSeen=A.evSeen||[]).includes(pc+side+i)||A.evSeen.push(pc+side+i); const E=L[i], r=oppStoryReg(A.id,reg||oppTopReg(A.id)), R=RG[r]||{n:'พื้นที่'}, fill=t=>evFill(t,pc,R.n);
  const nx=E.x===src?(src==='f'?'q':'f'):E.x /* ไม่แนะนำวิธีที่เพิ่งใช้ไป */, M=OPP_AUD.find(m=>m.id===nx), lk=cat&&OPP_CAT[cat]?(oppCatRel(cat,P)?`ชาวบ้านที่พรรคไปช่วยเรื่อง${OPP_CAT[cat].n} เล่าถึง${P.n}ด้วย เพราะเป็นเรื่องเดียวกัน`:`ทีมพรรคที่ลงพื้นที่${R.n}ถามชาวบ้านเพิ่มเรื่อง${P.n}${P.camp&&P.camp[r]?` ซึ่งรัฐบาลหาเสียงไว้ใน${R.n}`:''}`):'';
  return {k:pc+side+i,t:fill(E.t),w:E.w,x:nx,xn:M?`${M.i} ${M.n}`:'',src:OPP_EVSRC[src]||src||'',link:lk,d:dirty}; }
/* b224: เรื่องที่ไปช่วยเกี่ยวกับนโยบายจริงไหม · ดูจากหมวดที่ผูกกันและคำในชื่อนโยบาย (หมวดกว้างอย่าง soc ไม่พอ) */
const OPP_CATKW={flood:/น้ำท่วม|ระบายน้ำ|ฟื้นฟูลุ่มน้ำ/,water:/น้ำประปา|น้ำดื่ม|น้ำเสีย|จัดการน้ำ/,road:/ถนน|รถ|ทางคู่|มอเตอร์เวย์|ตั๋ว|เดินทาง/,health:/รักษา|สุขภาพ|บัตรทอง|30 บาท|การแพทย์|ผ้าอนามัย/,school:/เรียน|การศึกษา|โรงเรียน|มหาวิทยาลัย|นักเรียน|ศูนย์เด็ก|อาหารกลางวัน/,farm:/เกษตร|ข้าว|พืช|ยาง|ข้าวโพด|ราคาพืชผล/,elder:/ผู้สูงอายุ|บำนาญ|คนพิการ|ลาคลอด/,env:/อากาศ|ป่า|คาร์บอน|พลาสติก|PRTR|น้ำเสีย|ชายฝั่ง|ฝุ่น|เผา/,drug:/ยาเสพติด|ตำรวจ|ปลอดภัย/,job:/ค่าแรง|อาชีพ|SME|แรงงาน|หนี้|ประกันสังคม|ไรเดอร์/};
function oppCatRel(cat,P){ const kw=OPP_CATKW[cat]; return !!(P&&kw&&kw.test(P.n||'')); }
/* b221: เบาะแส = การ์ดหลักฐาน (สิ่งที่พบ · เกี่ยวกับนโยบายอะไร · ทำไมสำคัญ · ตรวจต่ออย่างไร) แยกจากเนื้อข่าว · ข้อมูลจากเบาะแสจริงเท่านั้น */
function oppClueHtml(c,P){ if(!c) return ''; const pn=esc((P&&P.n)||'');
  if(typeof c==='string') return `<article class="evcard"><b class="evt">${esc(c)}</b><p class="evrow"><span>นโยบาย</span>${pn}</p></article>`;
  if(c.none) return `<article class="evcard evnone"><b class="evt">ไม่มีเบาะแสใหม่</b><p class="evnote">ข้อมูลรอบนี้ซ้ำกับที่พรรคมีอยู่แล้ว จึงไม่มีการ์ดใหม่ แต่ช่วยยืนยันเบาะแสเดิม</p></article>`;
  const A=G&&G.opp&&P?(G.opp.aud||[]).find(x=>x.id===P.id):null, av=c.x&&A?oppMethAvail(A,c.x):'';
  return `<article class="evcard ${c.d?'evbad':'evok'}"><span class="evtag ${c.d?'bad':'ok'}">${c.d?'เบาะแสชี้ว่ามีปัญหา':'เบาะแสชี้ว่าเป็นไปตามแผน'} · ยังไม่ยืนยัน</span><b class="evt">${esc(c.t)}</b><p class="evrow"><span>นโยบาย</span>${pn}${c.src?` · ${esc(c.src)}`:''}</p>${c.link?`<p class="evrow"><span>ที่มา</span>${esc(c.link)}</p>`:''}<p class="evrow"><span>ทำไมสำคัญ</span>${esc(c.w)}</p>${c.xn?`<p class="evrow"><span>แนะนำตรวจต่อ</span>${esc(c.xn)}${av?` <small class="evav">(${esc(av)})</small>`:''}</p>`:''}</article>`; }
/* b224: วิธีตรวจที่แนะนำใช้ได้ตอนนี้หรือไม่ และใช้ทุนเท่าไร (จากสถานะจริง) */
function oppMethAvail(A,mid){ const m=A&&typeof oppAudList==='function'?oppAudList(A).find(x=>x.id===mid):OPP_AUD.find(x=>x.id===mid); if(!A||!m||!G.opp) return ''; if(A.filed) return 'ยื่นอภิปรายเรื่องนี้แล้ว'; if(A.info>=100) return 'ข้อมูลเต็มแล้ว'; if(((A.done||{})[G.year]||[]).includes(mid)) return 'ปีนี้ใช้แล้ว ใช้ได้อีกปีหน้า'; return (G.opp.phase==='review'?'ปีนี้ยังใช้ได้':'ใช้ได้ในห้องยุทธศาสตร์หลังจบปี')+' · '+oppCostTxt(m.fund,m.pc); }
function oppEvSec(A,P,g,c){ if(!A) return ''; return `<section class="evsec" aria-label="เบาะแสที่ได้รับ"><div class="evhead"><b>🗂️ เบาะแสที่ได้รับ</b><span class="d good">🔎 ข้อมูล ${esc(P.n)} ${A.info-g}% → ${A.info}%</span></div>${oppClueHtml(c,P)}</section>`; }
function oppFieldAudit(reg,ci,cat){ const z=oppFieldTarget(reg,cat); if(!z) return null; const A=z.A, g=Math.min(100-A.info,OPP_FGAIN[ci]), acc=.7;
  A.acc=A.info+g>0?(A.acc*A.info+acc*g)/(A.info+g):0; A.info+=g;
  const dirty=Math.random()<acc?!A.clean:A.clean, E=oppEvidence(A,dirty,'f',reg,cat); if(!E.none) E.src=oppInScope(A.id,reg)?'ชาวบ้าน'+RG[reg].n+'เล่า':`คน${RG[reg].n}ที่ไปทำงานใน${RG[oppStoryReg(A.id,reg)].n}เล่า`;
  if(!E.none) (A.clues=A.clues||[]).push({y:G.year,m:E.src,t:E.t,w:E.w,x:E.x,xn:E.xn,k:E.k,link:E.link,d:dirty}); if(A.clues.length>4) A.clues.shift(); return {k:z.k,g,clue:E.t,ev:E}; }
function oppMedia(mid,aid){ const O=G.opp, M=OPP_MEDIA.find(x=>x.id===mid), A=OPP_MACT.find(x=>x.id===aid); if(!O||O.phase!=='review'||!M||!A) return null; oppPressFold();
  const D=(O.mDone=O.mDone||{}), dn=(D[G.year]=D[G.year]||[]); if(dn.includes(mid)) return null; if(A.need&&!O.aud.some(x=>x.info>=A.need)) return null; if(!oppSpend(A.fund,A.pc)) return null;
  const b=G.mrel[mid]; G.mrel[mid]=Math.min(100,b+A.rel+(mid==='web'?2:0)); dn.push(mid); const r={d:Math.round((G.mrel[mid]-b)*10)/10,x:''};
  if(aid==='tip') O.govPop=Math.max(5,O.govPop-1);
  if(mid==='tv'){ O.base=Math.min(70,O.base+.5); r.x='ฐานเสียงพรรค +0.5%'; }
  if(mid==='np'){ O.govPop=Math.max(5,O.govPop-1); r.x='นิยมรัฐบาลคู่แข่ง −1'; }
  if(mid==='inv'){ const a=O.aud.filter(x=>!x.filed&&x.info<100).sort((x,y)=>y.info-x.info)[0]; if(a){ a.info=Math.min(100,a.info+5); r.x='ข้อมูลตรวจสอบ +5%'; } }
  if(mid==='loc'){ const cnt={}; (O.loc||[]).forEach(L=>{ if(L.ch!==3){ const g=OPP_LOCAL[L.i][0]; cnt[g]=(cnt[g]||0)+1; } }); const top=Object.keys(cnt).sort((x,y)=>cnt[y]-cnt[x])[0]; if(top){ G.rp[top]=(G.rp[top]||0)+1; r.x=`ฐานเสียง${RG[top].n} +2`; } }
  O.press=oppMediaAvg(); return r; }

/* ---------- HUD ฝ่ายค้าน: โครงสร้างและขนาดเดียวกับ HUD รัฐบาล ---------- */
function oppW(v){ return Math.max(0,Math.min(100,Math.round(v/10)*10)); }
function oppPaint(html){ $app.innerHTML=oppHud()+html; try{ if(typeof hudBtnSync==='function') hudBtnSync(); setHudH(); }catch(e){} window.scrollTo({top:0}); }

/* ---------- วาระลงพื้นที่ (หน้าตาแบบวาระรัฐบาล) ---------- */
function oppVisitOpts(D,R){ const O=G.opp, z=oppFieldTarget(D[0]), P=z&&(PROMISES.find(p=>p.id===z.A.id)||{n:z.A.id});
  return [...OPP_CAT[D[1]].o.map((t,i)=>{ const F=OPP_OFX[i], g=z?Math.min(100-z.A.info,OPP_FGAIN[i]):0; return {t,cost:oppCostTxt(F[0],F[1]),pros:[`ฐานเสียง${R.n} +${rpD(F[2])}`,`ฐานเสียงพรรค +${F[3]}%`,...(F[4]?[`📰 สื่อ +${F[4]}`]:[]),...(i===2?['🏛️ นิยมรัฐบาลคู่แข่ง −0.3']:[]),...(g?[`🔎 ข้อมูลตรวจสอบ "${P.n}" +${g}%`]:[])],cons:[],no:!oppCost(F[0],F[1])}; }),
    {t:'ยังไม่ลงพื้นที่เรื่องนี้ในปีนี้',cost:'🎖️ 0',pros:[],cons:[`ฐานเสียง${R.n} −2`,'ฐานเสียงพรรค −0.2%'],no:false}]; }
function oppDelta(lbl,a,b,suf){ const d=Math.round((b-a)*10)/10; if(!d) return ''; return `<span class="d ${d>0?'good':'bad'}">${lbl} ${Math.round(a*10)/10}${suf||''} → ${Math.round(b*10)/10}${suf||''}</span>`; }

/* ---------- ห้องยุทธศาสตร์ฝ่ายค้าน (หลังจบปี คล้ายหน้าปีงบประมาณ) ---------- */
function oppSumTab(){ const O=G.opp, L=(O.loc||[]).filter(x=>x.y===G.year||x.y===undefined);
  const help=L.map(x=>{ const D=OPP_LOCAL[x.i]; return `<li class="${x.ch===3?'ovw':'ovk'}"><b>${esc(D[2])}</b><span>${RG[D[0]].icon} ${esc(RG[D[0]].n)} · ${x.ch===3?'ยังไม่ได้ลงพื้นที่':esc(oppOptT(x.i,x.ch))}${x.x?' · ลงพื้นที่เพิ่ม':''}</span></li>`; }).join('');
  const reg=REGIONS.map(R=>oppDelta(R.icon+' '+R.n,rpL((O.rp0||{})[R.id]),rpL(G.rp[R.id]))).join('');
  return `<h3 class="opph3">📍 ลงพื้นที่ปีนี้ ${L.filter(x=>x.ch!==3).length}/${L.length} เรื่อง</h3><ul class="ovmem">${help||'<li><span>ปีนี้ยังไม่ได้ลงพื้นที่</span></li>'}</ul>
   <h3 class="opph3">🗺️ ฐานเสียงรายภาคที่เปลี่ยนไปปีนี้</h3>${reg?`<div class="deltas">${reg}</div>`:'<p class="sechint">ฐานเสียงรายภาคเท่าเดิม</p>'}
   <h3 class="opph3">📈 สถานะพรรค</h3><div class="deltas"><span class="d">📊 ฐานเสียงพรรค ${Math.round(O.base)}%</span><span class="d">🏛️ นิยมรัฐบาลคู่แข่ง ${Math.round(O.govPop)}</span><span class="d">📰 ความสัมพันธ์สื่อ ${Math.round(O.press)}</span>${O.sc?`<span class="d bad">⚠️ เรื่องอื้อฉาว ${O.sc}</span>`:''}</div>
   <p class="sechint">ฐานเสียงรายภาคและความสัมพันธ์กับสื่อติดตัวพรรคไปทุกการเลือกตั้งต่อจากนี้ ไม่ได้หายไปเมื่อพ้นสมัยฝ่ายค้าน</p>`; }
function oppAudTab(){ const O=G.opp; return `<p class="sechint">ตรวจสอบนโยบายหาเสียงของรัฐบาลได้ในห้องนี้เท่านั้น แต่ละวิธีใช้ได้ปีละครั้งต่อเรื่อง ข้อมูลถึง 60% จึงยื่นอภิปรายไม่ไว้วางใจได้ การลงพื้นที่ปีหน้าจะช่วยเก็บข้อมูลเพิ่ม</p>${O.aud.map(oppAudCard).join('')}`; }
function oppMedTab(){ const O=G.opp, dn=((O.mDone||{})[G.year])||[], seats=oppMediaSeats(), hasInfo=O.aud.some(x=>x.info>=30);
  return `<p class="sechint">ความสัมพันธ์เฉลี่ยกับสื่อ ${Math.round(oppMediaAvg())} ${seats?`· ถ้าเลือกตั้งวันนี้ สื่อช่วยให้ ${seats>0?'ได้เพิ่ม':'เสีย'} ${Math.abs(seats)} ที่นั่ง`:'· ยังไม่มีผลต่อที่นั่ง ต้องได้ 52 ขึ้นไปจึงเริ่มช่วย'} และมีผลทุกการเลือกตั้งต่อจากนี้ กระชับได้ปีละครั้งต่อสำนัก</p>
   <div class="tabdiv">📰 ความสัมพันธ์กับสื่อ</div><p class="sechint oppmsay">สำนักละครั้งต่อปี ตัวเลขบวกคือความสัมพันธ์ที่ได้ · สำนักที่ความสัมพันธ์ต่ำสุดอยู่บนสุด</p>${OPP_MEDIA.slice().sort((x,y)=>dn.includes(x.id)-dn.includes(y.id)||G.mrel[x.id]-G.mrel[y.id]).map(M=>{ const v=Math.round(G.mrel[M.id]), used=dn.includes(M.id); return `<div class="mcard oppm2"><div class="omh"><b>${M.i} ${esc(M.n)}</b><span>${v}/100</span></div><div class="oppbar" role="meter" aria-valuenow="${v}" aria-valuemin="0" aria-valuemax="100" aria-label="ความสัมพันธ์กับ${esc(M.n)}"><i class="w${oppW(v)}"></i></div><small>${esc(M.fx)}</small>
     ${used?'<p class="ofno">✅ กระชับแล้วปีนี้</p>':`<div class="medact">${OPP_MACT.map(A=>{ const need=A.need&&!hasInfo, no=need||!oppCost(A.fund,A.pc); return `<button class="lvb${no?' cant':''}" data-med="${M.id}" data-mact="${A.id}"${no?` data-why="${need?'ต้องมีข้อมูลตรวจสอบเรื่องใดเรื่องหนึ่งถึง 30% ก่อน':esc(oppNoCost(A.fund,A.pc))}"`:''}><i aria-hidden="true">${A.i}</i>${esc(A.s)}<small>+${A.rel+(M.id==='web'?2:0)}</small><small>${A.pc?`🎖️ ${A.pc}`:`💰 ${A.fund}`}</small></button>`; }).join('')}</div>`}</div>`; }).join('')}`; }
function oppOptT(i,ci){ const D=OPP_LOCAL[i]; return (OPP_OPT[i]||OPP_CAT[D[1]].o)[ci]; }
/* ทุนคืนตอนจบปี: ช่วยจริงเรื่องละ 1 สูงสุด 10 (b190 ลดจาก 2/20) · ลงพื้นที่เพิ่มในห้องยุทธศาสตร์ (ปีละ 2) */
function oppRefund(){ const O=G.opp; if(!O||(O.refY===G.year)) return null; const n=(O.loc||[]).filter(L=>L.ch!==3&&!L.x).length, pc=Math.min(Math.max(OPP_REFMAX,oppYN()),n*OPP_REFPER); O.refY=G.year; O.refund={y:G.year,n,pc}; if(pc) G.pc=Math.min(100,G.pc+pc); return O.refund; }
function oppXLeft(){ const O=G.opp; return Math.max(0,OPP_XMAX-((O.xn||{})[G.year]||0)); }
function oppExtra(reg){ const O=G.opp; if(!O||O.phase!=='review'||!oppXLeft()||!O.pool[reg]) return null; const j=O.pool[reg].findIndex(x=>x.ch===null); if(j<0) return null; O.xq={reg,j}; return O.xq; }
function oppStatInfo(k){ const S=OPP_ST[k]; if(!S||!G.opp) return; const O=G.opp, v={base:Math.round(O.base)+'%',fund:Math.round(O.fund),press:Math.round(O.press),gov:Math.round(O.govPop),aud:Math.round(Math.max(0,...O.aud.map(a=>a.info)))+'%',sc:O.sc}[k];
  const o=document.createElement('div'); o.className='overlay oppov'; o.dataset.theme='opposition';
  o.innerHTML=`<div class="sheet modal oppsheet" role="dialog" aria-labelledby="osth"><div class="memo-head"><div><small>ค่าของฝ่ายค้าน</small><h2 id="osth">${S.i} ${S.n} ${v}</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
   <p>${S.g}</p><div class="al ${k==='sc'?'bad':'ok'}">⬆️ <b>เพิ่มขึ้นจาก</b> ${S.up}</div><div class="al ${k==='sc'?'ok':'bad'}">⬇️ <b>ลดลงเพราะ</b> ${S.down}</div><p class="sechint">🗳️ ผลต่อการเลือกตั้ง: ${S.el}</p></div>`;
  document.body.appendChild(o); o.addEventListener('click',e=>{ if(e.target===o||e.target.dataset.close) o.remove(); }); }

/* ---------- วาระลงพื้นที่ (เขียนใหม่: ผลดีสั้นแบบวาระรัฐบาล · รองรับลงพื้นที่เพิ่ม) ---------- */
function oppVisitOpts2(i,R){ const D=OPP_LOCAL[i], z=oppFieldTarget(D[0]);
  return [0,1,2].map(ci=>{ const F=OPP_OFX[ci], g=z?Math.min(100-z.A.info,OPP_FGAIN[ci]):0; return {t:oppOptT(i,ci),cost:oppCostTxt(F[0],F[1]),pros:[`${R.icon} ${R.n} +${F[2]}`,`📊 ฐานพรรค +${F[3]}%`,...(F[4]?[`📰 สื่อ +${F[4]}`]:[]),...(ci===2?['🏛️ รบ.คู่แข่ง −0.3']:[])],cons:[],no:!oppCost(F[0],F[1]),aud:g?z:null}; })
   .concat([{t:'ยังไม่ลงพื้นที่เรื่องนี้ในปีนี้',cost:'🎖️ 0',pros:[],cons:[`${R.icon} ${R.n} −1`,'📊 ฐานพรรค −0.2%'],no:false}]); }

/* ---------- ห้องยุทธศาสตร์: แท็บโฟกัสปีนี้ + วางแผนภาค ---------- */
function oppAudStep(A){ if(A.filed) return ['ok','ยื่นอภิปรายเรื่องนี้แล้ว']; if(A.info>=60) return ['must','ข้อมูลพอแล้ว ยื่นอภิปรายไม่ไว้วางใจได้เลย']; const L=oppAudList(A), left=L.filter(m=>!(A.done[G.year]||[]).includes(m.id)).length; return ['should',`ต้องการข้อมูลอีก ${60-Math.round(A.info)}% · ปีนี้ยังใช้ได้อีก ${left} วิธี`]; }
function oppFocusTab(){ const O=G.opp, ready=O.aud.filter(A=>!A.filed&&A.info>=60).length, best=O.aud.filter(A=>!A.filed).sort((a,b)=>b.info-a.info)[0];
  const head=ready?`มี ${ready} เรื่องที่ข้อมูลพอยื่นอภิปรายแล้ว`:best?`เป้าหมายปีนี้: เก็บข้อมูลเรื่องที่คืบหน้าที่สุดให้ถึง 60%`:'ยื่นอภิปรายครบทั้ง 3 เรื่องแล้ว ใช้ทุนกับสื่อและฐานเสียงแทน';
  return `<p class="sechint">${head}</p>${O.aud.map((A,k)=>{ const P=PROMISES.find(p=>p.id===A.id)||{n:A.id,icon:'📜'}, st=oppAudStep(A), regs=Object.entries(P.camp||{}).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([r])=>RG[r]?RG[r].n:'').filter(Boolean);
    return `<div class="mcard oppfoc of-${st[0]}"><b>${P.icon||'📜'} ${esc(P.n)}</b><small>รัฐบาลคู่แข่งสัญญาไว้ตอนหาเสียง${regs.length?` · หาเสียงหนักใน${regs.join(' และ ')}`:''}</small><div class="oppbar" role="meter" aria-valuenow="${Math.round(A.info)}" aria-valuemin="0" aria-valuemax="100" aria-label="ข้อมูล ${esc(P.n)}"><i class="w${oppW(A.info)}"></i></div><small>ข้อมูล ${Math.round(A.info)}% · ${st[1]}</small>${A.filed?'':A.info>=60?`<button class="btn red u-w100 u-mt8" data-oppf="${k}">⚖️ ยื่นอภิปรายไม่ไว้วางใจเรื่องนี้</button>`:`<button class="btn mbtn u-w100 u-mt8" data-oppm="${k}">🔎 ตรวจสอบเรื่องนี้</button>`}</div>`; }).join('')}`; }
function oppPlanSec(){ const O=G.opp, xl=oppXLeft(), cnt=R=>(O.pool[R.id]||[]).filter(x=>x.ch===null).length, sn=R=>esc(R.n.replace(/^ภาค/,'').replace(/–ปริมณฑล$/,'')), rv=R=>Math.round((G.rp[R.id]||0)*10)/10;
  const xs=O.xsel&&REGIONS.find(R=>R.id===O.xsel&&cnt(R));
  return `<div class="opptgt"><h3 class="opph3">🗺️ ภาคเป้าหมายปีหน้า</h3><p class="sechint">อยากได้ฐานเสียงภาคไหน เลือกเป็นภาคเป้าหมาย ปีหน้าจะได้วาระลงพื้นที่จากภาคนั้นอย่างน้อย ${OPP_TGTN} ใน ${OPP_YN} เรื่อง · ตัวเลขคือฐานเสียงภาคตอนนี้</p>
   <div class="ochips" role="group" aria-label="ภาคเป้าหมายปีหน้า">${REGIONS.map(R=>`<button class="ochip${O.tgt===R.id?' on':''}" data-otgt="${R.id}" aria-pressed="${O.tgt===R.id}">${R.icon} ${sn(R)} <small>${rv(R)>0?'+':''}${rv(R)}</small></button>`).join('')}</div></div>
`; }
function oppRecapData(){ const O=G.opp, S=O.s0||{}, rf=O.refund&&O.refund.y===G.year?O.refund:{n:0,pc:0}, L=(O.loc||[]).filter(x=>!x.x);
  const reg=REGIONS.map(R=>({R,a:(O.rp0||{})[R.id]||0,b:G.rp[R.id]||0,n:L.filter(x=>OPP_LOCAL[x.i][0]===R.id&&x.ch!==3).length})).filter(r=>r.n||Math.abs(r.b-r.a)>=.05);
  const info=O.aud.map((A,k)=>({P:PROMISES.find(p=>p.id===A.id)||{n:A.id,icon:'📜'},a:(S.info||[])[k]||0,b:A.info})).filter(x=>x.b!==x.a);
  return {reg,info,rf,help:L.filter(x=>x.ch!==3).length,skip:L.filter(x=>x.ch===3).length,base:[S.base??O.base,O.base],press:[S.press??O.press,O.press],gov:[S.gov??O.govPop,O.govPop]}; }

/* ================= b191 · ถ้าสมัยที่ 1 เป็นฝ่ายค้าน: ปีที่ 5 (ปีแรกที่เป็นรัฐบาล) รวมปีแรกเข้ากับต้นสมัยที่ 2
   มรดกจากรัฐบาลก่อน (วุฒิสภา + เรื่องค้าง รวมไม่เกิน 4) ย้ายมาเป็นวาระแรกของปีที่ 5 · จุดยืนต่างประเทศ เลือกบ้านพัก จุดที่อยากพัฒนา (สมัยที่ 2) และคำขวัญวันเด็ก ใช้ตามเงื่อนไขปีที่ 5 ได้เลย
   แฟ้มไม่บวม: วาระปกติที่ถูกแทนที่เลื่อนไปปีหน้าตามกติกาแฟ้มเต็มเดิม ================= */
/* b213: ปีแรกของรัฐบาลที่มาจากฝ่ายค้าน วาระมรดก 4 ช่องแรกต้องได้พิจารณาก่อนเสมอ วาระที่แทรกเข้ามาภายหลังต่อคิวหลังวาระมรดกที่ยังค้าง */
function legLockOrder(){ const K=G&&G.legLock; if(!K) return; if(G.year!==K.y||G.oppMode){ G.legLock=null; return; } const E=G.turnEvents||[], rest=E.slice(evIndex), isK=e=>!!e&&K.ids.includes(e.id), pend=rest.filter(isK);
  if(!pend.length){ G.legLock=null; return; } if(rest.slice(0,pend.length).every(isK)) return; G.turnEvents=E.slice(0,evIndex).concat(pend,rest.filter(e=>!isK(e))); }
function oppGovFirst(){ return !!(G&&G.oppDone&&G.year===5); }
function oppLegacyMerge(list){ if(!Array.isArray(list)||G.leg5) return 0; let L=[]; try{ L=legacyEvents().slice(0,4).map(e=>({...e,yr:'รับช่วงต่อจากรัฐบาลผสมชุดก่อน'+(e.yr?' · '+e.yr:'')})); }catch(e){ L=[]; } if(!L.length) return 0;
  const keep=e=>isLegacyEv(e)||e.slogan||e.mission||e.project||e.coup||(typeof isElecEv==='function'&&isElecEv(e))||(typeof agHard==='function'&&agHard(e))||(typeof agKeep==='function'&&agKeep(e));
  let n=L.length; for(let i=list.length-1;i>=0&&n>0;i--){ const e=list[i]; if(!e||keep(e)) continue; list.splice(i,1); n--; if(!e._deferred) (G.reQ=G.reQ||[]).push({y:G.year+1,ev:{...e,_deferred:1,yr:'⏩ เลื่อนมาจากปีก่อน (แฟ้มเต็ม) · '+(e.yr||'')}}); }
  const ids=L.map(e=>e.id); for(let i=list.length-1;i>=0;i--){ if(list[i]&&ids.includes(list[i].id)) list.splice(i,1); } /* b213: ไม่ซ้ำกับวาระมรดกที่มีอยู่แล้ว */
  list.unshift(...L); G.leg5=1; G.legLock={y:G.year,ids}; if(!G.align||G.align==='neutral') G.alignNeed=G.alignNeed||1; return L.length; }

/* ================= b193 · แม่แบบตัวเลือกแบบรายการ (.opt) ทั้งเกม: ชื่อ → ป้ายสถานะ → คำอธิบายสั้น → แถวข้อมูล/ค่าใช้จ่าย/ผล (ตำแหน่งตายตัว)
   ใช้ฟังก์ชันกลางตัวเดียวจัดลำดับลูกของทุก .opt ที่แสดงบนจอ (59 จุดในซอร์ส) โดยย้ายโหนดเดิม ไม่สร้างใหม่ การกดและข้อมูลจึงเหมือนเดิม ================= */
function optNorm(root){ (root||document).querySelectorAll('.opt:not(.optn)').forEach(o=>{ if(o.classList.contains('ch')){ o.classList.add('optn'); return; } /* ตัวเลือกที่แปลงเป็นการ์ดตัดสินใจ .ch แล้ว (จุดยืนต่างประเทศ) ใช้แม่แบบ .ch */ const kids=[...o.children]; const t=kids.find(c=>c.tagName==='B'); if(!t){ o.classList.add('optn','optx'); return; }
  const icon=kids.filter(c=>c.classList.contains('hic')), tags=kids.filter(c=>c.classList.contains('tag')), desc=kids.filter(c=>c.tagName==='SMALL'&&!c.classList.contains('mini')),
    meta=kids.filter(c=>c.matches('.mini,.srfx,.hfx,.pillrow,.ptab,ul,.cost,.deltas')), order=[...icon,t,...tags,...desc,...meta];
  if(order.length!==kids.length) { o.classList.add('optn','optx'); return; } /* มีส่วนที่ไม่รู้จัก: ไม่จัดลำดับ แต่ยังได้รูปแบบตัวอักษรกลาง */
  order.forEach(n=>o.appendChild(n)); meta.forEach((n,i)=>n.classList.add('opt-m',i===0?'opt-m1':'opt-mn')); desc.forEach(n=>n.classList.add('opt-d')); t.classList.add('opt-t'); o.classList.add('optn'); }); }
function wwFest(royal){ const term=Math.ceil(G.year/4); const L=FESTS.filter(F=>!!F.royal===royal&&!(G.festSel||{})[F.id]&&!(F.term&&(G.bargeT===term))); if(!L.length) return null; const weak=Object.keys(G.rp||{}).sort((a,b)=>(G.rp[a]||0)-(G.rp[b]||0))[0]; return L.slice().sort((a,b)=>((b.reg||{})[weak]||0)-((a.reg||{})[weak]||0)||Math.random()-.5)[0]; }
function wwFestFx(F,lv){ const m=FLV[lv].m, g=Object.entries(F.gain||{}).filter(([k])=>STATS[k]).map(([k,v])=>fxNum(k,Math.max(1,Math.round(v*m*(k==='eco'?1:1.5))))), r=Object.entries(F.reg||{}).map(([k,v])=>`ฐานเสียง${RG[k]?RG[k].icon+RG[k].n.replace(/^ภาค/,'').replace(/–ปริมณฑล$/,''):k} +${rpD(Math.max(1,Math.round(v*m)))}`); return [...(F.royal?[`👑 ใกล้ชิดราชสำนัก +${Math.round(F.royal*(lv===2?1:.5))}`]:[]),...g,...r]; }
function wwRisk(F,lv){ if(!F.risk) return []; const p=Math.min(1,F.risk.p*(lv===2?1.5:1)*(G.s.stab<40?1.5:1)); return [`🎲 โอกาส${F.rk||'เกิดเหตุ'} ${Math.round(p*100)}%`]; } /* b215 · B04-T5: ตรงกับ runFestivals (อัปไซซ์ ×1.5 · บ้านเมืองไม่สงบ ×1.5) */
function wwPin(k,X){ (G.wwPins=G.wwPins||[]).push({k,y:G.year,...(X||{})}); return `⏰ รับทราบ: ${(X&&X.n)||WW_PIN_N[k]} · หลังพิจารณาวาระปีนี้ เลขาฯ จะพาไปที่ปุ่ม`; }
/* b206 · เรื่องงานตามค่าที่กำลังต่ำ: แนะนำระบบที่มีอยู่แล้วในแท็บปีงบประมาณ (ผู้เล่นมักไม่ได้เปิดดู) · ปักหมุดให้เลขาฯ พาไปที่ปุ่มหลังจบวาระ */
function wwRpGap(){ const R=G.rp||{}, v=Object.values(R); if(!v.length) return 0; const avg=v.reduce((a,b)=>a+b,0)/v.length, mn=Math.min(...v); return avg-mn>=3||mn<=-3?Math.min(1,Math.max(avg-mn,-mn)/12):0; }
function wwWeakReg(){ return Object.keys(G.rp||{}).sort((a,b)=>(G.rp[a]||0)-(G.rp[b]||0))[0]; }
function wwLow(v,thr){ return v<thr?Math.min(1,(thr-v)/thr+.2):0; }
function wwNeed(W){ try{ const f=W.need||WWNEED[W.id]; return f?Math.max(0,+f()||0):0; }catch(e){ return 0; } }
/* b206: เลือกเรื่องที่ช่วยค่าที่ต่ำที่สุดก่อน (คะแนนความจำเป็นสูงสุด) · เรื่องที่ไม่ช่วยค่าที่ต่ำ (คะแนน 0) ไม่เด้ง */
function wwPick(){ const term=Math.ceil(G.year/4); G.wwSeen=G.wwSeen||{}; const L=WW.filter(w=>(G.wwSeen[w.id]||0)<term&&(()=>{ try{ return w.ok(); }catch(e){ return false; } })()).map(w=>({w,n:wwNeed(w)})).filter(x=>x.n>0); if(!L.length) return null; L.sort((a,b)=>b.n-a.n||Math.random()-.5); return L[0].w; }
/* b206: เลขาฯ เด้งเรื่องงานได้สูงสุดปีละ 2 ครั้ง (ไม่นับเรื่องส่วนตัว) · ครั้งแรกหลังวาระที่ 2 · ครั้งที่ 2 ห่างอย่างน้อย 2 วาระและหลังผ่านไปแล้ว 60% ของแฟ้ม */
function wwSlot(){ const N=G.wwN&&G.wwN.y===G.year?G.wwN:{y:G.year,n:G.wwY===G.year?1:0,at:-9}; if(N.n>=2) return false; const len=(G.turnEvents||[]).length; return N.n===0?evIndex>=2:evIndex>=Math.max(N.at+2,Math.ceil(len*.6)); }
function wwMark(){ const N=G.wwN&&G.wwN.y===G.year?G.wwN:{y:G.year,n:G.wwY===G.year?1:0}; G.wwN={y:G.year,n:N.n+1,at:evIndex}; G.wwY=G.year; }
/* ================= b194 · HUD ฝ่ายค้าน 5 ช่อง เท่ารัฐบาลต่อแถว · เรื่องอื้อฉาวย้ายเป็นชิปแถวทุนเหมือนชิปความเครียดของรัฐบาล · เพิ่มที่นั่งคาดการณ์แบบเดียวกับที่นั่งของรัฐบาล ================= */
function oppSeatEst(){ const O=G.opp; if(!O) return 0; const rp=REGIONS.reduce((a,R)=>a+(G.rp[R.id]||0),0)/REGIONS.length; return Math.max(60,Math.min(380,Math.round(oppSeatBase(O,rp)))); }
function saTip(){ /* คำแนะนำจาก Game State จริงเท่านั้น · คืน null ถ้าไม่มีอะไรควรบอก */
  try{ const pc=Math.round(G.pc), cash=Math.round(G.s.cash), st=typeof stressV==='function'?stressV():0;
    if(cash<15) return {t:`คลังเหลือ ${cash} ค่ะ ปีนี้ระวังวาระที่ต้องใช้เงิน`,tab:'bud'};
    if(st>=70) return {t:`ความเครียดของท่าน ${st} แล้ว ลองพักสุดสัปดาห์ก่อนเปิดแฟ้มวาระไหมคะ`,tab:'me'};
    if(pc>=60) return {t:`ทุนการเมืองเหลือ ${pc} ใช้ผลักนโยบายหรือลงทุนได้ ถ้าเก็บไว้ก็ใช้ในวาระได้ค่ะ`,tab:'pol'};
  }catch(e){} return null; }

/* ---------- b196 · เลขาฯ พาทำ ฝ่ายค้าน (ระบบเดียวกับรัฐบาล): รวบรวมเรื่องจากสถานะจริงของพรรค · เรียงตามระดับ ต้องทำ/ควรทำ/ต้องรู้/แนะนำ ·
   พาไปแท็บและชี้จุดที่ต้องกด · ข้ามได้ · รายการทั้งปี (☰) · เรื่องหายเพราะทำแล้ว = เรียบร้อย ---------- */
function oppSaItems(){ const O=G.opp; if(!O||O.phase!=='review') return []; const pc=Math.round(G.pc), fund=Math.round(O.fund), L=[], last=G.year>=4||O.snap, pn=A=>(PROMISES.find(p=>p.id===A.id)||{n:'นโยบาย'}).n;
  O.aud.forEach((A,k)=>{ if(!A.filed&&A.info>=60) L.push({key:'file'+k,lv:'must',t:`ยื่นอภิปรายเรื่อง${pn(A)}ได้แล้ว`,why:`ข้อมูล ${Math.round(A.info)}% · แม่นยำ ${Math.round(A.acc*100)}% ยิ่งแม่นยิ่งได้ฐานเสียง`,tab:'aud',sel:`[data-oppf="${k}"]`}); });
  if(last){ const e=oppSeatEst(); L.push({key:'elec',lv:'know',t:e>=251?`ถ้าเลือกตั้งวันนี้ คาดได้ราว ${e} ที่นั่ง พอเป็นรัฐบาล`:`ถ้าเลือกตั้งวันนี้ คาดได้ราว ${e} ที่นั่ง ยังขาดอีกราว ${251-e}`,why:e>=251?'รักษาฐานเสียงและอย่าให้มีเรื่องอื้อฉาวเพิ่ม':'ปีสุดท้ายแล้ว ใช้ทุนกับการตรวจสอบและสื่อให้คุ้ม',tab:'sum',sel:null,ack:1}); }
  if(O.sc>=10) L.push({key:'sc',lv:'should',t:`เรื่องอื้อฉาวสะสม ${O.sc} แล้ว`,why:'ทุกแต้มหักที่นั่งตอนเลือกตั้ง สื่อที่สนิทช่วยบรรเทาได้',tab:'med',sel:'.oppm2'});
  if(!last&&!O.tgt){ const lo=REGIONS.slice().sort((a,b)=>(G.rp[a.id]||0)-(G.rp[b.id]||0))[0]; L.push({key:'tgt',lv:'should',t:'ยังไม่ได้เลือกภาคเป้าหมายปีหน้า',why:`แนะนำ${lo.n} ฐานเสียงต่ำสุดตอนนี้ (${rp100(lo.id)})`,tab:'sum',sel:'.opptgt'}); }
  if(O.press<45) L.push({key:'press',lv:'should',t:`ความสัมพันธ์สื่อเหลือ ${Math.round(O.press)}`,why:'ต่ำกว่า 50 เสียที่นั่งตอนเลือกตั้ง สูงสุด 6 ที่นั่ง',tab:'med',sel:'.oppm2 .medact'});
  const best=O.aud.map((A,k)=>({A,k})).filter(z=>!z.A.filed&&z.A.info<60).sort((a,b)=>b.A.info-a.A.info)[0];
  if(best){ const dn=best.A.done[G.year]||[], ms=oppAudList(best.A).filter(m=>!dn.includes(m.id)&&oppCost(m.fund,m.pc)).sort((a,b)=>oppAudGain(b)*b.acc-oppAudGain(a)*a.acc); if(ms.length) L.push({key:'aud'+best.k,lv:'rec',t:`${pn(best.A)}: อีก ${60-Math.round(best.A.info)}% ยื่นอภิปรายได้`,why:`วิธีที่คุ้มสุดตอนนี้: ${ms[0].n} (+${oppAudGain(ms[0])}%)`,tab:'aud',sel:`[data-oppm="${best.k}"]`}); }
  const dnM=((O.mDone||{})[G.year])||[]; if(oppMediaAvg()<60&&OPP_MEDIA.some(M=>!dnM.includes(M.id))&&OPP_MACT.some(A=>!A.need&&oppCost(A.fund,A.pc))) L.push({key:'med',lv:'rec',t:`สื่อเฉลี่ย ${Math.round(oppMediaAvg())} ยังกระชับได้อีก`,why:'ถึง 52 ขึ้นไปเริ่มได้ที่นั่งเพิ่ม และติดตัวพรรคทุกการเลือกตั้ง',tab:'med',sel:'.oppm2 .medact'});
  const R={must:0,should:1,know:2,rec:3}; return L.sort((a,b)=>R[a.lv]-R[b.lv]); }
function oppSaState(){ const O=G.opp; if(!O.sa||O.sa.y!==G.year) O.sa={y:G.year,seen:{},st:{},cur:null}; return O.sa; }
function oppSaSync(){ const S=oppSaState(), L=oppSaItems(), now=new Set(L.map(x=>x.key)), fresh=[];
  Object.keys(S.seen).forEach(k=>{ if(!now.has(k)&&!S.st[k]){ S.st[k]='done'; fresh.push(S.seen[k]); if(S.cur===k) S.cur=null; } else if(now.has(k)&&S.st[k]==='done') delete S.st[k]; });
  L.forEach(x=>{ S.seen[x.key]=x.t; }); return {S,L,todo:L.filter(x=>!S.st[x.key]),fresh}; }
function oppSecPick(){ const r=oppSaSync(); return r.todo[0]||{lv:'ok',t:'ปีนี้ทำเรื่องสำคัญครบแล้วค่ะ',tab:null}; }
function oppSecDock(){ if(typeof document==='undefined'||!$app||G.secDead) return; $app.querySelectorAll('.secdock').forEach(x=>x.remove()); $app.querySelectorAll('.sa-target').forEach(x=>{ x.classList.remove('sa-target'); delete x.dataset.satag; });
  const O=G.opp; if(!O||O.phase!=='review'||!$app.querySelector('#otabs')) return; const {S,L,todo,fresh}=oppSaSync();
  if(fresh.length){ try{ Motion.play('sec',2,{ic:SEC().i,t:'✅ เรียบร้อยค่ะ',key:'osa_'+G.year+'_'+fresh.join('|')}); }catch(e){ toast(`✅ ${secNm()}: ${fresh[0]} เรียบร้อยค่ะ`); } }
  const it=todo.find(x=>x.key===S.cur)||todo.find(x=>x.tab===oppTab)||todo[0], last=G.year>=4||O.snap;
  const d=document.createElement('section'); d.dataset.theme='secretary'; d.setAttribute('role','status'); d.setAttribute('aria-label','เลขาฯ ผู้ช่วยฝ่ายค้าน');
  const hd=n=>`<div class="sdh"><span class="pmav" aria-hidden="true">${SEC().i}</span><small>${n}</small><button class="sdlist" data-osa-list="1" aria-label="ดูเรื่องทั้งหมดปีนี้">☰</button></div>`;
  if(!it){ d.className='secdock ok'; d.innerHTML=hd(`✅ เลขาฯ พรรค · ${Object.keys(S.seen).length?'ครบทุกเรื่องแล้วค่ะ':'ปีนี้ไม่มีเรื่องค้างค่ะ'}`)+`<b class="sdt">${last?'พร้อมไปสู่การเลือกตั้งได้เลยค่ะ':'พร้อมเปิดแฟ้มลงพื้นที่ปีหน้าได้เลยค่ะ'}</b>`; }
  else { const here=it.tab===oppTab, tgt=here&&it.sel?$app.querySelector(it.sel):null, Lv=FLVN[it.lv]||['💡','แนะนำ'];
    d.className='secdock lv-'+it.lv+(here?' cur':'');
    const note=[!here?`อยู่ในแท็บ ${OPP_TABN[it.tab]}`:'',it.why].filter(Boolean).join(' · ');
    const btns=`<button class="btn ghost" data-osa-skip="${it.key}">${it.ack?'👌 รับทราบ':'ยังไม่ทำปีนี้'}</button>`+(!here?`<button class="btn red" data-osa-go="${it.key}">📍 พาไปที่ปุ่ม</button>`:tgt&&!it.ack?`<button class="btn red" data-osa-show="${it.key}">📍 พาไปที่ปุ่ม</button>`:'');
    d.innerHTML=hd(`<em class="sdlv">${Lv[0]} ${Lv[1].replace(/ ไม่บังคับ$/,'')}</em> เลขาฯ พรรค · เหลือ ${todo.length} เรื่อง`)+`<b class="sdt">${esc(it.t)}</b>${note?`<p class="sdnote">${esc(note)}</p>`:''}${btns?`<div class="sdb">${btns}</div>`:''}`;
    if(tgt&&S.cur===it.key){ tgt.classList.add('sa-target'); tgt.dataset.satag='👇 '+secN()+': กดที่นี่'; } }
  const nx=$app.querySelector('#oppnext'); if(nx){ nx.before(d); const sh=nx.closest('.sheet'); if(sh) sh.style.setProperty('--cta-h',nx.offsetHeight+'px'); } else $app.querySelector('.sheet')?.append(d); }
function oppSaShow(k){ const S=oppSaState(), it=oppSaItems().find(x=>x.key===k); if(!it) return renderOpp(); S.cur=k; oppTab=it.tab; renderOpp();
  const t=it.sel&&$app.querySelector(it.sel); if(t){ t.classList.add('sa-target'); t.dataset.satag='👇 '+secN()+': กดที่นี่'; scrollShow(t,true); } else window.scrollTo({top:0}); }
function oppFitCi(i){ return OPP_FITX[i]??OPP_FIT[OPP_LOCAL[i][1]]; }
function oppFx(i,ci){ const B=OPP_OFX[ci], fit=oppFitCi(i)===ci, m=fit?OPP_FITM:1, n=ci===2?(((G.opp||{}).xpN||{})[G.year]||0):0, tire=ci===2?Math.max(.4,1-.2*n):1;
  const F=[B[0],B[1],Math.round(B[2]*m*10)/10,Math.round(B[3]*m*tire*100)/100,ci===2?Math.max(1,Math.round(B[4]*tire)):B[4]]; F.fit=fit; F.tire=n; F.gov=ci===2?-.3:0; return F; }
function oppTxt(k,V){ const O=G.opp, U=(O.tu=O.tu||{}), A=OPP_TXT[k]; let pool=A.map((_,i)=>i).filter(i=>!(U[k]||[]).includes(i)); if(!pool.length){ U[k]=[]; pool=A.map((_,i)=>i); }
  const i=pool[Math.floor(Math.random()*pool.length)]; (U[k]=U[k]||[]).push(i); return {i,t:A[i].replace(/\{(\w+)\}/g,(m,x)=>V[x]??'')}; }
function oppResTxt(L){ if(L.txt) return L.txt; const D=OPP_LOCAL[L.i], R=RG[L.reg], P=G.opp.pool[L.reg][L.j], sw=L.ci===2&&P.sw, V={p:D[2],R:R.n,c:OPP_CAT[D[1]].n,party:G.partyName||''}, k=L.ci===3?'3':sw?'2s':String(L.ci);
  L.txt={h:oppTxt('h'+k,V).t,d:oppTxt('d'+k,V).t,sw:!!sw,fit:!!P.fit}; return L.txt; }

/* ================= b199 ================= */
/* ต้นทุนแบบเดียวกับวาระรัฐบาล: ชิปมีแต่ทุนการเมือง · เงินคลัง/เงินพรรคเป็นบรรทัดใต้ตัวเลือก */
/* b234 · หลอดทุนเป็นสีแดงเมื่อเหลือไม่เกิน 15 (ทุนการเมือง · ทุนพรรค) */
const PC_LOW=15;
function pcLow(){ return G&&(G.pc||0)<=PC_LOW?' low':''; }
function pcSplit(t){ t=String(t||'').replace(/^ไม่ใช้ทุน(?:ตอนนี้)?$/,'🎖️ 0'); const pc=t.match(/🎖️\s?(\d+)/); if(!pc) return {chip:`<span class="tag pccap">${t}</span>`,line:''};
  const L=[], cash=t.match(/💸\s?(\d+)/), fund=t.match(/💰\s?(\d+)/), note=t.match(/\(([^)]*)\)/);
  if(/^ไม่พอ/.test(t)) L.push('<b class="mout">⚠️ ทุนและเงินพรรครวมกันไม่พอ</b>');
  else { if(cash&&+cash[1]) L.push(`<b class="mout kx bad">💸 จ่ายเงินคลัง −${cash[1]}</b>`); if(fund&&+fund[1]) L.push(`<b class="mout kx bad">💰 จ่ายเงินพรรค −${fund[1]}</b>${note?` <span class="baht">(${esc(note[1])})</span>`:''}`); }
  return {chip:`<span class="tag pccap">🎖️ ${pc[1]}</span>`,line:L.length?`<div class="cost"><span>${L.join(' ')}</span></div>`:''}; }
function bargeOcc(){ const y=realY(), o=BARGE_OCC.find(x=>x.y===y); if(o) return o.n; if(Object.values(G.hostEv||{}).some(h=>h&&(h.y===G.year||h.year===G.year))) return 'ไทยเป็นเจ้าภาพงานระดับโลก';
  if(!G.bargeApec&&G.year>2&&Math.random()<.06){ G.bargeApec=G.year; return 'ไทยเป็นเจ้าภาพประชุมผู้นำเอเปค'; } return null; }
function bargeEvent(){ if(G.bargeDone||G.oppMode||(G.bargeAsk||{})[G.year]) return null; const occ=bargeOcc(); if(!occ) return null; (G.bargeAsk=G.bargeAsk||{})[G.year]=1;
  return {id:'bargeocc'+G.year,cat:'พระราชพิธี',yr:'วาระมหามงคล · '+occ,title:'ขบวนพยุหยาตราทางชลมารค',system:true,barge:1,
   d:`ปีนี้เป็นปี${occ} สำนักพระราชวังและกองทัพเรือสอบถามว่ารัฐบาลจะสนับสนุนการจัดขบวนเรือพระราชพิธีหรือไม่ ในอดีตจัดเฉพาะวาระสำคัญ เช่น สมโภชกรุงรัตนโกสินทร์ 200 ปี (2525) กาญจนาภิเษก (2539) ประชุมผู้นำเอเปค (2546) และพระราชพิธีบรมราชาภิเษก (2562) ต้องเตรียมเรือและฝึกฝีพายนับพันนายล่วงหน้าเป็นปี จัดได้ครั้งเดียวตลอดการดำรงตำแหน่ง`,
   c:[{t:'จัดขบวนเต็มรูปแบบ ถ่ายทอดสดและเชิญคณะทูตร่วมชม',k:'royal',pc:6,fx:{cash:-6,img:8,eco:2,intl:2,pop:2},royN:8,bargeHeld:1,h:'ขบวนพยุหยาตราตรึงตาคนทั้งโลก',r:'ความใกล้ชิดราชสำนักเพิ่มขึ้น 8 · ภาพลักษณ์ประเทศโดดเด่น'},
     {t:'จัดขบวนตามโบราณราชประเพณี ขนาดกระชับ ใช้งบเท่าที่จำเป็น',k:'tech',pc:3,fx:{cash:-3,img:4,eco:1},royN:4,bargeHeld:1,h:'ขบวนเรือพระราชพิธีงดงามสมพระเกียรติ',r:'ความใกล้ชิดราชสำนักเพิ่มขึ้น 4 · ใช้งบไม่มาก'},
     {t:'ไม่จัดขบวนเรือ จัดพิธีบนบกและกิจกรรมสาธารณกุศลแทน',k:'law',pc:1,fx:{cash:-1,pop:1},royN:1,h:'จัดงานเฉลิมฉลองแบบเรียบง่าย',r:'ประหยัดงบ ยังจัดขบวนเรือได้ในวาระมหามงคลครั้งหน้า'}]}; }
/* เลขาฯ: ข้อความยาวย่อ/ขยายได้ */
function sdClamp(d){ if(!d) return; const t=d.querySelector('.sdt'), n=d.querySelector('.sdnote'); if(!t) return; requestAnimationFrame(()=>{ const over=t.scrollHeight>t.clientHeight+2||(n&&n.scrollHeight>n.clientHeight+2); if(!over||d.querySelector('.sdmore')) return;
  const b=document.createElement('button'); b.className='sdmore'; b.type='button'; b.setAttribute('aria-expanded','false'); b.textContent='ขยาย ▾'; b.onclick=e=>{ e.preventDefault(); e.stopPropagation(); const o=d.classList.toggle('sdopen'); b.textContent=o?'ย่อ ▴':'ขยาย ▾'; b.setAttribute('aria-expanded',String(o)); }; (n||t).after(b); }); } function saIdleArm(){ try{ if(localStorage.getItem('pm_sanudge')==='1') return; }catch(e){ return; } clearTimeout(_saIdleT); const ev=['pointerdown','keydown','wheel','touchstart'];
  const stop=()=>{ clearTimeout(_saIdleT); ev.forEach(x=>window.removeEventListener(x,stop,true)); }; setTimeout(()=>ev.forEach(x=>window.addEventListener(x,stop,{capture:true,once:true})),300);
  _saIdleT=setTimeout(()=>{ stop(); const t=document.querySelector('.sa-target'); if(!t) return; try{ localStorage.setItem('pm_sanudge','1'); }catch(e){} try{ t.scrollIntoView({block:'center',behavior:(typeof Motion!=='undefined'&&Motion.reduced&&Motion.reduced())?'auto':'smooth'}); }catch(e){} t.classList.add('sa-nudge'); setTimeout(()=>t.classList.remove('sa-nudge'),2600); },6000); }
/* การ์ดแนะนำเลขาฯ: มาทันทีที่เข้าหน้าปีงบประมาณปีที่ 1 (รัฐบาล) หรือห้องยุทธศาสตร์ครั้งแรก (ฝ่ายค้าน) · ถ้ามีหน้าต่างอื่นค้างอยู่ จะขึ้นต่อทันทีที่ปิด */
function saIntroWhenFree(fn,tries){ tries=tries||0; if(tries>150) return; if(document.querySelector('.overlay')||(G&&(G.alignNeed||G._alignJust))) return setTimeout(()=>saIntroWhenFree(fn,tries+1),400); fn(); }
function oppSaIntroSeen(){ try{ return localStorage.getItem('pm_saintro_opp')==='1'; }catch(e){ return true; } }
/* การ์ดแนะนำเลขาฯ อีกครั้งเมื่อพลิกจากฝ่ายค้านมาเป็นรัฐบาล (งานต่างจากเดิม) · ครั้งเดียวต่อเกม */
function saIntroGov5(){ if(!document.getElementById('ytabs')||G.saIntroG5) return; G.saIntroG5=1; try{ localStorage.setItem('pm_saintro','1'); }catch(e){} document.querySelectorAll('.saintroov').forEach(x=>x.remove()); const S=SEC(), o=document.createElement('div'); o.className='overlay saintroov'; o.dataset.theme='secretary';
  o.innerHTML=`<div class="sheet modal saintro" role="dialog" aria-labelledby="sai5h"><div class="memo-head"><div><small>เลขาฯ ผู้ช่วยสะสางงาน · จากฝ่ายค้านสู่ทำเนียบ</small><h2 id="sai5h">${S.i} ${esc(sx('งานรัฐบาลต่างจากฝ่ายค้าน{k} {me}ช่วยแบบนี้'))}</h2></div></div>
   <ul class="saiul saisteps"><li><span aria-hidden="true">📋</span><div><b>สรุปงานต้นปี</b><small>${esc(sx('ตั้ง ครม. จัดงบ นโยบายที่สัญญาไว้ เรียงให้ว่าเรื่องไหนต้องทำก่อนเปิดแฟ้มวาระ'))}</small></div></li>
   <li><span aria-hidden="true">🏛️</span><div><b>มรดกรัฐบาลก่อน</b><small>${esc(sx('เรื่องค้างจากรัฐบาลก่อนจะเป็นวาระแรกของปีนี้'))}</small></div></li>
   <li><span aria-hidden="true">📍</span><div><b>พาไปที่ปุ่ม · ทำแทนในปุ่มเดียว</b><small>${esc(sx('แตะ "พาไปที่ปุ่ม" แล้ว{me}พาไปถึงปุ่ม บางเรื่อง{me}จัดการให้ ท่านแค่อนุมัติ'))}</small></div></li></ul>
   <p class="saikey"><b>สีกรอบเลขาฯ ด้านล่างจอ</b> 🔴 ต้องทำ · 🟠 ควรทำ · 🔵 ควรรู้</p>
   <button class="btn red u-w100" data-k="ok">เข้าใจแล้ว</button></div>`;
  document.body.appendChild(o); o.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>o.remove()); }
/* โอกาสเจรจา: ไม่บอกตัวเลขตรงๆ ให้ผู้เล่นตัดสินจากสถานการณ์ */
function tripOddsTxt(p){ return p>=.85?'สูงมาก':p>=.65?'สูง':p>=.45?'ปานกลาง':p>=.25?'ต่ำ':'ต่ำมาก'; }
/* ชิปทิศทางของค่าที่ไม่ได้อยู่บนแถบด้านบน (โอกาสเจรจา ความตึงในห้อง) หน้าตาเดียวกับชิปผลอื่น */
function dirChip(ic,n,v,big,inv){ if(!v) return ''; const up=v>0; return `<span class="kx ${up===!inv?'good':'bad'}" title="${n}"><span class="ki">${ic}</span><span class="kn">${n}</span>${kvHtml(up,Math.abs(v)>=big?3:1)}</span>`; }
function tripModTxt(m){ return m>=.05?' ↑↑ เพิ่มมาก':m>0?' ↑ เพิ่มเล็กน้อย':m<=-.05?' ↓↓ ลดมาก':m<0?' ↓ ลดเล็กน้อย':' → ไม่เปลี่ยน'; }

/* ================= b203 ================= */
/* เลขาฯ: เรื่องที่ทำได้ครั้งเดียว ติ๊กเรียบร้อยเองเมื่อสถานะเกมเปลี่ยนหลังกดจุดที่ชี้ · เรื่องที่ทำได้หลายครั้ง (ลงพื้นที่) ให้ผู้เล่นกด "ทำครบแล้ว" เอง */
function saMulti(it){ return !!it&&(it.multi||/🚐|data-visit/.test(String(it.key||'')+String(it.el||''))); }
function saAutoTick(){ try{ if(!_saPend) return; const S=saState(); const k=_saPend.key; if(S.st[k]!=='todo'){ _saPend=null; return; } if(saSig()!==_saPend.sig){ S.st[k]='done'; S.curDone=k; S.cur=k; _saPend=null; } }catch(e){} }
/* จุดแดงบนหัวข้อในแท็บ = เรื่องที่ตัวเลขบนแท็บนับไว้ */
function saFindQuiet(it){ let el=null; try{ if(it.el) el=document.querySelector('#app .tabbody '+it.el); }catch(e){} if(!el&&it.sec){ const sm=[...document.querySelectorAll('#app .tabbody details.sec > summary')].find(x=>x.textContent.trim().startsWith(it.sec)); if(sm) el=sm; } return el; }
function secDots(){ try{ if(typeof document==='undefined'||!document.getElementById('ytabs')) return; document.querySelectorAll('#app .secdot').forEach(x=>x.remove()); const S=saState(); const L=saItems().filter(x=>S.st[x.key]==='todo'&&(x.tab===yearTab||(x.tab==='intl'&&yearTab==='gov')));
  const cnt=new Map(); L.forEach(it=>{ const el=saFindQuiet(it); const d=el&&el.closest('details.sec'); const sm=d&&d.querySelector(':scope > summary'); if(sm) cnt.set(sm,(cnt.get(sm)||0)+1); });
  cnt.forEach((n,sm)=>{ sm.insertAdjacentHTML('beforeend',`<i class="secdot" aria-label="เรื่องที่ต้องสะสาง ${n} เรื่อง">${n}</i>`); });  }catch(e){} }
/* เกียรติยศ: แถบหมวดอยู่เหนือหัวข้อใหญ่อันแรกเหมือนทุกแท็บ จึงค้างเรียงลำดับเดียวกัน และพาไปได้ทุกหัวข้อใหญ่ */
function honTop(){ if(yearTab!=='hon') return; const tb=document.querySelector('#app .tabbody'), nav=tb&&tb.querySelector(':scope > .catnav.tabnav'), W=tb&&tb.querySelector('.honlist'); if(!nav||!W) return; const T=[...tb.querySelectorAll(':scope > .tabdiv')]; if(!T.length) return; nav.querySelectorAll('.hjt').forEach(x=>x.remove());
  const row=nav.querySelector('.hsrow')||nav, at=row.querySelector('button'); T.filter(t=>t.nextElementSibling!==W&&!/ความสำเร็จ/.test(t.textContent)).forEach((t,i)=>{ t.id=t.id||'hjt_'+i; const b=document.createElement('button'); b.type='button'; b.className='hjt'; b.dataset.hj=t.id; b.textContent=t.textContent.trim().replace(/ของรัฐบาลนี้.*$/,''); row.insertBefore(b,at); }); T[0].before(nav); catSticky(); }
/* b257 · จัดการได้ครบโดยไม่ต้องเปิดเลขาฯ: เลขแดงเดียวกันตามไปทุกชั้น (แท็บ → ปุ่มหมวด → หัวข้อ) ปุ่มเปิดแฟ้มเตือนว่ายังมีเรื่องเหลือ (ไม่บอกตัวเลข เพราะจะสับสนกับจำนวนวาระ) และการ์ดที่เพิ่งครบเงื่อนไขปีนี้มีป้ายบอก
   ปุ่มหมวดเปิดเฉพาะหัวข้อที่มีเลขแดง ไม่กางทั้งหมวดพร้อมกัน */
function jobMarks(){ const tb=document.querySelector('#app .tabbody'); if(!tb) return;
  tb.querySelectorAll('.catnav [data-tj],.catnav [data-hj]').forEach(b=>{ const o=b.querySelector('.secdot'); if(o) o.remove(); let n=0, x=document.getElementById(b.dataset.tj||b.dataset.hj); if(!x||!b.dataset.tj) return; x=x.nextElementSibling; while(x&&!x.classList.contains('tabdiv')){ x.querySelectorAll('summary > .secdot').forEach(d=>n+=+d.textContent||0); x=x.nextElementSibling; } if(n) b.insertAdjacentHTML('beforeend',`<i class="secdot" aria-label="ควรดู ${n} เรื่อง">${n}</i>`); });
  const nx=document.getElementById('nx'), I=[...document.querySelectorAll('#ytabs .tab i')].map(i=>+i.textContent||0).filter(Boolean); if(nx&&/เปิดแฟ้มวาระ/.test(nx.textContent)){ const o=nx.querySelector('.nxleft'); if(o) o.remove(); if(I.length) nx.insertAdjacentHTML('beforeend',`<small class="nxleft">ยังมีเรื่องควรดูในแท็บที่มีเลขแดง</small>`); const sh=nx.closest('.sheet'); if(sh) sh.style.setProperty('--cta-h',nx.offsetHeight+'px'); }
  /* การ์ดที่ปีก่อนยังทำไม่ได้ แล้วปีนี้ครบเงื่อนไข */ const M=G.mkL=G.mkL||{}; tb.querySelectorAll('.mcard[data-mk]').forEach(c=>{ const k=c.dataset.mk; if(c.matches('.locked')){ M[k]=0; return; } if(M[k]===undefined) return; if(M[k]===0) M[k]=G.year; if(M[k]!==G.year){ delete M[k]; return; } const s=c.querySelector('.mhead small'); if(s&&!c.querySelector('.mknew')) s.insertAdjacentHTML('afterbegin','<span class="tag mknew">🆕 ครบเงื่อนไขแล้ว</span> '); }); }
/* b206: ระหว่างพิจารณาวาระ (รัฐบาล) ไม่มีทางออกไปหน้าปีงบประมาณจนกว่าจะพิจารณาครบ · ฝ่ายค้านใช้ O.phase='field' กันไว้อยู่แล้ว */
function agLocked(){ try{ return typeof document!=='undefined'&&!!G&&!G.over&&!G.oppMode&&!G.elecMode&&!G.preElection&&G._agOn===G.year&&Array.isArray(G.turnEvents)&&evIndex<G.turnEvents.length; }catch(e){ return false; } }
/* หมวดหมู่ในแท็บติดใต้แถบแท็บ · ตัดปุ่มขยาย/ย่อทั้งหมด */
function catSticky(){ const c=document.querySelector('#app .tabbody > .catnav.tabnav'); document.documentElement.style.setProperty('--catnh',c?c.offsetHeight+'px':'0px'); }
/* เกียรติยศ: หมวดเป็นแถบ "ไปที่หมวด" แบบแท็บอื่น (แทนตัวกรองที่ทำให้รายการหาย) */
function honNav(){ if(yearTab!=='hon') return; const tb=document.querySelector('#app .tabbody'); if(!tb) return; const hf=tb.querySelector('.hfilter'), W=tb.querySelector('.honlist'); if(!W) return; W.querySelectorAll('[hidden]').forEach(x=>x.hidden=false); W.dataset.hfon='all';
  const D=[...W.querySelectorAll('details')]; if(!D.length) return; D.forEach((d,i)=>{ d.id='hj_'+i; });
  const nav=document.createElement('div'); nav.className='catnav tabnav catrow'; nav.innerHTML='<small>ไปที่หมวด</small>'+D.map((d,i)=>{ const sm=d.querySelector('summary'); let t=(sm?sm.textContent:'').trim(); const e0=[...t][0]||''; const ix=e0?t.indexOf(e0,e0.length):-1; if(ix>0) t=t.slice(0,ix); t=t.replace(/\s+\d+\/\d+.*$/,'').replace(/🎖️.*$/,'').replace(/\s+/g,' ').trim().slice(0,28); return `<button type="button" data-hj="hj_${i}">${esc(t)}</button>`; }).join('');
  if(hf) hf.remove(); W.before(nav); catSticky(); }
function toonPick(Y,L){ try{ const prev=G.ys&&G.ys.y===Y?G.ys.s:null; const D={}; Object.keys(STATS).concat(['img']).forEach(k=>D[k]=prev?Math.round((G.s[k]||0)-(prev[k]||0)):0);
  const T=L.map(l=>`${l.ev||''} ${l.ch||''}`).join(' · '); const K={}; L.forEach(l=>{ K[l.k]=(K[l.k]||0)+1; });
  const X={D,K,has:re=>re.test(T),broken:L.some(l=>l.ok===false&&/สัญญา/.test(l.ev)),ph:(G.pahee||[]).filter(p=>p.y===Y).length,vac:(G.vacs||G.vacLog||[]).some&&((G.vacs||G.vacLog||[]).some(v=>v&&(v.y===Y||v.year===Y)))};
  G.toonY=G.toonY||{}; if(G.toonY[Y]){ const t=TOON80.find(t=>t[0]===G.toonY[Y]); if(t) return t; }
  const used=new Set(Object.values(G.toonY)); let best=null, bs=0;
  TOON80.forEach(t=>{ if(used.has(t[0])) return; let v=0; try{ v=+t[1](X)||0; }catch(e){} if(/_(up|dn)$/.test(t[0])) v=Math.min(8,v*.6); if(v>bs){ bs=v; best=t; } });
  if(best){ G.toonY[Y]=best[0]; return best; } }catch(e){} return null; }
function endPolish(){ const sh=$app&&$app.querySelector('.sheet.endsheet'); if(!sh||sh.dataset.b204) return; if(!sh.querySelector('.endch')) endChapters(sh); sh.dataset.b204=1;
  /* ตัดเส้นทางการตัดสินใจ และทำเนียบตำนาน (ไปอยู่ในฉากปิดท้ายแทน) */
  sh.querySelectorAll('details.endsec').forEach(d=>{ const t=(d.querySelector('summary')||{}).textContent||''; if(/เส้นทางการตัดสินใจ/.test(t)) d.remove(); else if(/ทำเนียบตำนาน/.test(t)){ G._legendHTML=[...d.children].filter(c=>c.tagName!=='SUMMARY').map(c=>c.outerHTML).join(''); d.remove(); } else { d.open=true; d.classList.add('nocol'); } });
  const r5=[...sh.querySelectorAll('.endch')].find(h=>/จดหมายเหตุ/.test(h.textContent)); if(r5){ let n=r5.nextElementSibling; if(!n||n.matches('.endch,.row')) r5.remove(); else { const p=r5.querySelector('.sechint'); if(p) p.textContent='รายละเอียดเชิงลึก'; } }
  /* บทที่ 2: ข้อมูลรายสมัย */
  const ch2=[...sh.querySelectorAll('.endch')].find(h=>/เส้นทางรัฐบาล/.test(h.textContent));
  if(ch2&&!sh.querySelector('.termgrid')){ const yrs=Math.min(G.year,TOTAL_YEARS), y0=G.oppDone?5:1; const T=[]; for(let t=Math.ceil(y0/4);t<=Math.ceil(yrs/4);t++){ const a=Math.max(y0,(t-1)*4+1), b=Math.min(yrs,t*4); if(a>b) continue; const L=(G.log||[]).filter(l=>l.year>=a&&l.year<=b&&l.k!=='campaign'); const K={}; L.forEach(l=>{ if(TAGS[l.k]) K[l.k]=(K[l.k]||0)+1; }); const top=Object.keys(K).sort((x,y)=>K[y]-K[x])[0]; const sc=(G.scenes||[]).filter(x=>x.year>=a&&x.year<=b).map(x=>SCMAP[x.id]).filter(Boolean); const br=L.filter(l=>l.ok===false&&/สัญญา/.test(l.ev||'')).length;
     T.push(`<div class="termbox"><small>สมัยที่ ${t} · พ.ศ. ${realY(a)}–${realY(b)}</small><b>${L.length} วาระที่ตัดสินใจ</b><span>${top?`แนวทางหลัก ${TAGS[top]}`:'ยังไม่มีแนวทางเด่น'}</span>${sc.length?`<span>🏅 ${sc.slice(0,2).map(x=>x.i+' '+esc(x.n)).join(' · ')}</span>`:''}${br?`<span class="bad">📜 ผิดสัญญา ${br} ข้อ</span>`:''}</div>`); }
    if(T.length) ch2.insertAdjacentHTML('afterend',`<div class="termgrid">${T.join('')}</div>`); }
  /* บทที่ 3: ก่อน → หลัง เป็นกล่อง */
  sh.querySelectorAll('.endafter .ovlist').forEach(u=>u.classList.add('boxgrid'));
}
function histReg(){ Object.entries(HISTX).forEach(([id,[k,t]])=>{ if(TERMS[k]&&!HISTK.has(k)){ if(!TERMS[k].includes(t)) TERMS[k]=TERMS[k]+' · 📚 เรื่องจริง: '+t; return; } TERMS[k]=t; HISTK.add(k); if(HISTNI.includes(id)) HISTN.add(k); }); Object.entries(COOPT).forEach(([id,k])=>{ if(COOPX[id]){ TERMS[k]=COOPX[id]; HISTK.add(k); } }); termReb(); }
/* ด่าน/สะพานชายแดน: ภาคที่ไม่มีส่วนได้ส่วนเสีย (กรุงเทพฯ–ปริมณฑล ภาคกลาง) ไม่น้อยใจ */

/* ป๊อปอัปเสนอเรื่องอื่น (ประมูลงานระดับโลก ชวนเป็นประธานงาน) ไม่เด้งแทรกระหว่างที่เลขาฯ กำลังพาทำ หรือระหว่างอยู่ในแท็บอื่น */
function saBusy(){ try{ const S=G&&G.sa; return !!(S&&S.cur&&S.st&&S.st[S.cur]==='todo'); }catch(e){ return false; } }
/* b257 · หัวข้อค้างบนจอเป็นลำดับเดียวกันทุกแท็บ: แถบบน → แท็บ → ไปที่หมวด → หัวข้อใหญ่ → หัวข้อย่อย (ต่อท้ายด้วยหมวดในหัวข้อนั้น)
   ตอนค้าง หัวข้อย่อเหลือบรรทัดเดียว ส่วนสูงที่หายไปคืนเป็นระยะท้าย เนื้อหาจึงไม่กระโดด */
const STKSUM='#app .tabbody > details[open] > summary,#app .tabbody > .honlist > details[open] > summary';
function stkBase(){ const cs=getComputedStyle(document.documentElement); return (parseFloat(cs.getPropertyValue('--ytb'))||150)+(parseFloat(cs.getPropertyValue('--catnh'))||0); }
function stkMaj(){ return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--majh'))||0; }
/* ระยะที่ต้องเว้นด้านบนเมื่อพาไปที่หัวข้อหนึ่ง: หัวข้อใหญ่อยู่ใต้แถบหมวด หัวข้อย่อยอยู่ใต้หัวข้อใหญ่ */
function stickFor(el){ if(el&&el.matches&&el.matches('#app .tabbody .tabdiv')) return stkBase(); if(el&&el.matches&&el.matches('#app .tabbody > details,#app .tabbody > .honlist > details')) return stkBase()+stkMaj(); return stickyOff(); }
function stkSet(e,on){ if(on===e.classList.contains('stk')) return; if(on){ const h=e.offsetHeight; e.classList.add('stk'); e.style.setProperty('--mb',(h-e.offsetHeight)+'px'); } else { e.classList.remove('stk'); e.style.removeProperty('--mb'); const h=e.querySelector('h3'); if(h) delete h.dataset.sub; } }
function tdgStuck(){ const tb=$app&&$app.querySelector('.tabbody'); if(!tb) return; catSticky(); const cn=tb.querySelector(':scope > .catnav.tabnav'), yb=document.querySelector('#app .ytwrap'); if(cn&&yb) cn.classList.toggle('stkn',cn.getBoundingClientRect().top<=yb.getBoundingClientRect().bottom+1); const base=stkBase(), J=[...tb.querySelectorAll('.tabdiv')].filter(x=>x.offsetHeight);
  J.forEach(t=>{ let n=t.nextElementSibling; while(n&&!n.offsetHeight) n=n.nextElementSibling; if(!n) return; const nt=n.getBoundingClientRect().top; if(!t.classList.contains('stk')) { const r=t.getBoundingClientRect(); if(r.top>base+1||t._gap===undefined) t._gap=Math.max(r.height,nt-r.top<r.height*3?nt-r.top:r.height); } stkSet(t,nt-t._gap<base-1); });
  const st=J.find(t=>t.classList.contains('stk')); if(st) document.documentElement.style.setProperty('--majh',st.offsetHeight+'px'); const mh=J.length?stkMaj():0;
  document.querySelectorAll(STKSUM).forEach(s=>{ const d=s.parentElement, r=d.getBoundingClientRect(); stkSet(s,r.top<base+mh-1); if(!s.classList.contains('stk')) return; const y=base+mh+s.offsetHeight+4; const c=[...d.querySelectorAll('.catdiv,.dlabel')].filter(x=>x.offsetHeight&&x.getBoundingClientRect().top<y).pop(); const v=c?c.textContent.trim().replace(/\s*·\s*\d+.*$/,'').replace(/\s*\(.*$/,''):''; const h=s.querySelector('h3'); if(h){ if(v) h.dataset.sub='› '+v; else delete h.dataset.sub; } }); }
/* แท็บงบ: "ใช้งบเดิมต่อ" อยู่กล่องเดียวกับ "จัดงบทุกกระทรวง" เพราะเป็นการตัดสินใจเรื่องเดียวกัน */
function budPair(){ if(yearTab!=='bud') return; const tb=$app.querySelector('.tabbody'), src=tb&&tb.querySelector('[data-budall]'), D=src&&src.closest('details'), ba=(D&&D.querySelector('.sumactrow'))||src; const f=tb&&[...tb.querySelectorAll('.fybox.remind')].find(x=>x.querySelector('[data-budkeep],[data-budkeep2]'));
   if(ba&&f&&!f.contains(ba)){ ba.before(f); const k=f.querySelector('[data-budkeep],[data-budkeep2]'); const kw=(k.parentElement&&k.parentElement!==f)?k.parentElement:k; kw.before(ba); f.classList.add('budpair'); } }

/* ================= b211 ================= */
/* ตัวเลขบนหัวข้อ: เรื่องที่อยู่นอกหัวข้อแบบพับได้ (เช่น ความสัมพันธ์กับขั้วอำนาจในแท็บส่วนตัว) นับที่หัวข้อใหญ่ก่อนหน้า ตัวเลขบนแท็บจึงตรงกับในหน้า */
function secHdrOf(el){ let x=el; while(x&&x.id!=='app'){ let p=x.previousElementSibling; while(p){ if(p.matches&&p.matches('.tabdiv')) return p; const t=p.querySelectorAll?[...p.querySelectorAll('.tabdiv')].pop():null; if(t) return t; p=p.previousElementSibling; } x=x.parentElement; } return null; }
/* ร่างตั้งกระทรวงที่บรรจุเข้าแฟ้มแล้ว: ปุ่มบอกสถานะแทนการกดซ้ำแล้วเหมือนค้าง */
function nmPending(id){ return (G.turnEvents||[]).some((e,i)=>e.nmOf===id&&!e._done&&(document.getElementById('ytabs')||i>evIndex)); }
function nmMark(){ try{ document.querySelectorAll('#app [data-nmq],#app .tabbody button[data-nm]').forEach(b=>{ const id=b.dataset.nmq||b.dataset.nm; if(!nmPending(id)||b._nmp) return; b._nmp=1; b.disabled=true; b.textContent=document.getElementById('ytabs')?'📥 บรรจุในแฟ้มวาระปีนี้แล้ว':'📥 บรรจุเป็นวาระถัดไปแล้ว'; }); }catch(e){} }
/* กล่องข้อมูลก่อนตัดสินใจ: โอกาสสำเร็จอยู่บนสุด ต่อด้วยคำแนะนำเลขาฯ */
function preboxOrder(){ document.querySelectorAll('#app .prebox').forEach(pb=>{ const ib=pb.querySelector(':scope > .intelbar'), nm=pb.querySelector(':scope > .nmhint'); if(ib&&nm&&(ib.compareDocumentPosition(nm)&Node.DOCUMENT_POSITION_PRECEDING)) nm.before(ib); }); }
/* เลขาฯ: ยื่นร่างตามสัญญาหาเสียงแนะนำปีละ 1 เรื่อง (ทุนการเมืองจ่ายตอนลงมติ ยื่นหลายเรื่องพร้อมกันทุนอาจไม่พอ) · ยื่นแล้วปีนี้ = ไม่เตือนซ้ำ */
function promBilledY(){ const PB=G.promBill||{}; const late=(G.promises||[]).some(p=>!p.done&&PB[p.id]!==G.year&&G.year-(p.made||G.year)>=1); return !late&&Object.keys(PB).some(k=>PB[k]===G.year); }
