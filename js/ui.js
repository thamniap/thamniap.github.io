/* ทำเนียบ · ส่วนแสดงผล (UI): หน้าจอ แผง หน้าต่าง และ HUD */

function renderTermReport(termNo, d){
  $app.innerHTML = hud(d.before, d.pcBefore) + `<div class="sheet fade">${termReport(termNo,false)}
   <button class="u-w100 btn cta" id="nx">เข้าสู่สมัยที่ ${termNo+1} →</button></div>`;
  window.scrollTo({top:0,behavior:'smooth'});
  document.getElementById('nx').onclick=()=>{ termSnap(); renderYear(d); window.scrollTo({top:0}); };
}
function advPanel(){
  const L=advIssues();
  if(!L.length) return '';
  return `<div class="adv"><div class="advhead">🗂️ แฟ้มด่วนจากเลขาธิการนายกฯ <small>ท่านจะทำตามหรือไม่ก็ได้ ทำได้เรื่องละ 1 ครั้งต่อปี</small></div>`+L.map(I=>{
    const done=advDone(I.id);
    return `<div class="advi ${I.lv}"><div class="advt">${I.lv==='crit'?'🚨':'⚠️'} ${I.icon} ${esc(I.t)}</div><div class="advw">${esc(I.why)}</div>
    <div class="advr secnote">💬 ${secN()} แนะนำ: "${esc(I.acts[I.rec].t)}"</div>
    ${done?'<div class="advdone">✔ ท่านสั่งการเรื่องนี้แล้วปีนี้</div>':`<div class="advacts">${I.acts.map((A,i)=>`<button class="advb ${A.k==='grey'?'grey':''} ${i===I.rec?'rec':''}${(A.pc||0)>G.pc?cant(whyPC(A.pc)):A.run==='repay'&&G.s.cash<40?cant('ต้องมีเงินคลังอย่างน้อย 40'):''}" data-adv="${I.id}" data-ai="${i}"><span>${A.k==='grey'?'🤫 ทางลัดสีเทา':i===I.rec?'⭐ แนะนำ':TAGS[A.k]}</span>${esc(A.t)}<small>${A.run==='borrow'?'🎖️'+Math.round(6*seatMult())+' · ':''}${A.pc?'🎖️'+A.pc+' · ':''}${A.fx&&!/[+−-]\d/.test(A.note||'')?Object.entries(A.fx).map(([k,v])=>`${STATS[k].i}${v>0?'+':''}${v}`).join(' '):''}${A.note?' '+A.note:''}${A.grey?' · อาจรั่วภายหลัง':''}</small></button>`).join('')}</div>`}
    </div>`; }).join('')+`</div>`;
}
function siteModal(item, onPick, d){
  const need=HOSTREQ[item], due=hostDue(item);
  const o=document.createElement('div'); o.className='overlay';
  const rows=Object.entries(SITES).map(([id,S])=>{ const rd=siteReady(id), gap=need-rd, pace=sitePace(id,item,due), R=RG[S.r];
    const lv = gap<=0?'ok':pace<=8?'warn':'bad';
    return `<button class="opt site ${lv}" data-site="${id}"><b>${R.icon} ${S.n}</b><span class="mini">ความพร้อม ${rd}/${need} ${gap<=0?'✅ พร้อมแล้ว':`· ต้องเร่งพัฒนาอีก ${gap} ภายในปีที่ ${due} (ปีละ ~${pace})`}</span><small>ฐานเสียง${R.n} +8 ทันที${gap>0?' · ถ้าพัฒนาไม่ทัน งานจะถูกลดสเกล ยกเลิก หรือถูกฟ้อง':''}</small></button>`; }).join('');
  o.innerHTML=`<div class="sheet modal"><div class="memo-head"><div><small>เลือกพื้นที่จัด / ก่อสร้าง</small><h2>${HOSTN[item]||''}</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
   <p class="sechint">ต้องการความพร้อมของเมืองอย่างน้อย ${need} ภายในปีที่ ${due} 💡 เมืองจะพร้อมเร็วขึ้นเองถ้าตั้งงบกระทรวงคมนาคมเป็น "เพิ่ม/ทุ่ม" และสร้างสนามบิน มอเตอร์เวย์ หรือรถไฟฟ้าเสร็จ และกดเร่งพัฒนาได้ในแท็บลงทุนทุกปี เลือกเมืองนอกกรุงเทพฯ ช่วยกระจายความเจริญและได้ฐานเสียงภาคนั้น แต่ต้องลงทุนเร่งพัฒนามากกว่า</p>
   <div class="ptable">${rows}</div></div>`;
  document.body.appendChild(o);
  o.addEventListener('click',e=>{ if(e.target===o||e.target.dataset.close) o.remove(); });
  o.querySelectorAll('[data-site]').forEach(b=>b.onclick=()=>{ o.remove(); onPick(b.dataset.site); });
}
function hostPanel(){
  const L=(G.hosts||[]).filter(h=>!h.closed); if(!L.length) return '';
  return `<h3>🏟️ เมืองเจ้าภาพที่ต้องเร่งพัฒนา</h3><p class="sechint">💡 เมืองจะพร้อมเร็วขึ้นเองทุกปี ถ้าตั้งงบกระทรวงคมนาคมเป็น "เพิ่ม" หรือ "ทุ่ม" และสร้างสนามบิน มอเตอร์เวย์ หรือรถไฟฟ้าเสร็จ ดูได้ว่าแต่ละเมืองได้อะไรแล้วบ้างด้านล่าง หรือกดเร่งพัฒนาเพิ่มได้เมืองละ 1 ครั้งต่อปี</p><div class="ptable">`+L.map(h=>{ const S=SITES[h.site], rd=siteReady(h.site), pace=sitePace(h.site,h.item,h.due), done=G.accel&&G.accel[h.site]===G.year;
    const st= rd>=h.need?'✅ พร้อมแล้ว':pace<=6?'⚠️ ต้องเร่งต่อเนื่อง':'🚨 ไม่ทันกำหนดถ้าไม่เร่ง';
    return `<div class="prow ${rd>=h.need?'coal':pace>6?'harsh':''}"><div class="ptop"><b>${RG[S.r].icon} ${HOSTN[h.item]} · ${S.n}</b><small>กำหนดปีที่ ${h.due}</small></div>
     <div class="bar hbar"><i style="width:${rd}%;background:${rd>=h.need?'#6fae6a':pace>6?'#c0392b':'#c9a24a'}"></i></div>
     <div class="plike">ความพร้อม ${rd}/${h.need} · ${st}${rd<h.need?` · ต้องเพิ่มปีละ ~${pace}`:''}</div>
     ${rd<h.need?(()=>{ const sg=siteGrowth(h.site); return `<div class="sgrow"><b>พัฒนาเองปีละ +${sg.total}</b> ${sg.parts.map(p=>`<span class="${p[2]?'on':''}">${p[2]?'✅':'⬜'} ${p[0]} +${p[1]}${!p[2]&&p[3]?` <a data-go="${p[3]}">ไปทำ</a>`:''}</span>`).join('')}</div>`; })():''}
     ${rd>=h.need?'':`<div class="lvrow"><button class="lvb${done?cant('เร่งพัฒนาเมืองนี้ไปแล้วปีนี้'):G.pc<3?cant(whyPC(3)):''}" data-acc="${h.site}">เร่งพัฒนา +8<small>🎖️3 💸4</small></button><button class="lvb${done?cant('เร่งพัฒนาเมืองนี้ไปแล้วปีนี้'):G.pc<6?cant(whyPC(6)):''}" data-acc="${h.site}" data-big="1">ทุ่มเต็มที่ +16<small>🎖️6 💸8</small></button></div>`}</div>`; }).join('')+`</div>`;
}
function loanPanel(){
  const act=(G.loans||[]).filter(x=>!x.closed);
  const actHtml = act.map(x=>{ const L=LENDERS.find(l=>l.id===x.lid);
    return `<div class="prow ${x.c.every(k=>LCOND[k].ok())?'coal':'harsh'}" data-loanrow="${x.lid}"><div class="ptop"><b>${L.i} ${L.n}</b><small>กู้ ${x.cash} · ครบกำหนดปีที่ ${x.due}</small></div>${x.c.map(k=>`<div class="plike">${LCOND[k].ok()?'✅':'⬜'} ${LCOND[k].n}</div>`).join('')}<div class="plike">ถ้าไม่ครบภายในกำหนด: ${Object.entries(L.fail).map(([k,v])=>`${STATS[k].i}${v}`).join(' ')} · หนี้ +4%</div></div>`; }).join('');
  const offers = LENDERS.map(L=>{ const busy=act.some(x=>x.lid===L.id);
    return `<div class="mcard"><div class="mhead"><span class="micon">${L.i}</span><div><b>${L.n}</b></div></div><p>${L.d}</p>
     ${busy?lockBox('มีเงินกู้จากแหล่งนี้ค้างอยู่ ต้องทำตามเงื่อนไขก่อน'):`<div class="lvrow">${L.pk.map((P,i)=>`<button class="lvb${G.pc<4?cant(whyPC(4)):''}" data-loan="${L.id}" data-lp="${i}">${P.n} 💸 +${P.cash}<small>ภายใน ${P.yrs} ปี: ${P.c.map(k=>LCOND[k].n).join(' และ ')}</small></button>`).join('')}</div>`}</div>`; }).join('');
  return `<h3>🏦 แหล่งเงินกู้ฉุกเฉิน</h3><p class="sechint">ยิ่งกู้มาก เงื่อนไขยิ่งหนักและเวลายิ่งสั้น ทำครบก่อนกำหนดได้รางวัล ถ้าทำไม่ครบจะถูกลงโทษตามแหล่งที่กู้ และหนี้เพิ่ม</p>${act.length?`<div class="ptable">${actHtml}</div>`:''}<div class="mgrid">${offers}</div>`;
}
function rrefPanel(){
  const mg=Math.round(G.milGov??40);
  return `<h3>🪖🏛️ กองทัพกับรัฐบาล และการปฏิรูปสถาบัน</h3>
  <div class="u-h10 bar hbar"><i style="width:${mg}%;background:${mg>=60?'#6fae6a':mg>=45?'#d49a2a':'#c0392b'}"></i></div>
  <p class="sechint">กองทัพใกล้ชิดรัฐบาล ${mg}/100 ${mg>=60?'✅ กองทัพยอมรับรัฐบาลพลเรือน':'· ต้องถึง 60 ขึ้นไป และความใกล้ชิดกองทัพกับสถาบันต้องไม่เกิน 55 ถึงจะปฏิรูปได้โดยไม่มีแรงต้านจากในค่าย'} ค่านี้จะค่อยๆ กลับไปที่ 40 ถ้าไม่ดูแลต่อเนื่อง</p>
  <div class="ptable">${MGACT.map(A=>{ const done=G.mgDone&&G.mgDone[A.id]===G.year; return `<button class="opt${done?cant('ทำเรื่องนี้ไปแล้วปีนี้'):G.pc<A.pc?cant(whyPC(A.pc)):''}" data-mg="${A.id}"><b>${A.i} ${A.n}</b><span class="mini">🎖️${A.pc}${A.cash?' 💸'+A.cash:''} · กองทัพใกล้ชิดรัฐบาล +${A.mg}${A.mr?' · ใกล้ชิดสถาบัน '+A.mr:''}</span><small>${A.d}</small></button>`; }).join('')}</div>
  <p class="u-mt10 sechint"><b>ปฏิรูปให้สถาบันทรงพระเกียรติอย่างเหมาะสมในระบอบประชาธิปไตย</b> แต่ละข้อต้องผ่านสภา ถ้ากองทัพยังไม่ใกล้ชิดรัฐบาลพอ จะผ่านได้ แต่เสี่ยงรัฐประหารสูงขึ้นมาก</p>
  <div class="mgrid">${RREF.map(R=>{ const done=(G.rref||[]).includes(R.id), pc=Math.round(R.pc*seatMult()); return `<div class="mcard ${done?'win':''}"><div class="mhead"><span class="micon">${R.i}</span><div><b>${R.n}</b><small>🎖️${pc} · ผ่านสภา ${Math.round(passChance()*100)}% · ต้องการกองทัพใกล้ชิดรัฐบาล ${R.need}</small></div></div><p>${R.d}</p>
   ${done?'<div class="mst">✅ ทำแล้ว</div>':G.pc<pc?lockBox(whyPC(pc)):`<button class="btn mbtn" data-rref="${R.id}">${mg<R.need?'⚠️ ':''}เสนอเข้าสภา${mg<R.need?` (กองทัพยังไม่พร้อม ${mg}/${R.need})`:''}</button>`}</div>`; }).join('')}</div>${raudPanel()}`;
}
function evotePanel(){
  const pc=Math.round(14*seatMult()), des=Math.round((G.dev&&G.dev.des)||50);
  if(G.evote) return `<h3>🗳️ เลือกตั้งออนไลน์</h3><div class="al ok">✅ ใช้งานแล้ว คนรุ่นใหม่และคนทำงานต่างถิ่นออกมาใช้สิทธิมากขึ้น การซื้อเสียงได้ผลน้อยลงและถูกจับง่ายขึ้น ประหยัดงบเลือกตั้งครั้งละ 3</div>`;
  return `<h3>🗳️ ปฏิรูป: เลือกตั้งออนไลน์ที่เชื่อถือได้ <small class="hsub">ทางเลือกเสริม ไม่ใช่ภาคบังคับ</small></h3><p class="sechint">ใช้บัตรประชาชนดิจิทัลยืนยันตัวตน ไม่ต้องไปคูหา ถ้าสำเร็จ คนรุ่นใหม่และคนทำงานต่างถิ่นจะออกมาเลือกตั้งมากขึ้น การซื้อเสียงได้ผลน้อยลง ประหยัดงบทุกการเลือกตั้ง นิติรัฐและความเชื่อมั่นโลกเพิ่ม ถ้าล้มเหลว ระบบจะล่มหรือถูกแฮก</p>
  <div class="mcard"><div class="mhead"><span class="micon">📱</span><div><b>ออก พ.ร.บ.เลือกตั้งออนไลน์และทดสอบระบบ</b><small>🎖️${pc} 💸6 · ผ่านสภา ${Math.round(passChance()*100)}% · ระบบทำงานได้ ${Math.round(evoteChance()*100)}%</small></div></div>
  <div class="sgrow evp"><b>ระบบจะทำงานได้ ${Math.round(evoteChance()*100)}% มาจาก:</b>${evoteParts().map(p=>`<span class="${p[1]>0?'on':''}">${p[1]>0?'✅':p[1]<0?'❌':'⬜'} ${p[0]} ${p[1]>=0?'+':''}${p[1]}%${p[4]?` <i>(${p[4]})</i>`:''}${p[3]&&!p[2]?` <a data-go="${p[3].split('|')[0]}" data-sec="${p[3].split('|')[1]}">ไปทำ</a>`:''}</span>`).join('')}</div>
  <p class="sechint">${evoteChance()<.6?'💡 แนะนำ: เพิ่มงบกระทรวงดิจิทัลสัก 1–2 ปีก่อน แล้วค่อยเสนอ จะเสี่ยงล่มน้อยลงมาก':'💡 โอกาสสำเร็จดีแล้ว เหลือแค่ต้องผ่านสภา'}</p>
  ${G.evoteTry===G.year?lockBox('ทดสอบไปแล้วปีนี้ ลองใหม่ปีหน้า'):G.pc<pc?lockBox(whyPC(pc)):`<button class="btn mbtn" data-evote="1">เสนอเข้าสภาและทดสอบระบบ</button>`}</div>`;
}
/* b246 · กล่องเป้าหมาย: ประเทศกำลังไปทางไหน ชัดแค่ไหน ออกผลหรือยัง แลกกับอะไร · รายละเอียดทั้ง 7 แนวและตอนจบพิเศษพับไว้ */
function goalPanel(){
  const X=wayState(), W=X.W, el=4*Math.ceil(G.year/4), dc=devCrit(), dn=dc.filter(c=>c[4]).length, mx=X.L[0].sh, f=rivalFx();
  const lvOf=x=>!x.v?0:X.lv?Math.max(1,Math.round(X.lv*x.sh/mx)):0;
  const st=X.lv?WAYLV[X.lv]:'ยังไม่เห็นทาง', left=Math.max(0,TOTAL_YEARS-G.year);
  return `<div class="goal goal2 way2"><div class="wayhd"><span class="wayic" aria-hidden="true">${X.lv?W.i:'🧭'}</span><div><div class="g2t">${X.lv?W.n:'ยังไม่เห็นแนวทาง'}</div>${X.lv&&X.sec?`<small>รองลงมา ${X.sec.i} ${X.sec.n}</small>`:''}</div></div>
   <p class="g2s">${X.lv?W.d:`ประเทศจะเป็นแบบไหน ดูจากสิ่งที่ท่านเลือกจริง ตัดสินใจอีก ${Math.max(1,WAYMIN-X.n)} เรื่องจะเริ่มเห็นทิศ`}</p>
   <div class="yskpi wayk"><div><small>ความชัด</small><b>${wayDots(X.lv||0)}</b><em>${st}</em></div><div><small>เลือกตั้งครั้งหน้า</small><b>${el===G.year?'ปีนี้':`อีก ${el-G.year} ปี`}</b><em>พ.ศ. ${realY(el)}</em></div><div><small>ครบ 4 สมัย</small><b>${left?`อีก ${left} ปี`:'ปีนี้'}</b><em>พ.ศ. ${realY(TOTAL_YEARS)}</em></div></div>
   ${X.lv?`<div class="waymk"><small>แนวทางนี้ออกผลหรือยัง</small>${wayMkRows(W)}</div><p class="waycost"><b>แลกกับ</b> ${W.cost}</p>`:''}
   <details class="wayall"><summary><span>แนวทางทั้ง ${WAYS.length} แบบ และตอนจบพิเศษ</span></summary><ul class="waylist">${X.L.map(x=>`<li><span>${x.W.i} ${x.W.n}<small>${x.W.tags.map(t=>TAGS[t]).join(' · ')}</small></span>${wayDots(lvOf(x))}</li>`).join('')}</ul><p class="sechint">จุดยิ่งมาก แปลว่าท่านเลือกแนวนั้นบ่อยเมื่อเทียบกับโอกาสที่มีให้เลือก</p>
   <div class="waymk"><small>🇹🇭 ตอนจบพิเศษ ประเทศพัฒนาแล้ว ผ่าน ${dn}/${dc.length} ข้อ ไปถึงได้จากหลายแนวทาง</small>${wayRows(dc)}</div>
   <div class="g2riv">🏁 แข่งดึงเงินลงทุน: ไทยอันดับ <b>${f.rk}</b> จาก 6 ประเทศ · ผลต่อปี 📈${f.eco>0?'+':''}${f.eco}${f.img?` 🌟${f.img>0?'+':''}${f.img}`:''}${f.intl?` 🌏${f.intl>0?'+':''}${f.intl}`:''}${(G.rivalNews||[]).length?` · ปีที่แล้ว: ${G.rivalNews.join(' · ')}`:''}</div></details></div>`;
}
function forecastPanel(){
  const s=G.s, out=[];
  const cc=statChance('cor'); if(cc>.05) out.push(`🕳️ วาระทุจริต ~${Math.round(cc*100)}%${s.cor>=72?' (อาจมา 2 เรื่อง)':''}`);
  ['eco','stab','law','intl','pop','img'].forEach(k=>{ const p=statChance(k); if(p>.08) out.push(`${STATS[k].i} วาระจาก${STNAME[k]} ~${Math.round(p*100)}%`); });
  const coupBase = (s.mil<28 || (s.stab<25 && s.mil<50) || (G.pty.mil.h>85 && s.mil<45)) ? .75 : (G.milRoy>=70 ? .4 : 0);
  const coup = Math.min(.9, coupBase+(G.coupHeat||0))*(1-Math.max(0,((G.milGov??40)-50)/100))*(1-.6*(G.antiCoup||0))*(G.loyal>=G.year+1?.5:1);
  if(coup>.03) out.push(`🪖 รัฐประหาร ~${Math.round(coup*100)}%`);
  const margin=coalSeats()-250, mat=ncMaterial().length; if((G.year+1)%4!==0 && mat>=2 && margin<40) out.push(`⚔️ อภิปรายไม่ไว้วางใจ ~40% (ฝ่ายค้านมี ${mat} แฟ้ม เสียงเกินครึ่ง ${margin})`);
  (G.loans||[]).filter(x=>!x.closed&&x.due===G.year+1).forEach(x=>out.push(`🏦 เงินกู้${LENDERS.find(l=>l.id===x.lid).n} ครบกำหนด`));
  (G.hosts||[]).filter(h=>!h.closed&&h.due===G.year+1).forEach(h=>out.push(`🏟️ ${HOSTN[h.item]}ที่${SITES[h.site].n} ถึงกำหนด (พร้อม ${siteReady(h.site)}/${h.need})`));
  if(!out.length) return '';
  return `<details class="more"><summary>🔮 ความเสี่ยงที่อาจเจอปีหน้า (${out.length})</summary><div class="plike">${out.map(x=>`<div>• ${x}</div>`).join('')}<div class="sechint">ตัวเลขเป็นโอกาสโดยประมาณจากสภาพประเทศตอนนี้ แก้ค่าที่เกี่ยวข้องให้ดีขึ้นก่อนจบปีเพื่อลดความเสี่ยง</div></div></details>`;
}
function modelModal(item, site, onPick){
  const h={item, site, need:HOSTREQ[item], due:hostDue(item)}; const o=document.createElement('div'); o.className='overlay invov';
  o.innerHTML=`<div class="sheet modal"><div class="memo-head"><div><small>${HOSTN[item]} · ${SITES[site].n}</small><h2>เลือกรูปแบบการลงทุน</h2></div></div>
   <p class="sechint">คุณภาพงานวัดตอนงานเสร็จหรือวันงานจริง ได้ 60 ขึ้นไปถือว่าดี (ได้ภาพลักษณ์และฐานเสียงเพิ่ม) ต่ำกว่า 45 ถือว่าแย่ (ถูกวิจารณ์และลดผลที่ได้) ตัวเลขด้านล่างคิดจากความพร้อมของเมืองตอนนี้ ถ้าเร่งพัฒนาเมือง คุณภาพจะดีขึ้น</p>
   <div class="ptable">${Object.entries(HMODEL).map(([k,M])=>{ const Q=hostQuality(h,k,true), lk=leakChance(h,k,Q.q);
     return `<button class="opt ${M.skim?'skim':''}" data-hm="${k}"><b>${M.i} ${M.n}</b><span class="mini">เงินคลัง ${M.cash>0?'+':''}${M.cash} · คุณภาพที่คาด ~${Q.q} ${Q.q>=60?'✅ ดี':Q.q>=45?'⚠️ พอใช้':'❌ แย่'}${M.skim?` · โอกาสข่าวรั่ว ~${Math.round(lk*100)}%`:''}</span><small>${M.d}</small></button>`; }).join('')}</div>
   <details class="more"><summary>คุณภาพงานคิดจากอะไร</summary><div class="plike">${hostQuality(h,'ppp',true).parts.slice(0,4).map(p=>`<div>${p[0]}: ${p[1]>=0?'+':''}${p[1]}</div>`).join('')}<div>รูปแบบการลงทุน: รัฐลงทุนเอง +6 · PPP 0 · เอกชนทั้งหมด −3 · หักเล็กน้อย −12 · หักก้อนใหญ่ −25</div><div>สุ่มอีก ±8 ตอนวัดผลจริง</div>
   <div class="u-mt6"><b>ข่าวรั่วคิดจาก:</b> หักเล็กน้อยเริ่ม 22% หักก้อนใหญ่เริ่ม 36% บวกเพิ่มถ้าสื่อเสรี บวกเพิ่มถ้าองค์กรอิสระกดดันสูง และบวกอีก 25% ถ้างานออกมาแย่ (เพราะคนจะขุดหาสาเหตุ) ลดลงเล็กน้อยถ้าคุมหน่วยงานความมั่นคงไว้ได้ ถ้ารั่ว ต้องคืนเงิน 1.5 เท่า และเลือกได้ว่าจะยอมรับผิด ปฏิเสธ หรือโยนความผิดให้คนอื่น</div></div></details></div>`;
  document.body.appendChild(o);
  o.querySelectorAll('[data-hm]').forEach(b=>b.onclick=()=>{ o.remove(); onPick(b.dataset.hm); });
}
function hsrModal(after){
  const o=document.createElement('div'); o.className='overlay invov';
  const draw=()=>{ const c=hsrCalc(hsrSel.rt,hsrSel.tech,hsrSel.spd), R=HSR_ROUTES[hsrSel.rt], built=infraHas('hsr',hsrSel.rt);
    o.innerHTML=`<div class="sheet modal cabsheet"><div class="memo-head"><div><small>โครงข่ายคมนาคม</small><h2>🚄 วางแผนรถไฟความเร็วสูง</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
     <div class="dlabel">1. เส้นทาง</div><div class="cabchips">${Object.entries(HSR_ROUTES).map(([k,r])=>`<button class="cchip ${hsrSel.rt===k?'on':''}" data-rt="${k}" ${infraHas('hsr',k)?'disabled':''}><span>${r.n}</span><b>${r.km} กม.</b><small>${infraHas('hsr',k)?'✅ สร้างแล้ว':r.note}</small></button>`).join('')}</div>
     <div class="dlabel">2. เทคโนโลยี (ราคาขึ้นกับจุดยืนต่างประเทศ: ${ALIGN[G.align].i} ${ALIGN[G.align].n})</div><div class="cabchips">${Object.entries(HSR_TECH).map(([k,t])=>`<button class="cchip ${hsrSel.tech===k?'on':''}" data-tech="${k}"><span>${t.i} ${t.n}</span><b>${t.disc[G.align]?`ลดราคา ${Math.round((1-t.disc[G.align])*100)}%`:'ราคาปกติ'}</b><small>${t.d}</small></button>`).join('')}</div>
     <div class="dlabel">3. ความเร็ว (ต้องเหมาะกับระยะทาง)</div><div class="cabchips">${Object.entries(HSR_SPD).map(([k,v])=>{ const f=hsrFit(R.km,k); return `<button class="cchip ${String(hsrSel.spd)===k?'on':''}" data-spd="${k}"><span>${v.n}</span><b>${f>=1?'✅ เหมาะที่สุด':f>=.8?'👍 ใช้ได้':'⚠️ ไม่คุ้ม'}</b><small>${f<.6&&+k===160?'ช้าเกินไป คนเลือกบินแทน':f<.6?'แพงเกินจำเป็นสำหรับระยะนี้':''}</small></button>`; }).join('')}</div>
     <div class="cabsum"><div>ค่าก่อสร้าง 💸${c.cash} · 🎖️${c.pc} · ${legOdds({t:'กฎหมายกู้เงินรถไฟความเร็วสูง'}).tx} · สร้าง ${c.yrs} ปี (เสร็จปีที่ ${G.year+c.yrs})</div>
     <div>ผลตอบแทนอัตโนมัติทุกปีหลังเปิด: 📈${c.yb.eco>0?'+':''}${c.yb.eco} 🏦${c.yb.cash>0?'+':''}${c.yb.cash} 🌟+${c.yb.img} · ความเหมาะสม ${Math.round(c.fit*100)}%${c.yb.cash<0?' <b class="noq">⚠️ ขาดทุนทุกปี</b>':''}</div>
     <div>${R.reg.map(r=>RG[r].icon+' '+RG[r].n).join(' และ ')}: เริ่มสร้าง 🗳️ ฐานเสียง +7 · เปิดใช้ 🗳️ ฐานเสียง +5</div>
     ${lateNoteY(c.yrs)}
     <button class="u-w100 btn red" id="hok" ${built||G.pc<c.pc?'disabled':''}>${built?'✅ เส้นทางนี้สร้างแล้ว':G.pc<c.pc?lockPC(c.pc):'🚄 อนุมัติโครงการ'}</button></div></div>`;
    o.querySelector('[data-close]').onclick=()=>o.remove();
    o.querySelectorAll('[data-rt]').forEach(b=>b.onclick=()=>{ hsrSel.rt=b.dataset.rt; draw(); });
    o.querySelectorAll('[data-tech]').forEach(b=>b.onclick=()=>{ hsrSel.tech=b.dataset.tech; draw(); });
    o.querySelectorAll('[data-spd]').forEach(b=>b.onclick=()=>{ hsrSel.spd=+b.dataset.spd; draw(); });
    o.querySelector('#hok').onclick=()=>{ if(built) return; o.remove(); infraModelModal(`รถไฟความเร็วสูง${R.n}`,{cash:c.cash,pc:c.pc},c.yb,R.reg,m=>{ buildInfra('hsr',hsrSel.rt,{tech:hsrSel.tech,spd:hsrSel.spd,model:m}); after&&after(); }); };
  };
  draw(); document.body.appendChild(o);
}
function infraPanel(){
  const L=(G.infra||[]);
  const list=L.length?`<div class="ptable">${L.map(x=>`<div class="prow ${x.done?'coal':''}"><div class="ptop"><b>${x.type==='hsr'?'🚄':x.type==='mway'?'🛣️':'🚈'} ${x.name}</b><small>${x.done?'✅ เปิดใช้แล้ว':`กำลังสร้าง เสร็จปีที่ ${x.at}`}</small></div><div class="plike">ผลตอบแทนทุกปี${x.done?'':'หลังเปิด'}: ${Object.entries(x.yb).filter(([k,v])=>v).map(([k,v])=>`${STATS[k].i}${v>0?'+':''}${v}`).join(' ')}</div></div>`).join('')}</div>`:'';
  const card=(type,D,ico)=>Object.entries(D).filter(([id])=>!infraHas(type,id)).map(([id,x])=>{ const pc=Math.round(6*seatMult()); return `<button class="opt${G.pc<pc?cant(whyPC(pc)):''}" data-inf="${type}" data-iid="${id}"><b>${ico} ${x.n}</b><span class="mini">${RG[x.r].icon} ${RG[x.r].n} · 💸${x.cash} 🎖️${pc} · ความต้องการใช้ ${x.dem>=1?'สูง':x.dem>=.75?'ปานกลาง':'ต่ำ'}</span><small>${x.dem<.75&&type==='city'?'⚠️ คนใช้น้อย อาจขาดทุนทุกปี แต่ฐานเสียงในภาคขึ้น':'ฐานเสียงภาคนั้น +8 ทันที และผลตอบแทนทุกปีหลังเปิด'}</small></button>`; }).join('');
  return `<h3>🚄 โครงข่ายคมนาคม</h3><p class="sechint">ลงทุนครั้งเดียว ได้ผลตอบแทนอัตโนมัติทุกปีหลังเปิดใช้ ถ้าเลือกให้เหมาะกับความต้องการใช้ ถ้าเลือกไม่เหมาะ อาจขาดทุนทุกปี ทุกเส้นทางเพิ่มฐานเสียงภาคที่ผ่าน และทำให้เมืองเจ้าภาพในภาคนั้นพร้อมเร็วขึ้น</p>
   ${list}
   <button class="u-w100 u-my6 btn red" data-hsr="1">🚄 วางแผนรถไฟความเร็วสูง (เลือกเส้นทาง เทคโนโลยี ความเร็ว)</button>
   <button class="u-w100 u-my6 btn red" data-mwplan="1">🛣️ วางแผนมอเตอร์เวย์ (${Object.keys(MWAYS).filter(id=>!infraHas('mway',id)).length} เส้นทาง · เลือกเส้นทาง สเปก และรูปแบบลงทุน)</button>
   <button class="u-w100 u-my6 btn red" data-cityplan="1">🚈 วางแผนรถไฟฟ้าหัวเมือง (${Object.keys(CITYRAIL).filter(id=>!infraHas('city',id)).length} เมือง · เลือกเมือง สเปก และรูปแบบลงทุน)</button>`;
}

/* ===================== แจ้งเตือนแบบอ่านทัน ===================== */
function toast(t, opt){ opt=opt||{}; const urgent=/^(🔒|⚠️|❌|⛔|🚨)/.test(String(t||''));
  if(!urgent&&typeof Notify!=='undefined'&&Notify.wait(()=>toastNow(t,opt),'t:'+t,1)) return; return toastNow(t,opt); } /* b214 · B03-T9: ข้อความแจ้งผลการกดที่ทำไม่ได้แสดงทันที ที่เหลือรอป้ายความสำเร็จ */
function toastNow(t, opt){
  opt=opt||{};
  let box=document.getElementById('toastbox'); if(!box){ box=document.createElement('div'); box.id='toastbox'; document.body.appendChild(box); }
  const bad=/ไม่พอ|ตีตก|^🔒|^⚠️|ไม่ได้|ผิดเงื่อนไข|ยังมีเงินกู้|ไปแล้วปีนี้|ล้มเหลว|มือเปล่า/.test(t);
  const d=document.createElement('div'); d.className='toast '+(opt.cls||(bad?'bad':'ok'));
  d.innerHTML=`<div class="tmsg">${esc(t)}</div>${opt.act?`<button class="tact">${esc(opt.act)}</button>`:''}<span class="tx">✕</span><i class="tbar"></i>`;
  const ms=opt.ms||Math.min(12000, Math.max(bad?7000:4500, 2500+t.length*55)); d.querySelector('.tbar').style.animationDuration=ms+'ms';
  const kill=d._kill=()=>{ if(d.classList.contains('out')) return; d.classList.add('out'); setTimeout(()=>{ d.remove(); const Q=window._toastQ||[]; const n=Q.shift(); if(n) n.show(); },400); };
  d.onclick=e=>{ if(e.target.closest&&e.target.closest('.tmore')){ clearTimeout(d._tm); const op=d.classList.toggle('open'); const tb=e.target.closest('.tmore'); tb.textContent=op?'▴':'▾'; tb.setAttribute('aria-expanded',op); const b=d.querySelector('.tbar'); if(b) b.style.animationPlayState='paused'; if(!op){ d._tm=setTimeout(kill,3000); toastResume(d); } return; } if(e.target.classList.contains('tact')&&opt.fn) opt.fn(); kill(); };
  /* b87: แสดงพร้อมกันสูงสุด 3 อัน · อันที่ 4 เข้าคิวรอจนมีช่องว่าง (ไม่ตัดอันที่ยังแสดงไม่ครบเวลา) · เรื่องด่วน (แดง) ลัดคิว · ข้อความซ้ำไม่ขึ้นซ้อน */
  const live=()=>[...box.children].filter(x=>!x.classList.contains('out'));
  const same=x=>{ const m=x.querySelector&&x.querySelector('.tmsg'); return m&&m.textContent===d.querySelector('.tmsg').textContent; };
  const Q=(window._toastQ=window._toastQ||[]); if(live().some(same)||Q.some(q=>same(q.d))) return;
  const show=()=>{ box.appendChild(d); d._tm=setTimeout(kill,ms); d.onmouseenter=()=>clearTimeout(d._tm); };
  if(live().length<3) show(); else { const it={d,show}; if(d.classList.contains('bad')){ const i=Q.findIndex(q=>!q.d.classList.contains('bad')); Q.splice(i<0?Q.length:i,0,it); } else Q.push(it); }
}
function tabTodo(tab, recs){
  const mine=recs.filter(r=>r.tab===tab), others=[...new Set(recs.filter(r=>r.tab!==tab).map(r=>r.tab))];
  if(!mine.length) return `<div class="todo done"><b>✅ แท็บ${TABN[tab]}ไม่มีเรื่องค้าง</b>${others.length?`<div class="todonext">ยังมีเรื่องรออยู่ที่ ${others.map(t=>`<button class="lvb golink" data-go="${t}">แท็บ${TABN[t]} (${recs.filter(r=>r.tab===t).length}) →</button>`).join(' ')}</div>`:`<div class="todonext">ทุกแท็บเรียบร้อย <button class="lvb golink" data-gonx="1">▶ ไปเปิดแฟ้มวาระ</button></div>`}</div>`;
  return `<div class="todo"><div class="todoh">📌 ต้องดูในแท็บนี้ ${mine.length} เรื่อง <small>(ตัวเลขบนแท็บมาจากรายการนี้ ทำเสร็จแล้วจะหายเอง)</small></div>${mine.map(r=>`<button class="todoi" ${r.tab==='cab'&&!r.sec?'data-cabrec="1"':`data-go="${r.tab}"`}${r.sec?` data-sec="${r.sec}"`:''}${r.el?` data-el="${r.el}"`:''}><span>${r.i}</span><b>${esc(r.t)}</b><small>${r.tab==='cab'&&!r.sec?'แตะเพื่อปรับ ครม. ตามคำแนะนำ':r.sec?'แตะเพื่อเลื่อนไปที่หัวข้อ':'อยู่ในแท็บนี้'} →</small></button>`).join('')}</div>`;
}
function glossify(root){
  if(glossBusy||!root) return; glossBusy=true;
  try{
    const used=new Set([...document.querySelectorAll('u.term')].map(u=>u.dataset.term));
    const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>{ const p=n.parentElement; if(!p||p.closest('u.term,script,style,textarea,input,.hud,.termpop,.toast,.tabs,.gloss,.confirmbar,.minrep,.todo,.recs,.cchip,.lvb,.pmo,.campsel,.btn')) return NodeFilter.FILTER_REJECT; return TERMRE.test(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP; }});
    const nodes=[]; while(w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach(n=>{ const m=n.nodeValue.match(TERMRE); if(!m) return; let k=m[0]; if(used.has(k)) return; used.add(k);
      const i=m.index, after=n.splitText(i); after.nodeValue=after.nodeValue.slice(k.length);
      const u=document.createElement('u'); u.className='term'; u.dataset.term=k; u.textContent=k; n.parentNode.insertBefore(u,after); });
  }catch(e){} glossBusy=false;
}
function glossHelp(){ const HK=(typeof HISTK!=='undefined')?HISTK:new Set(); return `<h3>📖 ศัพท์การเมือง</h3><p class="sechint">คำที่มีเส้นประใต้ แตะเพื่อดูความหมายได้ทันที</p><div class="gloss">${Object.keys(TERMS).filter(k=>!HK.has(k)).map(k=>`<div><b>${esc(k)}</b><span>${esc(TERMS[k])}</span></div>`).join('')}</div>${HK.size?`<h3>📚 เรื่องจริงเบื้องหลัง</h3><p class="sechint">เหตุการณ์จริงที่วาระเหล่านี้อ้างอิง ค้นตรวจสอบจากแหล่งข่าวและหน่วยงานแล้ว</p><div class="gloss">${[...HK].map(k=>`<div><b>${esc(k)}</b><span>${esc(TERMS[k])}</span></div>`).join('')}</div>`:''}`; }
function tripModal(after){
  const o=document.createElement('div'); o.className='overlay';
  if(!tripSel.sec) tripSel.sec='std';
  const draw=()=>{ let L=TRIPC.filter(C=>C.g.includes(tripSel.g)&&(!C.warOnly||C.warOnly())&&!(typeof tripVisited==='function'&&tripVisited(C.id))); if(!L.length) L=TRIPC.filter(C=>C.g.includes(tripSel.g)&&(!C.warOnly||C.warOnly())); if(!L.some(C=>C.id===tripSel.c)){ tripSel.c=L[0].id; tripSel.deal=0; }
    const C=TRIPC.find(x=>x.id===tripSel.c), Gl=TRIPG[tripSel.g], cond=C.cond?tripSel.cond||0:0, need=!!C.cond&&!cond, pr=tripChance(C,cond), c=tripCost(C), mult=condMult(cond), went=(G.trips||[]).some(x=>x.y===G.year);
    const relTxt=x=>{ const r=Math.round(G.rel[x.id]??50); return r>=70?`แนบแน่น ${r}`:r>=50?`ปกติ ${r}`:r>=40?`เริ่มตึง ${r}`:`ตึงเครียด ${r}`; };
    let step3='', sum='';
    if(C.nb){ const hot=C.hot(), m=hot?1.5:1, D=C.deals[tripSel.deal||0];
      step3=`<div class="dlabel">3. ข้อแลกเปลี่ยนที่จะยื่น · ปัญหาที่ค้าง: ${C.issue}${hot?' <b class="noq">🔥 กำลังเกิดอยู่</b>':''}</div><div class="cabchips">${C.deals.map((d,i)=>`<button class="u-fb100 cchip ${(tripSel.deal||0)===i?'on':''}" data-td="${i}"><span>${d.n}</span><small>ไทยให้ ${fxT(d.give)} · ไทยได้ ${fxT(Object.fromEntries(Object.entries(d.get).map(([k,v])=>[k,Math.round(v*m)])))}</small><small>ความสัมพันธ์ +${d.rel}</small></button>`).join('')}</div>`;
      sum=`<div>ถ้าตกลงได้ ไทยให้: ${fxT(D.give)}</div><div>ถ้าตกลงได้ ไทยได้: ${fxT(Object.fromEntries(Object.entries(D.get).map(([k,v])=>[k,Math.round(v*m)])))} 🌏+1 🏛️+1 · ความสัมพันธ์กับ${C.n} +${D.rel}${hot?' (ปัญหากำลังร้อน ได้ผล ×1.5)':''}</div><div>ถ้าตกลงไม่ได้: 🌟−1${tense(C)?' และความสัมพันธ์ −4':''}</div>${tense(C)?'<div class="noq">⚠️ ความสัมพันธ์ตึงเครียด ต้องใช้งบรักษาความปลอดภัยเพิ่ม 💸6</div>':''}<div class="sechint">โอกาสขึ้นกับความสัมพันธ์กับ${C.n} (${Math.round(G.rel[C.id]??50)}) ภาพลักษณ์ และฝีมือรัฐมนตรีต่างประเทศ</div>`;
    } else {
      const K=C.cond, N=condNow(K), ch=v=>Math.round(tripChance(C,v)*100), opt=(v,t,chips,d)=>`<button class="u-fb100 cchip ${cond===v?'on':''}" data-tcond="${v}"><span>${t}</span><span class="ofx">${chips}</span><small>${d}</small></button>`;
      step3=K?`<div class="dlabel">3. ${C.n}ขอให้ไทยรับเงื่อนไข</div><p class="tripask"><b>${K.t}</b><span class="kx ${N.ok?'good':'bad'}">${N.ok?'✅':'⚠️'} ${N.t}</span></p><div class="cabchips">${opt(true,'🤝 รับเงื่อนไข',`<span class="kx good">🎯 สำเร็จ ${ch(true)}%</span><span class="kx good">📦 ได้ผล ×1.5</span></span><span class="ofx"><small class="ofl">ทำได้</small>🌏+2 <span class="kx good">🤝 ครั้งหน้า +10%</span></span><span class="ofx"><small class="ofl">ผิดคำ</small>${fxT(K.pen)} <span class="kx bad">🤝 ครั้งหน้า −20%</span>`,`ผูกพันถึงปีที่ ${G.year+3}`)}${opt('no','🙅 ไม่รับเงื่อนไข',`<span class="kx bad">🎯 สำเร็จ ${ch('no')}%</span><span class="kx bad">📦 ได้ครึ่งเดียว</span>`,'ไม่มีข้อผูกพันต่อ')}</div>`:'';
      sum=`<div>ถ้าสำเร็จ: ${Object.entries(Gl.fx).map(([k,v])=>STATS[k].i+STATS[k].n+' +'+Math.round(v*mult)).join(' ')} 🌏+1</div><div>ถ้าล้มเหลว: 🌟−1</div><div class="sechint">โอกาสขึ้นกับภาพลักษณ์ (${G.s.img}) ความเชื่อมั่นโลก (${G.s.intl}) ฝีมือรัฐมนตรีต่างประเทศ และจุดยืนต่างประเทศ ถ้าไปประเทศคนละขั้วกับที่ไทยฝักใฝ่ โอกาสจะลดลง</div>`;
    }
    o.innerHTML=`<div class="sheet modal cabsheet"><div class="memo-head"><div><small>การทูตของนายกฯ</small><h2>✈️ เดินทางเยือนต่างประเทศ</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
     <div class="dlabel">1. เป้าหมายที่จะไปคุย</div><div class="cabchips">${Object.entries(TRIPG).map(([k,g])=>`<button class="cchip ${tripSel.g===k?'on':''}" data-tg="${k}"><span>${g.i} ${g.n}</span><small>${g.d}</small></button>`).join('')}</div>
     <div class="dlabel">2. ${tripSel.g==='nb'?'ประเทศเพื่อนบ้าน':'ประเทศที่เก่งด้าน'+Gl.n}</div><div class="cabchips">${L.map(x=>`<button class="cchip ${tripSel.c===x.id?'on':''}" data-tc="${x.id}"><span>${x.i} ${x.n}</span><b>โอกาสสำเร็จ ${Math.round(tripChance(x,false)*100)}%${(G.conn||{})[x.id]?` · 🤝 คอนเนคชั่น ${G.conn[x.id]>0?'+':'−'}${Math.abs(Math.round(G.conn[x.id]*100))}%`:''}</b><small>${x.nb?`ความสัมพันธ์${relTxt(x)}${tense(x)?' · 💸 รปภ. +6':''}${x.hot()?' · 🔥 มีปัญหาค้าง':''}`:[G.align===x.bloc?'✅ ตรงจุดยืนไทย':'',x.cond?'📋 มีเงื่อนไข':''].filter(Boolean).join(' · ')}</small></button>`).join('')}</div>
     ${step3}
     <div class="dlabel">${C.nb?'4':'4'}. งบรักษาความปลอดภัยนายกฯ</div><div class="cabchips">${Object.entries(SECLV).map(([k,v])=>`<button class="cchip ${tripSel.sec===k?'on':''}" data-tsec="${k}"><span>${k==='low'?'🟡':k==='std'?'🟢':'🛡️'} ${v.n}</span><b>💸${v.cash*secM()}</b><small>เสี่ยงถูกลอบทำร้าย ${(tripRisk(C,tripSel.g)*v.m*100).toFixed(1)}%</small></button>`).join('')}</div>
     <div class="cabsum">${coolNote(C)}<div>ค่าใช้จ่าย 🎖️${c.pc} 💸${c.cash+secCash(tripSel.sec)} · โอกาสเจรจา <b>${tripOddsTxt(pr)}</b>${tripRisk(C,tripSel.g)>=.02?` · <b class="noq">⚠️ พื้นที่อันตราย</b>`:''}</div>${sum}
     <button class="u-w100 btn red" id="tok" ${went||need||G.pc<c.pc?'disabled':''}>${went?'✅ ปีนี้เดินทางไปแล้ว':G.pc<c.pc?lockPC(c.pc):need?'เลือกก่อนว่าจะรับเงื่อนไขไหม':`✈️ ออกเดินทางไป${C.n}`}</button></div></div>`;
    o.querySelector('[data-close]').onclick=()=>o.remove();
    o.querySelectorAll('[data-tg]').forEach(b=>b.onclick=()=>{ tripSel.g=b.dataset.tg; draw(); });
    o.querySelectorAll('[data-tc]').forEach(b=>b.onclick=()=>{ tripSel.c=b.dataset.tc; tripSel.cond=null; tripSel.deal=0; draw(); });
    o.querySelectorAll('[data-td]').forEach(b=>b.onclick=()=>{ tripSel.deal=+b.dataset.td; draw(); });
    o.querySelectorAll('[data-tcond]').forEach(b=>b.onclick=()=>{ tripSel.cond=b.dataset.tcond==='true'?true:'no'; draw(); });
    o.querySelectorAll('[data-tsec]').forEach(b=>b.onclick=()=>{ tripSel.sec=b.dataset.tsec; draw(); });
    o.querySelector('#tok').onclick=()=>{ if(went||need) return; if(G.pc<c.pc){ toast('🔒 '+whyPC(c.pc)); return; } o.remove(); cutWith('trip',{c:C.id},()=>tripRun(C,tripSel.g,tripChance(C,cond),(mod,lines)=>{ doTrip(tripSel.g,tripSel.c,cond,tripSel.deal,mod,tripSel.sec,''); tripResultModal(C,lines,after); })); };
  };
  draw(); document.body.appendChild(o);
}
function tripPanel(){
  const T=tripsThisTerm(), went=(G.trips||[]).some(x=>x.y===G.year), pend=(G.tripConds||[]).filter(x=>!x.done);
  const nS=(G.noTripStreak||0)+1;
  return `<h3>✈️ เยือนต่างประเทศ</h3><div class="tripstat ofx"><span class="kx">📅 ปีละ 1 ครั้ง</span>${T.length?`<span class="kx good">✅ สมัยนี้ไปแล้ว ${T.length} ครั้ง</span>`:`<span class="kx kprice">⏳ สมัยนี้ยังไม่ได้ไป</span><span class="kx bad">🌏 ไม่ไปทั้งสมัย −${3*nS}</span>`}</div>
   ${T.length?`<div class="ptable">${T.map(x=>{ const C=TRIPC.find(c=>c.id===x.c); return `<div class="prow ${x.ok?'coal':''}"><div class="ptop"><b>${C.i} ${C.n} · ${TRIPG[x.g].i} ${TRIPG[x.g].n}</b><small>ปีที่ ${x.y} · ${x.ok?'✅ สำเร็จ':'✖ ไม่สำเร็จ'}</small></div></div>`; }).join('')}</div>`:''}
   ${pend.length?`<div class="trippend"><b>📋 เรื่องที่รับปากต่างประเทศไว้</b>${pend.map(x=>{ const C=TRIPC.find(c=>c.id===x.c), N=condNow(C.cond); return `<div>${C.i} ${C.cond.t}<span class="ofx"><span class="kx ${N.ok?'good':'bad'}">${N.ok?'✅':'⚠️'} ${N.t}</span><span class="kx">⏳ ตัดสินปีที่ ${x.due}</span></span></div>`; }).join('')}</div>`:''}
   <button class="u-w100 u-my6 btn red" data-trip="1" ${went?'disabled':''}>${went?'✅ ปีนี้เดินทางไปแล้ว':'✈️ วางแผนเดินทางเยือนต่างประเทศ'}</button>`;
}
function raudPanel(){
  const ok=raudOk();
  return `<p class="u-mt10 sechint"><b>🔍 กลไกตรวจสอบและความโปร่งใสของโครงการที่เกี่ยวกับสถาบัน</b> ทำได้หลังปฏิรูปสถาบันสำเร็จแล้ว เพื่อให้สถาบันทรงพระเกียรติด้วยความโปร่งใส และประชาชนเห็นผลงานชัดขึ้น ${ok?'':`<br>🔒 ต้องผ่านเรื่องงบประมาณที่เกี่ยวกับสถาบันในสภา และปฏิรูปอีกอย่างน้อย 1 เรื่องก่อน (ตอนนี้ทำแล้ว ${(G.rref||[]).length}/3)`}</p>
  ${ok?`<div class="ptable">${RAUD.map(A=>{ const done=(G.raud||[]).includes(A.id), pc=Math.round(A.pc*seatMult()); return `<button class="opt${done?cant('ทำแล้ว ส่งผลถาวร'):G.pc<pc?cant(whyPC(pc)):''}" data-raud="${A.id}"><b>${A.i} ${A.n}${done?' ✅':''}</b><span class="mini">🎖️${pc} · ผ่านสภา ${Math.round(passChance()*100)}% · ${Object.entries(A.fx).map(([k,v])=>STATS[k].i+(v>0?'+':'')+v).join(' ')}</span><small>${A.d}</small></button>`; }).join('')}</div>`:''}`;
}
function sx(t){ const S=SEC(); return t.replace(/\{k\}/g,S.k).replace(/\{kq\}/g,S.kq).replace(/\{me\}/g,S.name); }
function prdcPanel(){ const L=(G.pl||{}).last; const m=MEDIALEAK[G.media]||{};
  let h='';
  if(L && L.y===G.year && !L.done && (L.img||L.pop)) h+=`<div class="al bad">📸 ข่าวหลุดปีนี้: ${esc(L.h)} · ภาพลักษณ์ −${L.img} ความนิยม −${L.pop} เลือกรับมือได้ 1 วิธี</div><div class="ptable">${PRDC.map(A=>`<button class="opt${G.pc<A.pc?cant(whyPC(A.pc)):''}" data-prdc="${A.id}"><b>${A.i} ${A.n}</b><span class="mini">🎖️${A.pc} · ได้คืน ${Math.round(A.back*100)}% · เสรีภาพสื่อ ${A.press>0?'+':''}${A.press}</span><small>${A.d}</small></button>`).join('')}</div>`;
  else if(L && L.y===G.year && L.done) h+=`<div class="al ok">✅ จัดการข่าว "${esc(L.h)}" แล้ว</div>`;
  return h; }
function senPanel(){ if(G.sen.type==='none') return `<h3>🏛️ วุฒิสภา</h3><div class="senbox" data-theme="senate">🏛️ ประเทศไทยเป็นสภาเดี่ยวแล้ว ไม่มีวุฒิสภา กฎหมายผ่านสภาผู้แทนราษฎรแล้วมีผลเลย</div>`; const S=SENT[G.sen.type], sup=Math.round(senS()*100);
  return `<h3>🏛️ วุฒิสภา</h3><div class="senbox" data-theme="senate"><div class="senh"><span>${S.i}</span><div><b>${S.n} ${S.seats} คน</b><small>ที่มา: ${S.o}</small></div></div>
   <div class="kv"><div><small>ความชอบธรรม</small><b>${S.legit}/100</b></div><div><small>เอนเอียงไปทาง</small><b>${S.lean}</b></div><div><small>สนับสนุนรัฐบาลตอนนี้</small><b class="${sup>=55?'okq':sup<40?'noq':''}">${sup}%</b></div></div>
   <p class="sechint">${S.d} · กฎหมายทั่วไป: ส.ว. ยับยั้งได้ (ผ่านชั้นนี้ ${Math.round(senFactor()*100)}%) · ร่างแก้รัฐธรรมนูญ ปฏิรูปสถาบัน และกฎหมายเลือกตั้ง: ต้องได้เสียง ส.ว. (ผ่านชั้นนี้ ${Math.round(senFactor('charter')*100)}%)${G.sen.weak?' · ✅ ลดอำนาจ ส.ว. แล้ว':''}</p></div>
   ${G.sen.reform?`<div class="al ok">✅ ปฏิรูปวุฒิสภาแล้ว: ${SENREF.find(x=>x.id===G.sen.reform).n}${G.sen.reform==='elect'&&G.sen.type!=='elected'?` (เลือกตั้ง ส.ว. ปีที่ ${G.sen.next})`:''}</div>`:`<div class="ptable">${SENREF.filter(A=>!(A.id==='elect'&&G.sen.type==='elected')).map(A=>{ const pc=Math.round(A.pc*seatMult()); return `<button class="opt${G.pc<pc?cant(whyPC(pc)):''}" data-senref="${A.id}"><b>${A.n}</b><span class="mini">🎖️${pc} · โอกาสผ่าน ${Math.round(passChance('charter')*(A.hard||1)*100)}% (ต้องผ่านทั้งสองสภา)</span><small>${A.d}</small></button>`; }).join('')}</div>`}`; }
function custReadHtml(P){ const rd=P.rd, L=[];
  if(!P.n.trim()) return `<div class="cread empty">🧠 พิมพ์สิ่งที่อยากทำ แล้วทีมยุทธศาสตร์จะอ่านว่าเป็นนโยบายเรื่องอะไร</div>`;
  if(rd.clarity==='junk') return `<div class="cread bad"><b>⛔ ทีมยุทธศาสตร์อ่านไม่ออกว่านโยบายนี้คืออะไร</b><ul><li>ประชาชนจะไม่เข้าใจ และใส่เป็นนโยบายหาเสียงไม่ได้</li><li>ลองบอกว่าจะ <b>ทำอะไร ให้ใคร</b> เช่น "อินเทอร์เน็ตฟรีทุกหมู่บ้าน" "ค่าแรง 500 บาท"</li></ul></div>`;
  L.push(rd.detected?`<li class="ok">✅ อ่านได้ว่าเป็นเรื่อง <b>${PCATN[rd.detected]}</b></li>`:'');
  if(rd.clarity==='vague') L.push(`<li class="warn">⚠️ <b>นโยบายกว้างเกินไป</b> ข้อเสีย: คะแนนหาเสียงเหลือครึ่งเดียว · ทำสำเร็จแล้วได้ผลแค่ครึ่งเดียว · ความน่าเชื่อถือ −2 ตั้งแต่ตอนหาเสียง เพราะคนมองว่าขายฝัน</li>`);
  if(rd.mismatch) L.push(`<li class="warn">⚠️ <b>หมวดที่เลือกไม่ตรงกับเนื้อหา</b> ข้อเสีย: คนสับสน คะแนนหาเสียง ×0.6 · ผลจริงออกมาตามเนื้อหา (${PCATN[rd.detected]}) ไม่ใช่ตามหมวดที่เลือก <button class="lvb" data-cfix="${rd.detected}">เปลี่ยนเป็น ${PCATN[rd.detected]}</button></li>`);
  rd.spec.forEach(sp=>L.push(`<li class="hot">⚡ <b>${sp.n}:</b> ${sp.t}</li>`));
  if(rd.same) L.push(`<li class="tip">💡 คล้ายนโยบายที่มีอยู่แล้ว <b>${rd.same.icon} ${rd.same.n}</b> ซึ่งรัฐบาลมีกลไกรองรับอยู่แล้ว <button class="lvb" data-cuse="${rd.same.id}">ใช้ข้อนี้แทน</button></li>`);
  const how = P.nobtn ? `<li class="how">📌 <b>ทำได้จริงผ่าน:</b> ${P.how} · ทำสำเร็จเมื่อไหร่ นับว่าทำตามสัญญาทันทีอัตโนมัติ ไม่ต้องกดอะไรเพิ่ม</li>` : `<li class="how">📌 <b>วิธีทำให้สำเร็จ:</b> หลังเป็นรัฐบาล กด "เสนอร่าง" ที่การ์ดนโยบายนี้ในแท็บนโยบาย ใช้ 🎖️${P.cost.pc} 💸${P.cost.cash} และต้องผ่านสภา</li>`;
  L.push(how, `<li class="how">⏳ ถ้าไม่ทำภายใน 2 ปี ความน่าเชื่อถือลด และฝ่ายค้านเอาไปโจมตี</li>`);
  return `<div class="cread ${rd.clarity==='vague'||rd.mismatch?'warn':'ok'}"><b>🧠 ทีมยุทธศาสตร์อ่านนโยบายของท่าน</b><ul>${L.join('')}</ul></div>`; }
function custModal(after){
  const o=document.createElement('div'); o.className='overlay';
  const draw=()=>{ const P=custBuild(custDraft), rd=P.rd, ok=rd.clarity!=='junk';
   const regTxt=Object.entries(P.camp).filter(([r,v])=>v>0).map(([r,v])=>`<span class="cpill">${RG[r].icon} +${rpD(v)}</span>`).join('');
   const press=[...Object.entries(P.pty||{}).filter(([k,v])=>v.h).map(([k,v])=>`<span class="cpill ${v.h>0?'bad':'good'}">${PT[k]?PT[k].icon:'🏛️'} ${v.h>0?'ไม่พอใจ':'พอใจ'}</span>`),...Object.entries(P.grp||{}).filter(([k,v])=>v).map(([k,v])=>`<span class="cpill ${v>0?'bad':'good'}">${GR[k]?GR[k].icon:''} ${GR[k]?GR[k].name:k} ${v>0?'ไม่พอใจ':'พอใจ'}</span>`)].join('');
   o.innerHTML=`<div class="sheet modal custsheet"><div class="custhead"><div><small>1 เรื่องต่อการเลือกตั้ง · นับรวมใน ${MAXP} ข้อ</small><h2>✍️ นโยบายของฉัน</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
    <div class="poster ${ok?'':'dim'}"><div class="pcat">${PCATN[custDraft.cat]}</div><div class="pname">${P.n.trim()?esc(P.n):'พิมพ์นโยบายของท่าน...'}</div><div class="pmeta"><span>ขนาด${CUSTS[custDraft.sc].n}</span>${custDraft.reg?`<span>เน้น ${RG[custDraft.reg].icon} ${RG[custDraft.reg].n}</span>`:'<span>ทั่วประเทศ</span>'}</div></div>
    <div class="cstep"><span>1</span>อยากทำอะไร</div><input class="inp" id="cname" maxlength="60" placeholder="เช่น อินเทอร์เน็ตฟรีทุกหมู่บ้าน" value="${esc(custDraft.name)}">
    <div id="cread">${custReadHtml(P)}</div>
    <div class="cstep"><span>2</span>หมวด <small>กำหนดว่ามีผลกับค่าไหน</small></div><div class="cpills">${Object.entries(CUSTT).map(([k,T])=>`<button class="cpb ${custDraft.cat===k?'on':''} ${rd.detected===k&&custDraft.cat!==k?'sugg':''}" data-cc="${k}">${PCATN[k]}</button>`).join('')}</div>
    <div class="cstep"><span>3</span>ขนาด</div><div class="cpills">${Object.entries(CUSTS).map(([k,S])=>`<button class="cpb ${custDraft.sc===k?'on':''}" data-cs="${k}">${S.n} <small>×${S.m}</small></button>`).join('')}</div>
    <div class="cstep"><span>4</span>เน้นภูมิภาค ${P.lock?`<small class="noq">🔒 นโยบายนี้มีผลกับ${RG[P.lock].n}เท่านั้น ต้องเลือกให้ตรง</small>`:'<small>ไม่บังคับ ภาคที่เลือกได้คะแนน ×2</small>'}</div><div class="cpills">${[['','🇹🇭 ทั่วประเทศ'],...REGIONS.map(R=>[R.id,RG[R.id].icon+' '+RG[R.id].n])].map(([k,n])=>`<button class="cpb ${custDraft.reg===k?'on':''}${P.lock&&P.lock===k&&custDraft.reg!==k?' sugg':''}" data-cr="${k}">${P.lock===k?'🔒 ':''}${n}</button>`).join('')}</div>
    <div class="cimpact"><div><small>🗳️ คะแนนหาเสียง</small><div>${regTxt||'<span class="cpill bad">แทบไม่ได้</span>'}</div></div>
     <div><small>✅ ถ้าทำสำเร็จ</small><div>${Object.entries(P.fx).filter(([k,v])=>v).map(([k,v])=>`<span class="cpill ${(k==='cor'?v<0:v>0)?'good':'bad'}">${STATS[k].i} ${v>0?'+':''}${v}</span>`).join('')}<span class="tag pccap pcin">🎖️ ${P.cost.pc}</span><span class="kx kxi kprice">💸 ${P.cost.cash}</span></div></div>
     <div><small>♾️ ผลถาวรทุกปีหลังทำสำเร็จ</small><div class="ofx">${legTxt(P.leg)}</div></div>
     ${press?`<div><small>📣 แรงกดดันตั้งแต่วันหาเสียง</small><div>${press}</div></div>`:''}</div>
    <button class="u-w100 u-mt10 btn pmbtn" id="cok" ${ok?'':'disabled'}>${ok?'✅ ใส่ในนโยบายหาเสียง':'พิมพ์นโยบายให้เข้าใจได้ก่อน'}</button></div>`;
   o.querySelector('[data-close]').onclick=()=>o.remove();
   o.querySelectorAll('[data-cc]').forEach(b=>b.onclick=()=>{ custDraft.cat=b.dataset.cc; draw(); });
   o.querySelectorAll('[data-cs]').forEach(b=>b.onclick=()=>{ custDraft.sc=b.dataset.cs; draw(); });
   o.querySelectorAll('[data-cr]').forEach(b=>b.onclick=()=>{ custDraft.reg=b.dataset.cr; draw(); });
   o.querySelectorAll('[data-cfix]').forEach(b=>b.onclick=()=>{ custDraft.cat=b.dataset.cfix; draw(); });
   o.querySelectorAll('[data-cuse]').forEach(b=>b.onclick=()=>{ o.remove(); after(b.dataset.cuse); });
   const inp=o.querySelector('#cname'); let tmo=null; inp.oninput=()=>{ custDraft.name=inp.value; o.querySelector('.pname').textContent=inp.value||'พิมพ์นโยบายของท่าน...'; clearTimeout(tmo); tmo=setTimeout(()=>{ const pos=inp.selectionStart, st=o.querySelector('.sheet').scrollTop; draw(); o.querySelector('.sheet').scrollTop=st; const i2=o.querySelector('#cname'); i2.focus(); i2.setSelectionRange(pos,pos); },600); };
   o.querySelector('#cok').onclick=()=>{ const P=custBuild(custDraft); if(P.rd.clarity==='junk') return; const old=PROMISES.findIndex(x=>x.id===P.id); if(old>=0) PROMISES.splice(old,1); PROMISES.push(P); PRD[P.id]=P; PCAT[P.id]=custDraft.cat; o.remove(); after(P.id); };
  };
  draw(); document.body.appendChild(o);
}
/* b223 · 6.3: ทุนจากล็อกสเปกตามเส้นทางจริง · buildInfra +6 (main ~2235 เดิม) · โครงการจากวาระ fdBuild +8 */
function infraFraudPc(){ return G&&G._fdFraud?8:6; }
/* หน้าวางแผนลงทุนใช้ตัวเลขจริงทุกช่อง เพราะต้องคำนวณเทียบกัน */
function imChip(i,v,k){ return `<span class="kx ${v&&(k?fxGood(k,v):v>0)?'good':v?'bad':''}">${i} ${v>0?'+':v<0?'−':''}${Math.abs(v)}</span>`; }
function infraModelModal(title,cost,yb,regs,done,cancel){
  const o=document.createElement('div'); o.className='overlay invov';
  o.innerHTML=`<div class="sheet modal cabsheet"><div class="memo-head"><div><small>เลือกรูปแบบการลงทุน</small><h2>${esc(title)}</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
   <p class="sechint">ถ้ารัฐลงทุนเองไม่ไหว ให้เอกชนร่วมหรือรับสัมปทานได้ ผลตอบแทนจะแบ่งตามรูปแบบที่เลือก</p><div class="dlabel">เลือกรูปแบบการลงทุนเพื่ออนุมัติ</div>
   <div class="cabchips">${Object.entries(INFRAM).map(([k,M])=>{ const A=applyInfraModel(cost,yb,k); return `<button class="u-fb100 cchip" data-im="${k}"><span>${M.i} ${M.n} · 🎖️${A.c.pc}</span><span class="imfx"><small>ตอนนี้</small>${imChip('💸',-A.c.cash)}${Object.entries(M.fx).map(([s,v])=>imChip(STATS[s].i,v,s)).join('')}${M.rp?regs.map(r=>imChip(RG[r].icon,rpD(M.rp))).join(''):''}</span><span class="imfx"><small>ทุกปีหลังเปิด</small>${imChip('💰',A.y.cash||0)}${Object.entries(A.y).filter(([s])=>s!=='cash'&&A.y[s]).map(([s,v])=>imChip(STATS[s].i,v,s)).join('')}</span><small>${M.d}</small></button>`; }).join('')}</div><div class="dlabel greylbl">🤫 ทางเลือกสีเทา (ไม่บังคับ ไม่ต้องกดก็อนุมัติได้)</div><button class="u-w100 cchip fraudchip" id="ifraud"><span>⬜ 🤫 ฮั้วประมูล ล็อกสเปกให้ผู้รับเหมาพวกพ้อง</span><small>ได้ 🎖️+${infraFraudPc()} ทันที (เงินทอนเข้าพรรค) · 🕳️+4 · โครงการยังใช้งานได้เกือบปกติ (ผลตอบแทน −5%) · เสี่ยงถูกแฉเป็นเรื่องจริยธรรม (ปีละราว 18%) · ตอนพิธีเปิดมีความเสี่ยงต่อความปลอดภัย ${Math.round(openRisk({fraud:true})*100)}% และหลังเปิดใช้อาจเกิดวิกฤตโครงสร้าง ถ้าเรื่องฮั้วถูกแฉภาพลักษณ์จะพังหนัก</small></button></div>`;
  document.body.appendChild(o); o.querySelector('[data-close]').onclick=()=>{ G._fraudNext=false; o.remove(); cancel&&cancel(); }; G._fraudNext=false;
  const fb=o.querySelector('#ifraud'); fb.onclick=()=>{ G._fraudNext=!G._fraudNext; fb.classList.toggle('on',G._fraudNext); fb.querySelector('span').textContent=(G._fraudNext?'☑️':'⬜')+' 🤫 ฮั้วประมูล ล็อกสเปกให้ผู้รับเหมาพวกพ้อง'; };
  let imSel=null; const okb=document.createElement('button'); okb.className='btn red u-w100 u-mt8'; okb.disabled=true; okb.textContent='แตะเลือกรูปแบบการลงทุนก่อน'; o.querySelector('.sheet').appendChild(okb);
  o.querySelectorAll('[data-im]').forEach(b=>b.onclick=()=>{ imSel=b.dataset.im; o.querySelectorAll('[data-im]').forEach(x=>x.classList.toggle('on',x===b)); okb.disabled=false; okb.textContent=`✅ ยืนยันอนุมัติแบบ ${INFRAM[imSel].n}${G._fraudNext?' (ล็อกสเปก)':''}`; });
  okb.onclick=()=>{ if(!imSel) return; o.remove(); done(imSel); };
}
function tripResultModal(C,lines,after){
  const o=document.createElement('div'); o.className='overlay tripov'; const T=(G.trips||[]).slice(-1)[0]||{}; const ok=T.ok;
  o.innerHTML=`<div class="sheet modal tripsheet"><div class="postcard big"><div class="stamp">${C.i}</div><small>Greetings from</small><h2>${C.n} ${G.over?'🕯️':ok?'🎉':'😓'}</h2><p class="pres">${G.over?'ภารกิจจบลงอย่างสูญเสีย':ok?'เจรจาสำเร็จ!':'เจรจาไม่สำเร็จ'}</p><p>${esc(G.flash||'')}</p></div>
   <div class="u-mt8 dlabel">🧳 บันทึกการเดินทาง</div><ul class="tlog">${lines.map(l=>`<li>${esc(l)}</li>`).join('')}</ul>
   <button class="u-w100 u-mt8 btn tripbtn" id="tdone">🛬 กลับถึงไทย ไปทำงานต่อ →</button></div>`;
  document.body.appendChild(o); o.querySelector('#tdone').onclick=()=>cutWith('tripback',{c:C.id},()=>{ o.remove(); G.flash=null; after&&after(); });
}

/* ===== งบประมาณ: แจ้งผลชัดเจน ===== */
function bbModal(pass,pr,after){
  const o=document.createElement('div'); o.className='overlay';
  const ch=allMinis().filter(m=>(G.bud[m.id]||0)!==0).map(m=>`${m.icon||''}${m.n} ${G.bud[m.id]>0?'เพิ่ม':'ลด'}${Math.abs(G.bud[m.id])>1?'มาก':''}`);
  o.innerHTML=`<div class="sheet modal"><div class="memo-head"><div><small>🏛️ สภาลงมติร่าง พ.ร.บ.งบประมาณ ปีที่ ${G.year}</small><h2>${pass?'✅ ผ่านสามวาระรวด':'⏳ ยังผ่านไม่ได้ทันที ต้องเจรจาก่อน'}</h2></div></div>
   <p>โอกาสผ่านตามร่างที่ท่านจัด: <b>${Math.round(pr*100)}%</b> ${pass?'(85% ขึ้นไป ผ่านทันที)':'(ต่ำกว่า 85% ต้องเจรจา)'}</p>
   <p class="sechint">${ch.length?'ร่างนี้: '+ch.join(' · '):'ร่างนี้ใช้งบระดับปกติทุกกระทรวง'}</p>
   <p>${pass?'งบที่จัดไว้มีผลกับการบริหารปีนี้ทันที ตั้งแต่วันนี้':'วาระแรกของปีจะเป็นการเจรจาร่างงบ แต่ละทางเลือกบอกโอกาสผ่าน แล้วรู้ผลทันทีหลังกดยืนยัน ถ้าผ่าน งบมีผลปีนี้ทันที ถ้าไม่ผ่าน ทุกกระทรวงต้องใช้งบระดับปกติไปก่อน'}</p>
   <button class="u-w100 btn red" id="bbok">${pass?'รับทราบ ไปเปิดแฟ้มวาระ →':'ไปเจรจาร่างงบ →'}</button></div>`;
  document.body.appendChild(o); o.querySelector('#bbok').onclick=()=>{ o.remove(); after(); };
}
function gigPanel(){ const L=(G.gigs||[]).filter(x=>!x.done); const D=(G.gigs||[]).filter(x=>x.done&&x.at>=G.year-1);
  if(!L.length&&!D.length) return '';
  return `<h3>🎤 อีเวนต์ระดับโลกที่รับเป็นเจ้าภาพ</h3><p class="sechint">ผู้จัดแจ้งล่วงหน้า 1–2 ปี ระหว่างนี้เพิ่มความพร้อมได้จากงบกระทรวงคมนาคม สนามบิน มอเตอร์เวย์ รถไฟฟ้าในภาคนั้น ครม.สัญจร หรือกดเร่งเตรียมงานตรงนี้ ถึงปีงาน ถ้าความพร้อมไม่ถึง งานอาจถูกยกเลิกและเสียภาพลักษณ์</p>
   ${L.map((x)=>{ const i=G.gigs.indexOf(x), S=gigStatus(x), pct=Math.min(100,Math.round(S.rd/S.need*100)), left=x.at-G.year; return `<div class="gigrow"><div class="ptop"><b>${x.gig.icon} ${x.gig.n}</b><small>${left<=0?'จัดปีนี้':`จัดปีที่ ${x.at} (อีก ${left} ปี)`}</small></div>
    <div class="gbar"><i style="width:${pct}%" class="${pct>=100?'ok':pct>=75?'mid':'low'}"></i></div><div class="gmeta">${S.label} · โอกาสพลาด ${Math.round(S.pf*100)}% ${pct>=100?'✅ พร้อมแล้ว':''}</div>
    ${gprojHtml(x,i)}${x.site||x.venue?`<button class="lvb" data-gigboost="${i}">⚡ เร่งเตรียมความพร้อม 🎖️2 💸2 (${x.site?'+8 ความพร้อม':'โอกาสพลาด −8%'})</button>`:''}</div>`; }).join('')}
   ${D.map(x=>`<div class="al ${/สำเร็จ/.test(x.res||'')?'ok':'bad'}">${x.gig.icon} ${esc(x.res||'')}</div>`).join('')}`; }
function renderVacation(){
  const L=TRIPC.filter(C=>!C.warOnly&&C.id!=='ph_war'), C=TRIPC.find(x=>x.id===vacSel.c)||L[0], D=VDUR[vacSel.dur], vc=vacCost(C.id,vacSel.dur), poor=vc>wallet(), short=G.pc<D.pc||poor;
  $app.innerHTML=hud()+`<div class="sheet fade vacsheet"><div class="vachead vhx"><button class="hbtn dark vback" id="vback" aria-label="กลับทำเนียบ" title="กลับทำเนียบ">✕</button><h1>🏖️ ลาพักร้อน</h1><p>1 ครั้งต่อ 2 สมัย · ใช้เงินส่วนตัว ไม่ใช้งบรัฐ · คอนเนคชั่นที่ได้เป็นของท่านเอง แยกจากงานราชการ</p></div>
   <div class="cstep"><span>1</span>อยากไปไหน</div><div class="vgrid">${L.map(x=>`<button class="vcard ${vacSel.c===x.id?'on':''}" data-vc="${x.id}"><span>${x.i}</span><b>${x.n}</b><small>${LANDMK[x.id]||''}</small>${(G.conn||{})[x.id]?'<em>🤝 มีคอนเนคชั่น</em>':''}</button>`).join('')}</div>
   <div class="cstep"><span>2</span>ไปนานแค่ไหน</div><div class="cpills">${Object.entries(VDUR).map(([k,v])=>`<button class="cpb ${+k===vacSel.dur?'on':''}" data-vd="${k}">${v.n} <small>🎖️${v.pc}</small></button>`).join('')}</div>
   <div class="vsum"><div>🏖️ ${C.i} ${C.n} · ${D.n} · ทำกิจกรรมส่วนตัวได้ ${D.slots} อย่าง</div><div class="${poor?'noq':''}">💸 ค่าใช้จ่ายส่วนตัว ${vc} ล้านบาท (${C.n} วันละ ${Math.round((VRATE[C.id]||.1)*1e6).toLocaleString()} บาท) · 💼 เงินเก็บเหลือ ${wallet()} ล้าน${poor?' · ⚠️ เงินไม่พอ':''} · ไม่แตะเงินคลัง</div><div class="noq">⚠️ ระหว่างไม่อยู่ การเมืองขาดคนดูแล: ทุนการเมือง −${D.pc} · เสถียรภาพ ${D.stab}${D.pop?` · ความนิยม ${D.pop}`:''}${D.mil?` · แรงหนุนกองทัพ ${D.mil}`:''} · ${D.d}</div><div class="noq">🛡️ ความมั่นคง: โอกาสเกิดเหตุระหว่างไม่อยู่ ${Math.round(D.inc*100)}% (ถ้าเกิดจะมีข่าวด่วนแจ้งทันที ให้เลือกกลับก่อนได้)${D.coup?` · ความเสี่ยงรัฐประหารเพิ่ม ${Math.round(D.coup*coupF()*100)} แต้ม`:''}</div><div class="sechint">${coupFTxt()}</div><div class="okq">😌 ความเครียด −${D.relief} (ตอนนี้ ${stressV()})</div></div>
   <button class="u-w100 u-mt10 btn tripbtn" id="vgo" ${short?'disabled':''}>${short?'🔒 '+(poor?'เงินเก็บส่วนตัวไม่พอ เลือกที่ใกล้หรือสั้นลง':whyPC(D.pc)):`✈️ ลาพักร้อนไป${C.n} · ใช้เงินส่วนตัว ${vc} ล้าน`}</button></div>`;
  document.getElementById('vback').onclick=()=>{ renderYear(null); };
  $app.querySelectorAll('[data-vc]').forEach(b=>b.onclick=()=>{ vacSel.c=b.dataset.vc; const y=window.scrollY; renderVacation(); window.scrollTo(0,y); });
  $app.querySelectorAll('[data-vd]').forEach(b=>b.onclick=()=>{ vacSel.dur=+b.dataset.vd; const y=window.scrollY; renderVacation(); window.scrollTo(0,y); });
  document.getElementById('vgo').onclick=()=>{ if(short) return; G.wallet=Math.round(((G.wallet??20)-vc)*100)/100; G.pc-=D.pc; G.s.stab=clamp(G.s.stab+D.stab); if(D.pop) G.s.pop=clamp(G.s.pop+D.pop); if(D.mil) G.s.mil=clamp(G.s.mil+D.mil); if(D.coup) G.coupHeat=(G.coupHeat||0)+D.coup*coupF(); vacRun={inc:[],early:false,rolled:{}}; (G.vacs=G.vacs||[]).push({y:G.year,c:C.id,dur:vacSel.dur}); window.scrollTo(0,0); vacDays(C,D,[]); };
}
function vacPanel(){ const used=vacUsed(), last=(G.vacs||[]).slice(-1)[0];
  return `<div class="vacbox"><b>🏖️ ลาพักร้อน</b> <small>1 ครั้งต่อ 2 สมัย (${vacBlock()===1?'สมัย 1–2':'สมัย 3–4'}) · ใช้เงินส่วนตัว · ได้คอนเนคชั่นส่วนตัวและผลจริงหลังกลับมา แต่ยิ่งไปนาน การเมืองยิ่งขาดคนดูแล</small>
   ${used?`<div class="al ok">✅ ใช้สิทธิ์ช่วงนี้แล้ว${last?` (ไป${TRIPC.find(c=>c.id===last.c).n} ปีที่ ${last.y})`:''}</div>`:`<button class="u-w100 u-mt6 btn tripbtn" data-vac="1">🏖️ วางแผนลาพักร้อน</button>`}</div>`; }
function stressPanel(){ const v=stressV(), L=stressLv();
  return `<h3>😵 ความเครียดของนายกฯ</h3><div class="strbox ${L.k}"><div class="ptop"><b>${L.i} ${L.n} ${v}/100</b><small>${v>=STRESS_MAX?'ทางเลือกในวาระเหลือ 2 ทาง':v>=STRESS_HI?'ตัดสินใจพลาดง่ายขึ้น':'ปกติ'}</small></div>
   <div class="strbar"><i style="width:${v}%"></i><em style="left:65%"></em><em style="left:80%"></em></div>
   <p class="sechint noclamp">เพิ่มขึ้นจากทุกวาระที่ตัดสิน เรื่องฉุกเฉิน ร่างกฎหมายถูกตีตก การเดินทางที่ตึงเครียด ข่าวฉาว และตอนที่ความนิยมหรือเสถียรภาพต่ำ · ลดลงเองปีละ 5${G.secDead?' (หลังเลขาฯ ถูกลอบสังหาร: ไม่ลดเอง กลับเพิ่มปีละ 4)':''}<br>
   <b>70+</b> เดิมพันสำเร็จยากขึ้น 5% · <b>85+</b> ในวาระทั่วไปจะเห็นทางเลือกแค่ 2 ทาง และมีแนวโน้มที่ทางลัดสีเทาจะอยู่ในนั้น</p>
   ${v>=STRESS_HI?`<div class="pmbubble">${SEC().i} ${sx(vacUsed()?(G.year<=4?'"สมัยแรกยังลาพักร้อนไม่ได้ ไปพักสุดสัปดาห์ก่อนนะ{kq}"':'"สิทธิ์ลาพักร้อนช่วงนี้ใช้ไปแล้ว ไปพักสุดสัปดาห์ก่อนนะ{kq}"'):'"{me}แนะนำให้ลาพักร้อนเลย{k} ยิ่งไปนานยิ่งหายเครียด"')}</div>`:''}
   <div class="dlabel">🏡 พักสุดสัปดาห์ในไทย (🎖️2 💸${secM()} ค่ารักษาความปลอดภัย · ความเครียด −${wkBase()})</div><p class="sechint">เลือกจังหวัด แล้วทำกิจกรรม 1 อย่างหรือเข้าทัวร์รู้ลึก · ภาคที่ไปได้ฐานเสียง +5 และปัญหาของภาคนั้นในวาระปีหน้ามีโอกาสคลี่คลายเองครึ่งหนึ่ง</p>
   <button class="wkb wkplan${!restOk()?cant(G.restNext===G.year?'ปีนี้ใช้สิทธิ์พักไปกับงานประเพณีที่ตอบรับไว้แล้ว':'พักสุดสัปดาห์ไปแล้วปีนี้'):G.pc<2?cant(whyPC(2)):''}" data-wk="plan"><b>🚗 วางแผนพักสุดสัปดาห์</b><small>ไปแล้ว ${wkVis().length}/${WKP.length} จังหวัด${vacUsed()?` · ${wkSubTxt()} พักสุดสัปดาห์จึงช่วยได้มากขึ้น`:''}</small></button></div>`; }
function tiltPanel(){ const T=G.tilt||{}; const L=Object.keys(T).filter(b=>T[b]>=1&&BLOCN[b]); if(!L.length) return '';
  return `<div class="u-fs-sm al warn">🤝 ความใกล้ชิดส่วนตัวของนายกฯ: ${L.map(b=>`${BLOCN[b].i} ${BLOCN[b].n} ${Math.round(T[b])} → ${rivalsOf(b).map(o=>BLOCN[o].i+' '+BLOCN[o].n).join(' ')} ไม่พอใจ`).join(' · ')} · ฝ่ายที่ไม่พอใจ: เยือนและดีลยากขึ้น ต้นทุนสูงขึ้น (ลดลงเองปีละ 2)</div>`; }
function tnBar(tn,label){ const lv=tn>=60?'hot':tn>=35?'mid':'cool'; return `<div class="tnwrap"><span>🌡️ ${label||'บรรยากาศในห้องเจรจา'} · <b>${tn>=60?'😓 ตึงมาก':tn>=35?'🙂 พอไปได้':'😌 ผ่อนคลาย'}</b></span><div class="tnbar ${lv}"><i style="width:${tn}%"></i></div></div>`; }
function tnChip(c){ return dirChip('🌡️','ความตึงในห้อง',tnOf(c),8,1); }
function rtourPanel(){ const L=G.rtours||[]; if(!L.length) return ''; return `<p class="sechint">👑 ภารกิจตามเสด็จ: ${L.map(x=>{ const V=ROYV.find(v=>v.id===x.c); return `${V.i} ${V.n} ปีที่ ${x.y} ${x.ok?'✅':'✖'}`; }).join(' · ')}</p>`; }
function nosalRow(){ const low=G.s.cash<NOSAL_CASH, used=G.nosalT===nosalTerm(); const why=used?'งดรับเงินเดือนไปแล้วในสมัยนี้':`ใช้ได้เมื่อเงินคลังต่ำกว่า ${NOSAL_CASH} (ตอนนี้ ${G.s.cash})`;
  return `<div class="nosal"><b>🙏 งดรับเงินเดือน</b> <small>ใช้ได้เมื่อคลังต่ำกว่า ${NOSAL_CASH} · สมัยละครั้ง · ได้ใจประชาชนมาก แต่ช่วยคลังได้นิดเดียว</small><div class="u-mt4 row">${Object.entries(NOSAL).map(([k,A])=>`<button class="u-f1 btn ghost${!low||used?cant(why):''}" data-nosal="${k}">${A.n}<small class="u-db">${fxT(A.fx)}${A.coalH?' · พรรคร่วมไม่พอใจ +'+A.coalH:''}</small></button>`).join('')}</div></div>`; }
function renderWeekend(){
  if(!wkSel.r||!wkLeft(wkSel.r).length) wkSel.r=wkDefRegion();
  const R=wkSel.r, L=WKP.filter(p=>p.r===R), P=WKP.find(p=>p.id===wkSel.p&&p.r===R&&!wkVis().includes(p.id)), lack=G.pc<2, go=!!P&&!lack&&restOk(), weak=wkDefRegion();
  $app.innerHTML=hud()+`<div class="sheet fade wksheet"><div class="vachead vhx"><button class="hbtn dark vback" id="wkback" aria-label="กลับทำเนียบ" title="กลับทำเนียบ">✕</button><h1>🏡 พักสุดสัปดาห์ในไทย</h1><p>เสาร์–อาทิตย์ 2 วัน · ปีละครั้ง · จังหวัดที่ไปแล้วจะไม่กลับไปซ้ำ (ไปแล้ว ${wkVis().length}/${WKP.length})</p></div>
   <div class="cstep"><span>1</span>อยากไปภาคไหน</div><div class="cpills wkregs">${Object.keys(RG).map(r=>{ const n=wkLeft(r).length; return `<button class="cpb ${r===R?'on':''}" data-wkr="${r}" ${n?'':'disabled aria-disabled="true"'}>${RG[r].icon} ${RG[r].n} <small>${n?`เหลือ ${n}`:'ไปครบแล้ว'}</small></button>`; }).join('')}</div>
   ${R&&R===weak?`<p class="sechint secnote">💡 ${secNm()}: ${RG[R].n}ฐานเสียงอ่อนที่สุดตอนนี้ ไปที่นี่ได้ประโยชน์ทางการเมืองด้วย</p>`:''}
   <div class="cstep"><span>2</span>เลือกจังหวัด</div><div class="vgrid wkgrid2">${L.map(p=>{ const gone=wkVis().includes(p.id); return `<button class="vcard ${p.id===wkSel.p&&!gone?'on':''}${gone?' vgone':''}" data-wkp="${p.id}" ${gone?'disabled aria-disabled="true" title="เคยไปแล้ว"':''}><span>${p.i}</span><b>${p.n}</b><small>${gone?'<em class="vgonet">✔️ เคยไปแล้ว</em>':esc(p.d)}</small></button>`; }).join('')}</div>
   <div class="vsum wksum"><div>🧳 ${P?`${P.i} ${P.n} · ${esc(P.d)}`:'ยังไม่ได้เลือกจังหวัด'} · ทำกิจกรรมได้ 1 อย่าง หรือเข้าทัวร์รู้ลึก</div>
    <div>😌 ความเครียด −${wkBase()} ทันที${vacUsed()?` (รวม −3 เพราะ${wkSubTxt()} พักสุดสัปดาห์จึงต้องพักให้ได้จริง)`:''} · กิจกรรมช่วยเพิ่มได้อีก</div>
    <div>${R?`${RG[R].icon} ฐานเสียง${RG[R].n} +5 · ปัญหาของ${RG[R].n}ในวาระปีหน้ามีโอกาสคลี่คลายเองครึ่งหนึ่ง`:''}</div>
    <div class="${lack?'noq':''}">💸 ค่ารักษาความปลอดภัย ${wkCost()} จากเงินคลัง · 🎖️ ทุนการเมือง −2${lack?' · ⚠️ ทุนไม่พอ':''}</div></div>
   <button class="u-w100 u-mt10 btn tripbtn" id="wkgo" ${go?'':'disabled'}>${!restOk()?'🔒 ใช้สิทธิ์พักของปีนี้ไปแล้ว':lack?lockPC(2):!P?'เลือกจังหวัดก่อน':`🚗 ออกเดินทางไป${P.n}`}</button></div>`;
  document.getElementById('wkback').onclick=()=>{ renderYear(null); };
  $app.querySelectorAll('[data-wkr]').forEach(b=>b.onclick=()=>{ wkSel.r=b.dataset.wkr; wkSel.p=null; const y=window.scrollY; renderWeekend(); window.scrollTo(0,y); });
  $app.querySelectorAll('[data-wkp]').forEach(b=>b.onclick=()=>{ if(b.disabled) return; wkSel.p=b.dataset.wkp; const y=window.scrollY; renderWeekend(); window.scrollTo(0,y); const g=document.getElementById('wkgo'); if(g&&g.scrollIntoView) g.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}); });
  document.getElementById('wkgo').onclick=()=>{ if(!go) return; wkDepart(P); wkSel.p=null; window.scrollTo(0,0); wkDay(P); };
}

/* ---- เลขาฯ สรุปกติกาพิเศษ ---- */
function secStatusPanel(){ const L=[], st=stressV();
  if(G.secDead){ return `<div class="secstat dead"><b>🕯️ ไม่มีเลขาฯ ${(G.sec0||{}).name||''} คอยสรุปงานแล้ว</b><ul><li>เลขาฯ ใหม่ ${SEC().i} ${SEC().name} ช่วยแค่เรื่องส่วนตัว ไม่บอกว่าแต่ละแท็บควรทำอะไร</li><li>งบความปลอดภัยทุกการเดินทาง ×2 · เสี่ยงถูกลอบทำร้ายมากขึ้น</li><li>ข่าวส่วนตัวรั่วง่ายขึ้น ×1.5 เสียหาย ×1.3</li><li>ความเครียดไม่ลดเองอีก (ตอนนี้ ${st}) ต้องพักหรือลาพักร้อนเท่านั้น</li></ul></div>`; }
  L.push(`${stressLv().i} ความเครียด ${st}: ${st>=STRESS_MAX?'ทางเลือกในวาระเหลือ 2 ทาง · เดิมพันยากขึ้น 10%':st>=STRESS_HI?`เดิมพันยากขึ้น 5% · ถ้าถึง ${STRESS_MAX} ทางเลือกเหลือ 2 ทาง`:`ยังปกติ · ถ้าถึง ${STRESS_HI} เดิมพันจะยากขึ้น`}${restOk()?' · ปีนี้ยังพักสุดสัปดาห์ได้':''}`);
  Object.keys(BLOCN).forEach(b=>{ const c=blocCool(b); if(c>=3) L.push(`${BLOCN[b].i} ${BLOCN[b].n}ไม่พอใจท่านเป็นการส่วนตัว (${c}): เยือนหรือเจรจายากขึ้น ${Math.round(c/80*100)}% · วาระที่เกี่ยวข้องใช้ 🎖️ เพิ่ม ${Math.round(c/5)}`); });
  const calm=Object.entries(G.calm||{}).filter(([r,y])=>y===G.year); if(calm.length) L.push(`🏡 ปีนี้ปัญหา${calm.map(([r])=>RG[r].n).join(', ')}มีโอกาสคลี่คลายเองครึ่งหนึ่ง เพราะท่านไปพักที่นั่น`);
  if(G.gcrLin&&G.gcrLin.until>=G.year) L.push(`🌍 ผลลากยาวจาก${G.gcrLin.n}: ${fxT(G.gcrLin.fx)} ต่อปี ถึงปีที่ ${G.gcrLin.until}`);
  L.push(`👑 ความใกล้ชิดราชสำนัก ${royV()}: ${royV()>40?`ร่างปฏิรูปสถาบันผ่านง่ายขึ้น +${Math.round(royBonus()*100)}%`:'จัดราชพิธีในเทศกาลเพื่อเพิ่ม ช่วยให้ปฏิรูปและตรวจสอบโครงการหลวงง่ายขึ้น'} · ลดความเสี่ยงรัฐประหารตอนลาพักร้อน`);
  const fr=(G.infra||[]).filter(x=>x.fraud&&!x.done); if(fr.length) L.push(`🤫 โครงการที่ล็อกสเปกไว้ ${fr.length} โครงการ: ตอนพิธีเปิดมีความเสี่ยงต่อความปลอดภัย ${Math.round(openRisk({fraud:true})*100)}% และหลังเปิดใช้อาจเกิดวิกฤตโครงสร้าง (ยิ่งคอร์รัปชันสูงยิ่งเสี่ยง)`);
  if(G.s.cor>=CORX) L.push(`🕳️ คอร์รัปชัน ${G.s.cor} เกิน ${CORX}: ทุกโครงการที่เปิดใหม่มีความเสี่ยงด้านความปลอดภัยของโครงสร้าง`);
  L.push(vacUsed()?'🏖️ ใช้สิทธิ์ลาพักร้อนช่วงนี้แล้ว':`🏖️ ลาพักร้อนได้ (ความเสี่ยงรัฐประหารระหว่างไม่อยู่ ×${coupF().toFixed(2)})`);
  return `<details class="secstat"><summary>${SEC().i} ${secTitle()} สรุปกติกาพิเศษที่มีผลกับท่านตอนนี้ (${L.length})</summary><ul>${L.map(x=>`<li>${x}</li>`).join('')}</ul></details>`; }
/* megaModal: ฉบับแรกถูกแทนที่ด้วยฉบับหลัง (ลบใน b150) */
function megaPanel(){ const ok=megaOk();
  return `<h3>🏗️ เมกะโปรเจกต์ระดับประเทศ</h3><p class="sechint">ทางกู้ความนิยมเมื่อคะแนนต่ำมาก (ต่ำกว่า ${MEGA_POP}) สมัยละครั้ง ฐานเสียงขึ้นทุกภาคทันที แต่แลกกับเงิน หนี้ และกลุ่มผลประโยชน์</p>
   <button class="u-w100 btn ${ok?'red':'ghost'}" data-mega="1" ${ok?'':'disabled'}>${ok?'🏗️ ดูเมกะโปรเจกต์ที่ประกาศได้':megaUsed()?'✅ ประกาศไปแล้วในสมัยนี้':`🔒 ใช้ได้เมื่อความนิยมต่ำกว่า ${MEGA_POP} (ตอนนี้ ${G.s.pop})`}</button>`; }
function colChip(c){ return c.colx?`🔎 โอกาสที่เรื่องฮั้วจะถูกขุดขึ้นมา ${Math.round(c.colx.expo*100)}%`:''; }
function nmModal(id,after){ const M=NEWMIN.find(m=>m.id===id), pc=Math.round(15*seatMult()), full=G.newMin.length>=MAXNEWMIN, has=G.newMin.includes(id), pr=legOdds({t:M.n});
  const o=document.createElement('div'); o.className='overlay';
  o.innerHTML=`<div class="sheet modal cabsheet"><div class="memo-head"><div><small>ตั้งกระทรวงใหม่ · ใช้แล้ว ${G.newMin.length}/${MAXNEWMIN}</small><h2>${M.i} ${M.n}</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
   ${G.secDead?'':`<div class="pmbubble">${SEC().i} ${sx('"กระทรวงนี้จะแก้ปัญหาแบบนี้ได้ถาวร{k} ตั้งแล้วได้ผลทุกปี"')}</div>`}
   <p>${esc(M.why||'')}</p>
   <div class="cabsum"><div>ค่าใช้จ่าย 🎖️${pc} 💸6 · เป็นร่าง พ.ร.บ. ต้องผ่านทั้ง 2 สภา: ${pr.tx} (ถ้าไม่ผ่าน เสียทุนและเสถียรภาพ −2)</div>
   <div>ผลทุกปีหลังตั้ง: ${Object.entries(M.long||{}).map(([k,v])=>STATS[k].i+(v>0?'+':'')+v).join(' ')||'—'}${M.grp?' · '+Object.entries(M.grp).map(([k,v])=>`${GR[k].icon} ${v<0?'พอใจ':'ไม่พอใจ'}`).join(' '):''}</div>
   <div>งบเริ่มต้น "เพิ่ม" ปรับได้ในแท็บงบ</div>
   <button class="btn red" style="width:100%" id="nmok" ${has||full||G.pc<pc?'disabled':''}>${has?'✅ ตั้งแล้ว':full?`🔒 ตั้งครบ ${MAXNEWMIN} กระทรวงแล้ว`:G.pc<pc?lockPC(pc):'🏛️ เสนอร่าง พ.ร.บ. ตั้งกระทรวงนี้'}</button></div></div>`;
  document.body.appendChild(o); o.querySelector('[data-close]').onclick=()=>o.remove();
  o.querySelector('#nmok').onclick=()=>{ o.remove(); createMinistry(id); toast(G.flash||''); G.flash=null; checkCollapse(); if(G.over) return renderEnd(); after&&after(); }; }

/* ---- popup เลขาฯ ถูกสังหาร ---- */
/* b243 · เปลี่ยนตัวเลขาฯ: แจ้งทันทีไม่ว่าอยู่หน้าไหน เล่าเป็นเรื่อง และต้องกดรับทราบ
   สถานะอยู่ใน G.secNews (เซฟติดไปด้วย) · secNewsTick ถูกเรียกทุกครั้งที่หน้าจอเปลี่ยน ถ้าหน้าต่างถูกล้างก่อนรับทราบจะขึ้นใหม่ */
function secNewsSet(k){ G.secNews={k,y:G.year,step:0}; if(typeof document!=='undefined') secNewsTick(); }
function secNewsTick(){ if(typeof document==='undefined'||typeof G==='undefined'||!G||G.over) return; if(!G.secNews&&G._sdEv&&!G.secPopShown) G.secNews={k:'dead',y:G.year,step:0}; if(!G.secNews||document.querySelector('.secnewsov')) return; secNewsShow(); }
function secDeathPopup(){ if(!G.secNews) G.secNews={k:'dead',y:G.year,step:0}; secNewsTick(); }
function secNewsShow(){ const N=G.secNews, old=esc((G.sec0||{}).name||'เลขาฯ'), nw=SEC(), o=document.createElement('div'); G.secPopShown=true; o.className='overlay secnewsov'; o.dataset.keep='1'; document.body.appendChild(o);
  const paint=()=>{ const s0=N.step||0; if(s0===0) o.innerHTML=`<div class="sheet modal secdeadpop" role="alertdialog" aria-labelledby="snh"><small class="snk">${N.k==='dead'?'🚨 สายด่วนถึงนายกฯ · 05:12 น.':'✉️ ซองขาวบนโต๊ะทำงาน'}</small><h2 id="snh">${N.k==='dead'?`🕯️ ${old} จากไปแล้ว`:`🚪 ${old} ลาออกแล้ว`}</h2>
    <div class="snstory">${(N.k==='dead'?['โทรศัพท์ดังตั้งแต่ก่อนฟ้าสาง ปลายสายเป็นหัวหน้าชุดรักษาความปลอดภัย',`"${old}ถูกลอบยิงหน้าบ้านพักเมื่อคืนครับท่าน หมอช่วยไว้ไม่ทัน"`,'ตำรวจเชื่อว่านี่คือสัญญาณที่ตั้งใจส่งถึงท่าน','บนโต๊ะยังมีแฟ้มที่ติดกระดาษโน้ตไว้ให้ท่านอ่านเช้านี้']:[`จดหมายสั้นๆ ลงชื่อ ${old} วางทับแฟ้มวาระของวันนี้`,'"ขอบคุณที่ไว้ใจกันมาตลอด ถึงเวลาที่ต้องไปทำอย่างอื่นแล้ว"','เก้าอี้หน้าห้องทำงานว่างลงเป็นวันแรก']).map(x=>`<p>${x}</p>`).join('')}</div><button type="button" class="u-w100 btn red" data-sn="1">รับทราบ</button></div>`;
   else if(s0===1){ const EV=N.k==='dead'?(G._sdEv||{c:[]}):null; if(EV&&!(EV.c||[]).length) EV.c=[{t:'รับทราบ ให้ตำรวจทำคดีตามกฎหมาย',k:'nation',fx:{},h:'คดีเดินตามขั้นตอนปกติ',r:'ตำรวจรับคดีไว้แล้ว'}];
    o.innerHTML=`<div class="sheet modal secdeadpop" role="alertdialog" aria-labelledby="snh"><small class="snk">🧑‍🎓 เลขาฯ คนใหม่ของท่าน</small><div class="pmhead"><span class="pmav">${nw.i}</span><div><b id="snh">${esc(nw.name)}</b><small>เลขาฯ ฝึกงาน · เพิ่งเริ่มงานวันนี้</small></div></div><div class="pmbubble">${sx('"{me}มาแทน{k} เรื่องงานยังไม่กล้าแนะนำท่าน ช่วยได้แค่เรื่องส่วนตัวก่อนนะ{kq}"')}</div>
    <div class="deltas"><span class="d bad">📋 ไม่มีคำแนะนำงานในแต่ละแท็บ</span><span class="d bad">🤫 ความลับรั่วง่ายขึ้น ×1.5</span>${N.k==='dead'?'<span class="d bad">🛡️ ค่ารักษาความปลอดภัย ×2</span>':''}<span class="d bad">😣 ความเครียดไม่ลดเอง</span></div>
    ${EV?`<div class="dlabel">ท่านจะสั่งการเรื่องคดีอย่างไร</div><div class="ptable">${EV.c.map((c,i)=>`<button type="button" class="opt haspc" data-sdc="${i}"><span class="tag pccap pccor">🎖️ ${c.pc||0}</span><b class="opt-t">${esc(c.t)}</b><span class="advfx">${fxKxs(c.fx)}</span></button>`).join('')}</div>`:''}<button type="button" class="u-w100 u-mt8 btn red" id="snok" ${EV?'disabled':''}>${EV?'เลือก 1 ทางก่อน':'เริ่มทำงานต่อ'}</button></div>`; }
   else o.innerHTML=`<div class="sheet modal secdeadpop" role="alertdialog"><small class="snk">🕯️ คดีของ${old}</small><h2>${esc(N.h||'')}</h2><div class="snstory"><p>${esc(N.r||'')}</p><p>⏳ ปีหน้า: ${N.nx||''}</p></div><button type="button" class="u-w100 btn red" data-sn="end">รับทราบ</button></div>`;
   const q=o.querySelector('[data-sn]'); if(q) q.onclick=()=>{ if(q.dataset.sn==='end') return end(); N.step=1; paint(); o.scrollTop=0; };
   let sel=null; const EV=G._sdEv; o.querySelectorAll('[data-sdc]').forEach(b=>b.onclick=()=>{ sel=+b.dataset.sdc; o.querySelectorAll('[data-sdc]').forEach(x=>x.classList.toggle('sel',x===b)); const k=o.querySelector('#snok'); k.disabled=false; k.textContent=`สั่งการ · ใช้ทุน 🎖️ ${(EV&&EV.c[sel]||{}).pc||0}`; });
   const ok=o.querySelector('#snok'); if(ok) ok.onclick=()=>{ if(N.k!=='dead') return end(); const c=(EV&&EV.c||[])[sel]; if(!c) return end(); G.pc=Math.max(0,G.pc-(c.pc||0)); for(const k in c.fx||{}) if(k in G.s) G.s[k]=clamp(G.s[k]+c.fx[k]); (G.log=G.log||[]).push({year:G.year,ev:'เลขาฯ ถูกลอบสังหาร',ch:c.t,k:c.k,ok:true,harm:[]}); G.sdCase={k:c.k,y:G.year+1}; const nx=SDNEXT[c.k]||SDNEXT.nation; G._sdEv=null; Object.assign(N,{step:2,h:c.h||'',r:c.r||'',nx:nx.pre}); paint(); o.scrollTop=0; }; };
  const end=()=>{ G.secNews=null; G._sdEv=null; o.remove(); try{ if(!G.over&&document.querySelector('#app .tabbody')&&!document.querySelector('.overlay')) renderYear(null); else if(typeof updHud==='function') updHud(); }catch(e){} };
  paint(); }
function gprojHtml(x,i){ if(!x.site) return ''; const S=SITES[x.site]; return `<div class="gproj"><small>🏗️ ลงทุนโครงการใน${RG[S.r].n} (ได้ความพร้อม + ฐานเสียงและการพัฒนาภาคนี้ทุกปีต่อจากนี้)</small>${GPROJ.map(P=>{ const done=(G.gproj||{})[x.site+':'+P.id]; return `<button class="lvb${done?cant('สร้างแล้ว'):G.pc<P.pc?cant(whyPC(P.pc)):''}" data-gp="${i}:${P.id}">${done?'✅':P.i} ${P.n}<small>🎖️${P.pc} 💸${P.cash} · ความพร้อม +${P.rd}</small></button>`; }).join('')}<small>หรือสร้างมอเตอร์เวย์/รถไฟฟ้าใน${RG[S.r].n} (แท็บลงทุน) เมื่อเปิดใช้ ความพร้อมสถานที่ในภาคนั้น +15</small></div>`; }

/* ===================== ชุด 17 ===================== */
/* ---- leaderboard คู่แข่งการพัฒนา ---- */
function lbRows(){ return [{id:'th',n:'ไทย',i:'🇹🇭',v:thaiComp()},...RIVALS.map(r=>({id:r.id,n:r.n,i:r.i,v:Math.round(G.rival[r.id])}))].sort((a,b)=>b.v-a.v); }
function rivalBoard(){ const L=lbRows(), P=G.lbPrev||{}, rk=L.findIndex(x=>x.id==='th')+1;
  return `<div class="lboard"><div class="lbhead"><b>🏁 อันดับการพัฒนาในอาเซียน</b><small>ไทยอันดับ ${rk}/${L.length}${P.rank?` · ปีก่อน ${P.rank}`:''}</small></div>
   ${L.map((x,i)=>{ const pv=P[x.id], d=pv!==undefined?x.v-pv:0; return `<div class="lbrow ${x.id==='th'?'me':''}"><span class="lbn">${i+1}</span><span class="lbc">${x.i} ${x.n}</span><span class="lbbar"><i style="width:${x.v}%"></i></span><b>${x.v}</b><small class="${d>0?'okq':d<0?'noq':''}">${d>0?'▲'+d:d<0?'▼'+(-d):'–'}</small></div>`; }).join('')}
   <p class="sechint">คะแนนไทยมาจากเศรษฐกิจ ความเชื่อมั่นโลก การพัฒนาด้านการศึกษา อุตสาหกรรม ดิจิทัล คอร์รัปชัน และโครงสร้างพื้นฐานที่ลงทุนสะสม</p></div>`; }
function megaModal(after){ const o=document.createElement('div'); o.className='overlay invov'; let fr=false, sel=null;
  const draw=()=>{ o.innerHTML=`<div class="sheet modal cabsheet"><div class="memo-head"><div><small>${G.secDead?'นายกฯ ตัดสินใจเอง':sx(SEC().i+' เลขาฯ เสนอ: "ความนิยมต่ำมาก ลองประกาศโครงการใหญ่ระดับชาติดูไหม{kq}"')}</small><h2>🏗️ เมกะโปรเจกต์ระดับประเทศ</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
   <p class="sechint">ใช้ได้เมื่อความนิยมต่ำกว่า ${MEGA_POP} · สมัยละครั้ง · ฐานเสียงทุกภาค +7 และความนิยม +4 ทันทีที่ประกาศ แต่ใช้เงินและหนี้มาก และกลุ่มผลประโยชน์บางกลุ่มไม่พอใจ · สร้าง 4 ปี แล้วได้ผลตอบแทนทุกปี</p>
   <div class="dlabel greylbl">🤫 ทางเลือกสีเทา (ไม่บังคับ)</div><button class="u-w100 cchip fraudchip ${fr?'on':''}" id="mfraud"><span>${fr?'☑️':'⬜'} 🤫 ฮั้วประมูล ล็อกสเปกให้ผู้รับเหมาพวกพ้อง</span><small>🎖️+8 ทันที · 🕳️+4 · เสี่ยงถูกแฉ · ตอนพิธีเปิดและหลังเปิดใช้มีความเสี่ยงด้านความปลอดภัยของโครงสร้าง</small></button>
   <div class="ptable">${MEGA.map(M=>{ const pc=Math.round(M.pc*seatMult()); return `<button class="opt ${sel===M.id?'sel':''}${G.pc<pc?cant(whyPC(pc)):''}" data-mg2="${M.id}"><b>${M.i} ${M.n}</b><span class="mini">🎖️${pc} · 💸${M.cash} · หนี้ +${M.debt}% · ผลตอบแทนทุกปีหลังเสร็จ ${fxT(M.yb)}</span><small>${M.d} · ⚖️ ${M.side}<br>${Object.entries(M.grp).map(([k,v])=>`${GR[k].icon} ${GR[k].name} ${v>0?'ไม่พอใจ +'+v:'พอใจ'}`).join(' · ')}</small></button>`; }).join('')}</div>
   ${lateNoteY(4)}
   <button class="u-w100 u-mt8 btn red" id="mgok" ${sel?'':'disabled'}>${sel?`✅ ยืนยันประกาศ: ${MEGA.find(x=>x.id===sel).n}${fr?' (ล็อกสเปก)':''}`:'แตะเลือกโครงการก่อน'}</button></div>`;
   o.querySelector('[data-close]').onclick=()=>o.remove(); o.querySelector('#mfraud').onclick=()=>{ fr=!fr; draw(); };
   o.querySelectorAll('[data-mg2]').forEach(b=>b.onclick=()=>{ const need=Math.round(MEGA.find(x=>x.id===b.dataset.mg2).pc*seatMult()); if(G.pc<need){ toast('🔒 '+whyPC(need)); return; } sel=b.dataset.mg2; draw(); });
   o.querySelector('#mgok').onclick=()=>{ if(!sel) return; o.remove(); doMega(sel,fr); after&&after(); }; };
  draw(); document.body.appendChild(o); }
function mediaRelPanel(){ const v=prelV(), m=prelLeakM();
  return `<div class="prelbox"><div class="ptop"><b>🤝 ความใกล้ชิดสื่อมวลชน ${v}/100</b><small>${v>=70?'สื่อไว้ใจรัฐบาล':v>=45?'ปกติ':'สื่อไม่ไว้ใจรัฐบาล'}</small></div>
   <div class="strbar prel"><i style="width:${v}%"></i></div>
   <div class="prelfx"><span>🕶️ ข่าวส่วนตัวรั่ว ×${m}</span><span>🌟 ภาพลักษณ์ ${v>=50?'+':''}${Math.round((v-50)/100*10)/10}/ปี</span><span>📈 กลยุทธ์ตอนนี้ ${(PRELDRIFT[G.media]||0)>=0?'+':''}${PRELDRIFT[G.media]||0}/ปี</span></div>
   <p class="sechint">เพิ่มได้จากกลยุทธ์ "แถลงตรงไปตรงมา" งานพบปะนักข่าว และการตอบคำถามสื่ออย่างใจเย็นในวาระ · ลดลงจากไอโอ การฟ้องสื่อ และการตวาดนักข่าว · ยิ่งสนิท ข่าวส่วนตัวยิ่งรั่วยาก</p></div>`; }
function renderSick(S,next){ sickSel=sickSel.S===S.n?sickSel:{S:S.n,r:'civil',h:'state',rm:'sp',d:'std',p:'std',pay:'self',push:null};
  const nos=G.nosalT===nosalTerm(), R=HRIGHT.find(x=>x.id===sickSel.r), cost=sickCost(), sc=sickScore(), canPay=sickSel.pay==='state'||cost<=wallet();
  const row=(key,D)=>`<div class="ptable">${Object.entries(D).map(([k,X])=>`<button class="opt ${sickSel[key]===k?'sel':''}" data-sk2="${key}:${k}"><b>${X.i} ${X.n}</b><span class="mini">💰 ${X.cost?X.cost+' ล้าน':'ไม่มีค่าใช้จ่ายเพิ่ม'}${X.sc?' · ฟื้นตัวเร็วขึ้น +'+X.sc:''}${X.img?` · 🌟${X.img>0?'+':''}${X.img}`:''}</span></button>`).join('')}</div>`;
  $app.innerHTML=hud()+`<div class="sheet fade sicksheet"><div class="vachead"><h1>🛌 ลาป่วย 3 วัน</h1><p>${esc(S.n)} · ${esc(S.d)}</p><p>💼 เงินเก็บส่วนตัวของนายกฯ ${wallet()} ล้านบาท${nos?' · ⚠️ ตอนนี้ท่านงดรับเงินเดือนอยู่':''}</p></div>
   <div class="cstep"><span>1</span>ใช้สิทธิ์รักษาพยาบาลอะไร</div><div class="ptable">${HRIGHT.map(X=>{ const has=X.have(); return `<button class="opt ${sickSel.r===X.id?'sel':''}${has?'':' propose'}" data-sk2="r:${X.id}"><b>${X.i} ${X.n}</b><span class="mini">${has?'✅ มีสิทธิ์นี้แล้ว':'🆕 สิทธิ์ใหม่ที่เสนอได้ · ประเทศยังไม่มี'}${X.img?` · 🌟+${X.img} ❤️+${X.pop} (ใช้สิทธิ์แบบคนทั่วไป)`:''}</span><small>${X.d}</small></button>`; }).join('')}</div>
   ${!R.have()?`<div class="al warn">🆕 สิทธิ์ "${R.n}" ยังไม่มีในประเทศ การเลือกข้อนี้คือ<b>เสนอผลักดันสิทธิ์ใหม่</b> ไม่ใช่ใช้ได้ทันที รอบนี้ท่านรักษาด้วยสวัสดิการตามตำแหน่ง แล้วเลขาฯ บรรจุร่างให้สิทธิ์นี้เป็นวาระแรกหลังกลับไปทำงาน (ต้องผ่านสภา)<div class="u-mt6 row"><button class="lvb ${sickSel.push===R.id?'on':''}" data-push="${R.id}">${sickSel.push===R.id?'✅ จะผลักดันหลังกลับไปทำงาน':'💡 อยากผลักดันสิทธิ์นี้ให้คนไทยทุกคน'}</button></div></div>`:''}
   <div class="cstep"><span>2</span>โรงพยาบาลและห้องพัก</div><div class="sickcat"><div class="sickcl">🏥 ประเภทโรงพยาบาล</div>${row('h',HHOSP)}<div class="sickcl">🛏️ ห้องพัก</div>${row('rm',HROOM)}</div>
   <div class="cstep"><span>3</span>แพทย์และยา</div><div class="sickcat"><div class="sickcl">👨‍⚕️ รูปแบบแพทย์</div>${row('d',HDOC)}<div class="sickcl">💊 ยาและแผนการรักษา</div>${row('p',HPLAN)}</div>
   <div class="cstep"><span>4</span>ใครจ่าย</div><div class="ptable"><button class="opt ${sickSel.pay==='self'?'sel':''}" data-sk2="pay:self"><b>👛 จ่ายเอง</b><span class="mini">เงินส่วนตัว ${cost} ล้าน${cost>wallet()?' · ⚠️ เงินไม่พอ':''}</span></button>
    ${nos?`<button class="opt ${sickSel.pay==='state'?'sel':''}" data-sk2="pay:state"><b>🤫 แอบเบิกงบแผ่นดินจ่ายส่วนเกิน</b><span class="mini">ไม่เสียเงินตัวเอง · ⚠️ ท่านประกาศงดรับเงินเดือนอยู่ ถ้าข่าวหลุดจะถูกถล่มหนัก (โอกาสหลุดปีละ ~35%)</span></button>`:''}</div>
   <div class="cabsum"><div>💰 ค่าใช้จ่ายส่วนตัว ${sickSel.pay==='state'?0:cost} ล้าน · 🩹 คะแนนการฟื้นตัว ${sc} → ความเครียด −${Math.round(10+sc/5)}</div>
   <button class="u-w100 btn red" id="skgo" ${canPay?'':'disabled'}>${canPay?'🏥 เข้ารับการรักษา':'🔒 เงินเก็บไม่พอ เลือกตัวเลือกที่ถูกลง'}</button></div></div>`;
  window.scrollTo(0,0);
  $app.querySelectorAll('[data-sk2]').forEach(b=>b.onclick=()=>{ const [k,v]=b.dataset.sk2.split(':'); sickSel[k]=v; if(k==='r'){ const X=HRIGHT.find(x=>x.id===v); sickSel.push=X&&!X.have()?v:null; } /* เลือกสิทธิ์ที่ยังไม่มี = เสนอผลักดัน */ const y=window.scrollY; renderSick(S,next); window.scrollTo(0,y); });
  $app.querySelectorAll('[data-push]').forEach(b=>b.onclick=()=>{ sickSel.push=sickSel.push?null:b.dataset.push; const y=window.scrollY; renderSick(S,next); window.scrollTo(0,y); });
  $app.querySelector('#skgo').onclick=()=>sickTreat(S,next); }
function sickModal(next){ if(hudElecPhase()) return next(); /* b241: ช่วงเลือกตั้งทุกครั้งลาป่วยไม่ได้ (วาระสาธารณสุขระหว่างลาจะไปโผล่ในวันเลือกตั้ง) · ยังไม่ใช้สิทธิ์ ไปแจ้งตอนเริ่มแฟ้มวาระปกติแทน */ const S=pick(SICKS); G.sickDone=G.year; const o=document.createElement('div'); o.className='overlay';
  o.innerHTML=`<div class="sheet modal pmemo"><div class="pmhead"><span class="pmav">${SEC().i}</span><div><b>${secTitle()}</b><small>เรื่องด่วนส่วนตัว</small></div></div>
   <div class="pmface">🤒</div><div class="pmbubble">${sx('"ท่าน{kq} หมอแจ้งว่าท่านเป็น'+S.n+' '+S.d+' {me}ต้องขอให้ท่านตัดสินใจก่อนเปิดแฟ้มวาระปีนี้{k}"')}</div>
   <div class="pmopts"><button class="pmo" data-sk="leave"><span class="pmn">ก</span>ลาป่วย 3 วัน เข้ารับการรักษา<small>เข้าระบบลาป่วย: เลือกสิทธิ์ โรงพยาบาล ห้อง หมอ และแผนการรักษา · 🎖️−4 · 🏛️−1 · ระหว่างลา รมว.สาธารณสุขรับวาระแทน 1 เรื่อง · เลขาฯ มีรายงานสรุปปีนี้ให้อ่าน · กลับมาแล้วรัฐบาลจะโฟกัสสาธารณสุข</small></button>
   <button class="pmo" data-sk="force"><span class="pmn">ข</span>ฝืนทำงานต่อ ประชุมจากเตียงโรงพยาบาล<small>❤️+1 คนชมว่าทุ่มเท · 😵 ความเครียด +8 · ⚠️ ทุกวาระทั่วไปที่เหลือของปีนี้จะเห็นทางเลือกแค่ 2 ทาง และตั้งสติไม่ช่วย</small></button></div></div>`;
  document.body.appendChild(o);
  o.querySelector('[data-sk=leave]').onclick=()=>{ o.remove(); G.log.push({year:G.year,ev:'นายกฯ ล้มป่วย',ch:'ลาป่วย 3 วัน',k:'tech',ok:true,harm:[]}); renderSick(S,next); };
  o.querySelector('[data-sk=force]').onclick=()=>{ G.sickForce=G.year; stressAdd(8); G.s.pop=clamp(G.s.pop+1); G.log.push({year:G.year,ev:'นายกฯ ล้มป่วย',ch:'ฝืนทำงาน',k:'nation',ok:true,harm:[]});
    o.querySelector('.sheet').innerHTML=`<div class="pmhead"><span class="pmav">${SEC().i}</span><div><b>${secTitle()}</b><small>${sx('รับทราบ{k}')}</small></div></div><div class="pmface">💪</div><ul class="tlog"><li>ฝืนทำงานต่อ คนชมว่าทุ่มเท ❤️+1</li><li>ความเครียด +8</li><li>ทุกวาระทั่วไปที่เหลือของปีนี้จะเห็นทางเลือกแค่ 2 ทาง</li></ul><button class="u-w100 btn red" id="skok">เปิดแฟ้มวาระต่อ →</button>`;
    o.querySelector('#skok').onclick=()=>{ o.remove(); next(); }; }; }
function relPanel(){ const y=G.year, used=k=>(G.relActY||{})[k]===y, mg=Math.round(G.milGov??40), mr=Math.round(G.milRoy??50), rv=royV(), pv=prelV(), PF=powFx();
  const card=(i,n,v,lv,fx,acts)=>`<div class="relcard"><div class="ptop"><b>${i} ${n}</b><small>${lv}</small></div><div class="strbar rel"><i style="width:${v}%"></i></div><b class="relv">${v}/100</b><div class="relfx">${fx}</div><div class="relacts">${acts}</div></div>`;
  return `<h3>🤝 ความสัมพันธ์ของนายกฯ กับฝ่ายสำคัญ</h3><p class="sechint">แถวชิปคือผลที่เกิดกับรัฐบาลตอนนี้จริง กดนโยบายเพื่อเพิ่มความสัมพันธ์ได้ฝ่ายละครั้งต่อปี</p>
   ${card('📰','สื่อมวลชน',pv,pv>=70?'สื่อไว้ใจ':pv>=45?'ปกติ':'ห่างเหิน',powRow({now:[powChip(`🕶️ ข่าวส่วนตัวรั่ว ×${prelLeakM()}`,prelLeakM()<=1),...(!Math.round((pv-50)/100*10)?[]:[powChip(`🌟 ภาพลักษณ์ ${pv>50?'+':'−'}${Math.abs(Math.round((pv-50)/100*10)/10)} ทุกปี`,pv>50)])],next:'เกิน 50 ภาพลักษณ์เพิ่มเองทุกปี',how:''}),
     `<button class="lvb${used('press')?cant('ทำไปแล้วปีนี้'):G.pc<2?cant(whyPC(2)):''}" data-rel="press">☕ พบปะนักข่าว 🎖️2 · +6</button><button class="lvb" data-go="pol" data-sec="🎙️">🎙️ เปลี่ยนกลยุทธ์สื่อสาร →</button>`)}
   ${card('🪖','กองทัพ',mg,mg>=60?'ใกล้ชิดรัฐบาล':mg>=40?'ปกติ':'ระแวงรัฐบาล',powRow(PF.army),
     `<button class="lvb${used('army')?cant('ทำไปแล้วปีนี้'):G.pc<2?cant(whyPC(2)):''}" data-rel="army">🎖️ ร่วมงานวันกองทัพ เยี่ยมค่ายชายแดน 🎖️2 · +5</button><button class="lvb" data-go="gov" data-sec="🪖🏛️">🪖 นโยบายกองทัพ →</button>`)}
   ${card('👑','ราชสำนัก',rv,rv>=60?'ใกล้ชิดมาก':rv>=40?'ปกติ':'ห่างเหิน',powRow(PF.royal),
     `<button class="lvb${used('royal')?cant('ทำไปแล้วปีนี้'):G.pc<2?cant(whyPC(2)):''}" data-rel="royal">🙏 เข้าเฝ้าฯ ถวายรายงานโครงการ 🎖️2 · +4</button><button class="lvb" data-go="pol" data-sec="🎉 เทศกาลประจำชาติ">🛶 จัดราชพิธีในเทศกาล →</button>`)}
   ${PF.senate?card('🏛️','วุฒิสภา',PF.senate.v,PF.senate.v>=55?'สนับสนุนรัฐบาล':PF.senate.v>=40?'ก้ำกึ่ง':'ค้านรัฐบาล',powRow(PF.senate),`<button class="lvb" data-go="gov" data-sec="🏛️ วุฒิสภา">🏛️ ดูและปฏิรูปวุฒิสภา →</button>`):''}`; }
function powRow(P){ return `<div class="powfx">${P.now.join('')}</div>${P.next?`<small>⏭️ ${P.next}</small>`:''}${P.how?`<small>↩️ ${P.how}</small>`:''}`; }
function bigReformPanel(){ const P=G.prestige, pc=Math.round(20*seatMult()), pr=Math.min(.95,passChance('charter')+prestigeB());
  const ideo=G.ideo&&IDEO[G.ideo]?IDEO[G.ideo]:null, con=G.ideo==='con';
  const pend=n=>(G.turnEvents||[]).some((e,j)=>e.refOf&&!e._done&&j>=evIndex&&refMeta(e.refOf.t,e.refOf.id)&&(n==='royal'?e.refOf.t==='roy':n==='senate'?e.refOf.t==='sen':e.refOf.t==='big'&&e.refOf.id===n));
  const row=(i,n,done,ben,act,key)=>`<div class="refcard ${done?'done':''}"><div class="ptop"><b>${i} ${n}</b><small>${done?'✅ สำเร็จแล้ว':key&&pend(key)?'📥 อยู่ในแฟ้มวาระปีนี้':'ยังไม่ได้ทำ'}</small></div><div class="refben">ถ้าสำเร็จ: ${ben}</div>${done?'':key&&pend(key)?'<div class="mst">📥 แทรกเป็นวาระสภาในแฟ้มปีนี้แล้ว รอลงมติ (ใช้ทุนตอนลงมติ)</div>':act}</div>`;
  return `<h3>🏛️ ปฏิรูปใหญ่ 4 เรื่อง</h3>${P?`<div class="al ok">🏆 บารมีจากการเป็นเจ้าภาพ${esc(P.n)}สำเร็จในสมัยที่ 2: ทุกภาคส่วนเกรงใจ การปฏิรูปใหญ่ทุกเรื่องผ่านง่ายขึ้น +20%</div>`:`<p class="sechint">💡 ถ้าเสนอตัวเป็นเจ้าภาพมหกรรมหรือการประชุมระดับโลกแล้วทำสำเร็จในสมัยที่ 2 (ปีที่ 5–8) จะได้ความนิยมถล่มทลาย และการปฏิรูปใหญ่ทุกเรื่องผ่านง่ายขึ้น +20%</p>`}
   ${row('🪖','ปฏิรูปกองทัพ',G.milReform,'ไม่มีรัฐประหารและไม่มีสงครามกับเพื่อนบ้านอีกต่อไป',`<button class="lvb${(G.milGov??40)<60&&!P?cant('กองทัพต้องใกล้ชิดรัฐบาล 60 ขึ้นไป หรือมีบารมีจากเจ้าภาพ'):''}" data-bigref="mil">📥 เสนอร่างปฏิรูปกองทัพเข้าสภา · 🎖️${pc} ตอนลงมติ · โอกาสผ่าน ${Math.round(pr*100)}%</button>`,'mil')}
   ${row('🏛️','ยกเลิกวุฒิสภา',G.sen&&G.sen.type==='none','กฎหมายทุกฉบับผ่านง่ายขึ้น (ไม่ต้องผ่านวุฒิสภา และสภาผ่านง่ายขึ้นอีก +5%) · คลังประหยัด +5 ทันทีและ +1.5 ทุกปี',(()=>{ const A=SENREF.find(x=>x.id==='abolish'), apc=Math.round(A.pc*seatMult()), why=G.sen&&G.sen.reform?'ปฏิรูปวุฒิสภาไปแล้ว':''; return `<button class="lvb${why?cant(why):''}" data-senref="abolish">📥 เสนอร่างยกเลิกวุฒิสภาเข้าสภา · 🎖️${apc} ตอนลงมติ · โอกาสผ่าน ${Math.round(Math.min(.95,passChance('charter')*(A.hard||1))*100)}%</button>`; })(),'senate')}
   ${row('👑','ปฏิรูปสถาบันพระมหากษัตริย์',royReformed(),`✨ สถาบันศักดิ์สิทธิ์และทรงพระเกียรติสูงสุด${con?' · สำหรับอุดมการณ์อนุรักษนิยม นี่คือการปฏิรูปเพื่อถวายพระเกียรติสูงสุด':''} (ต้องสำเร็จ 2 เรื่องขึ้นไป)`,(()=>{ const X=RREF.find(x=>!(G.rref||[]).includes(x.id)); return X?`<button class="lvb" data-rref="${X.id}">📥 เสนอร่าง "${esc(X.n.split(' ').slice(0,4).join(' '))}…" เข้าสภา · 🎖️${Math.round(X.pc*seatMult())} ตอนลงมติ</button><small class="sechint">ต้องสำเร็จ 2 เรื่องจาก ${RREF.length} เรื่อง · เลือกเรื่องอื่นได้ในหัวข้อกองทัพกับรัฐบาล และการปฏิรูปสถาบัน</small>`:''; })(),'royal')}
   ${row('📜','แก้รัฐธรรมนูญทั้งฉบับ',charterOk(),'ทุกค่าของประเทศดีขึ้นเองทุกปีต่อจากนี้ (เข้าใกล้เป้าหมายปีละ 3% หรือ ×1.03 · คอร์รัปชันลดลงปีละ 3%)',`<button class="lvb" data-bigref="charter">📥 เสนอร่างรัฐธรรมนูญฉบับใหม่เข้าสภา · 🎖️${pc} ตอนลงมติ · โอกาสผ่าน ${Math.round(pr*100)}%</button>`,'charter')}`; }

/* ---- ตอนจบ: สิ่งที่ผู้คนจะจำ ---- */
function memoriesHtml(){ const M=[], s=G.s, nm=G.name||'ท่านนายกฯ';
  if(G.nosalT) M.push(['👵','แม่ค้าตลาดสด','จำได้ว่ามีนายกฯ คนหนึ่งยอมไม่รับเงินเดือน ตอนที่บ้านเมืองลำบาก']);
  if(G.prestige) M.push(['🏟️','เด็กชายที่ได้ไปดูงาน',`วันที่ไทยเป็นเจ้าภาพ${G.prestige.n} ผมยืนร้องไห้อยู่บนอัฒจันทร์ ภูมิใจที่เกิดเป็นคนไทย`]);
  else { const w=Object.keys(G.mDone||{}).find(k=>G.mDone[k]==='win'); if(w) M.push(['🎉','ชาวบ้านทั่วประเทศ',`ยังเล่าให้ลูกหลานฟังถึงวันที่${MD[w].title}สำเร็จ`]); }
  if((G.hdN||0)>=3) M.push(['👩‍🏫','ครูโรงเรียนชนบท','เด็กที่เคยหลุดจากระบบได้กลับมาเรียน บางคนวันนี้เป็นหมอแล้ว']);
  if((G.hRights||[]).length) M.push(['🏥','ผู้ป่วยคนหนึ่ง','สิทธิรักษาพยาบาลใหม่ที่นายกฯ ผลักดันตอนป่วย ช่วยชีวิตแม่ฉันไว้']);
  if(s.cor<=30) M.push(['🧑‍💻','คนรุ่นใหม่','รัฐบาลนี้ทำให้เราเชื่อว่าการเมืองไทยสะอาดได้']);
  if(G.milReform) M.push(['🕊️','ทหารเกณฑ์รุ่นสุดท้าย','หลังปฏิรูปกองทัพ ไม่มีรถถังออกมาบนถนนอีกเลย']);
  if(G.gcr) M.push(['🌍','คนทั้งประเทศ',`ช่วงวิกฤตโลกครั้งนั้น เรารอดมาด้วยกัน`]);
  if((G.rtours||[]).some(x=>x.ok)) M.push(['👑','ชาวไทยในต่างแดน','ภาพนายกฯ ตามเสด็จอย่างนอบน้อม ทำให้เราอบอุ่นใจ']);
  if((G.slogans||[]).length) M.push(['🧒','เด็กหญิงคนหนึ่ง',`หนูยังท่องได้ ‘${G.slogans[0].text}’`]);
  if((G.quizLog||[]).length) M.push(['🌏','ไกด์ทัวร์ต่างประเทศ','นายกฯ คนนี้ถามเรื่องประเทศเราเยอะมาก เหมือนนักเรียนที่อยากรู้จริงๆ']);
  if(s.pop>=65) M.push(['🙏','คุณยายในอีสาน','ขอให้ท่านสุขภาพแข็งแรง ยายจะจำท่านไปตลอด']);
  if(!M.length) M.push(['🌾','ชาวนาคนหนึ่ง','อาจไม่ได้ดีทุกเรื่อง แต่ก็รู้ว่าท่านพยายาม']);
  const pick5=M.slice(0,5);
  return `<div class="memories"><h3>💌 สิ่งที่ผู้คนจะจำ</h3>${pick5.map(([i,w,t])=>`<div class="mem"><span>${i}</span><div><small>${w}</small><p>"${esc(t)}"</p></div></div>`).join('')}
   <p class="memend">${esc(nm)} เดินออกจากทำเนียบเป็นครั้งสุดท้ายในเย็นวันหนึ่ง ไม่มีใครรู้ว่าประวัติศาสตร์จะจารึกไว้อย่างไร แต่ในใจของใครบางคน ช่วง ${G.year} ปีนี้คือช่วงเวลาที่พวกเขาจะเล่าให้ลูกหลานฟัง</p></div>`; }
function crimePanel(){ const c=crimeV(), t=Math.round(crimeTarget()), P=crimeParts(), lv=G.prisonLv||0, can=(G.prisonY||0)!==G.year&&lv<3;
  return `<h3>🚔 อาชญากรรมและราชทัณฑ์</h3><div class="relcard"><div class="ptop"><b>ระดับอาชญากรรม</b><small>${c>=65?'🚨 สูง':c<=25?'✅ ต่ำ':'ปานกลาง'}</small></div><div class="strbar crime"><i style="width:${c}%"></i></div><b class="relv">${c}/100 · ปีหน้ามุ่งไปที่ ${t}</b>
   <div class="relfx">${P.map(x=>`<span class="${x[1]<0?'okq':'noq'}">${x[0]} ${x[1]>0?'+':''}${x[1]}</span>`).join(' · ')}</div>
   <div class="relfx">💡 ลดได้ด้วยการพัฒนามนุษย์ (ผลช้าแต่ยั่งยืน) หรือกฎหมายเข้มงวด (เร็วแต่คนรุ่นใหม่และองค์กรอิสระไม่พอใจ)</div>
   <div class="relacts"><button class="lvb${!can?cant(lv>=3?'เต็มระดับแล้ว':'ทำไปแล้วปีนี้'):G.pc<4?cant(whyPC(4)):''}" data-prison="1">🏢 ลงทุนราชทัณฑ์ ระดับ ${lv}/3 · 🎖️4 💸4 · อาชญากรรม −4 ถาวร</button></div></div>`; }
function envPanel(){ const e=envV();
  return `<h3>🌿 สิ่งแวดล้อม</h3><div class="relcard"><div class="ptop"><b>ความเสียหายสิ่งแวดล้อม</b><small>${e>=60?'🚨 วิกฤต':e>=45?'⚠️ เริ่มน่าห่วง':'✅ ปกติ'}</small></div><div class="strbar crime"><i style="width:${e}%"></i></div><b class="relv">${e}/100</b>
   <div class="relfx">ท่าเรือน้ำลึกและนิคมอุตสาหกรรม ${G.pDone.seaport?'<span class="noq">+5/ปี</span>':G.projects.some(p=>p.id==='seaport')?'<span class="noq">+2.5/ปี</span>':'—'} · เมกะโปรเจกต์และนโยบายที่ขัดใจกลุ่มสิ่งแวดล้อมเพิ่มความเสียหาย · เศรษฐกิจโตเกิน 60 +0.8/ปี · ธรรมชาติฟื้นตัวเอง −0.5/ปี</div>
   <div class="relfx">💡 ยิ่งเกิน 45 วาระมลพิษจะเข้ามาบ่อยขึ้น และเกิน 60 ความนิยมและภาพลักษณ์จะลดทุกปี</div></div>`; }
function balPanel(){ const B=grpSpread(); const st=B.sp>=45?'🚨 เอียงข้าง':B.sp<=25?'✅ กลมกล่อม':'พอรับได้';
  return `<h3>⚖️ ดุลความพอใจของกลุ่มผลประโยชน์</h3><div class="relcard"><div class="ptop"><b>ความพอใจแต่ละกลุ่ม</b><small>${st} · ห่างกัน ${B.sp}</small></div>
   ${GROUPS.map(g=>{ const sat=100-(G.grp[g.id]||0); return `<div class="balrow"><span>${g.icon} ${g.name}</span><div class="strbar rel"><i style="width:${sat}%"></i></div><b>${sat}</b></div>`; }).join('')}
   <div class="relfx">💡 ถ้าห่างกันเกิน 45 รัฐบาลจะถูกมองว่าเอียงข้าง ความมั่นคงลดทุกปี ถ้าทุกกลุ่มพอใจใกล้เคียงกัน (ห่างไม่เกิน 25) จะได้โบนัสทุกปี · ตัวเลือกที่มีป้าย ⚖️ ช่วยถ่วงดุล</div></div>`; }
function renderBday(){ if(BD.step==='party'&&!BD.queue[BD.qi]) BD.step='fort'; const S=SEC(), st=BD.step, me=esc(G.name||'ท่านนายกฯ');
  const head=`<div class="vachead bdhead"><h1>🎂 วันเกิดนายกฯ</h1><p>ครั้งเดียว · ${S.i} เลขาฯ ${esc(S.name)}ดูแลงานให้</p></div>`;
  let body='';
  if(st==='style') body=`<div class="secsay">${S.i} "${sx('สุขสันต์วันเกิดล่วงหน้า{k} ท่านนายกฯ ปีนี้จะจัดงานแบบไหนดี{kq} รูปแบบงานมีผลต่อว่าแขกอยากมาแค่ไหน')}"</div>
   <div class="cstep"><span>1</span>เลือกรูปแบบงาน</div><div class="ptable">${Object.entries(BDSTYLE).map(([k,X])=>`<button class="opt ${BD.style===k?'sel':''}" data-bds="${k}"><b>${X.i} ${X.n}</b><span class="mini">${X.d}${` · 💼 เงินส่วนตัว ${X.cost} ล้าน`}${X.acc?` · แขกตอบรับ +${Math.round(X.acc*100)}%`:''}</span></button>`).join('')}</div>
   <p class="sechint">💼 เงินเก็บส่วนตัวของท่าน ${wallet()} ล้านบาท</p>
   ${BD.style&&BDSTYLE[BD.style].cost>wallet()?`<div class="al warn">💼 เงินเก็บไม่พอค่างาน ${BDSTYLE[BD.style].cost} ล้าน<div class="u-mt6 row"><button class="lvb ${BD.state?'on':''}" data-bdstate="1">${BD.state?'✅ ':''}🤫 แอบเบิกงบแผ่นดินจ่ายแทน (นับเป็นคอร์รัปชัน ถ้าข่าวรั่วเสียภาพลักษณ์หนัก)</button></div></div>`:''}
   <button class="btn red" id="bdnext" style="width:100%" ${BD.style&&(BDSTYLE[BD.style].cost<=wallet()||BD.state)?'':'disabled'}>${!BD.style?'เลือกรูปแบบงานก่อน':BDSTYLE[BD.style].cost<=wallet()||BD.state?'ถัดไป: เลือกแขก →':'🔒 เงินเก็บส่วนตัวไม่พอ'}</button>`;
  else if(st==='invite') body=`${BD.styleNote?`<div class="al warn">${BD.styleNote}</div>`:''}<div class="secsay">${S.i} "${sx('เชิญได้ไม่เกิน 3 กลุ่มนะ{k} กลุ่มที่ไม่ค่อยพอใจเราอาจปฏิเสธ ส่วนมุ้งในพรรคจะได้การ์ดทุกมุ้งอยู่แล้ว')}"</div>
   <div class="cstep"><span>2</span>เลือกกลุ่มที่จะเชิญ (${BD.inv.length}/3)</div><div class="ptable">${GROUPS.map(g=>{ const sat=grpSat(g.id), on=BD.inv.includes(g.id); return `<button class="opt ${on?'sel':''}" data-bdi="${g.id}"><b>${g.icon} ${g.name}</b><span class="mini">ความพอใจ ${sat} · ${sat>=60?'น่าจะมา':sat>=40?'ลุ้นๆ':'⚠️ เสี่ยงปฏิเสธ'} · ถ้ามาจะขอดีล: ${BDDEAL[g.id].t}</span></button>`; }).join('')}</div>
   <button class="u-w100 btn red" id="bdnext" ${BD.inv.length?'':'disabled'}>${BD.inv.length?'💌 ส่งการ์ดเชิญ':'เลือกแขกก่อน'}</button>`;
  else if(st==='rsvp'){ const L=BD.rsvp; body=`<div class="secsay">${S.i} "${sx('รายงานการตอบรับ{k}')}"</div>
   ${L.map(x=>`<div class="bdrow ${x.ok?'ok':'bad'}"><b>${x.i} ${x.n}</b> ${x.ok?'✅ ตอบรับ':'❌ ปฏิเสธ'}${x.ok?'':`<small>🕵️ เลขาฯ สืบมาว่า: ${esc(x.why)}<br>💡 ปีหน้าถ้าเลือกตัวเลือกที่${x.fac?'ถูกใจมุ้งนี้':'ทำให้กลุ่มนี้พอใจ'} จะง้อสำเร็จ ได้ความพอใจเพิ่มพิเศษ</small>`}</div>`).join('')}
   <div class="al">${S.i} ${sx('แขกระดับสูงบางท่านอาจมาเองโดยไม่ได้เชิญ ถ้าเขาชอบเรา ต้องรอดูในงาน{k}')}</div>
   <button class="u-w100 btn red" id="bdnext">🎉 เริ่มงานวันเกิด</button>`; }
  else if(st==='party'){ const x=BD.queue[BD.qi];
   if(!x) body=`<div class="secsay">${S.i} "${sx('แขกมากันครบแล้ว{k} แต่มีอีกคนขอพบ...')}"</div><button class="u-w100 btn red" id="bdnext">🔮 ใครกัน?</button>`;
   else { const D=BDDEAL[x.id]; body=`<div class="bdq">ลำดับที่ ${BD.qi+1}/${BD.queue.length}</div><div class="bdguest"><div class="bdgi">${x.i}</div><h2>${x.n}</h2>${x.honor?'<small>🎖️ ไม่ได้เชิญ แต่ให้เกียรติมาเอง</small>':''}
    ${x.honor?`<p class="bless">${x.bless}</p>`:BD.res?`<p class="bless ${BD.res.yes?'':'snark'}">"${BD.res.bless}"</p><small>${BD.res.note}</small>`:`<p>มาพร้อมของขวัญ และกระซิบขอดีลว่า:</p><div class="al">🤝 ${D.t}</div><div class="row"><button class="u-f1 btn ghost" id="bdyes">✅ ตกลง</button><button class="u-f1 btn red" id="bdno">🙅 ขอปฏิเสธอย่างสุภาพ</button></div>`}</div>
    ${x.honor||BD.res?`<button class="u-w100 btn red" id="bdnext">ถัดไป →</button>`:''}`; } }
  else if(st==='fort'){ const F=BD.fort||(BD.fort=pick(FORTUNE)); body=`<div class="secsay">${S.i} "${sx('ท่านนายกฯ{k} อาจารย์ฟ้าลิขิตมาร่วมงานด้วย ขอทำนายดวงให้ท่าน 1 เรื่อง')}"</div><div class="bdguest fortpop"><div class="bdgi">🔮</div><h2>อาจารย์ฟ้าลิขิต</h2><small>หมอดูชื่อดังที่ใครๆ ก็ว่าแม่น</small>
    <p class="bless">"${esc(F.d)}"</p><div class="al">🪬 ทางแก้: ${esc(F.fix)}</div>
    <div class="u-gap8 u-mt10 row"><button class="u-f1 btn ghost" data-bdf="take">🙏 รับคำทำนาย</button><button class="u-f1 btn ghost" data-bdf="thanks">😊 ขอบคุณที่มาร่วมงาน</button></div></div>`; }
  else if(st==='report'){ const came=[...BD.honor,...BD.rsvp.filter(x=>x.ok)], no=BD.rsvp.filter(x=>!x.ok), absH=BD.absH||[];
   body=`<div class="secsay">${S.i} "${sx('สรุปงานวันเกิดให้ท่านทราบ{k}')}"</div>
    <div class="cstep"><span>❤️</span>มาร่วมงาน แปลว่าชอบเรา</div>${came.map(x=>`<div class="bdrow ok"><b>${x.i} ${x.n}</b></div>`).join('')||'<p>ไม่มีใครมาเลย...</p>'}
    <div class="cstep"><span>💔</span>ไม่มา แปลว่ายังไม่ชอบเรา</div>${[...no.map(x=>[x.i,x.n,x.why]),...absH].map(([i,n,w])=>`<div class="bdrow bad"><b>${i} ${n}</b><small>${esc(w)}</small></div>`).join('')||'<p>ทุกคนมาครบ! 🎉</p>'}
    <div class="al ok">😌 ความเครียด −10 · ได้พักหัวใจหนึ่งคืน</div>
    <div class="bdcake">🎂</div><button class="u-w100 u-fs-xl btn red" id="bdblow">🌬️ เป่าเค้ก แล้วกลับไปทำงาน</button>`; }
  $app.innerHTML=hud()+`<div class="sheet fade bdsheet">${head}${body}</div>`; window.scrollTo(0,0);
  const on=(sel,f)=>$app.querySelectorAll(sel).forEach(b=>b.onclick=()=>f(b));
  on('[data-bds]',b=>{ BD.style=b.dataset.bds; BD.state=false; renderBday(); });
  on('[data-bdstate]',()=>{ BD.state=!BD.state; renderBday(); });
  on('[data-bdi]',b=>{ const id=b.dataset.bdi, i=BD.inv.indexOf(id); if(i>=0) BD.inv.splice(i,1); else if(BD.inv.length<3) BD.inv.push(id); renderBday(); });
  on('#bdyes',()=>{ BD.res=bdApplyDeal(BD.queue[BD.qi],true); renderBday(); });
  on('#bdno',()=>{ BD.res=bdApplyDeal(BD.queue[BD.qi],false); renderBday(); });
  on('[data-bdf]',()=>{ G.prophecy={y:G.year,d:BD.fort.d,merit:!!BD.fort.merit}; BD.step='report'; renderBday(); });
  on('#bdblow',()=>{ stressAdd(-10); const nx=BD.next; BD=null; G.flash='🎂 เป่าเค้กแล้ว! กลับสู่งานบริหารประเทศ'; /* b180: ไม่ทิ้งหน้าวันเกิดไว้เป็นพื้นหลังของหน้าต่างถัดไป (#57) */ $app.innerHTML=hud()+'<div class="sheet fade"><p class="sechint u-tc">กำลังปิดปีงบประมาณ…</p></div>'; nx(); });
  on('#bdnext',()=>{ if(st==='style'){ const X=BDSTYLE[BD.style]; for(const k in X.fx) G.s[k]=clamp(G.s[k]+X.fx[k]);
     if(X.cost>wallet()){ G.s.cor=clamp(G.s.cor+3); G.s.cash=clamp(G.s.cash-1); if(Math.random()<Math.max(.2,.55-(prelV()-50)/150)){ G.s.img=clamp(G.s.img-4); G.s.pop=clamp(G.s.pop-2); BD.styleNote='📰 ข่าวรั่ว! "นายกฯ แอบใช้งบแผ่นดินจัดงานวันเกิด" ภาพลักษณ์ −4 ความนิยม −2 คอร์รัปชัน +3'; } else BD.styleNote='🤫 เบิกงบแผ่นดินมาจ่ายค่างานเงียบๆ ยังไม่มีใครรู้ (คอร์รัปชัน +3)'; }
     else G.wallet=Math.round(((G.wallet??20)-X.cost)*100)/100;
     if(BD.style==='gala'&&G.s.eco<45){ G.s.pop=clamp(G.s.pop-3); BD.styleNote='เศรษฐกิจแย่แต่จัดงานหรู โดนวิจารณ์หนัก ❤️−3'; }
     if(BD.style==='gov'&&prelV()<45){ G.s.img=clamp(G.s.img-1); } BD.step='invite'; }
    else if(st==='invite'){ bdRSVP(); BD.step='rsvp'; }
    else if(st==='rsvp'){ BD.step='party'; BD.qi=0; BD.res=null; }
    else if(st==='party'){ const x=BD.queue[BD.qi]; if(!x){ BD.step='fort'; } else { if(x.honor) x.fx(); BD.qi++; BD.res=null; } }
    else if(st==='fort') BD.step='report';
    renderBday(); }); }
function renderPlan(next){ G.plan=G.plan||{areas:[]}; const S=SEC(), sel=G.plan.areas;
  $app.innerHTML=hud()+`<div class="sheet fade"><div class="vachead bdhead"><h1>📘 แผนพัฒนาเศรษฐกิจและสังคมแห่งชาติ ระยะ 10 ปี</h1><p>ภารกิจสำคัญที่สุดของสมัยที่ 4 · สมัยสุดท้าย</p></div>
   <div class="secsay">${S.i} "${sx('ท่านนายกฯ{k} นี่คือสมัยสุดท้ายแล้ว สิ่งที่ท่านจะทิ้งไว้ให้ประเทศคือแผนพัฒนาฯ ฉบับนี้ ขอให้วางให้ดี เพื่อให้ประเทศพัฒนาต่อไปได้เองเมื่อท่านลงจากตำแหน่ง')}"</div>
   <div class="al">🎯 เลือก 4 เป้าหมาย ทุกปีจะมีวาระตามแผนอย่างน้อย 2 เรื่อง<br>🏆 ภายในปีที่ 16 ถ้าทำได้ ${PLAN_T}+ ครบ 3 ใน 4 ด้าน: ความนิยมปีสุดท้ายพุ่ง ลงจากตำแหน่งแบบตำนาน และถูกจัดอันดับเทียบกับนายกฯ ที่ฝากผลงานโดดเด่นของไทย</div>
   <div class="cstep"><span>1</span>เลือก 4 เป้าหมาย (${sel.length}/4)</div>
   <div class="ptable">${Object.entries(PLANA).map(([k,A])=>{ const v=Math.round(A.v()), on=sel.includes(k); return `<button class="opt ${on?'sel':''}" data-pa="${k}"><b>${A.i} ${A.n}</b><span class="mini">ตอนนี้ ${v}/${PLAN_T} · ${v>=PLAN_T?'✅ ถึงเป้าแล้ว':v>=PLAN_T-12?'ใกล้ถึง ต้องดูแลต่อ':'ยังห่าง ต้องทุ่มหนัก'}</span></button>`; }).join('')}</div>
   <p class="sechint">💡 เลขาฯ แนะนำ: เลือกเรื่องที่ใกล้ถึงเป้า 2–3 เรื่อง ผสมกับเรื่องที่สำคัญต่ออนาคตของประเทศ ${(()=>{ const L=Object.keys(PLANA).sort((a,b)=>PLANA[b].v()-PLANA[a].v()).slice(0,4); return 'ตอนนี้ที่ใกล้เป้าที่สุด: '+L.map(k=>PLANA[k].i+PLANA[k].n).join(', '); })()}</p>
   <button class="u-w100 btn red" id="plgo" ${sel.length===4?'':'disabled'}>${sel.length===4?'📘 ประกาศใช้แผนพัฒนาฯ':`เลือกอีก ${4-sel.length} เรื่องก่อน`}</button></div>`;
  window.scrollTo(0,0);
  $app.querySelectorAll('[data-pa]').forEach(b=>b.onclick=()=>{ const k=b.dataset.pa, i=sel.indexOf(k); if(i>=0) sel.splice(i,1); else if(sel.length<4) sel.push(k); const y=window.scrollY; renderPlan(next); window.scrollTo(0,y); });
  document.getElementById('plgo').onclick=()=>{ G.plan.y=G.year; G.plan.start=Object.fromEntries(sel.map(a=>[a,Math.round(PLANA[a].v())])); ach('ประกาศแผนพัฒนาฯ 10 ปี'); G.flash='📘 ประกาศใช้แผนพัฒนาเศรษฐกิจและสังคมแห่งชาติแล้ว'; next(); }; }
function legendBoard(){ const me={n:(G.name||'ท่าน')+' (ท่าน)',y:'ปัจจุบัน',sc:myLegacy(),w:G.planRes?`แผนพัฒนาฯ ทำได้ ${G.planRes.m}/4 ด้าน`:'ยังไม่ได้วางแผนพัฒนาฯ',me:true};
  const L=[...LEGENDS,me].sort((a,b)=>b.sc-a.sc), rk=L.indexOf(me)+1, legend=G.planRes&&G.planRes.legend;
  const tier=legend||rk<=3?['🏆','ตำนานของแผ่นดิน','legend']:rk<=7&&me.sc>=65?['⭐','นายกฯ ที่ประวัติศาสตร์จดจำ','mid']:['⚠️','จุดด่างพร้อยในทำเนียบ','stain'];
  return `<div class="legendbox ${tier[2]}"><h3>🏛️ ทำเนียบนายกรัฐมนตรีที่ฝากผลงานโดดเด่น</h3><div class="legtier">${tier[0]} อันดับ ${rk} จาก 10 · ${tier[1]}</div>
   ${G.planRes?`<p>${G.planRes.legend?'📘 แผนพัฒนาฯ สำเร็จ ประเทศเดินต่อได้เองหลังท่านลงจากตำแหน่ง ความนิยมปีสุดท้ายพุ่ง ท่านลงจากตำแหน่งแบบตำนาน':`📘 แผนพัฒนาฯ ทำได้ ${G.planRes.m}/4 ด้าน ยังไม่ถึง 3`}</p>`:''}
   <ol class="legl">${L.map(x=>`<li class="${x.me?'me':''}"><b>${esc(x.n)} <i>${x.y}</i></b><span>${x.sc}</span><em>${esc(x.w)}</em></li>`).join('')}</ol>
   <p class="sechint">คะแนนนายกฯ ในอดีตเป็นการประเมินเพื่อความสนุก อิงผลงานเด่นที่มักถูกกล่าวถึง ไม่ใช่การตัดสินทางประวัติศาสตร์</p></div>`; }
function bidModal(b){ const id=b.dataset.m, M=MD[id], B=BIDM[id], D=bidDraw(id), t=thaiBid(id), p=bidPct(id), S=SEC();
  const row=(i,n,sc,me)=>`<div class="bidrow ${me?'me':''}"><span>${i} ${n}</span><div class="strbar rel"><i style="width:${sc}%"></i></div><b>${sc}</b></div>`;
  const o=document.createElement('div'); o.className='overlay bidmodal';
  o.innerHTML=`<div class="sheet modal"><div class="memo-head"><div><small>${M.icon} ประมูลสิทธิ์เจ้าภาพ${B.n}</small><h2>คู่แข่งรอบนี้ 3 ประเทศ</h2></div></div>
   <p class="sechint">คะแนนความพร้อมคิดจากความเชื่อมั่นโลก เศรษฐกิจ ภาพลักษณ์ เสถียรภาพ นิติธรรม สนามพร้อม และภารกิจที่เคยทำสำเร็จ</p>
   ${row('🇹🇭','ไทย',t,true)}${D.R.map(r=>row(r.i,r.n,r.sc)).join('')}
   <div class="bidpct ${p>=.4?'ok':p>=.2?'mid':'bad'}">โอกาสที่ไทยจะชนะ ${Math.round(p*100)}%</div>
   <p class="sechint">${S.i} ${sx(`ตัวเลขนี้คือจุดเริ่มต้น{k} การตัดสินใจในแต่ละขั้นของการประมูลจะทำให้โอกาสขึ้นหรือลงได้อีก ถ้าถอนตัวตอนนี้ จะเสนอใหม่ได้ในรอบหน้า ปีที่ ${G.year+B.cyc} (${B.n}จัดทุก ${B.cyc} ปี)`)}</p>
   <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn red" id="bidgo" style="flex:1 1 100%">🎖️ ใช้ทุน ${M.cost.pc} เสนอตัวชิงเจ้าภาพ</button><button class="u-f1 btn ghost" id="bidno">🏳️ ถอนตัว</button><button class="u-f1 btn ghost" id="bidx">ไว้คิดก่อน</button></div></div>`;
  document.body.appendChild(o);
  o.querySelector('#bidx').onclick=()=>o.remove();
  o.querySelector('#bidno').onclick=()=>{ o.remove(); (G.bidLock=G.bidLock||{})[id]={y:G.year,until:G.year+B.cyc}; G.flash=`🏳️ ไทยถอนตัวจากการชิงเจ้าภาพ${B.n} เสนอใหม่ได้ปีที่ ${G.year+B.cyc}`; const y=window.scrollY; renderYear(null); window.scrollTo(0,y); };
  o.querySelector('#bidgo').onclick=()=>{ o.remove(); (G.bid=G.bid||{})[id]={pct:p,R:D.R,t,y:G.year}; b._bidGo=true; b.click(); b._bidGo=false; }; }
function planPanel(){ if(!planOn()) return ''; const m=planMet(), left=Math.max(0,16-G.year+1), lag=G.plan.areas.slice().sort((a,b)=>PLANA[a].v()-PLANA[b].v())[0];
  return `<div class="planpanel"><div class="plph"><b>📘 แผนพัฒนาฯ</b><span class="${m>=3?'okq':'noq'}">ถึงเป้า ${m}/4 · ต้อง 3</span></div>
   <div class="plyears">${[13,14,15,16].map(y=>`<span class="${y<G.year?'past':y===G.year?'now':''}">ปี ${y}</span>`).join('')}</div>
   ${planBars(false)}<p class="sechint">⏳ เหลือ ${left} ปี · ปีนี้เลขาฯ จะส่งวาระเรื่อง ${PLANA[lag].i} ${PLANSHORT[lag]} ที่ตามหลังที่สุดมาให้ก่อน${m>=3?' · ✅ ตอนนี้ถึงเกณฑ์ตำนานแล้ว รักษาไว้จนจบปีที่ 16':''}</p></div>`; }
function longestBoard(){ const yrs=Math.max(1,Math.min(16,Math.max(1,G.over?G.year-1:G.year-1))-(G.oppDone?4:0)), me={n:(G.name||'ท่าน')+' (ท่าน)',y:yrs,t:`${Math.ceil(yrs/4)||1} สมัย`,me:true};
  const L=[...LONGEST,me].sort((a,b)=>b.y-a.y||(b.me?1:-1)), rk=L.indexOf(me)+1;
  return `<div class="legendbox"><h3>⏳ ทำเนียบนายกฯ ที่อยู่ในตำแหน่งนานที่สุด</h3><div class="legtier">${rk===1?'👑 อันดับ 1 ยาวนานที่สุดในประวัติศาสตร์':`อันดับ ${rk} จาก 10`}</div>
   <ol class="legl">${L.map(x=>`<li class="${x.me?'me':''}"><b>${esc(x.n)} <i>${x.t}</i></b><span>${x.me?x.y+' ปี':x.d}</span></li>`).join('')}</ol>
   <p class="sechint">นับรวมทุกสมัยจากวันรับตำแหน่งถึงวันพ้นตำแหน่ง อ้างอิง List of prime ministers of Thailand by time in office (Wikipedia)</p></div>`; }
function renderBidPlan(){ const M=MD[HP.id], B=BIDM[HP.id], R=bidDraw(HP.id).R, K=bidCalc(), done=M.stages.every((s,i)=>HP.sel[i]!==undefined)&&HP.con, S=SEC();
  const eff=c=>{ const L=[]; const m=c.p!==undefined?`ความพร้อม +${Math.round((c.mp||0)*3)} (สำเร็จ ${Math.round(c.p*100)}% · ถ้าพลาด ${(c.fmp||0)*3})`:`ความพร้อม ${(c.mp||0)>=0?'+':''}${Math.round((c.mp||0)*3)}`; L.push(m);
   for(const k in c.fx||{}) if(STATS[k]) L.push(`${STATS[k].i}${c.fx[k]>0?'+':''}${c.fx[k]}`); if(c.pc) L.push(`🎖️${c.pc}`); return L.join(' · '); };
  $app.innerHTML=hud()+`<div class="sheet fade plansheet"><div class="plhero"><div class="plbadge">${M.icon} ประมูลเจ้าภาพ${B.n}</div><h1>วางแผนยื่นประมูลครั้งเดียว รู้ผลทันที</h1><p>ตัดสินใจทุกขั้นตอนตอนนี้ ระบบคำนวณความพร้อมและโอกาสชนะให้ดูก่อนยื่น</p></div>
   <div class="secsay">${S.i} "${sx(`ถ้าชนะ ท่านต้องสร้างเมืองให้พร้อมภายใน ${hostPrep(HP.id)} ปี แล้วจัดงานปีที่ ${G.year+hostPrep(HP.id)}{k} ถ้าทำไม่ได้อย่างที่รับปาก ไม่ว่าจะลดสเกล เลื่อน หรือยกเลิก จะเสียภาพลักษณ์หนักมาก`)}"</div>
   <div class="cstep"><span>1</span>คอนเซ็ปต์ที่จะรับปากกับโลก</div><div class="ptable">${hcList(HP.id).map(([k,C])=>`<button class="opt ${HP.con===k?'sel':''}" data-hc="${k}"><b>${C.i} ${C.n}</b><span class="mini">คะแนนประมูล +${C.sc} · ${C.d}${C.src?` · แนวทางจาก${C.src}`:''}</span></button>`).join('')}</div>
   ${M.stages.map((st,i)=>`<div class="cstep"><span>${i+2}</span>${esc(st.title)}</div><div class="ptable">${st.c.map((c,j)=>`<button class="opt ${HP.sel[i]===j?'sel':''}" data-hs="${i}:${j}"><b>${esc(c.t)}</b><span class="mini">${eff(c)}</span></button>`).join('')}</div>`).join('')}
   <div class="cstep"><span>📊</span>คาดการณ์ความพร้อมเทียบคู่แข่ง</div><div><div class="bidrow me"><span>🇹🇭 ไทย (คาดการณ์)</span><div class="strbar rel"><i style="width:${K.score}%"></i></div><b>${K.score}</b></div>${R.map(r=>`<div class="bidrow"><span>${r.i} ${r.n}</span><div class="strbar rel"><i style="width:${r.sc}%"></i></div><b>${r.sc}</b></div>`).join('')}
    </div><div class="bidsum"><div class="bidpct ${K.pct>=.4?'ok':K.pct>=.2?'mid':'bad'}">โอกาสชนะ ${Math.round(K.pct*100)}%</div>
    <p class="sechint">ใช้ทุน 🎖️${K.pc} (มีอยู่ ${G.pc}) · งบ 💸${K.cash}${K.cor?` · คอร์รัปชัน +${K.cor}`:''}${K.risk.length?` · มีทางเลือกเสี่ยง (ผลจริงอาจต่างจากคาดการณ์)`:''}</p>
    <div class="u-gap8 row"><button class="u-f1 btn ghost" id="hpx">← ยกเลิก</button><button class="u-f2 btn red" id="hpgo" ${done&&G.pc>=K.pc?'':'disabled'}>${!done?'เลือกให้ครบทุกขั้นก่อน':G.pc<K.pc?lockPC(K.pc):'🗳️ ยื่นประมูล รู้ผลทันที'}</button></div></div></div>`;
  const keep=()=>{ const y=window.scrollY; renderBidPlan(); window.scrollTo(0,y); };
  $app.querySelectorAll('[data-hc]').forEach(b=>b.onclick=()=>{ HP.con=b.dataset.hc; keep(); });
  $app.querySelectorAll('[data-hs]').forEach(b=>b.onclick=()=>{ const [i,j]=b.dataset.hs.split(':').map(Number); HP.sel[i]=j; keep(); });
  document.getElementById('hpx').onclick=()=>{ HP=null; renderYear(null); };
  document.getElementById('hpgo').onclick=()=>{ if(!done) return; bidSubmit(); }; }
function renderBidResult(id,R){ const M=MD[id], B=BIDM[id], H=(G.hostEv||{})[id];
  const rows=R.all.map((x,i)=>({...x,v:R.votes[i]})).sort((a,b)=>b.v-a.v);
  $app.innerHTML=hud()+`<div class="sheet fade plansheet bidres"><div class="vachead bdhead"><h1>${R.win?'🎉':'😞'} ${R.win?M.win.h:M.lose.h}</h1><p>${R.win?M.win.r:M.lose.r}</p></div>
   <div class="cstep"><span>🗳️</span>ผลการลงคะแนน</div>${rows.map(x=>`<div class="bidrow ${x.me?'me':''}"><span>${x.i} ${x.n}</span><div class="strbar rel"><i style="width:${x.v}%"></i></div><b>${x.v}%</b></div>`).join('')}
   <p class="sechint">ความพร้อมจริงของไทยตอนยื่น ${R.score} · โอกาสจริง ${Math.round(R.pct*100)}%</p>${R.notes.map(n=>`<div class="al warn">${esc(n)}</div>`).join('')}
   ${R.win?`<div class="al ok">🏗️ ขั้นต่อไป: เลือกเมืองเจ้าภาพและรูปแบบการลงทุน แล้วพัฒนาให้พร้อมภายในปีที่ ${H.at} ติดตามได้ที่แท็บลงทุน › 🏟️ เมืองเจ้าภาพ<br>${HOSTCON[H.con].i} คอนเซ็ปต์ที่รับปาก: ${HOSTCON[H.con].n}</div><button class="u-w100 btn red" id="brgo">🏗️ เลือกเมืองเจ้าภาพ →</button>`:`<button class="u-w100 btn red" id="brgo">กลับทำเนียบ</button>`}</div>`;
  window.scrollTo(0,0);
  document.getElementById('brgo').onclick=()=>{ if(!R.win) return renderYear(null); siteModal(id,site=>{ assignSite(id,site); const h=hostOf(id); if(h) h.need=Math.min(100,Math.max(20,HOSTREQ[id]+HOSTCON[H.con].needD)); H.site=site; modelModal(id,site,m=>{ applyModel(id,m); renderYear(null); }); },null); }; }
function renderHostOpen(H,next){ HO=HO&&HO.id===H.id?HO:{id:H.id,bo:{},dec:null}; const M=MD[H.id], B=BIDM[H.id], C=HOSTCON[H.con], bo={}; let cash=0,pc=0;
  Object.keys(HO.bo).forEach(k=>{ const X=HOSTBOOST[k]; cash+=X.cash; pc+=X.pc; for(const f in X.fx) bo[f]=(bo[f]||0)+X.fx[f]; }); const PR=HOSTPROC[HO.proc||'clean']; cash+=PR.cash; for(const f in PR.bo) bo[f]=(bo[f]||0)+PR.bo[f];
  const m=hostMetrics(H,bo), cOK=C.chk(), low=m.ready<100, S=SEC();
  const bar=(i,n,v,hint)=>`<div class="plrow ${v>=70?'ok':''}"><span>${i} ${n}</span><div class="plbar sm"><i style="width:${v}%"></i><em style="left:70%"></em></div><b>${v}</b>${v<70?`<small>⚠️ ต่ำ ${hint}</small>`:''}</div>`;
  const decs=low?[['run',`จัดตามแผนทั้งที่พร้อม ${m.ready}%`,'งานอาจออกมาไม่ดี'],['scale','ลดสเกลงาน','ภาพลักษณ์ −8 ความเชื่อมั่นโลก −4 · งานเล็กลง 30%'],...(H.delayed||H.at>=16?[]:[['delay','เลื่อนงานออกไป 1 ปี','ภาพลักษณ์ −10 ความเชื่อมั่นโลก −6']]),['cancel','ยกเลิกการเป็นเจ้าภาพ','ภาพลักษณ์ −20 ความเชื่อมั่นโลก −12 ความนิยม −8 เสียค่าปรับ']]:[['run','จัดงานเต็มรูปแบบ','เมืองพร้อมแล้ว']];
  if(!decs.some(d=>d[0]===HO.dec)) HO.dec=decs[0][0];
  $app.innerHTML=hud()+`<div class="sheet fade plansheet"><div class="plhero"><div class="plbadge">ปีจัดงาน · ปีที่ ${G.year}</div><h1>${M.icon} ${M.title.replace('เจ้าภาพ','')} เริ่มแล้วปีนี้!</h1><p>${H.site&&SITES[H.site]?SITES[H.site].n:''} · ${C.i} คอนเซ็ปต์: ${C.n}</p></div>
   <div class="secsay">${S.i} "${sx('ทั้งโลกจับตาไทย{k} ดูความพร้อมด้านล่าง ด้านไหนยังต่ำ เลือกมาตรการช่วยได้ ยิ่งดีงานยิ่งใหญ่และดึงเงินเข้าประเทศได้มาก')}"</div>
   ${bar('🏟️','ความพร้อมของเมือง',m.ready,`(${m.rd}/${m.need}) เร่งก่อสร้างได้`)}${bar('🌍','ความสนใจของโลก',m.interest,'อัดงบโปรโมตช่วยได้')}${bar('🧳','การท่องเที่ยว',m.tour,'ฟรีวีซ่า ลดภาษีสนามบิน แจกงบเที่ยว ลดค่าโรงแรม')}${bar('💹','เศรษฐกิจและการลงทุน',m.econ,'จับคู่ธุรกิจช่วงงาน')}
   <div class="al ${cOK?'ok':'warn'}">${C.i} คอนเซ็ปต์ที่รับปาก: ${cOK?'✅ ทำได้ตามที่สัญญา':'❌ '+C.why+' จะเสียภาพลักษณ์ −6 และความเชื่อมั่นโลก −3'}</div>
   <div class="cstep"><span>1</span>มาตรการช่วยกระตุ้นงาน (เลือกได้หลายข้อ)</div><div class="ptable">${Object.entries(HOSTBOOST).map(([k,X])=>`<button class="opt ${HO.bo[k]?'sel':''}" data-hb="${k}"><b>${X.i} ${X.n}</b><span class="mini">${X.cash?`💸${X.cash} `:''}${X.pc?`🎖️${X.pc} `:''}· ${Object.entries(X.fx).map(([f,v])=>({ready:'ความพร้อม',interest:'ความสนใจโลก',tour:'ท่องเที่ยว',econ:'เศรษฐกิจ'})[f]+' +'+v).join(' ')}${X.cor?` · คอร์รัปชัน +${X.cor}`:''}</span></button>`).join('')}</div>
   <div class="cstep"><span>2</span>งบจัดงานและการจัดซื้อจัดจ้าง</div><div class="ptable">${Object.entries(HOSTPROC).map(([k,X])=>`<button class="opt ${(HO.proc||'clean')===k?'sel':''}" data-hp="${k}"><b>${X.i} ${X.n}</b><span class="mini">${X.d}</span></button>`).join('')}</div>
   <div class="cstep"><span>3</span>${low?'เมืองยังพร้อมไม่ครบ จะทำอย่างไร':'พร้อมเปิดงาน'}</div><div class="ptable">${decs.map(([k,n,d])=>`<button class="opt ${HO.dec===k?'sel':''}" data-hd="${k}"><b>${n}</b><span class="mini">${d}</span></button>`).join('')}</div>
   <div class="plfoot"><p class="sechint">มาตรการที่เลือก: 💸${cash} 🎖️${pc} (มีทุน ${G.pc})</p><button class="u-w100 btn red" id="hogo" ${G.pc>=pc?'':'disabled'}>${G.pc<pc?lockPC(pc):HO.dec==='cancel'?'❌ ประกาศยกเลิก':HO.dec==='delay'?'⏳ ประกาศเลื่อนงาน':'🎉 เปิดงานอย่างเป็นทางการ'}</button></div></div>`;
  window.scrollTo(0,0);
  $app.querySelectorAll('[data-hb]').forEach(b=>b.onclick=()=>{ const k=b.dataset.hb; if(HO.bo[k]) delete HO.bo[k]; else HO.bo[k]=1; const y=window.scrollY; renderHostOpen(H,next); window.scrollTo(0,y); });
  $app.querySelectorAll('[data-hp]').forEach(b=>b.onclick=()=>{ HO.proc=b.dataset.hp; const y=window.scrollY; renderHostOpen(H,next); window.scrollTo(0,y); });
  $app.querySelectorAll('[data-hd]').forEach(b=>b.onclick=()=>{ HO.dec=b.dataset.hd; const y=window.scrollY; renderHostOpen(H,next); window.scrollTo(0,y); });
  document.getElementById('hogo').onclick=()=>{ const dec=HO.dec; G.pc-=pc; G.s.cash=clamp(G.s.cash-cash); Object.keys(HO.bo).forEach(k=>{ if(HOSTBOOST[k].cor) G.s.cor=clamp(G.s.cor+HOSTBOOST[k].cor); }); const PRk=HO.proc||'clean', PR2=HOSTPROC[PRk]; G.s.cor=clamp(G.s.cor+PR2.cor); if(PRk==='embezzle') dirtyMoney(5); let leak=false; if(PR2.leak&&Math.random()<PR2.leak){ leak=true; G.s.img=clamp(G.s.img-8); G.s.pop=clamp(G.s.pop-4); }
   const h=hostOf(H.id); let msg='';
   if(!cOK){ G.s.img=clamp(G.s.img-6); G.s.intl=clamp(G.s.intl-3); }
   if(dec==='cancel'){ G.s.img=clamp(G.s.img-20); G.s.intl=clamp(G.s.intl-12); G.s.pop=clamp(G.s.pop-8); G.s.cash=clamp(G.s.cash-6); H.state='cancel'; if(h) h.closed=true; msg=`❌ ไทยประกาศยกเลิกการเป็นเจ้าภาพ${B.n} สื่อทั่วโลกพาดหัว ภาพลักษณ์ −20`; ach(`ยกเลิกเจ้าภาพ${B.n}`,false); }
   else if(dec==='delay'){ G.s.img=clamp(G.s.img-10); G.s.intl=clamp(G.s.intl-6); H.at++; H.delayed=true; if(h) h.due=H.at; msg=`⏳ เลื่อน${B.n}ไปปีที่ ${H.at} ภาพลักษณ์ −10`; }
   else { const sc=dec==='scale'?.7:1; if(dec==='scale'){ G.s.img=clamp(G.s.img-8); G.s.intl=clamp(G.s.intl-4); } H.state='run'; H.run={...hostMetrics(H,bo),scale:sc,cOK,bo:Object.keys(HO.bo),proc:PRk,leak}; if(h) h.closed=true; msg=`🎉 พิธีเปิด${B.n}ที่ไทย! ทั้งโลกจับตา`+(leak?' · 📰 แต่ข่าวรั่ว! งบจัดงานถูกตัดเข้ากระเป๋าคนกันเอง ภาพลักษณ์ −8':''); }
   HO=null; G.flash=msg; next(); }; }
function renderHostReport(H,next){ const M=MD[H.id], B=BIDM[H.id], X=HOSTBASE[H.id], r=H.run, sc=r.scale;
  const ready=Math.min(100,r.ready), succ=Math.max(0,Math.min(1,(ready*.35+r.interest*.25+r.tour*.25+r.econ*.15)/100*sc*(r.cOK?1:.9)));
  const stars=Math.max(1,Math.min(5,Math.round(succ*5+.2))), vis=Math.round(X.v*r.tour/70*sc*10)/10, rev=Math.round(X.rev*(r.tour+r.econ)/140*sc), view=Math.round(X.view*r.interest/70*10)/10, jobs=Math.round(X.jobs*sc);
  const f=succ*1.2-.2; const W=M.win.fx; const gain={}; ['intl','eco','pop','cash'].forEach(k=>{ if(W[k]) gain[k]=Math.round(W[k]*f); }); gain.img=Math.round(12*succ-4);
  for(const k in gain) G.s[k]=clamp(G.s[k]+gain[k]); if(succ>=.65) grantPrestige(M); H.state='done'; H.res={stars,vis,rev,view,jobs,succ,gain}; ach(`จัด${B.n}${stars>=4?'ยิ่งใหญ่':'เสร็จสิ้น'}`,stars>=3);
  const head=stars>=5?'🏆 งานระดับตำนาน ทั้งโลกยกย่อง':stars>=4?'🎉 จัดงานได้ยอดเยี่ยม':stars>=3?'🙂 จัดงานผ่านไปด้วยดี':stars>=2?'😬 งานมีปัญหาหลายจุด':'💥 งานล้มเหลวกลางสายตาชาวโลก';
  const tip=[]; if(ready<85) tip.push('ความพร้อมของเมืองไม่ครบ ทำให้หลายสนามใช้ชั่วคราว'); if(r.interest<70) tip.push('ความสนใจของโลกต่ำ ยอดผู้ชมไม่ถึงเป้า'); if(r.tour<70) tip.push('นักท่องเที่ยวน้อยกว่าคาด โรงแรมว่าง'); if(r.econ<70) tip.push('ดึงเงินลงทุนได้น้อย'); if(!r.cOK) tip.push('ไม่ตรงคอนเซ็ปต์ที่รับปาก สื่อต่างชาติวิจารณ์'); if(sc<1) tip.push('ลดสเกลงานไป 30%'); if(r.proc&&r.proc!=='clean') tip.push((r.proc==='collude'?'ฮั้วประมูลให้พวกพ้อง งานออกมาไม่สมน้ำสมเนื้อ':'งบถูกตัดเข้ากระเป๋า งานดูถูกและไม่ครบตามสัญญา')+(r.leak?' · ข่าวรั่วไปทั่วโลก':''));
  $app.innerHTML=hud()+`<div class="sheet fade"><div class="plhero"><div class="plbadge">สรุปผล${B.n} ปีที่ ${G.year}</div><h1>${head}</h1><p>${'⭐'.repeat(stars)}${'☆'.repeat(5-stars)}</p></div>
   <div class="hostkpi"><div><b>${vis}</b><small>ล้านคน<br>ผู้เข้าชม/นักท่องเที่ยว</small></div><div><b>${rev}</b><small>พันล้านบาท<br>เงินสะพัด</small></div><div><b>${view}</b><small>พันล้านคน<br>ผู้ชมทั่วโลก</small></div><div><b>${jobs}</b><small>พันตำแหน่ง<br>งานที่เกิดขึ้น</small></div></div>
   <div class="cstep"><span>📊</span>คะแนนแต่ละด้าน</div>
   ${[['🏟️','ความพร้อม',ready],['🌍','ความสนใจโลก',r.interest],['🧳','ท่องเที่ยว',r.tour],['💹','เศรษฐกิจ',r.econ]].map(([i,n,v])=>`<div class="plrow ${v>=70?'ok':''}"><span>${i} ${n}</span><div class="plbar sm"><i style="width:${v}%"></i><em style="left:70%"></em></div><b>${v}</b></div>`).join('')}
   ${r.bo.length?`<p class="sechint">มาตรการที่ใช้: ${r.bo.map(k=>HOSTBOOST[k].i+' '+HOSTBOOST[k].n).join(', ')}</p>`:''}
   ${tip.length?`<div class="al warn">${tip.map(t=>'• '+t).join('<br>')}</div>`:'<div class="al ok">ทุกด้านทำได้ดี ไม่มีจุดให้ติ</div>'}
   <div class="cstep"><span>📈</span>ผลต่อประเทศ</div><div class="deltas" style="justify-content:flex-start">${Object.entries(gain).filter(([,v])=>v).map(([k,v])=>`<span class="d ${v>0?'good':'bad'}">${STATS[k].i} ${STATS[k].n} ${v>0?'+':''}${v}</span>`).join('')||'<span class="d">ไม่มีผลต่อค่าหลัก</span>'}</div>
   ${G.prestigeMsg?`<div class="al ok">${G.prestigeMsg}</div>`:''}
   <button class="u-w100 u-mt10 btn red" id="hrgo">ปิดฉากงาน ไปปีถัดไป →</button></div>`;
  window.scrollTo(0,0); document.getElementById('hrgo').onclick=()=>next(); }
function hostEvPanel(){ const L=Object.values(G.hostEv||{}); if(!L.length) return ''; return `<h3>🏟️ งานระดับโลกที่ไทยเป็นเจ้าภาพ</h3>${L.map(H=>{ const M=MD[H.id], h=hostOf(H.id), st=H.state==='prep'?`⏳ จัดปีที่ ${H.at} (อีก ${H.at-G.year} ปี) · ${hcn(H.id,H.con,'i')} รับปาก: ${hcn(H.id,H.con,'n')}${h?` · ความพร้อม ${siteReady(h.site)}/${h.need}`:' · ⚠️ ยังไม่ได้เลือกเมือง'}`:H.state==='done'?`✅ จัดแล้วปีที่ ${H.at} ${'⭐'.repeat(H.res.stars)}`:H.state==='cancel'?'❌ ยกเลิกแล้ว':'🎉 กำลังจัดปีนี้';
  return `<div class="prow ${H.state==='done'?'coal':''}"><div class="ptop"><b>${M.icon} ${M.title}</b></div><div class="plike">${st}</div>${H.state==='prep'&&!h?`<button class="lvb" data-hsite="${H.id}">🏗️ เลือกเมืองเจ้าภาพ</button>`:''}</div>`; }).join('')}`; }
/* แบนเนอร์ความพร้อมงานใหญ่ เด่นทุกแท็บ */
function hostBanner(){ const L=Object.values(G.hostEv||{}).filter(x=>x.state==='prep'); if(!L.length) return '';
  return L.map(H=>{ const M=MD[H.id], h=hostOf(H.id); if(!h) return `<button class="hostban bad" data-go="inv" data-sec="🏟️"><div class="hbh"><b>${M.icon} ${M.title}</b></div><small>⚠️ ยังไม่ได้เลือกเมืองเจ้าภาพ แตะเพื่อเลือก</small></button>`;
   const rd=siteReady(h.site), need=h.need, left=H.at-G.year, pct=Math.min(100,Math.round(rd/need*100)), pace=left>0?Math.ceil((need-rd)/left):need-rd, st=rd>=need?'ok':pace<=8?'warn':'bad';
   return `<button class="hostban ${st}" data-go="inv" data-sec="🏟️"><div class="hbh"><b>${M.icon} ${M.title.replace('เจ้าภาพ','')} · ${SITES[h.site].n}</b><small>${rd>=need?`✅ พร้อมแล้ว รอจัดงานปีที่ ${H.at}`:`⏳ จัดงานปีที่ ${H.at} · เหลือ ${left} ปี`}</small></div>
    <div class="hbbar"><i style="width:${pct}%"></i><span>ความพร้อม ${rd}/${need}</span></div><small>${rd>=need?'เมืองพร้อมแล้ว รักษาความพร้อมไว้จนถึงปีจัดงาน':`ต้องเพิ่มปีละ ~${pace} ${st==='bad'?'🚨 ไม่ทันแน่ถ้าไม่เร่ง':st==='warn'?'⚠️ ต้องเร่งต่อเนื่อง':''} · แตะเพื่อเร่งพัฒนา`}</small></button>`; }).join(''); }
/* เลขาฯ ชวนประมูลตั้งแต่ปีแรก */
function hostTipPopup(){ if(G.hostTip||G.preElection||G.year>2||typeof document==='undefined'||document.querySelector('.overlay')||yearTab==='inv') return; G.hostTip=G.year; const S=SEC();
  const rows=Object.keys(BIDM).map(id=>{ const M=MD[id], st=missionStatus(M), at=G.year+hostPrep(id); return `<div class="prow"><div class="ptop"><b>${M.icon} ${M.title}</b><small>${st==='ok'?'✅ ยื่นได้เลย':st==='locked'?'🔒 ค่ายังไม่ถึง':'—'}</small></div><div class="plike">ชนะปีนี้ → จัดงานปีที่ ${at}${HOSTM.includes(id)&&id!=='flora'?(at<=8?' · ✅ ทันได้บารมีสมัยที่ 2':''):' · 🌱 งานเล็ก เหมาะเป็นงานแรก'}</div></div>`; }).join('');
  const o=document.createElement('div'); o.className='overlay'; o.innerHTML=`<div class="sheet modal"><div class="memo-head"><div><small>${S.i} เลขาฯ ขอเสนอตั้งแต่ปีแรก</small><h2>ประมูลเจ้าภาพงานระดับโลกเลยไหม${S.kq}</h2></div></div>
   <p class="sechint">${sx('ถ้าชนะประมูลตั้งแต่ปีนี้แล้วพัฒนาเมืองทัน งานจะจัดในสมัยที่ 2 พอดี ได้ความนิยมถล่มทลาย ทุกภาคส่วนเกรงใจ และปฏิรูปใหญ่ผ่านง่ายขึ้น{k} แพ้แล้วปีหน้ายื่นใหม่ได้')}</p>${rows}
   <div class="u-gap8 u-mt8 row"><button class="u-f1 btn ghost" id="htx">ไว้ภายหลัง</button><button class="u-f2 btn red" id="htgo">🏅 ไปหน้าประมูล</button></div></div>`;
  document.body.appendChild(o); o.querySelector('#htx').onclick=()=>o.remove(); o.querySelector('#htgo').onclick=()=>{ o.remove(); yearTab='inv'; renderYear(null); setTimeout(()=>{ const det=[...document.querySelectorAll('details.sec')].find(x=>x.querySelector('h3')&&x.querySelector('h3').textContent.trim().startsWith('🏅')); if(det){ det.open=true; det.dispatchEvent(new Event('toggle')); } const e=document.querySelector('.mbtn[data-m]:not(.cant)'); if(e) e.scrollIntoView({block:'center'}); },300); }; }
function flowGo(k){ const F=G.flow; F.k=k; if(k>=F.items.length){ F.k=F.items.length; yearTab='sum'; renderYear(null); return; }
  const it=F.items[k]; yearTab='sum'; renderYear(null);
  const b=[...document.querySelectorAll('.recs .recb')].find(x=>(x.querySelector('b')||{}).textContent===it.t);
  if(b) b.click(); else { it.gone=true; renderYear(null); } }
function flowBar(){ return ''; } /* แถบเลขาพาทำแบบเดิมปิดถาวรตั้งแต่ b104 (แทนด้วยการ์ดเลขาฯ + แถบ .secdock) · b153 ลบฉบับเก่า 2 ฉบับและ wrapper 7 ชั้นที่ไม่เคยถูกเรียก */
function flowStart(){ const F=G.flow, S=SEC(), n=F.items.length; const o=document.createElement('div'); o.className='overlay flowov';
  o.innerHTML=`<div class="sheet modal"><div class="memo-head"><div><small>${S.i} แฟ้มเลขาต้นปีที่ ${G.year}</small><h2>${sx(`ปีนี้มี ${n} เรื่องที่ควรจัดการก่อนเปิดแฟ้มวาระ{k}`)}</h2></div></div>
   <p class="sechint">${sx('{me}จะพาไปทีละเรื่องตามลำดับความด่วน เรื่องไหนไม่อยากทำ กดข้ามได้เลย')}</p>
   <ol class="flowlist">${F.items.map(x=>`<li><span>${x.i}</span><div>${esc(x.t)}</div></li>`).join('')}</ol>
   <button class="u-w100 u-mt8 btn red" id="flgo">▶ เริ่มจัดการทีละเรื่อง</button>
   <button class="btn ghost" id="flall" style="width:100%;margin-top:8px;padding:14px">⏭️ ข้ามทั้งหมด เปิดแฟ้มวาระเลย<br><small>ไม่จัดการตามคำแนะนำ</small></button></div>`;
  document.body.appendChild(o);
  o.querySelector('#flgo').onclick=()=>{ o.remove(); F.started=true; flowGo(0); };
  o.querySelector('#flall').onclick=()=>{ o.remove(); flowSkipAll(); }; }
function flowLocate(it){ document.querySelectorAll('.flowhl').forEach(e=>e.classList.remove('flowhl')); let el=null;
  if(it.el){ const L=[...document.querySelectorAll(it.el)]; el=L.find(e=>!e.classList.contains('cant')&&!e.disabled)||L[0]; if(el){ const box=el.closest('.prow,.mcard,.relcard,.refcard,.opt,.cabpost,.lvrow')||el; el=box; } }
  if(!el&&it.sec){ const det=[...document.querySelectorAll('details.sec')].find(x=>x.querySelector('h3')&&x.querySelector('h3').textContent.trim().startsWith(it.sec)); if(det) el=det; }
  if(!el) el=document.querySelector('.todo:not(.done)')||document.querySelector('.tabbody');
  let p=el&&el.parentElement; while(p){ if(p.tagName==='DETAILS'&&!p.open){ p.open=true; p.dispatchEvent(new Event('toggle')); } p=p.parentElement; } if(el&&el.tagName==='DETAILS'&&!el.open){ el.open=true; el.dispatchEvent(new Event('toggle')); }
  if(el){ el.classList.add('flowhl'); el.scrollIntoView({block:'center',behavior:'smooth'}); } }
/* b243 · ผลของบ้านเป็นชิปชุดเดียวกับการ์ดอื่น สร้างจากข้อมูล ส่วนคำอธิบายเป็นข้อความล้วน */
function houseFx(k,mv){ const H=HOUSES[k], special=mv&&(k==='phit'||k==='camp'), fx=mv&&k==='phit'?{pop:-2}:mv&&k==='camp'?{img:-2}:H.fx, mil=mv&&k==='camp'?6:H.mil, pc=mv?0:(H.pc||0); return `<span class="advfx">${pc?`<span class="kx good">🎖️ ทุนการเมือง +${pc}</span>`:''}${fxKxs(fx)}${mil?`<span class="kx good">🪖 กองทัพใกล้ชิด ${kvEl(true,fxBand(mil)).outerHTML}</span>`:''}${!special&&H.stress?`<span class="kx good">😌 ความเครียด ${kvEl(false,fxBand(-H.stress)).outerHTML}</span>`:''}</span>`; }
function houseBody(k){ const H=HOUSES[k]; return `<small class="opt-m">${H.d}</small>${houseFx(k)}${k==='phit'||k==='camp'?`<small class="opt-m">📂 มีเรื่อง${k==='camp'?'จากกองทัพ':''}เข้าแฟ้มเพิ่มสมัยละ 2 เรื่อง</small>`:''}`; }
function houseModal(next){ const S=SEC(), p=PL(); const o=document.createElement('div'); o.className='overlay';
  o.innerHTML=`<div class="sheet modal pmemo"><div class="pmhead"><span class="pmav">${S.i}</span><div><b>${secTitle()}</b><small>เลขาฯ ส่วนตัวของท่าน · ${esc(S.d||'')}</small></div></div>
   <div class="pmbubble">${sx('"ยินดีด้วยกับการเป็นนายกรัฐมนตรีนะ{kq} {me}จะเป็นเลขาฯ ส่วนตัวของท่าน เรื่องแรกที่ต้องเลือกคือ ท่านจะพักที่ไหน{kq} ผลส่วนใหญ่เกิดปีแรก แต่เรื่องจุกจิกที่บ้านจะตามมาตลอด{k}"')}</div>
   <div class="ptable">${Object.entries(HOUSES).map(([k,H])=>`<button class="opt" data-hs="${k}"><b>${H.i} ${H.n}</b>${houseBody(k)}</button>`).join('')}</div>
   <button class="u-w100 u-mt8 btn red" id="hsok" disabled>เลือกบ้านพักก่อน</button></div>`;
  document.body.appendChild(o); let sel=null;
  o.querySelectorAll('[data-hs]').forEach(b=>b.onclick=()=>{ sel=b.dataset.hs; o.querySelectorAll('[data-hs]').forEach(x=>x.classList.toggle('sel',x===b)); const ok=o.querySelector('#hsok'); ok.disabled=false; ok.textContent=`${HOUSES[sel].i} ย้ายเข้า${HOUSES[sel].n}`; });
  o.querySelector('#hsok').onclick=()=>{ if(!sel) return; const H=HOUSES[sel]; p.house=sel; (p.seen=p.seen||[]).push('a_house'); for(const k in H.fx) G.s[k]=clamp(G.s[k]+H.fx[k]); if(H.pc) G.pc=pcClamp(G.pc+H.pc); if(H.mil) G.milGov=Math.min(100,(G.milGov??40)+H.mil); if(H.stress) stressAdd(H.stress);
   o.remove(); toast(`${H.i} ย้ายเข้า${H.n}แล้ว · ${H.txt}`); next(); }; }
/* ---- ย้ายบ้านหลังที่ 2 ---- */
function houseMoveModal(why,next){ const p=PL(), S=SEC(), cur=p.house; const L=Object.entries(HOUSES).filter(([k])=>k!==cur);
  const o=document.createElement('div'); o.className='overlay'; o.innerHTML=`<div class="sheet modal pmemo"><div class="pmhead"><span class="pmav">${S.i}</span><div><b>${secTitle()}</b><small>ย้ายบ้านได้ครั้งเดียว</small></div></div><div class="pmbubble">${sx(why)}</div>
   <div class="ptable">${L.map(([k,H])=>`<button class="opt" data-mv="${k}"><b>${H.i} ${H.n}</b><small class="opt-m">${H.d}</small>${houseFx(k,1)}</button>`).join('')}</div><button class="u-w100 u-mt8 btn red" id="mvok" disabled>เลือกบ้านใหม่ก่อน</button></div>`;
  document.body.appendChild(o); let sel=null;
  o.querySelectorAll('[data-mv]').forEach(b=>b.onclick=()=>{ sel=b.dataset.mv; o.querySelectorAll('[data-mv]').forEach(x=>x.classList.toggle('sel',x===b)); const ok=o.querySelector('#mvok'); ok.disabled=false; ok.textContent=`${HOUSES[sel].i} ย้ายไป${HOUSES[sel].n}`; });
  o.querySelector('#mvok').onclick=()=>{ const H=HOUSES[sel]; p.house=sel; p.moved=G.year; p.wantMove=0;
   if(sel==='phit') G.s.pop=clamp(G.s.pop-2); else if(sel==='camp'){ G.milGov=Math.min(100,(G.milGov??40)+6); G.s.img=clamp(G.s.img-2); } else { for(const k in H.fx) G.s[k]=clamp(G.s[k]+H.fx[k]); if(H.stress) stressAdd(H.stress); }
   o.remove(); toast(`${H.i} ย้ายไป${H.n}แล้ว`); next(); }; }
function failPanel(){ const R=failRisk(), L=failParts(), B=capBranches(), lv=failLv(R.p), m=failMitig();
  return `<h3>🏚️ ความเสี่ยงรัฐล้มเหลว</h3><div class="relcard"><div class="ptop"><b>ระดับความเสี่ยง</b><small>${lv[0]} ${lv[1]}</small></div>
   <div class="relfx">${L.length?L.map(x=>`<span class="noq">${x[0]} +${x[1]}</span>`).join(' · '):'ยังไม่มีปัจจัยเสี่ยง'}</div>
   <div class="relfx">เกิดได้เมื่อ ภาพลักษณ์ต่ำมาก คอร์รัปชันสูงมาก และนิติธรรมต่ำมาก เกิดพร้อมกันอย่างน้อย 2 ใน 3 ข้อ (ตอนนี้ ${failCore()}/3)</div>
   <div class="relfx">🛡️ ตัวช่วยลดความเสี่ยง: กองทัพใกล้ชิดรัฐบาล 60+ และราชสำนักใกล้ชิด 60+ ${m<1?`<b class="okq">ตอนนี้ลดความเสี่ยงเหลือ ×${m}</b>`:'(ตอนนี้ยังไม่เข้าเงื่อนไข)'}</div>
   <div class="u-mt8 cstep"><span>🕳️</span>องค์กรอิสระ ${B.n}/7 ถูกแทรกแซง</div>
   <div class="orgrid">${Object.entries(ORGS).map(([k,O])=>`<span class="${capOf(k)?'cap':''}">${O.i} ${O.n}${capOf(k)?` · ปี ${G.capture[k]}`:''}</span>`).join('')}</div>
   <div class="relfx">อำนาจที่กุมได้: 🏢 บริหาร ✅ · 🏛️ นิติบัญญัติ ${B.leg?'✅':'—'} · ⚖️ ตุลาการ ${B.jud?'✅':'—'} · 🔎 องค์กรตรวจสอบ ${B.ovs?'✅':'—'}${B.all?' · <b class="noq">กินรวบครบ</b>':''}</div>
   <p class="sechint">💡 จะมีตัวเลือกแทรกแซงองค์กรอิสระมาคู่กับวาระที่เกี่ยวข้อง ได้ผลเฉพาะหน้า แต่นิติธรรมลด และถ้ากินรวบครบทั้ง 3 อำนาจ ความเสี่ยงรัฐล้มเหลวพุ่งขึ้นมาก</p></div>`; }
function failWarnModal(next){ G.fsWarnPending=false; const S=SEC(), R=failRisk(), L=failParts(), m=failMitig(); const o=document.createElement('div'); o.className='overlay';
  o.innerHTML=`<div class="sheet modal pmemo"><div class="pmhead"><span class="pmav">${S.i}</span><div><b>${secTitle()}</b><small>คำเตือนครั้งเดียว</small></div></div>
   <div class="pmbubble">${sx('"ท่าน{kq} {me}ต้องพูดตรงๆ ประเทศกำลังเข้าสู่ภาวะเสี่ยงรัฐล้มเหลว ถ้ายังปล่อยไว้แบบนี้ วันหนึ่งรัฐอาจไม่เหลือความชอบธรรมพอจะปกครองได้อีก"')}</div>
   <div class="al bad">${L.map(x=>`• ${x[0]}`).join('<br>')}</div>
   <p class="sechint">ทางแก้: ดันภาพลักษณ์และนิติธรรมขึ้น ลดคอร์รัปชัน และหยุดแทรกแซงองค์กรอิสระ · ถ้ากองทัพและราชสำนักใกล้ชิดรัฐบาล 60+ ทั้งคู่ จะช่วยประคองได้มาก ${m<1?`(ตอนนี้ลดความเสี่ยงเหลือ ×${m})`:''}</p>
   <button class="u-w100 btn red" id="fsok">รับทราบ</button></div>`;
  document.body.appendChild(o); o.querySelector('#fsok').onclick=()=>{ o.remove(); next&&next(); }; }
function lateBuiltHtml(){ const L=G.lateBuilt||[]; if(!L.length) return ''; return `<div class="latebox"><h3>🕰️ ผลงานวางรากฐานให้รัฐบาลถัดไป</h3>${L.map(x=>`<div>🏗️ ${esc(x.n)} · เริ่มปีที่ ${x.at} · เปิดใช้ปีที่ ${x.y}</div>`).join('')}<small>สร้างไม่เสร็จในสมัยเรา แต่ประวัติศาสตร์จะจารึกว่ารัฐบาลเราเป็นผู้ริเริ่ม</small></div>`; }
function srChip(d){ return `<span class="srd ${d>0?'up':'dn'}">💞 ความสัมพันธ์ ${d>0?'+':''}${d}</span>`; }
function secReqModal(k){ const R=SECREQ[k], S=SEC(); let N=null; if(k==='news'){ N=pick(SECNEWS); }
  const opts=R.opts(N), title=k==='news'?`${N.i} ${N.t}`:`${R.i} ${R.t}`;
  G.secReqs=G.secReqs||{}; G.secReqs[k]={y:G.year,pend:true,t:title}; G.secReqY=G.year;
  const o=document.createElement('div'); o.className='overlay';
  const draw=()=>{ o.innerHTML=`<div class="sheet modal pmemo srmodal"><div class="pmhead"><span class="pmav">${S.i}</span><div><b>${secTitle()}</b><small>เรื่องส่วนตัวของเลขาฯ · เกิดได้ครั้งเดียว</small></div></div>
    <h2 class="srtitle">${title}</h2><div class="pmbubble">${sx(R.q(N))}</div>
    ${srBar()}
    <div class="dlabel">ท่านจะตอบว่าอย่างไร (ดูผลก่อนตัดสินใจ)</div>
    ${opts.map((c,i)=>{ const why=c.wal&&wallet()<c.wal?`เงินส่วนตัวไม่พอ (เหลือ ${wallet()} ล้าน)`:c.pc&&G.pc<c.pc?whyPC(c.pc):''; return `<button class="opt sropt${why?' cant':''}" data-sr="${i}" ${why?`data-why="${esc(why)}"`:''}><b>${esc(c.t)}</b><span class="srfx">${srChip(c.rel)}<span class="srn">${esc(c.note)}</span></span></button>`; }).join('')}
    <p class="sechint">💞 ถึง ${SR_CLOSE}: เลขาฯ จัดแฟ้มต้นปีให้เอง ความลับรั่วน้อยลง แอบเที่ยวได้ไม่ถูกปาปารัซซีตาม · ⚠️ ถ้าลงถึง ${SR_QUIT}: เลขาฯ ขอลาออก</p></div>`;
   o.querySelectorAll('[data-sr]').forEach(b=>b.onclick=()=>{ if(b.classList.contains('cant')) return; const c=opts[+b.dataset.sr], r0=secRel();
     if(c.fx) for(const s in c.fx) G.s[s]=clamp(G.s[s]+c.fx[s]); if(c.wal) G.wallet=Math.round(((G.wallet??20)-c.wal)*100)/100; if(c.pc) G.pc-=c.pc; if(c.img) G.s.img=clamp(G.s.img+c.img);
     if(c.vacY) G.secVacY=G.year; if(c.sickY){ G.secSickY=G.year; if(G.flow&&G.flow.y===G.year&&!G.flow.started) G.flow=null; } if(c.guard) G.secGuard=true;
     secRelAdd(c.rel); G.secReqs[k]={y:G.year,t:title,ok:c.rel>0,ch:c.t};
     const ok=c.rel>0, line=ok?sx(pick(['"ขอบคุณมากเลย{k}ท่าน {me}จะไม่ลืมเลย 🥹"','"ท่านใจดีที่สุดเลย{k} {me}จะตั้งใจทำงานให้ท่านเต็มที่"','"ซึ้งใจมาก{k} ได้นายแบบท่าน{me}โชคดีจริงๆ"'])):sx(pick(['"...รับทราบ{k}"','"เข้าใจ{k} {me}จะไม่รบกวนท่านเรื่องนี้อีก"','"ค่ะ... ไม่เป็นไร{k}"'.replace('ค่ะ',S.k)]));
     o.innerHTML=`<div class="sheet modal pmemo srmodal"><div class="pmhead"><span class="pmav">${S.i}</span><div><b>${secTitle()}</b><small>${title}</small></div></div>
      <div class="pmbubble">${line}</div><div class="al ${ok?'ok':'bad'}">💞 ความสัมพันธ์กับเลขาฯ ${r0} → ${secRel()} · ${srLv().i} ${srLv().n}</div>
      <p class="sechint">${esc(c.note)}</p><button class="u-w100 btn red" id="srok">รับทราบ</button></div>`;
     o.querySelector('#srok').onclick=()=>{ o.remove(); renderYear(null); }; }); };
  draw(); document.body.appendChild(o); }
function srBar(){ const v=secRel(), L=srLv(); return `<div class="srbar ${L.c}"><div class="srtop"><span>💞 ความสัมพันธ์กับ ${SEC().i} เลขาฯ ${esc(SEC().name)}</span><b>${L.i} ${v}/100 · ${L.n}</b></div><div class="srtrack"><i style="width:${v}%"></i><em style="left:${SR_QUIT}%"></em><em style="left:${SR_CLOSE}%"></em></div></div>`; }

/* ขอลาออก (ครั้งเดียวต่อเกม) */
function secQuitModal(){ G.secQuitAsked=G.year; const S=SEC(), o=document.createElement('div'); o.className='overlay';
  const opts=[{t:'ขึ้นเงินเดือนเท่าตัว พร้อมโบนัสจากกระเป๋านายกฯ',wal:2,note:'💼 เงินส่วนตัว −2 ล้าน · ความสัมพันธ์กลับมาเป็น 45'},{t:'ตั้งเป็นที่ปรึกษาพิเศษนายกฯ และลดงานลง',pc:10,note:'🎖️ ทุนการเมือง −10 · ความสัมพันธ์กลับมาเป็น 45'}];
  o.innerHTML=`<div class="sheet modal pmemo srmodal"><div class="pmhead"><span class="pmav">${S.i}</span><div><b>${secTitle()}</b><small>ซองจดหมายลาออก ✉️ · เกิดได้ครั้งเดียว</small></div></div>
   <h2 class="srtitle">💔 เลขาฯ ${esc(S.name)} ขอลาออก</h2><div class="pmbubble">${sx('"ท่าน{kq} {me}คิดมาหลายคืนแล้ว... ช่วงหลัง{me}รู้สึกว่าท่านไม่เห็นความสำคัญ{me}เลย {me}ขอยื่นใบลาออกตั้งแต่วันนี้นะ{kq}"')}</div>
   ${srBar()}
   <div class="dlabel">ยื่นข้อเสนอให้อยู่ต่อ (ความสัมพันธ์กลับมาที่ 45)</div>
   ${opts.map((c,i)=>{ const why=c.wal&&wallet()<c.wal?`เงินส่วนตัวไม่พอ (เหลือ ${wallet()} ล้าน)`:c.pc&&G.pc<c.pc?whyPC(c.pc):''; return `<button class="opt sropt${why?' cant':''}" data-sq="${i}" ${why?`data-why="${esc(why)}"`:''}><b>${esc(c.t)}</b><span class="srfx"><span class="srn">${esc(c.note)}</span></span></button>`; }).join('')}
   <div class="dlabel">หรือ</div>
   <button class="opt sropt quit" data-sq="q"><b>🚪 ยอมให้ลาออก</b><span class="srfx"><span class="srn">เลขาฯ คนนี้จากไปตลอดกาล ท่านจะได้เลขาฯ คนใหม่ที่มีข้อจำกัดเหมือนตอนเลขาฯ ถูกลอบสังหาร:</span></span>
    <ul class="tlog bad"><li>ไม่มีแฟ้มสรุปต้นปีและคำแนะนำในทุกแท็บ ท่านต้องเปิดดูเอง</li><li>ความลับส่วนตัวรั่วง่ายขึ้น ×1.5 และเสียหายหนักขึ้น ×1.3</li><li>งบความปลอดภัยการเดินทาง ×2 และเสี่ยงถูกลอบทำร้ายมากขึ้น</li><li>ความเครียดไม่ลดเองอีก ต้องพักหรือลาพักร้อนเท่านั้น</li><li>ไม่มีคำขอหรือสิทธิพิเศษจากเลขาฯ อีกตลอดไป</li></ul></button>
   <p class="sechint">⚠️ ถ้าเลขาฯ อยู่ต่อแล้วความสัมพันธ์ลดลงอีก จะไม่ขอลาออกซ้ำ</p></div>`;
  document.body.appendChild(o);
  o.querySelectorAll('[data-sq]').forEach(b=>b.onclick=()=>{ if(b.classList.contains('cant')) return; const v=b.dataset.sq;
    if(v==='q'){ const old=SEC(); G.sec0={...G.sec,name:old.name}; G.secDead=true; G.secQuit=true; G.secDeadY=G.year; const gs=Object.keys(SECG), g=pick(gs); G.sec={g,name:pick(SECNAMES[g]||SECNAMES.f),locked:true}; stressAdd(8); G.flow=null; ach(`${old.name} เลขาฯ ส่วนตัวลาออก`,false); o.remove(); renderYear(null); secNewsSet('quit'); return; }
    const c=opts[+v]; if(c.wal) G.wallet=Math.round(((G.wallet??20)-c.wal)*100)/100; if(c.pc) G.pc-=c.pc; G.secRel=45; G.secKept=c.t;
    o.innerHTML=`<div class="sheet modal pmemo srmodal"><div class="pmhead"><span class="pmav">${S.i}</span><div><b>${secTitle()}</b></div></div><div class="pmbubble">${sx('"...ท่านพูดขนาดนี้ {me}จะอยู่ต่อ{k} แต่ขอให้ท่านใส่ใจกันมากกว่านี้นะ{kq}"')}</div><div class="al ok">💞 ความสัมพันธ์กลับมาเป็น 45</div><button class="u-w100 btn red" id="srok">รับทราบ</button></div>`;
    o.querySelector('#srok').onclick=()=>{ o.remove(); renderYear(null); }; }); }
function secAutoModal(L){ G.secAutoY=G.year; const S=SEC(), o=document.createElement('div'); o.className='overlay';
  o.innerHTML=`<div class="sheet modal pmemo srmodal"><div class="pmhead"><span class="pmav">${S.i}</span><div><b>${secTitle()}</b><small>💞 สิทธิพิเศษเมื่อสนิทมาก · แฟ้มที่เลขาฯ เตรียมไว้ให้แล้ว</small></div></div>
   <div class="pmbubble">${sx('"เช้านี้{me}เคลียร์แฟ้มให้ท่านแล้ว{k} เลือกแบบคุ้มที่สุดไว้ให้ ท่านแค่เซ็นยืนยันก็พอ ☕"')}</div>
   <ul class="tlog">${L.map(x=>`<li>${x.i} ${esc(x.t)}</li>`).join('')}</ul>
   <button class="u-w100 btn red" id="saok">✅ ยืนยันทั้งหมดตามที่เลขาฯ จัดให้</button>
   <button class="u-w100 u-mt6 btn ghost" id="sano">ไม่เป็นไร ปีนี้ขอจัดการเอง</button></div>`;
  document.body.appendChild(o);
  o.querySelector('#saok').onclick=()=>{ o.remove(); let n=0; L.forEach(x=>{ const g0=saSig(); try{ x.run(); }catch(e){} if(saSig()!==g0) n++; }); G.flow=null; G.flash=`${S.i} เลขาฯ จัดการให้แล้ว ${n} เรื่อง`; renderYear(null); };
  o.querySelector('#sano').onclick=()=>o.remove(); }


/* แผงในแท็บส่วนตัว */
function secRelPanel(){ if(G.preElection) return ''; if(G.secDead) return `<div class="tabdiv">👩‍💼 เลขาฯ ส่วนตัว</div><div class="al warn">${G.secQuit?`🚪 เลขาฯ ${esc((G.sec0||{}).name||'')} ลาออกไปแล้ว`:`🕯️ เลขาฯ ${esc((G.sec0||{}).name||'')} จากไปแล้ว`} · ระบบความสัมพันธ์และคำขอของเลขาฯ ปิดตลอดไป</div>`;
  const D=G.secReqs||{}, H=Object.values(D).filter(x=>!x.pend), c=secClose();
  return `<div class="tabdiv">👩‍💼 เลขาฯ ส่วนตัว</div><div class="srpanel">${srBar()}
   <ul class="srtiers"><li class="${c?'on':''}">💞 <b>${SR_CLOSE} ขึ้นไป สนิทมาก</b>: ${c?'✅ ใช้อยู่':'ยังไม่ถึง'}<br><small>· ต้นปีเลขาฯ จัดแฟ้มบางเรื่องให้เอง (งบ ครม. วันพัก) แบบคุ้มที่สุด ท่านแค่กดยืนยัน<br>· ความลับส่วนตัวรั่วน้อยลง ×0.6<br>· แอบเที่ยวระหว่างเยือนต่างประเทศได้ ไม่ถูกปาปารัซซีตาม</small></li>
   <li class="${secRel()<=SR_QUIT+15?'warn':''}">⚠️ <b>${SR_QUIT} หรือต่ำกว่า</b>: เลขาฯ ยื่นใบลาออกทันที (ครั้งเดียว${G.secQuitAsked?' · ใช้ไปแล้ว':''})<br><small>· ต้องยื่นข้อเสนอหนักให้อยู่ต่อ ถ้ายอมให้ออก ระบบเลขาฯ ปิดตลอดไป</small></li></ul>
   <p class="sechint">ความสัมพันธ์ขึ้นลงจากการตอบคำขอส่วนตัวของเลขาฯ (ขึ้นเงินเดือน ลาพักร้อน ลาป่วย งบคุ้มกัน ข่าวส่วนตัว) แต่ละเรื่องเกิดได้ครั้งเดียวตลอดการดำรงตำแหน่ง${G.secGuard?' · 🛡️ อนุมัติงบคุ้มกันแล้ว โอกาสเลขาฯ ถูกลอบสังหาร ×0.4':''}${G.secVacY===G.year?' · 🏝️ ปีนี้เลขาฯ ลาพักร้อน':''}${G.secSickY===G.year?' · 🤒 ปีนี้เลขาฯ ลาป่วย สรุปงานน้อยลง':''}</p>
   ${H.length?`<div class="srhist">${H.map(x=>`<span class="srh ${x.ok?'ok':'no'}">${x.ok?'✅':'❌'} ${esc(x.t)} · ปี ${x.y}</span>`).join('')}</div>`:''}</div>`; }
function walletPanel(){ const w=wallet(), d=Math.round((G.walletDirty||0)*10)/10, c=Math.round((w-d)*10)/10, L=(G.walletLog||[]).slice(-6).reverse(), nos=G.nosalT===nosalTerm();
  return `<div class="tabdiv">💼 กระเป๋านายกฯ</div><div class="wbox ${d>0?'dirty':''}"><div class="wtop"><b>💼 ${w} ล้านบาท</b><span>✅ สะอาด ${c} · ${d>0?`<b class="noq">🕳️ ไม่สะอาด ${d}</b>`:'🕳️ ไม่สะอาด 0'}</span></div>
   <div class="wbar"><i style="width:${w>0?Math.min(100,Math.max(0,c/w*100)):100}%"></i><em style="width:${w>0?Math.min(100,d/w*100):0}%"></em></div>
   <ul class="wlist"><li>➕ เงินเดือนนายกฯ ปีละ ${PMSALY} ล้าน${nos?' (ตอนนี้งดรับ)':''}</li><li>➕ เงินใต้โต๊ะจากทางเลือกสีเทาที่ระบุ 💼 (เช่น ตั๋วช้าง ฮั้วประมูล ส่วย ค่านายหน้า ตัดงบงานใหญ่)</li><li>➖ ใช้จ่าย: ลาพักร้อน งานวันเกิด ลาป่วยแบบจ่ายเอง คำขอของเลขาฯ</li>
    <li>🔎 โอกาสฝ่ายค้านยื่นตรวจทรัพย์สินปีนี้ ~${Math.round(auditP()*100)}%${d>0?' · ถ้าตรวจเจอ: เงินไม่สะอาดถูกยึด ภาพลักษณ์ −8 ความนิยม −6 และนับเป็นใบเตือนจริยธรรม':''}</li></ul>
   ${L.length?`<div class="wlog">${L.map(x=>`<span class="${x.dirty?'bad':x.v<0?'ok':''}">ปี ${x.y} · ${esc(x.t)} ${x.v>0?'+':''}${x.v}</span>`).join('')}</div>`:''}
   ${d>0?`<button class="u-w100 u-mt6 btn ghost" data-dret="1">🧺 คืนเงินไม่สะอาด ${d} ล้านเข้าคลังแบบนิรนาม (คลัง +${Math.round(d/3*10)/10} คอร์รัปชัน −1 ความเสี่ยงถูกตรวจกลับเป็นปกติ)</button>`:''}</div>`; }
function dmModal(){ const d=Math.round((G.walletDirty||0)*10)/10, S=SEC(), R=dmLowReg(); G.dmY=G.year; const o=document.createElement('div'); o.className='overlay';
  const opts=[
   {k:'ret',t:'🧺 คืนเงินเข้าคลังแบบนิรนาม',n:`คลัง +${Math.round(d/3*10)/10} · คอร์รัปชัน −1 · กระเป๋า −${d} · ความเสี่ยงถูกตรวจกลับเป็นปกติ · ปลอดภัยที่สุด`},
   {k:'proj',t:`🏗️ ลงทุนโครงการเล็กใน${R.n}ผ่านมูลนิธิ`,n:`ฐานเสียง${R.n} +5 · กระเป๋า −${d} · เสี่ยงฝ่ายค้านขุดเจอ ${Math.round(dmDetectP(.2)*100)}% (ถ้าเจอ: ปีหน้าถูกยื่นตรวจและอภิปรายไม่ไว้วางใจ)`},
   {k:'gift',t:'🎁 แจกเงินช่วยชาวบ้านช่วงเทศกาล',n:`ความนิยม +2 ฐานเสียงทุกภาค +2 · กระเป๋า −${d} · เสี่ยงถูกแฉ ${Math.round(dmDetectP(.35)*100)}% (ถ้าเจอ: ปีหน้าถูกยื่นตรวจและอภิปรายไม่ไว้วางใจ)`},
   {k:'keep',t:'💼 เก็บไว้ก่อน',n:`ไม่เปลี่ยนอะไร · โอกาสถูกตรวจทรัพย์สินปีนี้ ~${Math.round(auditP()*100)}%`}];
  o.innerHTML=`<div class="sheet modal pmemo srmodal"><div class="pmhead"><span class="pmav">${S.i}</span><div><b>${secTitle()}</b><small>แฟ้มลับต้นปี 🤫 · เรื่องเงินในกระเป๋าท่าน</small></div></div>
   <div class="pmbubble">${sx('"ท่าน{kq} ในกระเป๋าท่านมีเงินที่ไม่สะอาดอยู่ '+d+' ล้าน ฝ่ายค้านเริ่มส่งคนสืบแล้ว{k} ปีนี้ท่านจะจัดการยังไงดี"')}</div>
   ${opts.map(c=>`<button class="opt sropt" data-dm="${c.k}"><b>${c.t}</b><span class="srfx"><span class="srn">${c.n}</span></span></button>`).join('')}
   ${capOf('nacc')?'<p class="sechint">🔎 ท่านมีคนใน ป.ป.ช. โอกาสถูกแฉลดลงครึ่งหนึ่งแล้ว</p>':''}</div>`;
  document.body.appendChild(o);
  o.querySelectorAll('[data-dm]').forEach(b=>b.onclick=()=>{ const k=b.dataset.dm; let msg='';
    if(k==='ret'){ dirtyReturn(); msg=G.flash; }
    else if(k==='proj'||k==='gift'){ G.wallet=Math.round(((G.wallet??20)-d)*100)/100; G.walletDirty=0; (G.walletLog=G.walletLog||[]).push({y:G.year,t:k==='proj'?`ลงทุนโครงการใน${R.n}ผ่านมูลนิธิ`:'แจกเงินช่วงเทศกาล',v:-d});
      if(k==='proj'){ bumpRegion({[R.id]:3}); msg=`🏗️ ใช้เงิน ${d} ล้านทำโครงการใน${R.n} ฐานเสียง +5`; } else { G.s.pop=clamp(G.s.pop+2); bumpRegion(Object.fromEntries(REGIONS.map(x=>[x.id,1]))); msg=`🎁 แจกเงิน ${d} ล้านช่วงเทศกาล ความนิยม +2`; }
      if(Math.random()<dmDetectP(k==='proj'?.2:.35)){ G.dmExpose={y:G.year+1,amt:d,how:k}; msg+=' · ⚠️ มีคนถ่ายรูปไว้ได้…'; } }
    else msg='💼 เก็บเงินไว้ก่อน';
    o.remove(); G.flash=msg; renderYear(null); }); }
function fundPanel(){ if(G.s.cash>=FUND_LOW&&!(G.fundTake||[]).length) return ''; const T=G.fundTake||[], can=G.s.cash<FUND_LOW&&G.fundY!==G.year;
  return `<h3>🕳️ โยกเงินกองทุนมาใช้ (ไม่โปร่งใส)</h3><p class="sechint">ใช้ได้เมื่อเงินคลังต่ำกว่า ${FUND_LOW} (ตอนนี้ ${Math.round(G.s.cash)}) · ปีละ 1 กองทุน · แต่ละกองทุนโยกได้ครั้งเดียว · ผลข้างล่างคือสิ่งที่จะเกิดถ้าถูกตรวจเจอ${capOf('oag')?' · 🧮 ท่านมีคนใน สตง. โอกาสถูกเจอลดครึ่งหนึ่ง':''}</p>
   <div class="ptable">${FUNDS.map(F=>{ const t=T.find(x=>x.id===F.id); return `<button class="opt${t?cant(t.found?'ถูกตรวจเจอแล้ว':'โยกไปแล้ว'):!can?cant(G.s.cash>=FUND_LOW?'คลังยังไม่ต่ำพอ':'โยกไปแล้วปีนี้'):''}" data-fund="${F.id}"><b>${F.i} ${F.n} · 💸 +${F.amt}</b><span class="mini">${t?(t.found?`🚨 ถูกเจอปีที่ ${t.found}`:`โยกแล้วปีที่ ${t.y} · ยังไม่ถูกเจอ`):`คอร์รัปชัน +${F.fx.cor}${F.fx.law?' นิติธรรม '+F.fx.law:''} · เสี่ยงถูกเจอปีละ ${Math.round(fundDetect(F)*100)}%`}</span><span class="mini noq">ถ้าถูกเจอ: ${F.t} · ${fxT(F.found)} · ปีถัดไปถูกแฉและอภิปรายไม่ไว้วางใจ</span></button>`; }).join('')}</div>`; }
function ethPanel(){ const n=G.strikes||0, L=(G.strikeLog||[]).slice(-5).reverse();
  return `<div class="tabdiv">📛 ใบเตือนจริยธรรม</div><div class="ethbox ${n>=2?'bad':n?'warn':''}"><div class="wtop"><b>⚖️ ${n} ใบ</b><span>${n>=2?'🔴 ถูกยื่นศาลรัฐธรรมนูญได้ทุกครั้งที่ได้ใบใหม่':n?'🟡 อีก 1 ใบจะถูกยื่นศาลให้พ้นตำแหน่ง':'🟢 ยังสะอาด'}</span></div>
   <div class="ethdots">${[0,1,2,3].map(i=>`<i class="${i<n?'on':''}${i===1?' line':''}"></i>`).join('')}<small>เส้นแดงคือครบ 2 ใบ</small></div>
   <ul class="wlist"><li>📌 ได้ใบเตือนจาก: ตัวเลือกที่มีป้าย ⚖️ (เช่น โกหกเรื่องส่วนตัว ใช้อำนาจเอื้อคนใกล้ชิด) แล้วผลออกมาไม่ดี · ป.ป.ช. ตรวจเจอเงินไม่สะอาด · โครงการที่ล็อกสเปกถล่ม · ถูกแฉเส้นทางเงิน</li>
    <li>⚖️ เกณฑ์: ครบ 2 ใบขึ้นไป ทุกครั้งที่ได้ใบใหม่ ผู้ร้องจะยื่นศาลรัฐธรรมนูญให้นายกฯ พ้นตำแหน่ง ถ้าแพ้คดี ท่านพ้นตำแหน่งทันที</li>
    <li>🎲 ถ้าถูกยื่นตอนนี้ โอกาสรอดราว ${Math.round(ethOustP()*100)}% (ยิ่งมีใบเตือนมาก โอกาสยิ่งน้อย · นิติธรรมสูงช่วย${capOf('cc')?' · มีคนในศาล +25%':' · ยึดศาลรัฐธรรมนูญได้ +25%'})</li>
    <li>😣 ใบเตือนแต่ละใบทำให้ความเครียดขึ้นทุกปี +2</li><li>🔄 ใบเตือนรีเซ็ตเป็น 0 ทุกครั้งหลังเลือกตั้ง (ประชาชนให้โอกาสใหม่)</li><li>🕵️ เมื่อถูกกล่าวหา ท่านจะรู้ความจริงอยู่คนเดียว ถ้าบริสุทธิ์และนิติธรรมสูง องค์กรอิสระจะตัดสินเป็นธรรม ถ้าทำจริงแล้วโกหก สื่อเสรีขุดเจอง่าย การยอมรับผิดตรงๆ ได้ 1 ใบแต่ไม่บานปลาย</li></ul>
   ${L.length?`<div class="wlog">${L.map(x=>`<span class="bad">ปี ${x.y} · ${esc(x.t)}</span>`).join('')}</div>`:''}</div>`; }
function mobify(e){ if(!e||e.system||e.campaign||e.urgent||!e.c||!e.c.length||e.mob) return e; e.mob=true; e.urgent=25; e.cat='🚨 วาระฉุกเฉินแห่งชาติ · ม็อบ';
  e.late={t:'ไม่ได้ตัดสินใจทันเวลา',k:'nation',pc:0,fx:{stab:-5,pop:-3,img:-1},h:'ม็อบยืดเยื้อ ปะทะเจ้าหน้าที่หน้าทำเนียบ',r:'รัฐบาลไม่มีคำตอบให้ผู้ชุมนุม ความรุนแรงลุกลาม สื่อทั่วโลกรายงานสด'};
  if(resignOk()&&/ลาออก/.test((e.d||'')+(e.title||''))) e.c=[...e.c,resignChoice()]; return e; }
function groupTab(){ if(typeof document==='undefined') return; const G2=TABGROUP[yearTab]; const D=[...document.querySelectorAll('.sheet details')].filter(d=>d.querySelector(':scope > summary'));
  if(yearTab==='gov'){ const f=D.find(d=>d.querySelector('summary').textContent.trim().startsWith('🏚️')), s=D.find(d=>d.querySelector('summary').textContent.trim().startsWith('🏛️ วุฒิสภา')); if(f&&s&&!document.querySelector('.tabdiv.tdfail')){ s.after(f); f.insertAdjacentHTML('beforebegin','<div class="tabdiv tdfail">🕳️ องค์กรอิสระและความเสี่ยงรัฐล้มเหลว</div>'); } return; }
  if(!G2||document.querySelector('.tabdiv.tdg')) return; const used=new Set(); let anchor=null;
  G2.forEach(([t,pre])=>{ const L=D.filter(d=>!used.has(d)&&pre.some(p=>d.querySelector('summary').textContent.trim().startsWith(p))); if(!L.length) return; L.forEach(d=>used.add(d));
    const hd=document.createElement('div'); hd.className='tabdiv tdg'; hd.textContent=t; if(!anchor){ L[0].before(hd); } else anchor.after(hd); let last=hd; L.forEach(d=>{ last.after(d); last=d; }); anchor=last; }); }
function szPickModal(after){ const o=document.createElement('div'); o.className='overlay';
  o.innerHTML=`<div class="sheet modal"><div class="memo-head"><div><small>นโยบายหาเสียง</small><h2>🗺️ เลือกภาคที่จะเป็นเขตปกครองพิเศษ</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
   <p class="sechint">ภาคที่เลือกได้คะแนนหาเสียงสูง แต่ภาคอื่นอาจน้อยใจเล็กน้อย ถ้าทำสำเร็จ ภาคนั้นได้ผลถาวรทุกปี · กองทัพและฝ่ายอนุรักษนิยมจะไม่พอใจ</p>
   <div class="ptable">${SZREG.map(r=>`<button class="opt" data-szr="${r}"><b>${RG[r].icon} เขตปกครองพิเศษ${RG[r].n}</b><span class="mini">หาเสียง: ${RG[r].icon}+7 ภาคอื่น −1 · ถ้าทำสำเร็จทุกปี: ฐานเสียง${RG[r].n} +2 เศรษฐกิจ +0.2 · ${SZFX[r]}</span></button>`).join('')}</div></div>`;
  document.body.appendChild(o); o.querySelector('[data-close]').onclick=()=>o.remove();
  o.querySelectorAll('[data-szr]').forEach(b=>b.onclick=()=>{ const r=b.dataset.szr; G.szPick=r; const P=PRD.szone; P.n=`เขตปกครองพิเศษ${RG[r].n}`; P.camp=Object.fromEntries(REGIONS.filter(x=>x.id!=='bkk').map(x=>[x.id,x.id===r?7:-1])); o.remove(); after&&after(); }); }
/* เลือกคนรักษาการและระยะเวลายืดเลือกตั้ง */
function proxyModal(){ G.proxyPending=false; const mx=Math.max(1,pxMaxDelay()); let sel={c:null,d:mx}; const S=SEC(), o=document.createElement('div'); o.className='overlay';
  const draw=()=>{ o.innerHTML=`<div class="sheet modal cabsheet"><div class="memo-head"><div><small>ลาออกแต่ยังคุมเกม</small><h2>🎭 เลือกรองนายกฯ รักษาการ</h2></div></div>
   <p class="sechint">ท่านลาออกในปีที่ ${G.year} · ระหว่างนี้ทุกวาระจะเลือกได้ไม่เกินจำนวนที่รักษาการยอม และมีป้ายบอกว่ารักษาการอยากเลือกข้อไหน · ทำตามจะชักใยได้นาน ขัดใจบ่อยจะสะสมความกระด้างกระเดื่อง จนอาจหักหลังและเปิดแฟ้มเรื่องฉาวเล่นงานท่าน</p>
   <div class="dlabel">1. ใครจะนั่งรองนายกฯ รักษาการ (ยิ่งไกลตัว ยิ่งเลือกได้น้อยข้อ และยิ่งหักหลังง่าย)</div>
   <div class="ptable">${Object.entries(PROXYC).map(([k,C])=>`<button class="opt ${sel.c===k?'sel':''}" data-pxc="${k}"><b>${C.i} ${C.n} · ${C.role}</b><span class="mini">${C.d}</span><span class="mini">🗳️ เลือกได้ไม่เกิน ${C.max} ข้อต่อวาระ · 🤝 ความภักดีเริ่มต้น ${C.loyal} · แนวทาง${C.ideo?` <b>${C.ideo}</b>`:''}: ${C.like.map(x=>TAGS[x]||x).join(' ')} · ผลทุกปี: ${fxT(C.yfx)}${C.bur?` · ระบบราชการ ${C.bur>0?'+':''}${C.bur}`:''}</span></button>`).join('')}</div>
   <div class="al warn">🗳️ ยืดเลือกตั้งจนครบสมัยนี้: <b>${mx} ปี</b> · เลือกตั้งปลายปีที่ ${G.year+mx} ตามปฏิทินเดิม (ไม่มีเลือกตั้งก่อนกำหนด ระบบ 4 สมัย 16 ปีและโครงการระยะยาวเดินต่อตามปกติ)</div>
   <button class="u-w100 u-mt10 btn red" id="pxok" ${sel.c?'':'disabled'}>${sel.c?`🎭 ตั้ง${PROXYC[sel.c].n}รักษาการ ${mx} ปี`:'เลือกคนรักษาการก่อน'}</button></div>`;
   o.querySelectorAll('[data-pxc]').forEach(b=>b.onclick=()=>{ sel.c=b.dataset.pxc; draw(); });
   o.querySelectorAll('[data-pxd]').forEach(b=>b.onclick=()=>{ sel.d=+b.dataset.pxd; draw(); });
   o.querySelector('#pxok').onclick=()=>{ if(!sel.c) return; const C=PROXYC[sel.c]; G.proxy={c:sel.c,till:G.year+sel.d,def:0,loyal:C.loyal,y0:G.year,early:G.year+sel.d<Math.ceil(G.year/4)*4,warn:0}; G.proxyTill=G.proxy.till; (G.turnEvents||[]).slice(evIndex+1).forEach(pxApply); o.remove(); G.flash=`🎭 ${C.n}รับตำแหน่งรองนายกฯ รักษาการ · เลือกตั้งปลายปีที่ ${G.proxy.till}`; (typeof evIndex!=='undefined'&&G.turnEvents&&evIndex<G.turnEvents.length&&$app.querySelector('.ch'))?renderEvent():renderYear(null); }; };
  draw(); document.body.appendChild(o); }
function pxBar(){ const P=G.proxy; if(!P) return ''; const v=Math.min(100,Math.round(P.def/P.loyal*100)); return `<div class="srbar ${v>=100?'bad':v>=60?'warn':'good'}"><div class="srtop"><span>😤 ความกระด้างกระเดื่องของรองนายกฯ รักษาการ</span><b>${P.def}/${P.loyal}</b></div><div class="srtrack"><i style="width:${v}%;background:linear-gradient(90deg,#d49a2a,#c0392b)"></i></div></div>`; }
/* แถบเตือนจากเลขาฯ เมื่อความกระด้างกระเดื่องอันตราย */
function pxWarnBar(){ if(!pxOn()) return ''; const P=G.proxy, C=pxC(), r=P.def/P.loyal; if(r<.6) return ''; const lv=r>=1?'bad':'warn', who=G.secDead?'🕵️ คนสนิทรายงาน':`${SEC().i} ${secN()} เตือน`;
  return `<div class="pxwarn ${lv}"><b>${who}: ${r>=1?`${C.n}พร้อมหักหลังแล้ว! โอกาส ${Math.round(pxRisk()*100)}% ต่อปี`:`${C.n}เริ่มกระด้างกระเดื่อง`}</b><div class="srtrack"><i style="width:${Math.min(100,Math.round(r*100))}%"></i></div><small>😤 ${P.def}/${P.loyal} · ${r>=1?(pxDirt()?'ถ้าหักหลัง ท่านถูกดำเนินคดี พ้นตำแหน่ง':'ถ้าหักหลัง จะยุบสภาเลือกตั้งใหม่'):'เลือกตามที่รักษาการอยากได้เพื่อลดลง'}</small></div>`; }
/* แจ้งเด่นๆ หลังตัดปี */
function jumpModal(){ const J=G.jumpMsg; G.jumpMsg=null; const o=document.createElement('div'); o.className='overlay'; o.innerHTML=`<div class="sheet modal jumpm"><div class="jumpic annicon">⏩</div><h2 class="annh">ปีที่ ${J.sk.join(', ')} ถูกตัดทิ้ง</h2><p>เพราะมีการเลือกตั้งก่อนกำหนด รัฐบาลใหม่เริ่ม <b>สมัยที่ ${Math.ceil(J.to/4)} ปีแรก</b> ทันที (ปีที่ ${J.to} จาก 16 ปี)</p>
  <div class="al warn">⏳ เวลาที่เหลือก่อนครบ 16 ปี: <b>${J.left} ปี</b> จาก 16 ปี · โครงการก่อสร้างนับปีตามปฏิทิน จึงเสร็จเร็วขึ้นตามปีที่ถูกข้าม แต่งานระดับโลกที่ตรงกับปีที่ถูกตัดจะเลื่อนมาจัดปีนี้ · เวลาที่เหลือคือเวลาวางแนวทางของประเทศ</div>
  <button class="u-w100 btn red" id="jmok">รับทราบ</button></div>`; document.body.appendChild(o); o.querySelector('#jmok').onclick=()=>o.remove(); }
function attachSearch(container,itemSel,ph){ if(!container||container.querySelector(':scope > .usrch')) return; const wrap=document.createElement('div'); wrap.className='usrch'; wrap.innerHTML=`<input type="text" placeholder="🔍 ${ph}" autocomplete="off"><small></small>`; container.prepend(wrap); const inp=wrap.querySelector('input'), info=wrap.querySelector('small');
  inp.oninput=()=>{ const q=inp.value.trim(); let n=0, rel=0; container.querySelectorAll(itemSel).forEach(it=>{ const m=smartMatch(q,it.textContent); it.style.display=m?'':'none'; it.classList.toggle('usrel',m===1&&!!q); if(m===2) n++; else if(m===1) rel++; }); info.textContent=q?(n||rel?`พบ ${n} รายการ${rel?` · ใกล้เคียง ${rel}`:''}`:'ไม่พบ ลองคำอื่น'):''; }; }
function realYText(root){ if(!root||!G||G.preElection===undefined) return; const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); const L=[]; while(w.nextNode()){ const v=w.currentNode.nodeValue; if((v.includes('ปีที่')&&RYRE.test(v))||/เสร็จปี \d/.test(v)) L.push(w.currentNode); RYRE.lastIndex=0; } L.forEach(n=>{ n.nodeValue=n.nodeValue.replace(RYRE,(_,a,b,y)=>`${a}${b||''}ปีที่ ${y} (พ.ศ. ${realY(+y)})`).replace(/เสร็จปี (\d{1,2})(?!\d)(?! ?\(พ)/g,(_,y)=>`เสร็จปีที่ ${y} (พ.ศ. ${realY(+y)})`); }); }
function refreshFlowBar(){ if(typeof document==='undefined'||!document.getElementById('ytabs')) return; const y=window.scrollY; renderYear(null); window.scrollTo(0,y); }
function taskBook(){ const T=[]; if(!G||!G.s) return T; const M=flowMarks(); let recs=[]; try{ recs=yearRecs(alerts(),(G.promises||[]).filter(p=>!p.done).length); }catch(e){}
  recs.forEach(r=>{ const k=recKey(r), cabOk=r.tab==='cab'&&!r.sec&&G.cabDoneY===G.year; const st=M[k]==='done'||cabOk?'done':M[k]==='skip'?'later':'att'; T.push({g:st,i:r.i,t:(st==='done'?'จัดการแล้วปีนี้: ':'')+r.t,go:r.tab,sec:r.sec||'',el:r.el||'',src:'📂 แฟ้มเลขา'}); });
  (G.promises||[]).forEach(p=>{ const P=PRD[p.id]; if(!P) return; if(p.done) T.push({g:'done',i:P.icon,t:`สัญญา "${P.n}" ทำสำเร็จแล้ว`,src:'📜 สัญญาหาเสียง'});
    else if((G.promBill||{})[p.id]===G.year) T.push({g:'run',i:P.icon,t:`สัญญา "${P.n}" ยื่นร่างเข้าสภาแล้ว รอโหวตในแฟ้มวาระปีนี้`,src:'📜 สัญญาหาเสียง'});
    else if(!recs.some(r=>r.prom&&String(r.t).includes(P.n))) T.push({g:'idle',i:P.icon,t:`สัญญา "${P.n}" ยังไม่เริ่ม (ให้ไว้ปีที่ ${p.made})`,go:'pol',sec:'📜',el:`[data-prid="${p.id}"]`,src:'📜 สัญญาหาเสียง'}); });
  (G.projects||[]).forEach(p=>{ const P=PD[p.id]; if(P) T.push({g:'run',i:P.icon,t:`${P.title} กำลังสร้าง · เสร็จปีที่ ${p.start+P.years}`,go:'inv',sec:'🏗️',src:'🏗️ โครงการ'}); });
  (G.missions||[]).forEach(m=>{ const D=MD[m.id]; if(D) T.push({g:'run',i:D.icon,t:`${D.title} · ขั้นที่ ${m.stage}/${D.stages.length}`,go:'inv',src:'🎯 ภารกิจ'}); });
  (G.infra||[]).filter(x=>!x.done).forEach(x=>T.push({g:'run',i:x.type==='mway'?'🛣️':'🚈',t:`${x.name} กำลังสร้าง · เปิดใช้ปีที่ ${x.at}`,go:'inv',sec:'🚄',src:'🚄 คมนาคม'}));
  (G.hosts||[]).filter(h=>!h.closed).forEach(h=>T.push({g:'run',i:'🏟️',t:`${HOSTN[h.item]||'งานใหญ่'} ที่${(SITES[h.site]||{}).n||''} · จัดงานปีที่ ${h.due}`,go:'inv',sec:'🏟️',src:'🏟️ เจ้าภาพ'}));
  Object.entries(G.pDone||{}).forEach(([id,v])=>{ if(PD[id]) T.push({g:'done',i:PD[id].icon,t:`${PD[id].title} สร้างเสร็จ${v&&v.q<0?' (ได้ผลไม่เต็มที่)':''}`,src:'🏗️ โครงการ'}); });
  Object.entries(G.mDone||{}).forEach(([id,v])=>{ if(MD[id]&&v==='win') T.push({g:'done',i:MD[id].icon,t:`${MD[id].title} สำเร็จ`,src:'🎯 ภารกิจ'}); });
  if(G.milReform) T.push({g:'done',i:'🪖',t:'ปฏิรูปกองทัพสำเร็จ',src:'🏛️ ปฏิรูปใหญ่'}); if(G.charterDone) T.push({g:'done',i:'📜',t:'แก้รัฐธรรมนูญทั้งฉบับสำเร็จ',src:'🏛️ ปฏิรูปใหญ่'});
  if(G.sen&&G.sen.type==='none') T.push({g:'done',i:'🏛️',t:'ยกเลิกวุฒิสภาสำเร็จ',src:'🏛️ ปฏิรูปใหญ่'}); try{ if(royReformed()) T.push({g:'done',i:'👑',t:'ปฏิรูปสถาบันสำเร็จ',src:'🏛️ ปฏิรูปใหญ่'}); }catch(e){}
  return T; }
function tbCount(){ try{ const T=taskBook(); return {att:T.filter(x=>x.g==='att').length,run:T.filter(x=>x.g==='run').length,done:T.filter(x=>x.g==='done').length}; }catch(e){ return {att:0,run:0,done:0}; } }
function taskBookModal(focus){ document.querySelectorAll('.tbov').forEach(x=>x.remove()); const T=taskBook(), onYear=!!document.getElementById('ytabs'); const o=document.createElement('div'); o.className='overlay tbov';
  o.innerHTML=`<div class="sheet modal"><div class="memo-head"><div><small>รวมทุกงานไว้ที่เดียว · อัปเดตจากสถานะจริงทุกครั้งที่เปิด</small><h2>📒 สมุดงานนายกฯ · ปีที่ ${G.year}</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
   <div class="tbfil">${[['all','ทั้งหมด']].concat(TBG.map(g=>[g[0],g[1].split(' ')[0]+' '+T.filter(x=>x.g===g[0]).length])).map(([k,n])=>`<button class="lvb ${k===(focus||'all')?'on':''}" data-tbf="${k}">${n}</button>`).join('')}</div>
   ${onYear?'':'<p class="sechint">ตอนนี้อยู่ระหว่างแฟ้มวาระ ปุ่ม "ไปที่จุดนี้" จะใช้ได้ที่หน้ารายงานต้นปี</p>'}
   ${TBG.map(([g,n,dsc])=>{ const L=T.filter(x=>x.g===g); if(!L.length) return ''; return `<div class="tbgrp" data-tbg="${g}"><div class="dlabel">${n} (${L.length}) <small>${dsc}</small></div>${L.map(x=>`<div class="tbit ${g}"><span>${x.i||'•'}</span><div><b>${esc(x.t)}</b><small>${esc(x.src||'')}</small></div>${x.go&&onYear&&g!=='done'?`<button class="lvb" data-tgo="${x.go}" data-tsec="${esc(x.sec||'')}" data-tel="${esc(x.el||'')}">ไปที่จุดนี้ →</button>`:''}</div>`).join('')}</div>`; }).join('')||'<p>ยังไม่มีงานค้าง</p>'}
   </div>`;
  document.body.appendChild(o); o.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>o.remove());
  const fil=k=>{ o.querySelectorAll('[data-tbf]').forEach(b=>b.classList.toggle('on',b.dataset.tbf===k)); o.querySelectorAll('.tbgrp').forEach(g=>g.style.display=k==='all'||g.dataset.tbg===k?'':'none'); }; fil(focus||'all');
  o.querySelectorAll('[data-tbf]').forEach(b=>b.onclick=()=>fil(b.dataset.tbf));
  o.querySelectorAll('[data-tgo]').forEach(b=>b.onclick=()=>{ o.remove(); yearTab=b.dataset.tgo; renderYear(null); setTimeout(()=>flowLocate({el:b.dataset.tel,sec:b.dataset.tsec}),150); }); }

/* ---- 169) หน้าต่างซ้อน: อันล่าสุดอยู่บนสุดเสมอ · ปิดด้วย Esc/แตะพื้นหลัง (เฉพาะที่มีปุ่มปิด) · ไม่ซ้อนหน้าต่างเดิมซ้ำ ---- */
function ovStack(){ const L=[...document.querySelectorAll('body > .overlay')]; L.forEach((o,i)=>{ o.style.zIndex=50+i; o.classList.toggle('ovunder',i<L.length-1); });
  const seen={}; for(let i=L.length-1;i>=0;i--){ const o=L[i], h=o.querySelector('h2'), k=(o.className.replace(/ovunder/,'').trim())+'|'+(h?h.textContent.trim():''); if(h&&seen[k]&&o.querySelector('[data-close],#flx')){ o.remove(); continue; } seen[k]=1; }
  document.documentElement.classList.toggle('ovopen',L.length>0); }
function ovCloseTop(){ const L=[...document.querySelectorAll('body > .overlay')]; const o=L.pop(); if(!o) return false; const c=o.querySelector('.memo-head [data-close],:scope > .sheet > [data-close],#flx,[data-x],[data-close][aria-label="ปิด"],.hbtn[data-close],button[aria-label="ปิด"]'); if(c){ c.click(); return true; } return false; }
function maraPanel(){ const done=G.maraY===G.year; return `<h3>🏃 รัฐจัดวิ่งมาราธอน <small class="hsub">ปีละ 1 ครั้ง · 🎖️3 · 🏦2</small></h3>
  <p class="sechint">เลือกภาคที่จะจัด และเป้าหมาย: 📈 กระตุ้นเศรษฐกิจ (เศรษฐกิจ +1 ภาพลักษณ์ +1 คะแนนภาคนั้น +2) หรือ ❤️ เรียกคะแนนนิยม (ความนิยม +1 คะแนนภาคนั้น +5)${done?` · ✅ ปีนี้จัดไปแล้วที่${RG[G.maraR]?RG[G.maraR].n:''}`:''}</p>
  <div class="ptable">${REGIONS.map(R=>`<div class="prow"><div class="ptop"><b>${R.icon} ${R.n}</b><small>คะแนนภาค ${rp100(R.id)}</small></div><div class="row">${Object.entries(MARA).map(([k,M])=>`<button class="lvb${done?cant('ปีนี้จัดไปแล้ว'):G.pc<M.pc?cant(whyPC(M.pc)):G.s.cash<M.cash+5?cant('เงินคลังไม่พอ'):''}" data-mara="${R.id}:${k}" style="flex:1">${M.i} ${M.n}</button>`).join('')}</div></div>`).join('')}</div>`; }
function senQBar(){ if(typeof document==='undefined') return; let bar=document.getElementById('senq'); const Q=(G&&G.senQ)||[]; if(!Q.length){ if(bar) bar.remove(); document.documentElement.style.setProperty('--senqh','0px'); return; }
  if(!bar){ bar=document.createElement('div'); bar.id='senq'; bar.className='senq'; bar.dataset.theme='senate'; document.body.appendChild(bar); }
  /* b214 · B03-T11: อัปเดตตัวเลขในการ์ดเดิม ไม่สร้างใหม่ทุกวินาที (เดิมแอนิเมชันเข้าเล่นซ้ำทุกวินาทีจนดูเด้งรัว) */
  const key=q=>String(q.n)+'|'+q.until, cur=[...bar.children].map(x=>x.dataset.k);
  if(cur.length===Q.length&&Q.every((q,j)=>cur[j]===key(q))){ Q.forEach((q,j)=>{ const s=Math.max(0,Math.ceil((q.until-Date.now())/1000)), el=bar.children[j], em=el.querySelector('em'), bi=el.querySelector('i'); if(em) em.textContent=s; el.classList.toggle('last',s<=5); if(bi) bi.style.width=Math.round(s/30*100)+'%'; }); return; }
  /* b241 · ลุ้นผลโหวต: ชื่อเรื่อง นาฬิกาถอยหลัง และแถบชิงเสียง 2 ฝั่ง (โอกาสเดิม) · รายละเอียดแนวเอนเอียงอยู่ใน aria-label/title */
  bar.innerHTML=Q.map(q=>{ const s=Math.max(0,Math.ceil((q.until-Date.now())/1000)), v=Math.round(q.p*100), sn=SENT[G.sen.type]?SENT[G.sen.type].n:'วุฒิสภา'; return `<div class="senqi" data-k="${esc(key(q))}" title="${esc(sn)} · เอนเอียงแบบ${esc(q.bn||'')}"><b>ส.ว. กำลังลงมติ</b><em>${s}</em><span class="sqn">${esc(cutQ(String(q.n),42))}</span><span class="sqb" role="img" aria-label="โอกาสผ่าน ${100-v}% ถูกยับยั้ง ${v}%"><small>✅ ${100-v}%</small><u class="sqt"><u style="width:${100-v}%"></u></u><small>🛑 ${v}%</small></span><i style="width:${Math.round(s/30*100)}%"></i></div>`; }).join(''); document.documentElement.style.setProperty('--senqh',bar.offsetHeight+'px'); }
function vanityPanel(){ const D=G.vanity||{}; return `<h3>🎉 โปรเจ็กต์สร้างความนิยม <small class="hsub">ได้คะแนนเร็ว ประโยชน์จริงน้อย</small></h3><p class="sechint">ทำแต่ละโปรเจ็กต์ได้ครั้งเดียว · เลือกให้ "พรรคพวกรับงาน" ได้เงินใต้โต๊ะเข้ากระเป๋านายกฯ แต่คอร์รัปชันเพิ่มและเสี่ยงถูกแฉ</p>
  <div class="ptable">${VANITY.map(V=>{ const done=D[V.id]; const no=G.pc<V.pc?cant(whyPC(V.pc)):G.s.cash<V.cash+5?cant('เงินคลังไม่พอ'):''; return `<div class="prow"><div class="ptop"><b>${V.i} ${V.n}</b><small>🎖️${V.pc} · 💸${V.cash}</small></div><div class="plike">${V.d} · ❤️+${V.pop}${V.img?' 🌟+'+V.img:''}</div>
   ${done?`<div class="mst">✅ ทำแล้วปีที่ ${done.y}${done.fr?' · 💼 โกยไป '+V.dm+' ล้าน':''}</div>`:`<div class="row"><button class="u-f1 lvb${no}" data-van="${V.id}:0">ทำตามปกติ</button><button class="u-f1 lvb${no}" data-van="${V.id}:1">💼 ให้พรรคพวกรับงาน (+${V.dm} ล้าน · 🕳️+3)</button></div>`}</div>`; }).join('')}</div>`; }
function caravanModal(next){ if(typeof document==='undefined') return next(); const first=G.elecMode&&G.elecMode.first; let sel=null, fund='wallet'; const o=document.createElement('div'); o.className='overlay elecov';
  const draw=()=>{ const C=sel&&CARREG[sel], wal=G.wallet??20, cost=3, pc=3;
   o.innerHTML=`<div class="sheet modal elecsheet"><div class="elechead"><h2>🚌 คาราวานหาเสียง: เลือก 1 ภาค หรือข้าม</h2></div>
    <p class="sechint">ไม่บังคับ · ฐานเสียงภาคที่ไป +10 แลกกับสัญญาว่าจะอนุมัติโครงสร้างพื้นฐานของภาคนั้นอย่างน้อย 1 โครงการภายใน 4 ปีของสมัยหน้า มิฉะนั้นภาคนั้นลงโทษหนัก${first?'':`<br>${termEndNote()}`}</p>
    <div class="ptable">${Object.entries(CARREG).map(([k,R])=>{ const v=Math.round(rpL(R.rs.reduce((a,r)=>a+(G.rp[r]||0),0)/R.rs.length)); return `<button class="opt ${sel===k?'sel':''}" data-car="${k}"><b>${R.i} ${R.n}</b><span class="mini">ฐานเสียงตอนนี้ ${v} · สัญญา: ${R.inf}</span></button>`; }).join('')}</div>
    <div class="u-mt8 dlabel">💰 ทุนคาราวานหาเสียง 🎖️${pc} + เงิน ${cost} ล้านบาท</div>
    ${first?`<p class="sechint">จ่ายเอง · มีเงินส่วนตัว ${Math.round(wal*10)/10} ล้าน</p>`:`<div class="row"><button class="u-f1 lvb ${fund==='wallet'?'on':''}" data-cfund="wallet">จ่ายเอง · มีเงินส่วนตัว ${Math.round(wal*10)/10} ล้าน</button><button class="u-f1 lvb ${fund==='state'?'on':''}" data-cfund="state">🏦 งบคลัง (สีเทา: ผิดหลักการใช้งบรัฐหาเสียง คอร์รัปชัน +3)</button></div>`}
    <div class="u-mt10 row"><button class="u-f1 btn ghost" data-carskip="1">ข้าม ไม่ออกคาราวาน</button><button class="u-f14 btn elecbtn" data-cargo="1" ${C&&(fund!=='wallet'||wal>=cost)&&G.pc>=pc?'':'disabled'}>${!C?'เลือก 1 ภาคก่อน':fund==='wallet'&&wal<cost?'🔒 เงินส่วนตัวไม่พอ':G.pc<pc?'🔒 ทุนการเมืองไม่พอ':'🚌 ออกคาราวาน'}</button></div></div>`;
   o.querySelectorAll('[data-car]').forEach(b=>b.onclick=()=>{ sel=b.dataset.car; draw(); }); o.querySelectorAll('[data-cfund]').forEach(b=>b.onclick=()=>{ fund=b.dataset.cfund; draw(); });
   o.querySelector('[data-carskip]').onclick=()=>{ o.remove(); G.carBonus=null; next(); };
   o.querySelector('[data-cargo]').onclick=()=>{ if(!sel) return; const R=CARREG[sel]; G.pc=pcClamp(G.pc-pc); if(fund==='wallet') G.wallet=Math.round(((G.wallet??20)-cost)*100)/100; else { G.s.cash=clamp(G.s.cash-2); G.s.cor=clamp(G.s.cor+3); (G.log=G.log||[]).push({year:G.year,ev:'คาราวานหาเสียง',ch:'ใช้งบคลังหาเสียง',k:'grey',ok:true,harm:[{key:'cor',amt:3,w:1}]}); }
    R.rs.forEach(r=>bumpRegion({[r]:6})); G.carBonus={r:sel,rs:R.rs,v:1.5}; G.campBonus=(G.campBonus||0); G.carProm={r:sel,term:elecTerm(),by:(G.elecMode?G.elecMode.y:G.year)+3,base:carInfraCount(R.rs),done:false};
    o.remove(); toast(`🚌 คาราวานหาเสียง${R.n}: ฐานเสียง +10 · สัญญาผลักดัน${R.inf}ภายในปีที่ ${G.carProm.by}`); cutWith('caravan',{r:sel},next); }; };
  draw(); document.body.appendChild(o); }
/* ---- 172) ก่อนเลือกตั้งทุกสมัย เลขาฯ เสนอแจกเงินเนียนๆ จากคลัง (ดีลเทา) ---- */
function handoutModal(next){ if(typeof document==='undefined') return next(); const S=SEC(); const o=document.createElement('div'); o.className='overlay elecov';
  o.innerHTML=`<div class="sheet modal elecsheet"><div class="elechead"><small>🗳️ ก่อนเข้าช่วงเลือกตั้ง</small><h2>${S.i} ${secN()} กระซิบ: "แจกเงินเนียนๆ ก่อนเลือกตั้งไหม${sx('{k}')}"</h2></div>
   <p>${sx('"ใช้งบกลางทำ \'โครงการช่วยค่าครองชีพเร่งด่วน\' ให้ดูเหมือนนโยบายปกติ คะแนนจะขึ้นทันที แต่ถ้าสื่อขุดเจอว่าเป็นการแจกเงินหาเสียงด้วยงบรัฐ เรื่องใหญ่แน่{k}"')}</p>
   <div class="al warn">💰 เงินคลัง −6 · ❤️ ความนิยม +3 · ฐานเสียงทุกภาค +3 · 🕳️ คอร์รัปชัน +3 · เสี่ยงถูกแฉ 30% · <b>ไม่นับเป็นการทำนโยบายแจกเงินตามสัญญาหาเสียงใดๆ</b></div>
   <div class="row"><button class="u-f1 btn ghost" data-ho="0">ไม่ทำ</button><button class="u-f1 btn ghost" data-ho="1">🤫 แจกโดยไม่เปิดเผย</button></div></div>`;
  document.body.appendChild(o); o.querySelectorAll('[data-ho]').forEach(b=>b.onclick=()=>{ o.remove(); if(b.dataset.ho==='1'){ G.s.cash=clamp(G.s.cash-6); G.s.pop=clamp(G.s.pop+3); G.s.cor=clamp(G.s.cor+3); REGIONS.forEach(R=>bumpRegion({[R.id]:2})); PL().risk.push({p:.3,h:'สื่อแฉ "โครงการช่วยค่าครองชีพ" คือการแจกเงินหาเสียงด้วยงบรัฐ',fx:{img:-3,pop:-3,law:-2},y:G.year,id:'handout_'+G.year,strike:1}); (G.log=G.log||[]).push({year:G.year,ev:'ก่อนเลือกตั้ง',ch:'แจกเงินจากงบคลังโดยไม่เปิดเผย',k:'grey',ok:true,harm:[{key:'cash',amt:6,w:1}]}); toast('🤫 แจกเงินก่อนเลือกตั้งแล้ว · ความนิยม +3'); } next(); }); }
function voteDayModal(next){ const S=SEC(); const o=document.createElement('div'); o.className='overlay elecov';
  o.innerHTML=`<div class="sheet modal elecsheet"><div class="elechead"><small>🗳️ เรื่องส่วนตัวในวันเลือกตั้ง</small><h2>${S.i} ${sx('"วันเลือกตั้งนี้ ท่านจะไปคูหาแบบไหนดี{k}"')}</h2></div><p class="sechint">มีผลกับความผันผวนของคะแนนเล็กน้อย</p>
   ${VOTEDAY.map((v,i)=>`<button class="u-w100 u-mt6 opt" data-vd2="${i}"><b>${v.t}</b><small>${v.n}</small></button>`).join('')}<button class="u-w100 u-mt8 btn red" id="vdok" disabled>แตะเลือกก่อน</button></div>`;
  document.body.appendChild(o); let vdSel=null; o.querySelectorAll('[data-vd2]').forEach(b=>b.onclick=()=>{ vdSel=+b.dataset.vd2; o.querySelectorAll('[data-vd2]').forEach(x=>x.classList.toggle('sel',x===b)); const k=o.querySelector('#vdok'); k.disabled=false; k.textContent='✅ ยืนยัน ไปเลือกตั้งช่วงนี้'; }); o.querySelector('#vdok').onclick=()=>{ if(vdSel===null) return; const b={dataset:{vd2:String(vdSel)}}; const V=VOTEDAY[+b.dataset.vd2], bv=Math.round(V.b()*10)/10; G.voteDay={i:+b.dataset.vd2,b:bv}; G.campBonus=(G.campBonus||0)+bv; o.remove(); toast(`🗳️ ${V.t} · คะแนนผันผวน ${bv>=0?'+':''}${bv}`); next(); }; }
function foundBar(){ const F=G.found, A=FOUND[F.a], p=foundPct(); return `<div class="foundbox"><b>${A.i} รากฐานสมัยที่ 2: ${A.n} · ${p}%${p>=100?' ✅ ครบ 100%':''}</b><div class="strbar rel"><i style="width:${p}%"></i></div>${F.a==='infra'&&(F.appr||[]).length?`<small>${F.appr.map(x=>`${x.n} · เสร็จปีที่ ${x.at}`).join(' · ')}</small>`:F.a==='env'?`<small>อุทยาน ${F.park?'✅':'⏳'} · พ.ร.บ.สิ่งแวดล้อม ${Math.min(2,F.acts||0)}/2</small>`:`<small>วาระด้านนี้ที่ทำเต็มที่ ${Math.round(F.pts*10)/10}/${A.need}</small>`}</div>`; }
function renderFound(next){ const S=SEC(); let sel=null; const draw=()=>{ $app.innerHTML=hud()+`<div class="sheet fade fdsheet"><div class="vachead bdhead"><h1>🧱 สมัยที่ 2: วางรากฐานพัฒนาประเทศ</h1><p>เลือก 1 ด้าน มีแถบให้เห็นตลอดสมัย ทำให้ครบ 100% ภายในปีที่ 8</p></div>
   <div class="secsay">${S.i} "${sx('สมัยนี้ท่านต้องวางรากฐานให้ประเทศ 1 ด้าน{k} ถ้าวาระปีไหนหมดแล้วยังไม่ครบ 100% {me}จะชวนทำ OT')}"</div>
   <div class="ptable">${Object.entries(FOUND).map(([k,A])=>`<button class="opt ${sel===k?'sel':''}" data-fd="${k}"><b>${A.i} ${A.n}</b><span class="mini">${A.d}</span><span class="pillrow"><small>✅ ถ้าสำเร็จ</small>${pillsOf(A.ok,'good')}</span><span class="pillrow"><small>❌ ถ้าไม่สำเร็จ</small>${pillsOf(A.bad,'bad')}</span></button>`).join('')}</div>
   <button class="u-w100 btn red" id="fdgo" ${sel?'':'disabled'}>${sel?'🧱 เริ่มวางรากฐาน':'เลือก 1 ด้านก่อน'}</button></div>`; window.scrollTo(0,0);
   $app.querySelectorAll('[data-fd]').forEach(b=>b.onclick=()=>{ sel=b.dataset.fd; draw(); }); document.getElementById('fdgo').onclick=()=>{ G.found={a:sel,y:G.year,pts:0,appr:[],acts:0,park:false,res:null}; foundTurn(G.turnEvents); ach('วางรากฐาน: '+FOUND[sel].n); next(); }; }; draw(); }
function fdModal(ev,ci,after){ const ty=ev.fdInf, T=FINF[ty], D=FDET[ty], R=ev.fdRows||FINFX[ty][0]; let oi=ev.c[ci].fdBuild.i; const sel=D.s.map(S=>Object.keys(S.o)[Math.min(1,Object.keys(S.o).length-1)]);
  const o=document.createElement('div'); o.className='overlay invov';
  const draw=()=>{ const O=R[oi], c=fdCalc(ty,O,sel);
   o.innerHTML=`<div class="sheet modal cabsheet"><div class="memo-head"><div><small>🧱 รากฐานสมัย 2 · โครงข่ายคมนาคม</small><h2>${T.i} วางแผน${T.n}</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
    <div class="dlabel">${D.lab}</div><div class="cabchips">${R.map((x,i)=>`<button class="cchip ${oi===i?'on':''}" data-fdo="${i}"><span>${x[0]}</span><b>${x[2]}</b><small>${x[1].map(r=>RG[r].icon+RG[r].n).join(' ')} · ความต้องการใช้ ${x[3]>=1?'สูง':x[3]>=.8?'ปานกลาง':'น้อย'} · ${x[4]}</small></button>`).join('')}</div>
    ${D.s.map((S,j)=>`<div class="dlabel">${S.lab}</div><div class="cabchips">${Object.entries(S.o).map(([k,v])=>{ const f=fdFit(S,v,O); return `<button class="cchip ${sel[j]===k?'on':''}" data-fds="${j}" data-fdk="${k}"><span>${v.n}</span><b>${f===null?`ราคา ×${v.cost}`:f>=.95?'✅ เหมาะที่สุด':f>=.8?'👍 ใช้ได้':'⚠️ ไม่คุ้ม'}</b><small>${v.d}</small></button>`; }).join('')}</div>`).join('')}
    <div class="cabsum"><div>ค่าก่อสร้าง 💸${c.cash} · 🎖️${c.pc} · สร้าง ${c.yrs} ปี (เสร็จปีที่ ${G.year+c.yrs})</div><div>ผลตอบแทนอัตโนมัติทุกปีหลังเปิด: ${fxT(c.yb)} · ความเหมาะสม ${Math.round(c.fit*100)}%${c.env?` · 🌳 กลุ่มสิ่งแวดล้อมไม่พอใจ +${c.env}`:''}</div>
    <div>ฐานเสียง ${O[1].map(r=>RG[r].icon+RG[r].n).join(' ')} +3 ตอนอนุมัติ · ขั้นต่อไป: เลือกรูปแบบการลงทุน (รัฐลงทุนเอง/ร่วมทุน PPP/สัมปทาน)</div>
    <button class="u-w100 btn red" id="fdok">➡️ ไปขั้นรูปแบบการลงทุน</button></div></div>`;
   o.querySelector('[data-close]').onclick=()=>o.remove(); o.querySelectorAll('[data-fdo]').forEach(b=>b.onclick=()=>{ oi=+b.dataset.fdo; draw(); });
   o.querySelectorAll('[data-fds]').forEach(b=>b.onclick=()=>{ sel[+b.dataset.fds]=b.dataset.fdk; draw(); });
   o.querySelector('#fdok').onclick=()=>{ o.remove(); G._fdFraud=1; infraModelModal(`${T.n} ${O[0]}`,{cash:c.cash,pc:c.pc},c.yb,O[1],m=>{ const A=applyInfraModel({cash:c.cash,pc:c.pc},c.yb,m), C=ev.c[oi]||ev.c[ci];
     ev.c.forEach(x=>{ if(x.fdBuild) x._planned=0; }); C.fdBuild={ty,i:oi,spec:sel.slice(),yb:A.y,yrs:c.yrs,model:m,fraud:!!G._fraudNext,specN:D.s.map((S,j)=>S.o[sel[j]].n).join(' · ')}; C.pc=c.pc; C.fx={...C.fx,cash:-A.c.cash}; if(c.pop) C.fx.pop=(C.fx.pop||0)+c.pop; if(c.env) C.grp={...(C.grp||{}),env:c.env};
     C.reg=Object.fromEntries(O[1].map(r=>[r,2])); C.t=`อนุมัติ: ${O[0]} · ${C.fdBuild.specN} · ${INFRAM[m].n}${C.fdBuild.fraud?' · 🤫 ล็อกสเปก':''}`; C._planned=1; after&&after(ev.c.indexOf(C)); }); }; };
  draw(); document.body.appendChild(o); }
function alignModal(next){ const ev=alignEvent(true); const o=document.createElement('div'); o.className='overlay alignov'; o.innerHTML=`<div class="sheet modal cabsheet"><div class="memo-head"><div><small>ก่อนเริ่มบริหารประเทศ · ตัดสินใจทันทีหลังได้เป็นรัฐบาล</small><h2>🌏 ${esc(ev.title)}</h2></div></div><p class="sechint">${esc(ev.d)}</p>
  <div class="ptable">${ev.c.map((c,i)=>`<button class="opt" data-al="${i}"><b>${esc(c.t)}</b><small>${esc(c.r)}</small></button>`).join('')}</div></div>`;
  document.body.appendChild(o); o.querySelectorAll('[data-al]').forEach(b=>b.onclick=()=>{ const ch=ev.c[+b.dataset.al]; const res=choose(ev,ch); G.alignNeed=0; o.remove(); toast('🌏 '+(res&&res.h||'ประกาศจุดยืนแล้ว')); next&&next(); }); }
/* ---- งบ 20 กระทรวง: หน้าจัดงบแบบเดียวกับจัด ครม. ---- */
function budModal(after){ const mins=allMinis(); const sel=Object.fromEntries(mins.map(m=>[m.id,G.bud[m.id]||0])); const o=document.createElement('div'); o.className='overlay budform';
  const draw=()=>{ const bc=mins.reduce((a,m)=>a+BLV[sel[m.id]].cash,0); o.innerHTML=`<div class="sheet modal cabsheet"><div class="memo-head"><div><small>จัดงบประมาณทั้งหมดในหน้าเดียว</small><h2>💰 งบ ${mins.length} กระทรวง</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
   <div class="cabquick"><button class="lvb" data-bq="0">📌 คงเดิมทั้งหมด</button><button class="lvb" data-bq="low">📈 เพิ่มกระทรวงที่พัฒนาต่ำ</button><button class="lvb" data-bq="trim">✂️ ตัดกระทรวงที่พัฒนาสูง</button></div>
   ${mins.map(m=>{ const dv=Math.round(G.dev[m.id]); return `<div class="budrow"><div><b>${m.i} ${m.n}</b><small>พัฒนา <b class="${dv>=60?'okq':dv<=40?'noq':''}">${dv}</b></small></div><div class="lvrow">${[-1,0,1,2].map(v=>`<button class="lvb ${sel[m.id]===v?'on':''}" data-bqm="${m.id}" data-bqv="${v}">${BLV[v].n}</button>`).join('')}</div></div>`; }).join('')}
   <div class="cabsum"><div>งบต่อปีเทียบปกติ <b class="${bc<0?'noq':bc>0?'okq':''}">${bc>0?'+':''}${Math.round(bc*10)/10} 💸</b> · เพิ่ม/ทุ่ม ${mins.filter(m=>sel[m.id]>0).length} · ตัด ${mins.filter(m=>sel[m.id]<0).length}</div><button class="u-w100 btn red" id="bqok">✅ ยืนยันงบประมาณ</button></div></div>`;
   o.querySelector('[data-close]').onclick=()=>o.remove(); o.querySelectorAll('[data-bqm]').forEach(b=>b.onclick=()=>{ sel[b.dataset.bqm]=+b.dataset.bqv; const y=o.querySelector('.sheet').scrollTop; draw(); o.querySelector('.sheet').scrollTop=y; });
   o.querySelectorAll('[data-bq]').forEach(b=>b.onclick=()=>{ const k=b.dataset.bq; mins.forEach(m=>{ const dv=G.dev[m.id]; if(k==='0') sel[m.id]=0; else if(k==='low') sel[m.id]=dv<=40?1:sel[m.id]; else if(k==='trim') sel[m.id]=dv>=65?-1:sel[m.id]; }); draw(); });
   o.querySelector('#bqok').onclick=()=>{ if(G.fiscalLoss&&G.year<=G.fiscalLoss.until){ toast(`🔒 สูญเสียอธิปไตยทางการคลัง: เจ้าหนี้คุมงบถึงปีที่ ${G.fiscalLoss.until}`); return; } mins.forEach(m=>{ G.bud[m.id]=sel[m.id]; }); o.remove(); toast('✅ จัดงบประมาณแล้ว'); after&&after(); }; };
  draw(); document.body.appendChild(o); }
function pickRouteModal(type,after){ const D=type==='mway'?MWAYS:CITYRAIL, L=Object.entries(D).filter(([id])=>!infraHas(type,id)); const o=document.createElement('div'); o.className='overlay invov'; let sel=null;
  const draw=()=>{ o.innerHTML=`<div class="sheet modal cabsheet"><div class="memo-head"><div><small>ขั้นที่ 1 · เลือก${type==='mway'?'เส้นทาง':'เมือง'}</small><h2>${type==='mway'?'🛣️ วางแผนมอเตอร์เวย์':'🚈 วางแผนรถไฟฟ้าหัวเมือง'}</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
   ${L.length?`<div class="ptable">${L.map(([id,x])=>`<button class="opt ${sel===id?'sel':''}" data-rp="${id}"><b>${x.n}</b><span class="mini">${RG[x.r].icon} ${RG[x.r].n} · 💸${x.cash} · ความต้องการใช้ ${x.dem>=1?'สูง':x.dem>=.75?'ปานกลาง':'น้อย'}</span></button>`).join('')}</div>`:'<p class="sechint">สร้างครบทุก'+(type==='mway'?'เส้นทาง':'เมือง')+'แล้ว</p>'}
   <button class="u-w100 u-mt8 btn red" id="rpok" ${sel?'':'disabled'}>${sel?`✅ ยืนยัน: ${D[sel].n} → เลือกสเปก`:'แตะเลือกก่อน'}</button></div>`;
   o.querySelector('[data-close]').onclick=()=>o.remove(); o.querySelectorAll('[data-rp]').forEach(b=>b.onclick=()=>{ sel=b.dataset.rp; draw(); }); o.querySelector('#rpok').onclick=()=>{ if(!sel) return; o.remove(); infraFlow(type,sel,after); }; };
  draw(); document.body.appendChild(o); }
function nparkModal(after){ G.npark=G.npark||{}; const o=document.createElement('div'); o.className='overlay invov'; let r=null,t=null;
  const draw=()=>{ const T=t&&NPARKT[t]; o.innerHTML=`<div class="sheet modal cabsheet"><div class="memo-head"><div><small>เมกะโปรเจกต์ด้านสิ่งแวดล้อม · ภาคละครั้งตลอดไป</small><h2>🏞️ ประกาศอุทยานแห่งชาติขนาดใหญ่</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
   <p class="sechint">🏛️ อุทยานแห่งชาติประกาศด้วยพระราชกฤษฎีกาตามมติ ครม. ไม่ต้องผ่านสภา จึงมีผลทันทีที่ ครม. อนุมัติ</p><div class="dlabel">1. เลือกภาค</div><div class="cabchips">${Object.entries(NPARKR).map(([k,x])=>`<button class="cchip ${r===k?'on':''}" data-npr="${k}" ${G.npark[k]?'disabled':''}><span>${RG[k].icon} ${RG[k].n}</span><b>${x.n}</b><small>${G.npark[k]?'✅ ประกาศแล้ว':x.d}</small></button>`).join('')}</div>
   <div class="dlabel">2. รูปแบบอุทยาน (ผลต่อการลงทุนและท่องเที่ยวต่างกัน)</div><div class="ptable">${Object.entries(NPARKT).map(([k,x])=>`<button class="opt ${t===k?'sel':''}" data-npt="${k}"><b>${x.i} ${x.n}</b><span class="mini">💸${x.cash} · 🎖️${Math.round(x.pc*seatMult())} · ผลทุกปี ${fxT(x.yb)} · ท่องเที่ยว ${x.tour>0?'+'+x.tour:'—'} · การลงทุน ${x.inv>0?'+'+x.inv:x.inv<0?x.inv:'—'}</span><small>${x.d}</small></button>`).join('')}</div>
   <button class="u-w100 u-mt8 btn red" id="npok" ${r&&t?'':'disabled'}>${r&&t?`✅ เสนอ ครม. ออกพระราชกฤษฎีกาประกาศ ${NPARKR[r].n} แบบ${T.n}`:'เลือกภาคและรูปแบบก่อน'}</button></div>`;
   o.querySelector('[data-close]').onclick=()=>o.remove(); o.querySelectorAll('[data-npr]').forEach(b=>b.onclick=()=>{ r=b.dataset.npr; draw(); }); o.querySelectorAll('[data-npt]').forEach(b=>b.onclick=()=>{ t=b.dataset.npt; draw(); });
   o.querySelector('#npok').onclick=()=>{ if(!r||!t) return; const T=NPARKT[t], pc=Math.round(T.pc*seatMult()); if(G.pc<pc){ toast('🔒 '+whyPC(pc)); return; } if(G.s.cash<T.cash){ toast('⚠️ เงินคลังไม่พอ'); return; }
     G.pc-=pc; G.s.cash=clamp(G.s.cash-T.cash); G.npark[r]=t; grpReact({grp:T.grp}); bumpRegion({[r]:T.tour>0?4:2}); if(T.inv) G.compB=(G.compB||0)+T.inv; if(T.tour) G.s.img=clamp(G.s.img+T.tour);
     G.infra=G.infra||[]; G.infra.push({type:'park',id:'np_'+r,cfg:{t},name:`${NPARKR[r].n} (${T.n})`,yb:{...T.yb},regs:[r],done:false,at:G.year+1});
     if(typeof envAdd==='function') envAdd(t==='strict'?-6:-4); ach(`ประกาศอุทยานแห่งชาติ: ${NPARKR[r].n}`); G.flash=`🏞️ ประกาศ${NPARKR[r].n} แบบ${T.n} · มีผลเต็มปีหน้า · ${fxT(T.yb)} ทุกปี`; o.remove(); after&&after(); }; };
  draw(); document.body.appendChild(o); }
function investModal(ev,c,go){ const key=invKey(ev,c), used=(G.invDone=G.invDone||{})[key]||[]; const sug=Object.keys(c.reg||{}).find(r=>(c.reg[r]||0)>0)||null; let r=sug&&!used.includes(sug)?sug:null, m='state'; const base=Math.max(1,-(c.fx.cash||0));
  const o=document.createElement('div'); o.className='overlay invov';
  const draw=()=>{ const M=INFRAM[m], cost=Math.max(1,Math.round(base*M.cost)); o.innerHTML=`<div class="sheet modal cabsheet"><div class="memo-head"><div><small>ลงทุนตามวาระ · ต่อจากการตัดสินใจนี้ทันที ไม่นับเป็นวาระเพิ่ม</small><h2>🏗️ ${esc(c.t)}</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
   <div class="dlabel">1. เลือกพื้นที่ลงทุน</div><div class="cabchips">${REGIONS.map(R=>`<button class="cchip ${r===R.id?'on':''}" data-ivr="${R.id}" ${used.includes(R.id)?'disabled':''}><span>${R.icon} ${R.n}</span><small>${used.includes(R.id)?'✅ ลงทุนไปแล้ว':R.id===sug?'💡 พื้นที่ที่วาระเสนอ':'ฐานเสียงภาคนี้ +3'}</small></button>`).join('')}</div>
   <div class="dlabel">2. เลือกรูปแบบการลงทุน</div><div class="ptable">${['state','ppp','conc'].map(k=>{ const X=INFRAM[k]; return `<button class="opt ${m===k?'sel':''}" data-ivm="${k}"><b>${X.n}</b><span class="mini">เงินคลังที่ใช้ ~${Math.max(1,Math.round(base*X.cost))} · หลังเสร็จได้เงินเข้าคลัง +${MODELCASH[k]}/ปี</span><small>${X.d||''}</small></button>`; }).join('')}</div>
   <div class="cabsum"><div>ใช้เงินคลัง ${cost} (เดิม ${base}) · สร้าง 2 ปี · ผลตอบแทนทุกปี 📈+0.2 🏦+${MODELCASH[m]}</div><button class="u-w100 btn red" id="ivok" ${r?'':'disabled'}>${r?`✅ ยืนยันลงทุนที่${RG[r].n} แบบ${M.n}`:'เลือกพื้นที่ก่อน'}</button></div></div>`;
   o.querySelector('[data-close]').onclick=()=>o.remove(); o.querySelectorAll('[data-ivr]').forEach(b=>b.onclick=()=>{ r=b.dataset.ivr; draw(); }); o.querySelectorAll('[data-ivm]').forEach(b=>b.onclick=()=>{ m=b.dataset.ivm; draw(); });
   o.querySelector('#ivok').onclick=()=>{ if(!r) return; o.remove(); c.fx={...c.fx,cash:-cost}; c.reg={...(c.reg||{}),[r]:(c.reg&&c.reg[r]||0)+2}; c._inv={key,r,m,name:cutQ(c.t,40)}; c._cfg=1; go(); }; };
  draw(); document.body.appendChild(o); }
function loanFlowModal(ev,c,go){ const t=c.t||''; let L=LENDERS.filter(x=>(t.includes('IMF')||t.includes('ไอเอ็มเอฟ'))?x.id==='imf':/ธนาคารโลก/.test(t)?x.id==='wb':/จีน/.test(t)?x.id==='china':/JICA|ไจก้า|ญี่ปุ่น/.test(t)?x.id==='jica':/พันธบัตร/.test(t)?x.id==='bond':true); if(!L.length) L=LENDERS;
  const o=document.createElement('div'); o.className='overlay finov'; let sel=null;
  const draw=()=>{ o.innerHTML=`<div class="sheet modal cabsheet"><div class="memo-head"><div><small>กู้เงินตามวาระ · ต่อเข้าระบบเงินกู้ทันที ไม่นับเป็นวาระเพิ่ม</small><h2>🏦 เลือกแหล่งเงินกู้และเงื่อนไข</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
   <p class="sechint">📏 กู้ได้ไม่เกิน 2 แหล่งต่อปี ห้ามกู้แหล่งเดิมซ้ำในสมัยเดียว · ไม่ใช้ทุนการเมืองเพิ่ม (รวมในวาระนี้แล้ว)</p>
   ${L.map(Ld=>{ const b=loanBlock(Ld.id)||((G.loans||[]).some(x=>x.lid===Ld.id&&!x.closed)?'มีเงินกู้จากแหล่งนี้ค้างอยู่':null); return `<div class="mcard"><b>${Ld.i} ${Ld.n}</b><p class="sechint">${Ld.d}</p><div class="plike loanpen">❌ ทำเงื่อนไขไม่ทัน: ${fxT(Ld.fail)} · หนี้ +4% · ถูกบังคับทำทันที · เสี่ยงสูญเสียอธิปไตยทางการคลัง</div>${b?`<div class="al warn">🔒 ${b}</div>`:`<div class="lvrow">${Ld.pk.map((P,i)=>`<button class="lvb ${sel&&sel[0]===Ld.id&&sel[1]===i?'on':''}" data-lfl="${Ld.id}:${i}">${P.n} 💸 +${P.cash}<small>ภายใน ${P.yrs} ปี: ${P.c.map(k=>LCOND[k].n).join(' และ ')}</small></button>`).join('')}</div>`}</div>`; }).join('')}
   <button class="u-w100 u-mt8 btn red" id="lfok" ${sel?'':'disabled'}>${sel?'✅ ยืนยันกู้ตามเงื่อนไขนี้':'เลือกแพ็กเกจก่อน'}</button><button class="u-w100 u-mt6 btn ghost" id="lfno">ไม่ผ่านระบบเงินกู้ ใช้ผลตามวาระเดิม</button></div>`;
   o.querySelector('[data-close]').onclick=()=>o.remove(); o.querySelectorAll('[data-lfl]').forEach(b=>b.onclick=()=>{ const [a,i]=b.dataset.lfl.split(':'); sel=[a,+i]; draw(); });
   o.querySelector('#lfno').onclick=()=>{ o.remove(); c._cfg=1; go(); };
   o.querySelector('#lfok').onclick=()=>{ if(!sel) return; const n=(G.loans||[]).length; G.pc+=4; takeLoan(sel[0],sel[1]); if((G.loans||[]).length===n){ G.pc-=4; toast('🔒 '+(G.flash||'กู้ไม่ได้')); G.flash=null; return; } o.remove(); toast(G.flash||'💵 ได้เงินกู้แล้ว'); G.flash=null; c.fx={...c.fx}; delete c.fx.cash; c.debtAdd=0; c._cfg=1; go(); }; };
  draw(); document.body.appendChild(o); }
function hcList(id){ G.bidDraw=G.bidDraw||{}; const D=bidDraw(id); if(!D.con||!D.con.every(k=>HOSTCON[k])){ const pool=Object.keys(HOSTCON).filter(k=>!HOSTCON[k].ev||HOSTCON[k].ev===id); D.con=shuffle(pool).slice(0,3); }
  if(HP&&HP.id===id&&HP.con&&!D.con.includes(HP.con)) HP.con=null; return D.con.map(k=>[k,HOSTCON[k]]); }
function ngoPanel(){ G.ngo=G.ngo||{}; return `<h3>🤝 องค์กรภาคประชาสังคม (NGO)</h3><p class="sechint">ถ้าแรงกดดันถึง 60 องค์กรจะยื่นรายงานรณรงค์ทั่วโลก กลุ่มคนที่เกี่ยวข้องจะไม่พอใจรัฐ</p><div class="ptable ngobox">${NGOS.map(N=>{ const v=ngoP(N.id); return `<div class="prow"><div class="ptop"><b>${N.i} ${N.n}</b><small>แรงกดดัน <b class="${v>=60?'noq':v<=15?'okq':''}">${v}</b>${v>=60?' · พร้อมยื่นรายงานรณรงค์':''}</small></div><div class="bar hbar"><i style="width:${v}%;background:${v>=60?'#c0392b':v>=40?'#d49a2a':'#6fae6a'}"></i></div><div class="plike">${N.f}</div></div>`; }).join('')}</div>`; }
/* ===================== Batch 74 (dev batch 8 · UX/UI) ===================== */
/* ---- 11 · 18) สีแถบแจ้งเตือนตามความเร่งด่วน: แดง=ต้องสนใจ · เขียว=ทั่วไป · เหลือง=ยังไม่ได้ทำ · ฟ้าเทา=ผลอัตโนมัติ ---- */
function toastKind(t){ if(/ไม่พอ|ตีตก|^🔒|^⚠️|^⛔|^🚨|ทำไม่ได้|ใช้ไม่ได้|ไปไม่ได้|ผิดเงื่อนไข|ยังมีเงินกู้|ไปแล้วปีนี้|ล้มเหลว|มือเปล่า|ถูกขับ|วิกฤต|อันตราย|ถูกแฉ|ลาออก/.test(t)) return 'bad'; if(/^💾|^☁️|^▶|อัตโนมัติ|^📅|^🔁|^🤖|^⏩/.test(t)) return 'auto'; if(/ยังไม่|อย่าลืม|ค้าง|ไว้ภายหลัง|ยังเหลือ|ปีหน้า|รอให้/.test(t)) return 'todo'; return 'ok'; }

/* ---- 179 · 125) จุดโฟกัสและความคืบหน้าของปี · ป้ายสถานะต่อเนื่องที่ต้องเห็นตลอด ---- */
function focusChips(){ const L=[]; try{
 (G.missions||[]).forEach(m=>{ const M=MD[m.id]; if(M) L.push({i:M.icon,t:`${M.title.replace(/^เจ้าภาพ/,'')} ${m.stage}/${M.stages.length}`,k:'run'}); });
 Object.values(G.hostEv||{}).filter(H=>H.state==='prep').forEach(H=>{ const h=hostOf(H.id); L.push({i:'🏟️',t:`${MD[H.id].title.replace(/^เจ้าภาพ/,'')} ปี ${H.at} · พร้อม ${h?siteReady(h.site)+'/'+h.need:'ยังไม่เลือกเมือง'}`,k:h&&siteReady(h.site)>=h.need?'ok':'warn'}); });
 if(G.uprising&&!G.over&&G.uprising.n<5) L.push({i:'✊',t:`ลุกฮือ ตอบไม่ตรงใจ ${G.uprising.bad}/2`,k:'bad'});
 if(typeof planOn==='function'&&planOn()) L.push({i:'📘',t:`แผนพัฒนาฯ ${planMet()}/4`,k:planMet()>=3?'ok':'warn'});
 if(G.year%4===0) L.push({i:'🗳️',t:'ปีเลือกตั้ง',k:'warn'});
 if(stressV()>=STRESS_HI) L.push({i:stressLv().i,t:`${stressLv().n} ${stressV()}`,k:stressV()>=STRESS_MAX?'bad':'warn'});
 if(G.s.cash<20) L.push({i:'💸',t:`เงินคลังวิกฤต ${G.s.cash}`,k:'bad'});
 (typeof NGOS!=='undefined'?NGOS:[]).filter(N=>ngoP(N.id)>=60).slice(0,1).forEach(N=>L.push({i:N.i,t:`${N.n} กดดัน ${ngoP(N.id)}`,k:'warn'}));
 Object.keys(G.trtV||{}).filter(id=>G.treaty[id]==='ratify'&&G.trtV[id]===1).forEach(id=>L.push({i:'📑',t:`ถูกเตือนเรื่องพันธะ ${trtName(id).slice(0,16)}…`,k:'warn'}));
 (G.projects||[]).slice(0,2).forEach(p=>{ const P=PD[p.id]; if(P) L.push({i:P.icon,t:`${P.title} เสร็จปี ${p.start+P.years}`,k:'run'}); });
 const pr=(G.promises||[]).filter(p=>!p.done).length; if(pr) L.push({i:'📜',t:`สัญญาเลือกตั้งค้าง ${pr} ข้อ`,k:'run'});
 }catch(e){} return L; }
/* b256 · บันทึกประวัติศาสตร์: แผ่นที่ 2 ของตอนจบ หน้าตาเดียวกับหน้าอื่น เลื่อนอ่านเอง */
function endYears(){ return `พ.ศ. ${realY(G.oppDone?5:1)}–${realY(G.over?Math.max(1,G.year-1):Math.min(G.year,TOTAL_YEARS))}`; }
function endDots(n){ return `<div class="dots" role="img" aria-label="แผ่นที่ ${n} จาก 2"><i class="${n>1?'done':'now'}"></i><i class="${n>1?'now':''}"></i></div>`; }
/* b257 · พาสปอร์ตไทยหลังจบรัฐบาล · จุดเริ่มและตารางอันดับใช้ของจริง: Henley Passport Index มกราคม 2569 (ไทย 79 แห่ง อันดับ 60)
   เพดานการเติบโตอิงประเทศที่โตเร็วสุดจริงในรอบ 20 ปี (สหรัฐอาหรับเอมิเรตส์ +149 แห่ง) · คำนวณตอนแสดงผลเท่านั้น ไม่มีผลย้อนกลับต่อการบริหาร */
const PASSLAD='192 188 186 185 184 183 182 181 180 179 178 177 175 174 171 169 168 165 162 158 157 156 155 154 152 148 147 146 145 143 142 141 139 136 132 131 130 128 127 125 124 122 121 120 118 113 111 101 99 96 94 92 89 88 87 86 85 83 81 79 78 76 74 73 72 71 70 69 68 67 66 65 64 62 61 60 58 57 56 55 54 53 52 51 50 49 47 46 44 43 41 40 39 38 37 35 33 31 29 26 24'.split(' ').map(Number), PASS0=79, PASSTOP=149/20;
const PASSHIT={intl:-14,coup:-6,cor:-6,failed:-6,stab:-5,pop:-3,uprising:-5,eco:-3,cash:-3,debt:-3};
function passRank(v){ const i=PASSLAD.findIndex(x=>x<=v); return i<0?PASSLAD.length:i+1; }
function passState(){ const s=G.s, y=Math.max(1,(G.over?G.year-1:Math.min(G.year,TOTAL_YEARS))-(G.oppDone?4:0)), q=.4*s.intl+.2*s.img+.2*s.stab+.1*s.eco+.1*(100-s.cor);
 const d=Math.min(PASSTOP*y,(.5+(q-50)*(q>=50?.11:.08))*y+(PASSHIT[G.over]||0)+(isDeveloped()?8:0)), v=Math.max(PASSLAD[PASSLAD.length-1],Math.min(PASSLAD[0],Math.round(PASS0+d)));
 return {v,d:v-PASS0,r:passRank(v),r0:passRank(PASS0),k:v-PASS0>=3?'up':v-PASS0<=-3?'dn':'eq'}; }
function passportWhy(k){ const s=G.s; if(k==='up') return s.intl>=60?'หลายประเทศไว้ใจไทยมากขึ้น จึงยอมยกเว้นวีซ่าให้คนไทย':s.stab>=60?'บ้านเมืองนิ่ง หลายประเทศจึงกล้าเปิดประตูให้คนไทย':'การเจรจายกเว้นวีซ่าค่อยๆ ได้ผลทีละประเทศ';
 if(k==='dn') return G.over==='coup'?'หลังรัฐประหาร หลายประเทศกลับมาขอวีซ่าจากคนไทย':s.intl<40?'ไทยห่างจากเวทีโลก หลายประเทศจึงกลับมาขอวีซ่าจากคนไทย':s.cor>=60?'ต่างชาติไม่มั่นใจในระบบรัฐไทย จึงตรวจคนไทยเข้มขึ้น':s.stab<40?'บ้านเมืองไม่สงบ หลายประเทศจึงตรวจคนไทยเข้มขึ้น':'ความเชื่อมั่นต่อไทยลดลง หลายประเทศจึงเข้มงวดกับคนไทยขึ้น';
 return 'ประเทศที่คนไทยไปได้โดยไม่ต้องขอวีซ่าล่วงหน้า แทบไม่ต่างจากวันที่ท่านเริ่มงาน'; }
function passHtml(){ const P=passState(), T={up:'พาสปอร์ตไทยแข็งแกร่งขึ้น',dn:'พาสปอร์ตไทยอ่อนแรงลง',eq:'พาสปอร์ตไทยยังทรงตัว'}[P.k], dr=P.r0-P.r;
 return `<div class="passbx"><div class="passbk" aria-hidden="true"><small>ราชอาณาจักรไทย</small><i>🌐</i><small>หนังสือเดินทาง</small></div><div class="passtx"><b>${T}</b><p>เดินทางได้เสรีใน <strong>${P.v}</strong> ประเทศและดินแดน</p><p>เป็นอันดับ <strong>${P.r}</strong> ของโลก</p><div class="deltas"><span class="d ${P.d>0?'good':P.d<0?'bad':''}">${P.d?`${P.d>0?'▲ เพิ่มขึ้น':'▼ ลดลง'} ${Math.abs(P.d)} แห่ง`:'จำนวนเท่าเดิม'}</span><span class="d ${dr>0?'good':dr<0?'bad':''}">${dr?`${dr>0?'▲ ขยับขึ้น':'▼ ร่วงลง'} ${Math.abs(dr)} อันดับ`:'อันดับเท่าเดิม'}</span></div></div></div><p>${passportWhy(P.k)}</p><p class="sechint">เทียบกับตารางจริงของ Henley Passport Index เดือนมกราคม 2569 ซึ่งไทยไปได้ 79 แห่ง อยู่อันดับ 60 ส่วนตัวเลขนี้ประเมินจากสภาพประเทศวันที่ท่านพ้นตำแหน่ง</p>`; }
function renderChronicle(){ unfloat(); document.querySelectorAll('.overlay').forEach(o=>o.remove()); const N=pmNick(), E=endGrade(), S=SEC(), leg=document.createElement('div'); leg.innerHTML=legacyHtml();
 const aft=[...leg.querySelectorAll('.after')].map(x=>{ const s=x.querySelector('small'); if(s&&/^หลังพ้นตำแหน่ง$/.test(s.textContent.trim())) s.remove(); return x.outerHTML; }).join(''), rows=[...leg.querySelectorAll('.legrow')], top=leg.querySelector('.legtop'), sum=G._arc&&G._arc.sum||'';
 $app.innerHTML=hud()+`<div class="sheet fade chronsheet"><div class="memo-head"><div><small>ทำเนียบนายกรัฐมนตรี · ${endYears()}</small>${endDots(2)}</div><div class="stamp">ลงบันทึกแล้ว</div></div>
 <div class="hisplq"><small>บันทึกประวัติศาสตร์</small><h1>${esc(G.name)}</h1><small>ฉายาที่คนไทยจดจำ</small><div class="hisn">"${esc(N.n)}"</div><p>${esc(N.why||'')}</p></div>
 <div class="hisgr endgrade"><i aria-label="เกรด ${E.g[0]}">${E.g[0]}</i><div><small>ระดับผลงานตลอดวาระ · S สูงสุด ถึง D</small><b>${endDied()?'จากไปกลางวาระ':E.g[1]}</b><span>${!G.over?`ความชัดของแนวทาง <b>${WAYLV[E.Z.X.lv]}</b> · ตัวชี้ผลถึงเกณฑ์ <b>${E.Z.M.filter(m=>m.ok).length}/${E.Z.M.length}</b>`:`แนวทาง: ${E.st[1]} · ${E.st[2]}`}</span></div></div>
 ${sum?`<p class="histx">${esc(sum)}</p>`:''}
 <h2 class="endh">มรดกทางการเมือง</h2><div class="legbox">${top?top.outerHTML:''}${rows.map(x=>x.outerHTML).join('')}<p class="sechint">คะแนนมรดกรวม <b>${legacyScore()}</b>/100 คิดจากผลลัพธ์จริงตั้งแต่วันแรกจนวันสุดท้าย</p></div>
 <h2 class="endh">พาสปอร์ตไทยในสายตาโลก</h2>${passHtml()}
 <h2 class="endh">ที่ของท่านในทำเนียบนายกรัฐมนตรี</h2>${legendBoard()}${longestBoard()}
 ${aft?`<h2 class="endh">${endDied()?'หลังการจากไป':'หลังพ้นตำแหน่ง'}</h2><div class="legbox">${aft}</div>`:''}
 ${G.secDead?'':`<h2 class="endh">ผู้อยู่เบื้องหลัง</h2><p class="histx">${S.i} ${esc(S.name)} เลขาฯ ส่วนตัว อยู่เคียงข้างจนวันสุดท้าย</p>`}
 <p class="hisend">จบบันทึกรัฐบาล ${esc(G.name)}<br>${endYears()}</p>
 <div class="confirmbar ready"><div class="cbrow"><button class="btn ghost" id="cback">← กลับ</button><button class="btn red" id="cagain">เริ่มรัฐบาลใหม่</button></div></div></div>`;
 const h=document.querySelector('.hud'); if(h) h.classList.add('endhud'); $app.querySelectorAll('.legl').forEach(rankNear); window.scrollTo(0,0);
 document.getElementById('cback').onclick=()=>renderEnd(); document.getElementById('cagain').onclick=()=>renderStart(); }
/* อันดับ: เห็นรอบตัวท่านก่อน 5 คน กดดูครบได้ */
function rankNear(ol){ const L=[...ol.children], me=Math.max(0,L.findIndex(x=>x.classList.contains('me'))); if(L.length<=6) return; const a=Math.max(0,Math.min(me-2,L.length-5)); L.forEach((x,i)=>{ x.hidden=i<a||i>a+4; }); ol.style.counterReset='lg '+a;
 const b=document.createElement('button'); b.type='button'; b.className='moretog'; b.textContent=`ดูครบ ${L.length} อันดับ ▾`; b.onclick=()=>{ L.forEach(x=>{ x.hidden=false; }); ol.style.counterReset=''; b.remove(); }; ol.after(b); }
function legacyHtml(){ const C=legacyCats(), top=C.filter(c=>!c.neg).sort((a,b)=>b.v-a.v)[0], badC=C.filter(c=>c.neg&&c.v>=55); return `<div class="legbox"><p class="sechint">ประเมินจากผลลัพธ์จริงตั้งแต่วันแรกจนวันสุดท้าย ไม่ได้นับจากจำนวนนโยบาย · คะแนนมรดกรวม <b>${legacyScore()}</b>/100</p><div class="legtop">${top.i} ประวัติศาสตร์จะจดจำในฐานะ <b>${top.n}</b>${badC.length?` แต่ก็ถูกมองว่าเป็น${badC.map(c=>c.i+' '+c.n.replace('ผู้นำ','')).join(' และ ')}`:''}</div>${C.map(c=>`<div class="legrow ${c.neg?'neg':''}"><span>${c.i} ${c.n}</span><i><b style="width:${c.v}%"></b></i><em>${c.v}</em></div>`).join('')}<h4>🕰️ หลังพ้นตำแหน่ง</h4>${afterOffice().map(([i,w,t])=>`<div class="after"><span>${i}</span><div><small>${w}</small><p>${esc(t)}</p></div></div>`).join('')}</div>`; }
function capPanel(){ const P=capParts(), v=capV(), B=b10(); B.capY=B.capY||{}; return `<details class="sec cap10"><summary><h3>🏛️ ประสิทธิภาพรัฐบาล <small class="hsub">${v}/100</small></h3></summary><p class="sechint">แยกจากความนิยมและทุนการเมือง: มีเสียงสภาและงบ ไม่ได้แปลว่าทำสำเร็จเสมอ ค่านี้มีผลต่อโอกาสสำเร็จของทุกนโยบาย (±10%) ความล่าช้าของโครงการ และความน่าเชื่อถือของรายงาน</p>${Object.entries(P).map(([k,x])=>bar10(GCAPN[k][0],GCAPN[k][1],x)).join('')}<div class="b10act">${CAPACT.map(A=>`<button class="lvb${B.capY[A.id]===G.year?cant('ทำไปแล้วปีนี้'):G.pc<A.pc?cant(whyPC(A.pc)):''}" data-cap10="${A.id}">${A.i} ${A.n}<small>🎖️${A.pc} 💸${A.cash}</small></button>`).join('')}</div><p class="sechint">💡 รัฐมนตรีดาวสูงช่วยกระทรวงของตัวเอง แต่แก้ปัญหาโครงสร้างไม่ได้ทั้งหมด ความร่วมมือระหว่างกระทรวงขึ้นกับความสัมพันธ์ใน ครม.</p></details>`; }
function expPanel(){ const B=b10(); return `<details class="sec exp10"><summary><h3>📈 ความรู้สึกของประชาชน <small class="hsub">คาดหวัง ${expAvg()}</small></h3></summary>${bar10('❤️','ความนิยมในตัวนายกฯ',G.s.pop)}${bar10('🧾','ความพอใจต่อผลงานรัฐบาล',satV())}${bar10('🏛️','ความเชื่อมั่นต่อระบบการเมือง',sysV())}<div class="dlabel">ความคาดหวังรายกลุ่ม (สูงเกิน 55 แล้วไม่ได้ตามที่เคยได้ จะผิดหวัง)</div><div class="deltas">${GROUPS.map(g=>{ const e=B.expect[g.id]??40; return `<span class="d ${e>=55?'bad':''}">${g.icon} ${g.name} ${e}</span>`; }).join('')}</div><p class="sechint">💡 แจกหรือช่วยกลุ่มเดิมซ้ำๆ ทำให้คาดหวังสูงขึ้น การปฏิรูปอาจไม่นิยมทันที แต่ถ้าผลดีขึ้นใน 3 ปี คนจะเริ่มยอมรับ${(B.reformBank||[]).length?` · การปฏิรูปที่รอเห็นผล ${B.reformBank.length} เรื่อง`:''}</p></details>`; }
function coalPanel(){ const D=coalSync(); if(!Object.keys(D).length) return ''; return `<details class="sec coal10"><summary><h3>🤝 ข้อตกลงร่วมรัฐบาล <small class="hsub">${Object.keys(D).length} พรรค</small></h3></summary><div class="ptable">${Object.entries(D).map(([id,d])=>{ const P=PT[id], h=Math.round(G.pty[id].h); return `<div class="prow"><div class="ptop"><b>${P.icon} ${P.name}</b><small>อำนาจต่อรอง ${coalPower(id)} · ไม่พอใจ <b class="${h>=65?'noq':''}">${h}</b></small></div><div class="plike">📌 ต้องผลักดัน: ${d.must&&PRD[d.must]?`${PRD[d.must].icon} ${PRD[d.must].n} ${mustDone(d.must)?'✅':`(ภายในปีที่ ${d.due})`}`:'—'}<br>🚫 ไม่ยอมรับ: ${COALP[id]?COALP[id].vn:'—'}${b10().quotaX[id]?`<br>👔 ได้เก้าอี้เพิ่มจากการต่อรอง +${b10().quotaX[id]}`:''}</div></div>`; }).join('')}</div><p class="sechint">💡 ตัวเลือกที่ขัดข้อตกลงจะมีป้ายเตือน ส.ส. พรรคนั้นบางส่วนจะไม่โหวตให้ ถ้าความไม่พอใจถึง 80 พรรคจะขู่ถอนตัว</p></details>`; }
function chainPanel(){ const B=b10(), A=B.chains.filter(c=>!c.end), msg=(B.msgs||[]).filter(m=>m.y===G.year-1); if(!A.length&&!msg.length) return ''; return `<div class="chain10">${A.length?`<b>🔥 วิกฤตต่อเนื่องที่ยังไม่จบ</b>${A.map(c=>{ const T=CHAINS[c.type]; return `<div class="chrow"><span>${T.i} ${T.n}</span><i>${[0,1,2,3,4,5].map(k=>`<b class="${k<c.stage?'on':k===c.stage?'now':''}"></b>`).join('')}</i><small>ระยะ ${c.stage+1}/6 · ${c.next<=G.year?'มีวาระปีนี้':'กลับมาปีที่ '+c.next}</small></div>`; }).join('')}`:''}${msg.length?`<details ${A.length?'':'open'}><summary>📰 ผลต่อเนื่องจากการตัดสินใจในอดีต (${msg.length})</summary><ul>${msg.map(m=>`<li>${esc(m.t)}</li>`).join('')}</ul></details>`:''}</div>`; }
/* ---- หน้าวาระ: ความพอใจของกลุ่มเปลี่ยนให้เห็นทันทีที่แตะตัวเลือก (ก่อนกดยืนยัน) ---- */
function grpPrevHtml(c){ if(!c) return ''; const D={}; const add=o=>{ for(const k in o||{}) if(G.grp[k]!==undefined) D[k]=(D[k]||0)+o[k]; }; if(!c.noKgrp) add(TAGGRP[c.k]); add(c.grp); const L=Object.entries(D).filter(([k,v])=>v); if(!L.length) return '';
  /* b239 · ก่อนตัดสินใจบอกเฉพาะเส้นแดง: กลุ่มที่จะเริ่มกดดันรัฐบาล (75 ขึ้นไป) · ตัวเลขทุกกลุ่มดูที่หน้าผลลัพธ์ */
  const R=L.filter(([k,v])=>v>0&&G.grp[k]<75&&G.grp[k]+v>=75); return R.length?`<div class="grpprev"><small>⚠️ ถ้าเลือกข้อนี้ ${R.map(([k])=>`${GR[k].icon} ${GR[k].name}`).join(' · ')} อาจเริ่มกดดันรัฐบาลทุกปี</small></div>`:''; }
function byeModal(go){ const S=SEC(), [,P]=byeMsg(); const o=document.createElement('div'); o.className='overlay byeov'; o.innerHTML=`<div class="sheet modal pmemo"><div class="pmhead"><span class="pmav">${S.i}</span><div><b>${secTitle()}</b><small>${endDied()?'จดหมายถึงคนที่จากไป':'จดหมายลาถึงท่าน'}</small></div></div><div class="pmbubble byelet">${P.map(t=>`<p>${esc(sx(t))}</p>`).join('')}</div><button class="u-w100 u-mt12 btn red" id="byego">🧭 ดูชะตากรรมประเทศ →</button></div>`; document.body.appendChild(o); o.querySelector('#byego').onclick=()=>{ o.remove(); go(); }; }
function disclModal(then){ const o=document.createElement('div'); o.className='overlay disclov'; o.innerHTML=`<div class="sheet modal discl"><div class="memo-head"><div><small>ข้อมูลก่อนเริ่ม</small><h2>📄 ก่อนเริ่มเล่น</h2></div></div>${DISCL}<button class="u-w100 u-mt10 btn red" id="dcok">▶ เริ่มเล่น</button></div>`; document.body.appendChild(o); o.querySelector('#dcok').onclick=()=>{ try{ localStorage.setItem('pm_discl','1'); }catch(e){} o.remove(); then&&then(); }; }
/* ---- ลงพื้นที่เอง vs ครม.สัญจร: เห็นความต่างทันที ไม่ต้องกางกล่อง ---- */
function visitCmpHtml(){ const V=G.visit&&G.visit.year===G.year?G.visit:{used:0,big:false}; const m=secM();
  return `<div class="vcmp2"><div class="vc ${V.used>=2?'full':''}"><div class="vch"><b>👟 ลงพื้นที่เอง</b><span class="vcost">🎖️1 · 💸${m}</span></div><small>ใช้ได้ ${2-V.used}/2 ครั้งปีนี้</small><ul><li class="g">ฐานเสียงภาค +7 (มากกว่า)</li><li class="g">ความนิยม +1 · สื่อใกล้ชิด</li><li class="b">เสี่ยงถูกไล่หรือมีเหตุร้าย (ภาคใต้เสี่ยงสุด)</li><li class="b">ความเครียด +4</li></ul><div class="vbest">เหมาะเมื่อ: อยากได้ฐานเสียงคุ้มทุนที่สุด</div></div>
   <div class="vc ${V.big?'full':''}"><div class="vch"><b>🚐 ครม.สัญจร</b><span class="vcost">🎖️3 · 💸${3*m}</span></div><small>ใช้ได้ ${V.big?0:1}/1 ครั้งปีนี้</small><ul><li>ฐานเสียงภาค +5</li><li class="g">เศรษฐกิจ +1 · เมืองเจ้าภาพในภาคพร้อมขึ้น +5</li><li class="g">พรรคร่วมได้หน้า พอใจขึ้น · ไม่มีความเสี่ยง</li><li class="g">วาระชาวบ้านมีตัวเลือกอนุมัติงบก้อนใหญ่</li><li class="b">ความเครียด +2</li></ul><div class="vbest">เหมาะเมื่อ: อยากได้ผลเศรษฐกิจและใจพรรคร่วม</div></div></div>
   <p class="sechint">ทุกครั้งที่ลงพื้นที่ ชาวบ้านจะยื่นเรื่องของภาคนั้นเข้าแฟ้มวาระปีนี้ 1 เรื่อง แก้ได้ดีฐานเสียงภาคนั้นจะขึ้นอีก</p>`; }
/* ---- แนะนำสมุดงานในครั้งแรก ---- */
function tbIntro(){ if(typeof document==='undefined') return; let s=null; try{ s=localStorage.getItem('pm_tbintro'); }catch(e){} if(s) return; const b=document.querySelector('.hud [data-tbook]'); if(!b||!b.offsetParent||b.getBoundingClientRect().width<4||(G&&(G.preElection||G.over))||document.querySelector('.overlay,.tbintro,.coachpop')) return; /* b210: แนะนำเมื่อผู้เล่นเห็นปุ่มจริงครั้งแรกเท่านั้น (HUD ย่อ = ยังไม่แนะนำ) */
  const r=b.getBoundingClientRect(); const d=document.createElement('div'); d.className='tbintro'; d.style.top=(r.bottom+8+window.scrollY)+'px'; d.innerHTML=`<b>📒 สมุดงานนายกฯ</b><p>รวมทุกงานไว้ที่เดียว เรื่องด่วนที่สุดอยู่บนสุด ทั้งงานที่ต้องสนใจ งานที่กำลังทำ และงานที่เสร็จแล้ว ตัวเลขแดงบนปุ่มคือจำนวนเรื่องที่ยังไม่ได้จัดการ</p><div class="row"><button class="btn ghost" data-tbi="x">ไว้ภายหลัง</button><button class="btn red" data-tbi="go">เปิดดูเลย</button></div>`;
  document.body.appendChild(d); b.classList.add('tbpulse'); const done=()=>{ try{ localStorage.setItem('pm_tbintro','1'); }catch(e){} d.remove(); b.classList.remove('tbpulse'); };
  d.querySelector('[data-tbi="x"]').onclick=done; d.querySelector('[data-tbi="go"]').onclick=()=>{ done(); taskBookModal(''); }; }

/* ---- 1) เลขาฯ ในหน้าต่างต่างๆ: กล่องแนะนำแบบเดียวกัน อยู่ใต้หัวหน้าต่างเสมอ (ตำแหน่งที่ 2) ---- */
function secSugBox(txt,btn,id){ const S=SEC(); return `<div class="secsug" data-ss="${id}"><span class="ssav">${S.i}</span><div class="ssb"><small>💡 ${secNm()}แนะนำ</small><b>${txt}</b>${btn?`<button class="lvb ssgo" data-ssgo="${id}">${btn}</button>`:''}</div></div>`; }
function invCards(){ const tb=$app.querySelector('.tabbody'); if(!tb) return; tb.querySelectorAll('button.invgo').forEach(b=>{ if(b.closest('.mcard')) return; const k=Object.keys(INVCARD).find(x=>b.dataset[x]!==undefined); const C=INVCARD[k]; if(!C) return;
  const t=b.textContent.trim(); const card=document.createElement('div'); card.className='mcard park ok invcard'; card.innerHTML=`<div class="mhead"><span class="micon">${C[0]}</span><div><b>${C[1]}</b><small>${C[2]}</small></div></div><p>${C[3]}</p><div class="mreq">${C[4]}</div>`;
  let grid=b.previousElementSibling&&b.previousElementSibling.classList.contains('mgrid')&&b.previousElementSibling.classList.contains('invgrid')?b.previousElementSibling:null; if(!grid){ grid=document.createElement('div'); grid.className='mgrid invgrid'; b.before(grid); }
  grid.appendChild(card); b.className='btn mbtn kbtn invgo'; b.removeAttribute('style'); if(/^\S+\s*(วางแผน|ประกาศ)/.test(t)) b.textContent=/^\S+\s*ประกาศ/.test(t)?'🏞️ ประกาศอุทยาน':'📍 วางแผนลงทุน'; card.appendChild(b); }); }

/* ---- 12) ภารกิจนานาชาติ: ปุ่มประกาศเสนอตัวอยู่ล่างสุดของการ์ด · เรียงจากงานใหญ่ไปเล็ก ---- */
function misCards(){ const tb=$app.querySelector('.tabbody'); if(!tb) return; const sec=[...tb.querySelectorAll('details')].find(d=>/ภารกิจใหญ่ระดับนานาชาติ/.test((d.querySelector('summary')||{}).textContent||'')); if(!sec) return;
  const size=M=>M.cost.pc+M.cost.cash; const byT=t=>MISSIONS.find(M=>M.title===t);
  sec.querySelectorAll('.mcard').forEach(c=>{ const a=c.querySelector(':scope > .mbtn[data-m], :scope > .mst'); if(a){ const L=[...c.querySelectorAll(':scope > .mbtn[data-m], :scope > .mst')]; L.forEach(x=>c.appendChild(x)); } });
  sec.querySelectorAll('.mgrid').forEach(g=>{ const kids=[...g.children]; let run=[]; const flush=after=>{ run.sort((a,b)=>{ const A=byT((a.querySelector('.mhead b')||{}).textContent), B=byT((b.querySelector('.mhead b')||{}).textContent); return (B?size(B):0)-(A?size(A):0); }); let at=after; run.forEach(c=>{ if(at) at.after(c); else g.prepend(c); at=c; }); run=[]; };
    let anchor=null; kids.forEach(x=>{ if(x.classList.contains('mcard')) run.push(x); else { flush(anchor); anchor=x; } }); flush(anchor); }); }
function rpPanel(){ return `<div class="rpbox"><div class="rph"><b>🧭 โครงการระยะยาวที่ยังเป็นแนวคิด</b><small>สั่งการผ่านวาระสภาเท่านั้น ไม่มีปุ่มลงทุนเอง</small></div><div class="rpsteps">ข่าว → ศึกษา → ทบทวน → แผนแม่บท → ปีที่งบพร้อม → อนุมัติสร้าง → เปิดใช้</div>${RPROJ.map(R=>{ const [i,n,s]=rpStatus(R); return `<div class="rprow"><span class="rpi">${R.i}</span><div><b>${R.n}</b><span class="rpst">${i} ${n}</span>${s?`<small>${s}</small>`:''}</div></div>`; }).join('')}</div>`; }
function pjPerkHtml(P){ const d=P.done||{}; const a=fxTxt(d.fx), y=fxTxt(d.yb,1), sp=PJSPECIAL[P.id]; if(!a&&!y&&!sp) return '';
  return `<div class="mperk">${a?`<span class="pk">🏁 เมื่อสร้างเสร็จ ${a}</span>`:''}${y?`<span class="pk yr">🔁 หลังเสร็จ ทุกปี ${y}</span>`:''}${sp?`<span class="pk sp">⭐ ${sp}</span>`:''}</div>`; }
function statLvl(k,v){ if(k==='cor') return v>=75?'dang':v>=60?'warn':v<=35?'good':''; if(k==='img') return v>=70?'good':''; return v<=20?'dang':v<=32?'warn':v>=70?'good':''; }
/* b212 · Batch01-T1: ช่วงเลือกตั้ง (หาเสียง ประกาศผล จัดตั้งรัฐบาล) ยังไม่ได้เป็นรัฐบาล ใช้ HUD เลือกตั้ง: ค่าที่มีผลกับผลเลือกตั้งเท่านั้น
   เข้าโหมดเมื่อ G.elecMode หรือ G.preElection (สมัยแรก) · ออกเมื่อ elecFinish() ล้าง elecMode = จัดตั้งรัฐบาลเสร็จ · ฝ่ายค้านใช้ oppHud ของตัวเอง */
function hudElecPhase(){ return !!(G&&!G.oppMode&&(G.elecMode||G.preElection)); }
function elecHud(pcPrev){ const pd=pcPrev!==undefined?G.pc-pcPrev:0; let seat=0; try{ seat=electionSeats(0,true).tot.gov; }catch(e){}
  const tile=(k,i,sh,n,v,w)=>{ const ok=k.startsWith('rg_')?k:'el_'+k; return `<div class="st ${k}" data-ost="${ok}" role="button" tabindex="0" aria-label="${n} ${v} แตะดูคำอธิบาย"><span class="si">${i}</span><span class="ss">${sh}</span><em>${v}</em><span class="sn">${n}</span><div class="bar"><i class="opw${Math.max(0,Math.min(10,Math.round((+w||0)/10)))*10}"></i></div></div>`; };
  const nat=tile('pop',STATS.pop.i,SHORT.pop,STATS.pop.n,G.s.pop,G.s.pop)+tile('trust','🤝','เชื่อ','ความน่าเชื่อถือของท่าน',Math.round(G.trust||0),G.trust)+tile('seat','🪑','ที่นั่ง','ที่นั่งคาดการณ์ของพรรค',seat,seat/5);
  const rg=REGIONS.map(R=>{ const v=rp100(R.id); return tile('rg_'+R.id,R.icon,RGS[R.id],'ความนิยมพรรคใน'+R.n,v,v); }).join('');
  return `<div class="hud elechud ${hudOpen?'open':''}"><div class="hud-top"><b>${(GENDERS[G.gender]||{i:'🏛️'}).i} ${esc(G.name)}</b><span class="yrpill">ปี ${Math.min(G.year,TOTAL_YEARS)}/${TOTAL_YEARS}</span><button class="hbtn" data-help="1" aria-label="คำอธิบาย">?</button><button class="hbtn" data-hud="1" aria-label="ขยาย">${hudOpen?'▴':'▾'}</button></div><div class="stats elecst">${nat}${rg}</div><div class="pcrow elecpc"><span>🎖️ ทุน <em class="${pd>0?'flash-up':pd<0?'flash-dn':''}">${G.pc}</em></span><div class="bar pcbar${pcLow()}"><i class="opw${Math.max(0,Math.min(10,Math.round(G.pc/15)))*10}"></i></div></div></div>`; }
function hud(prev, pcPrev){
  const yr = Math.min(G.year,TOTAL_YEARS), term=Math.min(4,Math.ceil(yr/4));
  if(hudElecPhase()) return elecHud(pcPrev);
  const pd = pcPrev!==undefined ? G.pc-pcPrev : 0;
  const ms = G.missions.map(m=>`<span class="mchip">${MD[m.id].icon} ${MD[m.id].title} ${m.stage}/${MD[m.id].stages.length}</span>`).join('')
    + (G.promises&&G.promises.length?`<span class="mchip">📜 สัญญา ${G.promises.filter(p=>p.done).length}/${G.promises.length}</span>`:'')
    + GROUPS.filter(g=>G.grp[g.id]>=70).map(g=>`<span class="mchip hotchip">${g.icon} กดดัน ${Math.round(G.grp[g.id])}</span>`).join('')
    + G.projects.map(p=>`<span class="mchip pchip">🏗️ ${PD[p.id].icon} เสร็จปี ${p.start+PD[p.id].years}</span>`).join('');
  return `<div class="hud ${hudOpen?'open':''}"><div class="hud-top"><b>${(GENDERS[G.gender]||{i:'🏛️'}).i} ${esc(G.name)}${G.ideo?` <span class="ideochip">${IDEO[G.ideo].i}</span>`:''}</b><span class="yrpill">ปี ${yr}/${TOTAL_YEARS} · สมัย ${term}/4</span><button class="hbtn" data-help="1" aria-label="คำอธิบาย">?</button><button class="hbtn" data-hud="1" aria-label="ขยาย">${hudOpen?'▴':'▾'}</button></div><div class="stats">`+
   KEYS.map(k=>{const v=G.s[k];const d=prev?v-prev[k]:0;
     return `<div class="st ${k} ${statLvl(k,v)}" title="${STATS[k].n}: ${GLOSS[k]}"><span class="si">${STATS[k].i}</span><span class="ss">${SHORT[k]}</span><em class="${d>0?'flash-up':d<0?'flash-dn':''}">${v}</em><span class="sn">${STATS[k].n}</span><span class="safe ${safeBad(k,v)?'bad':''}">${SAFE[k]?SAFE[k].t:''}</span><div class="bar"><i style="width:${v}%"></i></div></div>`}).join('')+
   `</div>${parlBar()}<div class="pcrow"><span>🎖️ ทุน <em class="${pd>0?'flash-up':pd<0?'flash-dn':''}">${G.pc}</em></span><div class="bar pcbar${pcLow()}"><i style="width:${G.pc/1.5}%"></i></div><button class="strchip ${stressLv().k}" data-stress="1" aria-label="ความเครียด ${stressV()} แตะดูรายละเอียด">${stressLv().i} <span class="hkw">เครียด</span> ${stressV()}<span class="strx">${stressV()>=85?' · เหลือ 2 ทางเลือก':stressV()>=70?' · เริ่มพลาดง่าย':''} ⓘ</span></button><span class="seatmini">🏛️ ${typeof coalSeats==='function'?coalSeats():''}/500</span></div>${ms?`<div class="mrow">${ms}</div>`:''}</div>`;
}
function setHudH(){ const h=document.querySelector('.hud'); if(h) document.documentElement.style.setProperty('--hudh', Math.round(h.getBoundingClientRect().height)+'px'); }
function showHelp(){
  const o=document.createElement('div'); o.className='overlay';
  o.innerHTML=`<div class="sheet modal"><div class="memo-head"><div><small>คู่มือฉบับพกพา</small><h2>วิธีอ่านหน้าจอ</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
   <h3>แต่ละแท็บมีอะไร</h3><div class="gloss">
   <div><b>📋 สรุป</b><span>สิ่งที่ต้องระวัง ผลปีที่แล้ว และวาระที่รออยู่</span></div>
   <div><b>📜 นโยบาย</b><span>สัญญาหาเสียง สื่อ ศิลปวัฒนธรรม ลงพื้นที่ เทศกาล</span></div>
   <div><b>💰 งบ</b><span>หนี้ ภาษี มาตรการกระตุ้นสังคม งบ 20 กระทรวง ตั้งกระทรวงใหม่</span></div>
   <div><b>👔 ครม.</b><span>รัฐมนตรี มุ้งในพรรค ข้าราชการ จริยธรรมนายกฯ</span></div>
   <div><b>🏗️ ลงทุน</b><span>สวนสนุก โครงการพัฒนาชาติ ภารกิจใหญ่</span></div>
   <div><b>🏛️ การเมือง</b><span>จุดยืนโลก เพื่อนบ้าน คู่แข่งการพัฒนา ความร่วมมือภูมิภาค กองทัพกับสถาบัน สภา ภูมิภาค ภาคประชาสังคม</span></div>
   <div><b>▸ ▾</b><span>แต่ละแท็บย่อหัวข้อไว้ แตะชื่อหัวข้อเพื่อขยาย ระบบจำว่าท่านขยายอันไหนไว้</span></div></div>
   <h3>ค่าสถานะประเทศ</h3><div class="gloss">${KEYS.map(k=>`<div><b>${STATS[k].i} ${STATS[k].n}</b><span>${GLOSS[k]}</span></div>`).join('')}
   <div><b>🎖️ ทุนการเมือง</b><span>ต้นทุนของทุกการตัดสินใจ ฟื้นทุกปีตามความนิยมและเสถียรภาพ ถ้าฝืนใช้เกินตัว เสถียรภาพจะลด</span></div>
   <div><b>🏛️ เสียงในสภา</b><span>แถบสีคือที่นั่งของแต่ละพรรค เส้นขาวคือครึ่งสภา (251) ยิ่งเสียงมาก ยิ่งผลักดันกฎหมายง่าย</span></div></div>
   <h3>สัญลักษณ์บนปุ่มตัวเลือก</h3><div class="gloss">
   <div><b>🎖️ 12</b><span>ทุนการเมืองที่ต้องใช้</span></div><div><b>💸 งบ 8</b><span>เงินคลังที่ต้องจ่าย</span></div>
   <div><b>🏛️ ผ่านสภา 80%</b><span>เป็นนโยบายที่ต้องผ่านสภา และอาจถูกตีตก</span></div><div><b>🎯</b><span>ทางเลือกที่แก้ตรงจุดแข็งของคู่แข่ง</span></div><div><b>🎲 มีความเสี่ยง</b><span>ผลอาจออกมาดีหรือแย่ก็ได้</span></div></div>
   <h3>สีของค่าสถานะ</h3><div class="gloss"><div><b class="lg good">ดี</b><span>สูงกว่า 70</span></div><div><b class="lg warn">ระวัง</b><span>เริ่มต่ำ (คอร์รัปชันเริ่มสูง)</span></div><div><b class="lg dang">อันตราย</b><span>ใกล้ล่มสลาย ต้องรีบแก้</span></div></div>
   ${glossHelp()}
   <button class="u-w100 u-mt10 btn red" data-close="1">เข้าใจแล้ว</button></div>`;
  document.body.appendChild(o);
  o.addEventListener('click',e=>{ if(e.target===o || e.target.dataset.close) o.remove(); });
}
function regChips(a,b){
  if(!a) return '';
  const out=REGIONS.filter(R=>rpD(b[R.id]-a[R.id])!==0).map(R=>{const d=rpD(b[R.id]-a[R.id]);return `<span class="d ${d>0?'good':'bad'}">${R.icon} ฐานเสียง${R.n} ${d>0?'+':''}${d}</span>`}).join('');
  return out?`<div class="deltas gdeltas">${out}</div>`:'';
}
function regionPanel(){
  const proj = electionSeats(0,true).byReg;
  return `<div class="ptable">`+REGIONS.map(R=>{const v=Math.round(G.rp[R.id]); const cur=G.regSeats?G.regSeats[R.id].gov:0; const nx=proj[R.id].gov;
    const w=Math.abs(v)/30*50;
    return `<div class="prow"><div class="ptop"><b>${R.icon} ${R.n}</b><small>${R.seats} เขต · ส.ส.เขตของท่านตอนนี้ ${cur} · ถ้าเลือกตั้งวันนี้ ≈ <b class="${nx<cur?'noq':nx>cur?'okq':''}">${nx}</b></small></div>
     <div class="rbar"><b class="mid"></b><i style="${v>=0?`left:50%;width:${w}%;background:#6fae6a`:`left:${50-w}%;width:${w}%;background:#c0392b`}"></i></div>
     <div class="plike">ความนิยมเฉพาะภูมิภาค ${rp100(R.id)}/100${G.focus[R.id]>=2?` · ทุ่มให้ภูมิภาคนี้แล้ว ${G.focus[R.id]} ครั้งในสมัยนี้ ภูมิภาคอื่นเริ่มน้อยใจ`:''}</div></div>`}).join('')+`</div>`;
}
function grpChips(a,b){
  if(!a) return '';
  const out=GROUPS.filter(g=>Math.round(b[g.id])!==Math.round(a[g.id])).map(g=>{const d=Math.round(b[g.id]-a[g.id]);return `<span class="d ${d<0?'good':'bad'}">${g.icon} ${g.name} แรงกดดัน ${d>0?'+':''}${d}</span>`}).join('');
  return out?`<div class="deltas gdeltas">${out}</div>`:'';
}
function groupPanel(){
  return `<div class="ptable">`+GROUPS.map(g=>{const v=Math.round(G.grp[g.id]);
    return `<div class="prow" data-grp="${g.id}"><div class="ptop"><b>${g.icon} ${g.name}</b><small>แรงกดดัน <b class="${v>=70?'noq':v<35?'okq':''}">${v}</b>${v>=75?' · กำลังกดดันรัฐบาลทุกปี':v>=60?' · พร้อมเคลื่อนไหว':''}</small></div>
    <div class="bar hbar"><i style="width:${v}%;background:${v>=70?'#c0392b':v>=50?'#d49a2a':'#6fae6a'}"></i></div><div class="plike">${g.d} · เป็นแนวร่วมกับ ${PT[g.ally].icon} ${PT[g.ally].name}</div>${v>=60?`<div class="plike grphow">💡 ส่วนนี้ไม่มีปุ่มกด แรงกดดันลดลงเมื่อท่านเลือกทางที่กลุ่มนี้พอใจในแฟ้มวาระ</div>`:''}</div>`}).join('')+`</div>`;
}
function parlBar(){
  if(!G.seats) return '';
  const order=['gov',...G.coalition,...OPP.filter(id=>!G.coalition.includes(id))];
  const segs=order.map(id=>`<i style="width:${G.seats[id]/5}%;background:${PT[id].color}" class="${id==='gov'||G.coalition.includes(id)?'gv':''}"></i>`).join('');
  return `<div class="parl"><div class="parlbar">${segs}<b class="half"></b></div><span>🏛️ ${houseLabel()} <em class="${coalSeats()<251?'warnc':''}">${coalSeats()}</em>/500</span></div>`;
}
function esc(t){return String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function renderStart(){
  document.querySelectorAll('.overlay,.toast,.minrep,.termpop,.emtimer').forEach(x=>x.remove()); if(window._emT){ clearInterval(window._emT); window._emT=null; }
  const prev=(typeof G!=='undefined'&&G&&G.name)?{name:G.name,g:G.gender,ideo:G.ideo,sec:G.sec}:null;
  try{ campSel=[]; campTab=null; yearTab='sum'; evIndex=0; }catch(e){}
  window.scrollTo(0,0);
  $app.innerHTML = `<div class="sheet fade"><div class="title"><div class="seal" aria-hidden="true">${LOGO}</div><h1>ทำเนียบ</h1><p>บริหารประเทศ · อิงเหตุการณ์จริง พ.ศ. 2483–2568</p></div>
  <div class="startgoal"><div class="sgno">นายกรัฐมนตรีคนที่ <b>40</b></div><p class="playtime">⏱️ ใช้เวลาจนจบเส้นทาง (4 สมัย 16 ปี) ประมาณ 2–3 ชั่วโมง · บันทึกอัตโนมัติ ปิดแล้วกลับมาเล่นต่อได้</p><p>รับไม้ต่อจาก 39 คนก่อนหน้า พร้อมหนี้ คอร์รัปชัน และการเมืองแบ่งขั้ว</p><ul class="sglist"><li><span aria-hidden="true">🏁</span><span>อยู่ครบ <b>4 สมัย (16 ปี)</b> และ<b>นำพาประเทศไปในแบบของท่าน</b></span></li><li><span aria-hidden="true">⚠️</span><span>ถูกรัฐประหารหรือแพ้มติไม่ไว้วางใจ เส้นทางจบทันที</span></li><li><span aria-hidden="true">🗳️</span><span>ตั้งรัฐบาลครั้งแรกไม่สำเร็จ จะเป็นฝ่ายค้านก่อน 1 สมัย</span></li></ul></div>
  <div class="howto">
   <div><span>1</span><b>วางแผนต้นปี</b><small>ทำตามสัญญาหาเสียง ยกระดับเทศกาล ลงทุนโครงการ และดูสภา</small></div>
   <div><span>2</span><b>ตัดสินใจวาระเร่งด่วน</b><small>วิกฤตจริงจากประวัติศาสตร์ไทย ทุกทางเลือกมีต้นทุน 🎖️ 💸 🏛️</small></div>
   <div><span>3</span><b>ดูผลและรับมือ</b><small>ฝ่ายค้าน ภาคประชาชน และภูมิภาคจะตอบสนองต่อสิ่งที่ท่านทำ</small></div>
  </div>
  <details class="rulesbox"><summary>📖 กติกาแบบละเอียด</summary>
  <ul class="rules">
   <li><b>หนึ่งปีในทำเนียบ:</b> เริ่มที่หน้าวางแผน ซึ่งเปิดโครงการพัฒนาชาติและเสนอตัวทำภารกิจใหญ่ได้ จากนั้นเปิดแฟ้มวาระประจำปีและตัดสินใจทีละเรื่อง (ปกติ ${AGMIN} เรื่อง รวมเรื่องแทรกและร่างที่ท่านยื่นเสนอสภาไม่เกิน ${AGCAP} เรื่องต่อปี ไม่นับวาระ OT ที่ท่านเลือกทำเอง) แล้วประเทศจะเปลี่ยนไปตามโครงสร้างที่ท่านวางไว้ เลขาฯ จะสรุปเรื่องที่ควรทำก่อนเปิดแฟ้ม และพาไปทีละเรื่องได้</li>
   <li><b>สมัยและการเลือกตั้ง:</b> ทุกอย่างเริ่มที่การหาเสียงและวันเลือกตั้งที่พาท่านเข้าทำเนียบ หนึ่งสมัยมี 4 ปี จะมีการเลือกตั้งในปีที่ 4, 8 และ 12 เพื่อเข้าสู่สมัยถัดไป หรือเร็วกว่านั้นถ้ายุบสภา ชนะอย่างบริสุทธิ์ได้ทุนการเมืองก้อนใหญ่</li>
    <li><b>🗣️ ฝ่ายค้าน (เฉพาะสมัยที่ 1):</b> หลังเลือกตั้งครั้งแรก ถ้าพรรคของท่านแพ้ หรือไม่ได้เกินครึ่งสภาแล้วถูกพรรคอื่นชิงตั้งรัฐบาลก่อน (ได้ราว 226 ที่นั่ง โอกาสราวครึ่งต่อครึ่ง ยิ่งน้อยยิ่งเสี่ยง ได้ 251 ขึ้นไปปลอดภัย) หรือรวมพรรคร่วมตั้งรัฐบาลไม่สำเร็จภายใน 25 วินาที พรรคอื่นจะชิงตั้งรัฐบาลก่อน และท่านจะเป็นผู้นำฝ่ายค้านทันที สูงสุด 4 ปี (1 สมัย) ระหว่างนั้นลงพื้นที่ช่วยชาวบ้านปีละ ${OPP_YN} เรื่อง ตรวจสอบนโยบายหาเสียงของรัฐบาล และยื่นอภิปรายไม่ไว้วางใจได้ โดยใช้แค่ทุนพรรคและเงินพรรค ถ้ารัฐบาลแพ้มติ จะเลือกตั้งใหม่ปลายปีนั้น ช่วงเวลาทั้งหมดยังยาวสูงสุด 16 ปีเท่าเดิม แต่ท่านจะเป็นรัฐบาลได้สูงสุด 12 ปี (3 สมัย) ถ้าแพ้เลือกตั้งหลังเป็นฝ่ายค้าน หรือแพ้เลือกตั้งในสมัยที่ 2–4 เส้นทางการเมืองจบทันที</li>
   <li><b>🗳️ ระบบเลือกตั้งแบบไทย:</b> สภามี 500 ที่นั่ง แบ่งเป็น ส.ส.เขต 400 ที่นั่ง ซึ่งผู้ได้คะแนนสูงสุดในแต่ละเขตชนะ (พรรคที่มีบ้านใหญ่ได้เปรียบ) และบัญชีรายชื่อ 100 ที่นั่ง ซึ่งแบ่งตามสัดส่วนคะแนนทั้งประเทศ (คะแนนรวม ÷ 100 ได้คะแนนต่อ 1 ที่นั่ง แล้วจัดสรรเศษที่เหลือมากที่สุด) ต้องได้ 251 เสียงจึงตั้งรัฐบาลได้</li>
   <li><b>📣 นโยบายหาเสียง:</b> ก่อนเลือกตั้งทุกครั้ง เลือกได้สูงสุด 3 สัญญา เพื่อเพิ่มคะแนนในภูมิภาคเป้าหมาย พอได้ตำแหน่งแล้วจะทำจริงหรือไม่ก็ได้ ถ้าทำจะเสียทุนและงบแต่ได้ผลจริง ถ้าไม่ทำ ฝ่ายค้านจะทวงถามหลังผ่านไป 2 ปี และพอถึงการเลือกตั้งครั้งหน้า ภูมิภาคนั้นจะลงโทษท่าน ความน่าเชื่อถือที่ลดลงจะทำให้สัญญาครั้งต่อไปได้ผลน้อยลง</li>
   <li><b>พ้นตำแหน่งก่อนครบวาระ:</b> ถ้าค่าใดลดถึง 0 (ยกเว้นภาพลักษณ์) หรือคอร์รัปชันถึง 100 ประเทศจะล่มสลายทันที ถ้ากองทัพหรือเสถียรภาพต่ำเกินไป หรือพรรคทหารโกรธจัด อาจเกิดรัฐประหาร และถ้าแพ้มติไม่ไว้วางใจในสภา ท่านจะพ้นตำแหน่ง</li>
   <li><b>🏛️ สภาและฝ่ายค้าน:</b> รัฐบาลต้องมีเสียงในสภาอย่างน้อย 251 จาก 500 ฝ่ายค้านหลักมี 4 ขั้ว คือ ขั้วอำนาจเก่า อนุรักษ์นิยม ประชานิยม และพรรคทหาร ส่วนพรรคขนาดกลางและเล็กดึงมาร่วมรัฐบาลได้ แต่ละพรรคมีฐานเสียงและโพลของตัวเอง และมีสิ่งที่ชอบกับเกลียด ถ้าพรรคไหนโกรธมาก จะเปิดศึก เช่น ยื่นศาล ใช้องค์กรอิสระสกัด แจกเงินแข่ง หรือปลุกกระแสรัฐประหาร ถ้า<b>แพ้มติไม่ไว้วางใจ ท่านจะพ้นตำแหน่งทันที</b> และพรรคร่วมที่โกรธอาจถอนตัวกลางสมัย</li>
   <li><b>🗺️ ฐานเสียงรายภูมิภาค:</b> ที่นั่ง 500 ที่แบ่งตาม 6 ภูมิภาค นโยบายที่ช่วยภูมิภาคใดจะเพิ่มคะแนนที่นั่น แต่ภูมิภาคอื่นจะรู้สึกถูกทอดทิ้ง ถ้าทุ่มให้ภูมิภาคเดิมซ้ำๆ จะเสียที่นั่งในภูมิภาคอื่นให้พรรคคู่แข่งในการเลือกตั้งครั้งถัดไป</li>
   <li><b>⚔️ ฝ่ายค้านโจมตีจากของจริง:</b> ศึกฝ่ายค้านรายปีหยิบนโยบายที่ท่านเลือกจริงในช่วง 3 ปีล่าสุด ส่วนการอภิปรายไม่ไว้วางใจขุดเรื่องได้ตั้งแต่ปีที่ 1 ของสมัยแรก ทั้งสองแบบต้องเป็นนโยบายที่สร้างความเดือดร้อนจริงให้คนกลุ่มที่พรรคนั้นเป็นตัวแทน เช่น ประชานิยมหยิบเรื่องที่ทำร้ายเกษตรกร แรงงาน หรือคนอีสาน อนุรักษ์นิยมหยิบเรื่องการพนันหรือภาระหนี้ ขั้วอำนาจเก่าหยิบเรื่องที่ทำร้ายภาคธุรกิจ และพรรคทหารหยิบเรื่องที่ทำให้ความมั่นคงอ่อนแอ นโยบายที่ชอบธรรมและไม่ทำร้ายใคร เช่น การจัดเลือกตั้งอย่างโปร่งใส จะไม่ถูกอภิปราย การอภิปรายไม่ไว้วางใจต้องมีแฟ้มอย่างน้อย 2 เรื่อง ยิ่งความเสียหายรุนแรง ยิ่งเสียคะแนนโหวต</li>
   <li><b>🎉 เทศกาลและอีเวนต์ระดับโลก:</b> ทุกปีเลือกโปรโมตหรือ อัปไซซ์ เคานต์ดาวน์ ตรุษจีน สงกรานต์ ลอยกระทง และเทศกาลประจำภาคได้ ช่วยเพิ่มความนิยมและการท่องเที่ยว แต่มีความเสี่ยงของแต่ละงาน คอนเสิร์ตและอีเวนต์ของศิลปินระดับโลกจะสุ่มมาขอจัดที่ไทย ผู้จัดรู้ศักยภาพของไทยก่อนขอจัด งานจะถูกยกเลิกก็ต่อเมื่อรัฐสัญญาว่าจะจัดหาหรือสร้างสถานที่ให้แล้วทำไม่ได้ หรือเกิดภัยธรรมชาติเท่านั้น ส่วนบรรยากาศการเมืองมีผลต่อจำนวนคนที่มา</li>
   <li><b>💰 ปากท้องและการเงิน:</b> ปัญหาค่าครองชีพ ราคาพืชผลตก แชร์ลูกโซ่ หุ้นกู้ สหกรณ์ล้ม เงินเฟ้อ เลิกจ้าง หนี้การศึกษา และค่าเงิน จะสุ่มเกิดซ้ำได้ตลอดไป</li>
   <li><b>🌿 สิ่งแวดล้อมและภาคประชาสังคม:</b> ฝุ่น PM2.5 ภาคเหนือและภาคกลาง ไฟป่าพรุภาคใต้ ภัยแล้งอีสาน สารพิษจากโรงงาน และเหมืองแร่ข้ามแดน จะมาพร้อมแรงกดดันจาก 6 กลุ่ม ได้แก่ เครือข่ายสิ่งแวดล้อม องค์กรอิสระ สมัชชาคนจน สหภาพแรงงาน คนรุ่นใหม่ และภาคธุรกิจ ซึ่งต้องการคนละอย่างและมักขัดกันเอง</li>
   <li><b>🏛️ เสียงในสภากับการผลักดันนโยบาย:</b> นโยบายที่ต้องออกกฎหมายหรือผ่านงบประมาณ (มีป้าย 🏛️) ขึ้นกับจำนวนเสียงของรัฐบาล ถ้ามีเสียงข้างมากเด็ดขาด 375 เสียงขึ้นไป ทุนการเมืองลดเหลือ ×0.7 และผ่านแน่นอน ถ้ามี 300 เสียงขึ้นไป ทุนเหลือ ×0.85 ถ้าเสียงปริ่มน้ำ ร่างอาจถูกตีตก ถ้าเป็นรัฐบาลเสียงข้างน้อย ทุนเพิ่มเป็น ×1.35 และผ่านยากมาก พรรคร่วมที่โกรธเกิน 65 จะแตกแถวครึ่งหนึ่ง ถ้าร่างถูกตีตก นโยบายจะไม่เกิดขึ้น และทุนที่ใช้ไปจะสูญเปล่า ส่วนคำสั่งฝ่ายบริหาร เช่น ใช้กำลัง พึ่งกองทัพ หรือดีลลับ ไม่ต้องผ่านสภา</li>
   <li><b>👔 คณะรัฐมนตรีและพรรค:</b> แต่งตั้งรัฐมนตรี 8 ตำแหน่งหลักได้เอง ทั้งมืออาชีพ คนจากมุ้งในพรรค โควตาพรรคร่วม และนายทหาร แต่ละคนมีฝีมือและความเสี่ยงอื้อฉาวต่างกัน มุ้งในพรรค 3 มุ้งมีความพอใจของตัวเอง ถ้าไม่พอใจจะโหวตแตกแถวหรือแยกตัว ใกล้หมดวาระต้องเลือกทายาททางการเมือง</li>
   <li><b>💳 หนี้และงบประมาณ:</b> กู้เงินได้ตอนคลังร่อยหรอ แต่ต้องจ่ายดอกเบี้ยทุกปี เพดานหนี้คือ 70% ของ GDP ร่าง พ.ร.บ.งบประมาณต้องผ่านสภาทุกปี ถ้าถูกตีตกจะเกิดวิกฤตความชอบธรรม</li>
   <li><b>🧾 ร่าง พ.ร.บ.งบประมาณ:</b> ถ้ารัฐบาลมีเสียงมั่นคงและงบไม่หนักเกินไป งบจะผ่านสภาเองโดยไม่ต้องเลือกอะไร ถ้าเสี่ยงจะมีสถานการณ์ต่างกันไปให้ต่อรอง เช่น งบแปรญัตติ ฝ่ายค้านจ้องตัดงบอาวุธ พรรคร่วมขู่ไม่โหวต หรืองบขาดดุลเกินเพดาน</li>
   <li><b>🪖 โผทหาร ปลัด และราชการ:</b> แต่งตั้ง ผบ.เหล่าทัพ ผบ.ตร. และปลัดกระทรวง ซึ่งมีผลต่อการคุมกองทัพ ความเสี่ยงรัฐประหาร และประสิทธิภาพของราชการ</li>
   <li><b>🎙️ สื่อ ลงพื้นที่ และจริยธรรม:</b> เลือกกลยุทธ์สื่อสารประจำปี ลงพื้นที่ปีละ 2 ครั้ง และ ครม.สัญจรปีละ 1 ครั้ง ระวังเรื่องผลประโยชน์ทับซ้อนของตัวเอง ถ้าสะสม 2 เรื่อง อาจถูกศาลสั่งพ้นตำแหน่ง</li>
   <li><b>🤝 เพื่อนบ้านและวัฒนธรรม:</b> ความสัมพันธ์กับประเทศที่มีพรมแดนติดไทย คือ กัมพูชา เมียนมา ลาว และมาเลเซีย มีผลต่อการค้าชายแดน และมีคู่แข่งการพัฒนา 5 ประเทศ คือ เวียดนาม มาเลเซีย สิงคโปร์ อินโดนีเซีย และฟิลิปปินส์ ซึ่งพัฒนาขึ้นเองทุกปี แต่ละประเทศมีจุดแข็งจริงที่ใช้แย่งทุนจากไทย ถ้าคู่แข่งนำไทย จะมีเหตุการณ์แย่งทุน และตัวเลือกที่มี 🎯 คือการแก้ตรงจุดแข็งนั้น ร่วมมือกับเวียดนามได้เพื่อพัฒนาไปพร้อมกัน ตั้งนโยบายศิลปะและวัฒนธรรมได้ 4 แบบ ซึ่งมีผลต่อข้อพิพาทอย่างมวยไทยกับกุนขแมร์ โขนกับละครโขล สงกรานต์ ปราสาทชายแดน เกาะกูด และแรงงานกัมพูชา ทำความร่วมมือระดับภูมิภาคได้ 9 โครงการ เช่น คณะกรรมการเขตแดนร่วม ACMECS วีซ่าเดียว 6 ประเทศ และตลาดไฟฟ้าอาเซียน</li>
   <li><b>📣 ม็อบและข้อเรียกร้อง:</b> บางปีจะมีกลุ่มต่างๆ ออกมาเรียกร้อง เช่น สหภาพแรงงานขอขึ้นค่าแรง คนรุ่นใหม่ขอแก้รัฐธรรมนูญ กลุ่มปกป้องสถาบัน องค์กรพุทธ กลุ่มชาตินิยม ไรเดอร์ เกษตรกร ผู้สูงอายุ และเครือข่ายความหลากหลายทางเพศ ส่วนอำเภอใหญ่ที่อยู่ไกลศาลากลางจะชุมนุมขอแยกจังหวัด การตั้งจังหวัดต้องออก พ.ร.บ. ผ่านสภา จึงอาจถูกตีตกได้ ถ้าผ่าน ท่านตั้งชื่อจังหวัดเองได้ การปฏิเสธไม่ทำให้ฐานเสียงทั้งภาคลด เพราะคนส่วนใหญ่ในภาคไม่ได้อยากแยกเสมอไป แต่แกนนำจะกลับมาเรียกร้องอีกใน 3 ปี การตั้งจังหวัดได้คะแนนในภาคนั้นไม่มาก เพราะจังหวัดเดิมเสียพื้นที่และรายได้ จังหวัดใหม่จะมีค่าบริหารทุกปี ปีถัดไปจะทวงงบศาลากลางและโรงพยาบาล และอำเภออื่นจะขอแยกตามบ่อยขึ้น ถ้าตั้งกรรมการศึกษา เรื่องจะกลับมาอีกใน 2 ปีพร้อมคนที่มากขึ้น</li>
   <li><b>✈️ เยือนต่างประเทศ:</b> เดินทางได้ปีละ 1 ครั้งในแท็บต่างประเทศ เลือกเป้าหมาย (ลงทุน การค้า เทคโนโลยี ท่องเที่ยว ความมั่นคง) แล้วเลือกประเทศที่เก่งด้านนั้น โอกาสเจรจาสำเร็จขึ้นกับภาพลักษณ์ ความเชื่อมั่นโลก ฝีมือรัฐมนตรีต่างประเทศ และจุดยืนต่างประเทศ บางประเทศขอให้ไทยรับเงื่อนไข ถ้ารับ โอกาสและผลมากขึ้นแต่ต้องทำให้ได้ภายใน 3 ปี ถ้าไม่รับ โอกาสลดและได้ข้อตกลงครึ่งเดียว ถ้าทั้งสมัยไม่ไปไหนเลย ความเชื่อมั่นโลกจะตก</li>
   <li><b>🗣️ ประชาพิจารณ์:</b> ทำได้เฉพาะวาระใหญ่ ได้แก่เรื่องที่ต้องออกกฎหมาย โครงการพัฒนาชาติ ภารกิจใหญ่ และเรื่องที่กระทบความนิยม กลุ่มคน หรือภูมิภาคอย่างหนัก ก่อนกดยืนยันจะมีปุ่ม (🎖️2) ผลเสียต่อความนิยมและแรงกดดันจากกลุ่มต่างๆ จะลดลงครึ่งหนึ่ง ถ้าไม่ทำแล้วชาวบ้านเดือดร้อน หนังสือพิมพ์จะลงเสียงว่าไม่ถามพวกเขา วาระฉุกเฉินทำไม่ได้เพราะไม่มีเวลา</li>
   <li><b>🔍 ความโปร่งใสโครงการที่เกี่ยวกับสถาบัน:</b> เปิดได้หลังปฏิรูปเรื่องงบประมาณที่เกี่ยวกับสถาบันและอีกอย่างน้อย 1 เรื่องสำเร็จ มี 3 กลไก คือให้ สตง. ตรวจส่วนที่ใช้งบแผ่นดิน รายงานผลประจำปีต่อสาธารณะ และประเมินความคุ้มค่าร่วมกับกระทรวง</li>
   <li><b>📌 ตัวเลขบนแท็บ:</b> คือจำนวนเรื่องที่เลขาฯ แนะนำในแท็บนั้น เปิดแท็บแล้วรายการจะอยู่กล่องแรกสุด แตะเพื่อเลื่อนไปที่หัวข้อ ทำเสร็จแล้วจะหายเอง คำที่มีเส้นประใต้ แตะเพื่อดูความหมาย</li>
   <li><b>🕶️ แฟ้มลับเรื่องส่วนตัว:</b> บางปีเลขาฯ ส่วนตัวจะแทงแฟ้มลับมาคั่นระหว่างวาระ เป็นเรื่องชีวิตส่วนตัวที่ต่างกันตามเพศของนายกฯ เช่น แต่งงานไหม ลูกชายจับได้ใบแดง สามีทำธุรกิจกับรัฐ หรือเดินนำขบวนไพรด์ ไม่ต้องผ่าน ครม. แต่ทุกทางเลือกมีผลต่อภาพลักษณ์และความนิยมของแต่ละกลุ่ม ทั้งคนรุ่นใหม่ เกษตรกร แรงงาน นักธุรกิจ และฐานเสียงอนุรักษ์นิยม ทางเลือกที่สังคมเห็นจะมีผลต่อภาพลักษณ์ทันที ส่วนตัวเลือกที่ทำแบบลับ 🤫 (สาธารณะไม่รู้) ไม่มีผลต่อภาพลักษณ์จนกว่าข่าวจะหลุด โอกาสหลุดต่อปีคือค่าตั้งต้นของเรื่องนั้น (20–60%) คูณกับความแข็งแรงของสื่อเสรีและความโกรธของฝ่ายค้าน ยิ่งเรื่องเก่ายิ่งหลุดยาก ครบ 6 ปีถือว่าหมดอายุ กลยุทธ์สื่อสารในแท็บนโยบายเปลี่ยนโอกาสหลุดและความเสียหายได้ (ไอโอกดข่าวได้แต่ถ้าหลุดจะเสียหายหนักกว่า ส่วนแถลงตรงไปตรงมาเจ็บน้อยที่สุด) ปีที่ข่าวหลุด เลือกแถลงขอโทษ ปั่นกระแสกลบ หรือฟ้องสื่อได้ บางเรื่องถ้าหลุดจะถูกนับเป็นเรื่องจริยธรรม</li>
   <li><b>🚄 โครงข่ายคมนาคม:</b> วางแผนรถไฟความเร็วสูงได้ในแท็บลงทุน ทำได้ 3 ขั้น คือเลือกเส้นทาง เลือกเทคโนโลยี (จีน ญี่ปุ่น ยุโรป เกาหลี ราคาถูกลงถ้าตรงกับจุดยืนต่างประเทศ เช่น ฝักใฝ่ญี่ปุ่นและยุโรปจะได้ชินคันเซ็นถูกลง 20%) และเลือกความเร็วให้เหมาะกับระยะทาง ถ้าเหมาะจะได้ผลตอบแทนอัตโนมัติทุกปี ถ้าไม่เหมาะอาจขาดทุน มอเตอร์เวย์และรถไฟฟ้าหัวเมืองเลือกเมืองได้เอง เพิ่มฐานเสียงภาคนั้น และบางปีจะมีวาระให้เลือกว่าจะสร้างให้เมืองไหน</li>
   <li><b>🚨 วาระฉุกเฉินแห่งชาติ:</b> สุ่มเกิดอุบัติเหตุใหญ่และภัยพิบัติที่อิงเหตุการณ์จริง เช่น เครนถล่ม รถไฟชนรถบัส เครื่องบินไถลออกนอกรันเวย์ ทีมหมูป่าติดถ้ำ น้ำป่า ไฟไหม้ผับ เรือล่ม โกดังพลุระเบิด และน้ำท่วมใหญ่ ต้องตัดสินใจภายใน 30 วินาที ถ้าหมดเวลา ถือว่าสั่งการล่าช้าและเสียหายหนัก ถ้ารัฐมนตรีที่ดูแลเรื่องนั้นฝีมือดี การบัญชาการจะได้ผลขึ้น</li>
   <li><b>🤝 รูปแบบการลงทุนเจ้าภาพ:</b> หลังเลือกเมือง ให้เลือกว่ารัฐลงทุนเอง ร่วมทุนกับเอกชน (PPP) หรือให้เอกชนลงทุนทั้งหมด หรือจะหักเงินจากเอกชนเข้าคลังก็ได้ ได้เงินทันที แต่คุณภาพงานลดลง และมีโอกาสถูกแฉ คุณภาพงานคิดจากความพร้อมของเมือง ระบบราชการ ฝีมือรัฐมนตรี และรูปแบบการลงทุน ได้ 60 ขึ้นไปถือว่าดี ต่ำกว่า 45 ถือว่าแย่ ถ้าถูกแฉต้องคืนเงิน 1.5 เท่า</li>
   <li><b>📱 เลือกตั้งออนไลน์:</b> ออกกฎหมายและทดสอบระบบได้ในแท็บนโยบาย โอกาสสำเร็จขึ้นกับกระทรวงดิจิทัลและระบบราชการ ถ้าสำเร็จ คนรุ่นใหม่จะออกมาใช้สิทธิมากขึ้น การซื้อเสียงได้ผลน้อยลง และประหยัดงบทุกการเลือกตั้ง ถ้าล้มเหลว ความน่าเชื่อถือจะลดลง แต่ลองใหม่ได้ปีหน้า</li>
   <li><b>🕳️ วาระตามสภาพประเทศ:</b> ยิ่งคอร์รัปชันสูง ยิ่งมีวาระเรื่องทุจริตเข้ามาบ่อย เช่น ตึกถล่ม โกงสอบข้าราชการ เสาไฟราคาแพง ส่วยรถบรรทุก ฮั้วประมูล และนาฬิกาหรูของรัฐมนตรี ถ้าคอร์รัปชันเกิน 72 อาจมาปีละ 2 เรื่อง ส่วนค่าอื่นที่ต่ำ เช่น เศรษฐกิจ เสถียรภาพ นิติรัฐ ความเชื่อมั่นโลก ความนิยม และภาพลักษณ์ ก็ดึงวาระด้านนั้นเข้ามาเหมือนกันแต่น้อยกว่า วาระเหล่านี้จะบอกว่าเกิดจากค่าอะไร แก้ดีแล้วค่านั้นจะฟื้น</li>
   <li><b>🏟️ เมืองเจ้าภาพ:</b> เมื่อเสนอตัวจัดโอลิมปิก ฟุตบอลโลก เวิลด์เอ็กซ์โป หรือประชุมอาเซียน หรือสร้างสนามกีฬา แลนด์มาร์ก และตึกระฟ้า ท่านจะได้เลือกเมืองเอง ฐานเสียงภาคนั้นขึ้นทันที แต่เมืองต้องมีความพร้อมถึงเกณฑ์ภายในกำหนด ถ้าขาดไม่มาก งานจะถูกลดสเกล ถ้าขาดมาก งานอาจถูกยกเลิกหรือถูกฟ้อง เร่งพัฒนาเมืองได้ในแท็บลงทุน อีเวนต์ระดับโลกก็เลือกเมืองที่จะสนับสนุนให้จัดได้</li>
   <li><b>🏦 เงินกู้ฉุกเฉิน:</b> กู้ได้จาก IMF ธนาคารโลกและ ADB ธนาคารจีน JICA หรือพันธบัตรขายประชาชน ยิ่งกู้มาก เงื่อนไขยิ่งหนักและเวลายิ่งสั้น ทำครบก่อนกำหนดได้รางวัล ถ้าไม่ครบจะถูกลงโทษ</li>
   <li><b>👟 ลงพื้นที่:</b> ทุกครั้งที่ลงพื้นที่หรือจัด ครม.สัญจร ชาวบ้านจะยื่นวาระของภาคนั้นให้ตัดสินใจเพิ่มในปีนั้น เลขาฯ จะแนะนำว่าควรไปภาคไหนก่อน</li>
   <li><b>📜 สัญญาหาเสียงที่ทำได้จริง:</b> แต่ละข้อมีผลถาวรทุกปีหลังทำสำเร็จ เช่น ปราบคอร์รัปชันทำให้คอร์รัปชัน −3 ทุกปีจนแทบไม่เหลือ ส่วนสวนสนุกและแลนด์มาร์กดันเศรษฐกิจและภาพลักษณ์ทุกปี บางข้อทำได้จากแท็บอื่นโดยตรง เช่น เริ่มสร้างสวนสนุกในแท็บลงทุน ตั้งกระทรวงใหม่ เพิ่มงบกระทรวง หรือเลือกนโยบายซอฟต์พาวเวอร์ ข้อที่ทำสำเร็จแล้วจะไม่มีให้เลือกอีกในสมัยถัดไป ส่วนสัญญา "ไม่ขึ้นภาษี" จะผิดสัญญาทันทีถ้าท่านขึ้นภาษีตัวใดก็ตาม</li>
   <li><b>👔 เลือกรัฐมนตรี:</b> หลังได้เป็นรัฐบาลทุกครั้ง และทุกครั้งที่ปรับ ครม. จะมีหน้าเลือกรัฐมนตรีทั้ง 8 กระทรวงในหน้าเดียว แต่ละตำแหน่งเลือกได้ 4 แบบ คือคนเดิม คนใกล้ชิด (🎖️0 ฝีมือไม่แน่นอน เสี่ยงอื้อฉาว คนไม่ชอบ) โควตาการเมือง (🎖️2 รักษาพรรคร่วมและมุ้ง) และมืออาชีพ (🎖️4 เก่งตรงสาย คนชื่นชม) รัฐมนตรีเก่งทำให้กระทรวงพัฒนาเองเร็ว และช่วยจัดการวาระด้านของตัวเองให้โดยไม่ต้องถึงมือท่าน ถ้าท่านตัดงบกระทรวงที่ค่าด้านนั้นต่ำอยู่แล้ว รัฐมนตรีจะลุกขึ้นค้านในสภา ส่วนมืออาชีพอาจลาออก</li>
   <li><b>👔 ครม. และมุ้ง:</b> รัฐมนตรีแต่ละคนส่งผลต่อค่าของกระทรวงทุกปีตามฝีมือ 1–5 ดาว คนที่เสี่ยงอื้อฉาวดันคอร์รัปชันขึ้น มุ้งที่ได้เก้าอี้น้อยกว่าสัดส่วนจะไม่พอใจขึ้นทุกปี และจะมาทวงเก้าอี้ ถ้าความพอใจต่ำกว่า 35 ส.ส.ครึ่งมุ้งจะโหวตสวน ทำให้กฎหมายผ่านยากและเสี่ยงแพ้มติไม่ไว้วางใจ พรรคร่วมที่ได้โควตาไม่ครบจะโกรธขึ้นปีละ 7</li>
   <li><b>📉 การคลังระยะยาว:</b> ภาระสังคมสูงวัยเพิ่มขึ้นทุกปี และสัญญาประชานิยมบางข้อ เช่น บำนาญ ประกันราคา และรถไฟฟ้า 20 บาท มีค่าใช้จ่ายต่อเนื่อง แท็บงบจะบอกว่าถ้าไม่ปรับ คลังจะหมดในกี่ปี การขึ้นภาษีช่วยได้แต่เสียความนิยม การขยายฐานภาษีได้ผลช้าแต่ยั่งยืน</li>
   <li><b>🪖🏛️ กองทัพกับรัฐบาล:</b> มีค่ากองทัพใกล้ชิดรัฐบาล ซึ่งเพิ่มได้จากสวัสดิการทหาร ภารกิจภัยพิบัติร่วมกัน ระบบเลื่อนยศที่โปร่งใส และสภาความมั่นคงที่นายกฯ เป็นประธาน ยิ่งสูง โอกาสรัฐประหารยิ่งลด ถ้าถึง 60 และความใกล้ชิดกองทัพกับสถาบันไม่เกิน 55 จะปฏิรูปให้สถาบันทรงพระเกียรติอย่างเหมาะสมในระบอบประชาธิปไตยได้โดยไม่มีแรงต้านจากในค่าย ถ้ากองทัพยังไม่พร้อมก็เสนอได้ แต่เสี่ยงรัฐประหารสูงขึ้นมาก</li>
   <li><b>🧭 อุดมการณ์:</b> เลือกได้ 1 อย่างตอนเริ่มต้น ได้แก่ เสรีประชาธิปไตย อนุรักษ์นิยม ประชานิยม เทคโนแครต ความมั่นคงนิยม หรือสายกลาง ตัวเลือกในทุกวาระจะมีป้ายบอกว่าตรงหรือขัดอุดมการณ์ ถ้าตรง ความน่าเชื่อถือ +1 ถ้าขัด นับ 1 แต้มและความน่าเชื่อถือ −1 ส่วนการขัดแบบรุนแรง เช่น เสรีประชาธิปไตยแต่ใช้กำลัง นับ 2 แต้มและความน่าเชื่อถือ −3 ถ้าปีไหนสะสมครบ 5 แต้ม ฐานเสียงจะประกาศว่าท่านทรยศ ถ้าทำตรง 3 ครั้งและขัดไม่เกิน 1 แต้ม จะได้ความน่าเชื่อถือ +3 และทุน +4 ตอนหาเสียง สัญญาที่ตรงอุดมการณ์ได้คะแนน ×1.3 ส่วนสัญญาที่ขัดได้แค่ ×0.6 เพราะคนไม่เชื่อ สายกลางไม่มีข้อห้าม แต่ได้คะแนนหาเสียงน้อยกว่า</li>
   <li><b>👤 เพศของนายกฯ:</b> เลือกได้ทั้ง ชาย หญิง และ LGBTQ+ ซึ่งมีผลต่อค่าเริ่มต้น ท่าทีของพรรคและกลุ่มต่างๆ ความถี่ที่ถูกโจมตีเรื่องเพศ และผลของนโยบายบางเรื่อง เช่น ถ้านายกฯ เป็น LGBTQ+ แล้วปฏิเสธกฎหมายรับรองเพศ จะเสียความน่าเชื่อถือหนักกว่าคนอื่น</li>
   <li><b>🗂️ เลขาธิการนายกฯ:</b> แท็บที่ไม่มีเรื่องต้องจัดการจะถูกซ่อนไว้ เลขาฯ จะบอกในแท็บสรุปว่าปีนี้ควรเข้าไปดูแท็บไหน ถ้าอยากเห็นทุกแท็บ ให้กด ⋯ ทั้งหมด เมื่อค่าใดใกล้ทำให้รัฐล่ม หรือมีสัญญาณรัฐประหาร มติไม่ไว้วางใจ หรือหนี้ใกล้วิกฤต เลขาฯ จะแทงแฟ้มด่วนในแท็บสรุป พร้อมทางเลือก 3 ทาง คือทางที่แนะนำ ทางอื่น และทางลัดสีเทา ซึ่งถูกและได้ผลเร็ว แต่มีโอกาสรั่วออกมาในปีถัดไป ถ้ามีเรื่องวิกฤต เลขาฯ จะเตือนอีกครั้งก่อนเปิดแฟ้มวาระ ท่านจะทำตามหรือไม่ก็ได้ ระหว่างตัดสินใจวาระ ตัวเลือกที่อาจทำให้รัฐล่มจะมีป้าย ⚠️</li>
   <li><b>🧾 ภาษี:</b> ปรับ VAT ภาษีเงินได้ ภาษีนิติบุคคล ภาษีที่ดินและมรดก และภาษีบาปได้ ตั้งแต่ระดับประนีประนอมจนถึงหน้าเลือด เพื่อดึงเงินเข้ารัฐตอนคลังร่อยหรอ แต่ระดับหน้าเลือดมีผลต่อเนื่องทุกปี ใช้มาตรการลดหย่อนกระตุ้นการเกิด การแต่งงาน การมีบ้านและรถ การลงทุน และการท่องเที่ยว หรือดึงคนเข้าระบบภาษีเพื่อขยายฐานภาษีได้ การแก้อัตราภาษีต้องผ่านสภาและอาจถูกตีตก ส่วนมาตรการลดหย่อนออกเป็นพระราชกฤษฎีกาโดย ครม. ไม่ต้องผ่านสภา เปลี่ยนได้ทุกเมื่อ ครั้งละ 🎖️2</li>
   <li><b>➕ กระทรวงใหม่:</b> ตลอดไปตั้งกระทรวงใหม่ได้สูงสุด 3 กระทรวง เช่น ทรัพยากรน้ำ ปัญญาประดิษฐ์ หรือประชากรและสังคมสูงวัย</li>
   <li><b>💰 งบประมาณ 20 กระทรวง:</b> ตั้งงบแต่ละกระทรวงได้ทุกปี (ตัด / คงเดิม / เพิ่ม / ทุ่ม) งบส่งผลทันทีทุกปี และสะสมเป็นระดับการพัฒนาของด้านนั้นในระยะยาว</li>
   <li><b>🌐 จุดยืนระหว่างประเทศ:</b> เลือกฝักใฝ่จีน สหรัฐ ญี่ปุ่นและยุโรป หรือถ่วงดุลแบบอาเซียน ครั้งเดียวตอนตั้งรัฐบาล จุดยืนนี้เป็นทั้งจุดแข็งและจุดอ่อนด้านการค้าและการลงทุนตลอดสมัย และจะเปลี่ยนได้เมื่อเกิดเหตุการณ์โลกผันผวน</li>
   <li><b>🪖👑 ดุลอำนาจ:</b> ถ้ากองทัพใกล้ชิดสถาบันมากเกินไป อาจเกิดรัฐประหารโดยอ้างการปกป้องสถาบัน แม้แรงหนุนจากกองทัพจะสูงก็ตาม ทางป้องกันระยะยาวคือแก้รัฐธรรมนูญให้รัฐประหารเป็นกบฏทุกกรณี</li>
   <li><b>📑 สนธิสัญญาและมรดกโลก:</b> สุ่มให้ตัดสินใจลงนามอนุสัญญาระหว่างประเทศ ซึ่งมีทั้งประโยชน์และต้นทุน และสุ่มให้ผลักดันสถานที่ อาหาร หรือวัฒนธรรมของแต่ละภาคขึ้นเป็นมรดกโลก ซึ่งเป็นวิธีเอาใจภูมิภาคนั้น</li>
   <li><b>📜 ทำเนียบนายกรัฐมนตรี:</b> จบแต่ละสมัยจะมีรายงานผลงานเด่น ประเทศกำลังไปทางไหน จุดที่ติดหล่ม และเสียงจากประชาชนแต่ละกลุ่ม</li>
   <li><b>🎖️ ทุนการเมือง:</b> ทุกการตัดสินใจมีต้นทุน การปฏิรูปที่แตะผลประโยชน์ใหญ่ใช้ทุนสูง ส่วนทางลัดสีเทาแทบไม่ต้องใช้ทุน แต่มีราคาอื่น (💰 ดีลสีเทา คือดีลที่เงินเข้ากระเป๋านายกฯ ส่วนเรื่องที่เงินเข้าคลังแต่ผิดวัตถุประสงค์ เช่น โยกเงินกองทุน ติดป้าย ⚠️ ไม่โปร่งใส ถ้าหลุดจะเสียภาพลักษณ์และกลุ่มที่เกี่ยวข้องไม่พอใจ) ทุนจะฟื้นทุกปีตามความนิยมและเสถียรภาพ ถ้าฝืนใช้เกินตัว เสถียรภาพและความนิยมจะถูกหัก</li>
   <li><b>🌟 ภาพลักษณ์:</b> เพิ่มได้จากแลนด์มาร์ก งานใหญ่ พระราชพิธี และ ซอฟต์พาวเวอร์ ช่วยการท่องเที่ยว เศรษฐกิจ และโอกาสชนะภารกิจใหญ่ แต่จะจางลงทุกปีถ้าไม่ลงทุนต่อ</li>
   <li><b>🏗️ โครงการพัฒนาชาติ:</b> เช่น แลนด์มาร์ก อนุสาวรีย์ ตึกระฟ้า ศูนย์บันเทิงระดับโลก ดิสนีย์แลนด์และยูนิเวอร์แซล (เลือกทำเลและรูปแบบการลงทุนได้ เช่น แบบโตเกียว ฮ่องกง ปารีส หรือสิงคโปร์) สนามบิน มอเตอร์เวย์ รถไฟฟ้า ค่าแรง 600 บาท และพัฒนาคน เริ่มได้ 2 ทาง คือกดเริ่มก่อสร้างเองในแท็บลงทุน หรือรอสภาหยิบเข้าวาระแล้วอนุมัติ (สภาจะไม่หยิบโครงการที่ท่านสร้างไปแล้ว) ใช้เวลาสร้าง 2–4 ปี สร้างพร้อมกันได้สูงสุด 3 โครงการ มีจุดให้ตัดสินใจระหว่างสร้าง เมื่อเสร็จจะให้ผลถาวร และช่วยการประมูลงานใหญ่ เช่น สนามบินและรถไฟฟ้าช่วยการเป็นเจ้าภาพโอลิมปิกหรือฟุตบอลโลก</li>
   <li><b>🧭 โครงการระยะยาวที่ยังเป็นแค่แนวคิด:</b> บางปีจะมีวาระโครงการที่มีแต่ข่าว ยังไม่มีแผนแม่บท เช่น ถนนวงแหวนรอบที่ 3 กรุงเทพฯ ไม่มีปุ่มลงทุนเอง สั่งการผ่านวาระเท่านั้น ขั้นตอนคือ ศึกษา (2 ปี) → ทบทวนผลศึกษา → บรรจุในแผนแม่บท → รอปีที่คลัง ≥40 และเศรษฐกิจ ≥45 → อนุมัติก่อสร้าง (3 ปี) → เปิดใช้ ได้ผลถาวรและผลรายปี ดูสถานะได้ในแท็บลงทุน</li>
   <li><b>🏅 ภารกิจใหญ่:</b> เช่น เจ้าภาพโอลิมปิก ฟุตบอลโลก เวิลด์เอ็กซ์โป ที่นั่งใน UN หรือสมาชิก OECD ภารกิจที่สำเร็จจะช่วยภารกิจถัดไป เช่น ประธานอาเซียนช่วยการชิงที่นั่งคณะมนตรีความมั่นคง</li>
   <li>ทุกทางเลือกเปิดให้ท่าน ตั้งแต่ทางนิติรัฐ ไปจนถึงใช้กำลัง พึ่งกองทัพ สถาบัน ดีลสีเทา การพนัน หรือค้ามนุษย์ ผลบางอย่างจะย้อนกลับมาหาท่านในอีกหลายปี</li>
  </ul>
  <div class="legend">${KEYS.map(k=>`<div>${STATS[k].i} ${STATS[k].n}${k==='cor'?' <small>(ยิ่งต่ำยิ่งดี)</small>':''}</div>`).join('')}<div>🎖️ ทุนการเมือง</div></div>
  </details>
  <label class="u-fw6">ชื่อ-นามสกุล</label>
  <input class="inp" id="pmname" placeholder="ชื่อ นามสกุล (ภาษาไทย) เช่น นานนท์ ใจดี" maxlength="40" lang="th" autocomplete="off"><div class="namerr" id="namerr"></div>
  <label class="u-fw6">เพศ</label>
  <div class="gpick">${Object.entries(GENDERS).map(([k,D])=>`<button class="gopt ${k==='m'?'sel':''}" data-gd="${k}"><span class="gi">${D.i}</span><b>${D.n}</b></button>`).join('')}</div>
  <div class="gdesc" id="gdesc"></div>
  <label class="u-fw6">เลขาฯ ส่วนตัว</label>
  <div class="gpick">${Object.entries(SECG).map(([k,D])=>`<button class="gopt ${k==='f'?'sel':''}" data-sg="${k}"><span class="gi">${D.i}</span><b>${D.n}</b></button>`).join('')}</div>
  <input class="inp" id="secname" placeholder="ตั้งชื่อเล่นเลขาฯ เช่น หนิง" maxlength="15">
  <div class="gdesc" id="sdesc"></div>
  <label class="u-fw6">อุดมการณ์ของท่านและพรรค</label>
  <div class="gpick ipick">${Object.entries(IDEO).map(([k,D])=>`<button class="gopt ${k==='lib'?'sel':''}" data-id="${k}"><span class="gi">${D.i}</span><b>${D.n}</b></button>`).join('')}</div>
  <div class="gdesc" id="idesc"></div>
  <button class="u-w100 btn red" id="startBtn">🗳️ เริ่มหาเสียง →</button>
  <p class="disclaimer">เรื่องจำลองเพื่อความบันเทิงและการเรียนรู้ เหตุการณ์ถูกย่อและปรับให้เป็นทางเลือก ผลลัพธ์ในเรื่องไม่ใช่การตัดสินบุคคลจริง</p></div>`;
  let gsel='m'; const gd=()=>{ document.getElementById('gdesc').innerHTML=descGender(gsel); };
  $app.querySelectorAll('[data-gd]').forEach(b=>b.onclick=()=>{ gsel=b.dataset.gd; $app.querySelectorAll('[data-gd]').forEach(x=>x.classList.toggle('sel',x===b)); gd(); }); gd();
  let ssel='f'; const sdd=()=>{ const D=SECG[ssel], nm=document.getElementById('secname').value.trim()||D.def; document.getElementById('secname').placeholder=`ตั้งชื่อเล่นเลขาฯ เช่น ${D.def}`; document.getElementById('sdesc').innerHTML=descSec(ssel,nm); };
  $app.querySelectorAll('[data-sg]').forEach(b=>b.onclick=()=>{ ssel=b.dataset.sg; $app.querySelectorAll('[data-sg]').forEach(x=>x.classList.toggle('sel',x===b)); sdd(); }); document.getElementById('secname').oninput=sdd; sdd();
  let isel='lib'; const idd=()=>{ document.getElementById('idesc').innerHTML=descIdeo(isel); };
  $app.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{ isel=b.dataset.id; $app.querySelectorAll('[data-id]').forEach(x=>x.classList.toggle('sel',x===b)); idd(); }); idd();
  if(prev){ document.getElementById('pmname').value=prev.name; if(prev.sec){ const sb=$app.querySelector(`[data-sg=${prev.sec.g}]`); if(sb) sb.click(); document.getElementById('secname').value=prev.sec.name||''; sdd(); }
    const gb=$app.querySelector(`[data-gd=${prev.g}]`); if(gb) gb.click(); const ib=$app.querySelector(`[data-id=${prev.ideo}]`); if(ib) ib.click();
    const nt=document.createElement('p'); nt.className='sechint'; nt.style.textAlign='center'; nt.textContent='🔄 เริ่มต้นใหม่ ใช้ข้อมูลจากรอบก่อนไว้ให้แล้ว แก้ชื่อ เพศ อุดมการณ์ หรือเลขาฯ ได้ทุกอย่าง'; const sb2=document.getElementById('startBtn'); sb2.parentNode.insertBefore(nt,sb2); }
  document.getElementById('startBtn').onclick=()=>{ const nv=document.getElementById('pmname').value.trim(); if(!validName(nv)){ const er=document.getElementById('namerr'); er.textContent=nameErr(nv); document.getElementById('pmname').focus(); document.getElementById('pmname').scrollIntoView({block:'center',behavior:'smooth'}); return; } newGame(nv); G.sec={g:ssel,name:(document.getElementById('secname').value.trim().replace(/^พี่/,'')||SECG[ssel].def)}; applyGender(gsel); applyIdeo(isel); evIndex=0; renderYear(null); };
  accordionRules();
}
/* b234 · สลับหมวดนโยบาย: เลื่อนให้การ์ดนโยบายใบแรกของหมวดนั้นอยู่ใต้แถบที่ค้างบนจอพอดี */
let campJump=false;
function campToFirst(){ if(typeof document==='undefined') return; campJump=false; const go=()=>{ const f=document.querySelector('#app .cnormal > .opt'); if(!f) return; let top=0; document.querySelectorAll('#app .hud,#app .csrch,#app .ctabwrap').forEach(x=>{ const c=getComputedStyle(x); if(c.position!=='sticky'&&c.position!=='fixed') return; const r=parseFloat(c.top)||0; top=Math.max(top,r+x.offsetHeight); });
  window.scrollTo({top:Math.max(0,f.getBoundingClientRect().top+window.scrollY-top-12),behavior:'auto'}); last=window.scrollY; }; let last=null; go(); requestAnimationFrame(()=>requestAnimationFrame(go)); /* แถบบนสุดย่อหลังเลื่อน ความสูงแถบค้างเปลี่ยน: จัดอีกครั้งถ้าผู้เล่นยังไม่ได้เลื่อนเอง */ [140,360].forEach(t=>setTimeout(()=>{ if(last!==null&&Math.abs(window.scrollY-last)<120) go(); },t)); }
/* b241 · สัญญาครั้งก่อน: บรรทัดเดียวที่บอกผลและโทษ แตะดูรายข้อ หน้าหาเสียงทุกสมัยจึงเรียงเหมือนกัน */
function campPrev(chips,done,n,opp){ return `<details class="campprev"><summary>${opp?`📜 สัญญาตอนแพ้เลือกตั้ง ${n} ข้อ ไม่ถูกลงโทษ`:`📜 สัญญาสมัยที่แล้ว ทำแล้ว ${done}/${n}${done<n?' <b class="noq">ข้อที่ค้างจะถูกลงโทษ</b>':' <b class="okq">ครบทุกข้อ</b>'}`}</summary><div class="deltas">${chips}</div><p class="sechint">${opp?'ช่วงเป็นฝ่ายค้านไม่มีอำนาจรัฐ จึงยังไม่ได้ทำ เลือกนโยบายเดิมซ้ำได้':'ข้อที่ยังไม่ทำจะเสียคะแนนเมื่อประกาศนโยบายใหม่'}</p></details>`; }
function renderCampaign(ev){
  const oppC=!!G.oppElec, prevIds=G.promises.map(p=>p.id);
  const prev = G.promises.map(p=>`<span class="d ${p.done?'good':oppC?'':'bad'}">${PRD[p.id].icon} ${PRD[p.id].n}: ${p.done?'ทำแล้ว':oppC?PROMST.opp:'ยังไม่ทำ'}</span>`).join('');
  const t=G.trust;
  const doneL=PROMISES.filter(P=>(G.everDone||[]).includes(P.id));
  const avail=promOrder(PROMISES.filter(P=>!(G.everDone||[]).includes(P.id)));
  const recd=P=>ideoPromiseMult(P.id)>1||genderMult(P.id)>1;
  const baseR=Object.keys((IDEO[G.ideo]||{}).reg||{}), regSc=P=>baseR.length?baseR.reduce((a,r)=>a+(P.camp[r]||0),0):Object.values(P.camp).reduce((a,v)=>a+v,0);
  const recCore=avail.filter(recd), pad=recCore.length<5?avail.filter(P=>!recd(P)&&(G.ideo==='prag'||ideoPromiseMult(P.id)>=1)).sort((a,b)=>regSc(b)-regSc(a)).slice(0,5-recCore.length):[];
  const padIds=new Set(pad.map(P=>P.id)), inRec=P=>recd(P)||padIds.has(P.id), recL=[...recCore,...pad];
  if(!campTab) campTab='rec';
  const inTab=P=>campTab==='rec'?inRec(P):(PCAT[P.id]||'eco')===campTab;
  const card = P=>{ const on=campSel.includes(P.id);
    const im=ideoPromiseMult(P.id)*genderMult(P.id), reg = Object.entries(P.camp).map(([r,v])=>`${RG[r].icon}+${rpD(Math.round(v*t/60*im))}`).join(' ');
    const itag = G.ideo&&G.ideo!=='prag' ? (im>1?`<span class="tag ideo ok">${IDEO[G.ideo].i} ตรงอุดมการณ์ คะแนน ×1.3</span>`:im<1?`<span class="tag ideo bad">${IDEO[G.ideo].i} ขัดอุดมการณ์ คะแนน ×0.6 ความน่าเชื่อถือ −3</span>`:'') : '';
    const gtag = genderMult(P.id)>1 ? `<span class="tag ideo ok">${GENDERS[G.gender].i} เข้ากับภาพนายกฯ คะแนน ×1.15</span>` : '';
    const where = campTab==='rec' ? `<span class="ptab">📂 ข้อเดียวกับในแท็บ ${PCATN[PCAT[P.id]||'eco']} เลือกที่ไหนก็นับครั้งเดียว</span>` : inRec(P) ? `<span class="ptab">⭐ ข้อนี้อยู่ในแท็บแนะนำด้วย เลือกที่ไหนก็นับครั้งเดียว</span>` : '';
    const ptag = (padIds.has(P.id) ? `<span class="tag ideo">🎯 ตรงภูมิภาคฐานเสียงหลัก (ไม่ได้คะแนนเพิ่ม)</span>` : '') + (oppC&&prevIds.includes(P.id) ? `<span class="tag ideo">🔁 เคยหาเสียงข้อนี้ไว้ ยังไม่ได้ทำ เลือกซ้ำได้</span>` : '');
    return `<button class="opt ${on?'sel':''}" data-p="${P.id}"><b>${P.icon} ${P.n}</b>${itag}${gtag}${ptag}${where}${promNeed(P)}<span class="mini">หาเสียง: ${reg}</span><small>${P.nobtn?'':`ถ้าทำจริง: 🎖️${P.cost.pc}${P.cost.cash?' · 💸'+P.cost.cash:''}`}${P.how?`${P.nobtn?'':' · '}ทำได้โดย: ${P.how}`:''}</small>${P.leg?`<span class="mini legline">ถ้าทำได้ ผลถาวรทุกปี: ${legTxt(P.leg)}</span>`:''}</button>`; };
  const tabsC=Object.entries(PCATN).map(([k,v])=>{ const L=k==='rec'?recL:avail.filter(P=>(PCAT[P.id]||'eco')===k), D=k==='rec'?[]:doneL.filter(P=>(PCAT[P.id]||'eco')===k); const nSel=L.filter(P=>campSel.includes(P.id)).length; return `<button class="ctab ${campTab===k?'on':''}" data-ct="${k}">${v} <small>${L.length}</small>${nSel?`<i>✓${nSel}</i>`:''}</button>`; }).join('');
  const doneCards = campTab==='rec'?'':doneL.filter(P=>(PCAT[P.id]||'eco')===campTab).map(P=>`<div class="opt donep"><b>✅ ${P.icon} ${P.n}</b><small>ทำสำเร็จแล้วในสมัยก่อน ได้ผลถาวรทุกปีอยู่ จึงไม่ต้องสัญญาซ้ำ</small></div>`).join('');
  const selTxt=campSel.length?`<div class="campsel">เลือกแล้ว: ${campSel.map(id=>`<span>${PRD[id].icon} ${PRD[id].n}</span>`).join('')}</div>`:'';
  const qTxt=P=>[P.n,P.how||'',PCATN[PCAT[P.id]||'eco']||'',(typeof PNEED!=='undefined'&&PNEED[P.id])||'',Object.keys(P.camp||{}).map(r=>RG[r]?RG[r].n:'').join(' ')].join(' ').toLowerCase().replace(/\s+/g,'');
  const srch=`<div class="csrch"><input id="campq" type="text" enterkeyhint="search" placeholder="🔍 ค้นหานโยบาย เช่น ค่าแรง รถไฟ ภาษี เกษตร อีสาน" value="${esc(campQ||'')}" autocomplete="off"><button class="lvb" id="campqx" ${campQ?'':'hidden'}>✕</button></div><div class="csres" id="csres" hidden><div class="ctnow" id="csinfo"></div>${avail.map(P=>`<div class="csitem" data-q="${esc(qTxt(P))}">${card(P)}</div>`).join('')}${doneL.map(P=>`<div class="csitem" data-q="${esc(qTxt(P))}"><div class="opt donep"><b>✅ ${P.icon} ${P.n}</b><small>ทำสำเร็จแล้วในสมัยก่อน ได้ผลถาวรทุกปีอยู่ จึงไม่ต้องสัญญาซ้ำ</small></div></div>`).join('')}<p class="sechint" id="csnone" hidden>ไม่พบนโยบายที่ตรงกับคำค้น ลองคำสั้นลง หรือกด ✍️ คิดนโยบายของฉันเอง</p></div>`;
  const cards = srch+`<div class="cnormal"><div class="ctabwrap"><div class="ctlabel">🔎 ดูนโยบายตามหมวด</div><div class="ctabs">${tabsC}</div></div>${selTxt}${(()=>{ const mine=PROMISES.find(P=>P.custom&&P.id==='my_'+G.year); return `<button class="custbtn" data-cust="1"><b>✍️ ${mine?`นโยบายของฉัน: ${esc(mine.n)}`:'คิดนโยบายของฉันเอง'}</b><small>${mine?(campSel.includes(mine.id)?'✅ เลือกไว้แล้ว · แตะเพื่อแก้':'แตะเพื่อแก้หรือเลือกใช้'):'เลือกหมวด พิมพ์สิ่งที่อยากทำ เลือกขนาดและภูมิภาค ทีมยุทธศาสตร์จะประเมินคะแนนเสียงและผลให้ (1 เรื่องต่อการเลือกตั้ง นับรวมใน '+MAXP+' ข้อ)'}</small></button>`; })()}<div class="ctnow">${PCATN[campTab]} · แตะการ์ดนโยบายเพื่อเลือก (เลือกได้ ${MAXP} ข้อ รวมทุกหมวด)</div>${campTab==='rec'?`<p class="sechint">⭐ ข้อที่เข้ากับอุดมการณ์${G.ideo?' '+IDEO[G.ideo].i+' '+IDEO[G.ideo].n:''} หรือภาพนายกฯ ${GENDERS[G.gender]?GENDERS[G.gender].i+' '+GENDERS[G.gender].n:''} จะได้คะแนนมากกว่า ${pad.length?`ข้อที่มี 🎯 คือข้อที่ตรงภูมิภาคฐานเสียงหลักของท่าน`:''} ทุกข้อในแท็บนี้มีอยู่ในแท็บหมวดของมันด้วย เป็นข้อเดียวกัน</p>`:''}${avail.filter(inTab).map(card).join('')}${doneCards}${(()=>{ const ks=Object.keys(PCATN), nx=ks[(ks.indexOf(campTab)+1)%ks.length]; return `<button class="lvb nextcat" data-ct="${nx}">ดูหมวดถัดไป: ${PCATN[nx]} →</button>`; })()}</div>`;
  $app.innerHTML = hud() + `<div class="sheet fade msheet elecsheet">${elStep(2)}<h2 class="ev-title">📣 ประกาศนโยบายหาเสียง</h2>
   <p class="ev-desc">เลือกนโยบายหาเสียงให้ครบ ${MAXP} ข้อ แต่ละข้อเพิ่มคะแนนในภูมิภาคเป้าหมาย ถ้าชนะแล้วไม่ทำตามสัญญา ฝ่ายค้านจะโจมตี และท่านจะเสียคะแนนกับความน่าเชื่อถือในการเลือกตั้งครั้งหน้า</p>
   <div class="pcrow light"><span>🤝 ความน่าเชื่อถือของท่าน <b>${t}</b></span><div class="bar"><i style="width:${t}%;background:${t<40?'#c0392b':'#6fae6a'}"></i></div></div>
   ${prev?oppC?campPrev(prev,0,G.promises.length,1):campPrev(prev,G.promises.filter(p=>p.done).length,G.promises.length):''}
   <h3>เลือกนโยบาย (${campSel.length}/${MAXP})</h3><div class="opts">${cards}</div>
   <div class="row"><button class="u-f1 btn red" id="go">ประกาศนโยบายหาเสียง${campSel.length?'':' (ไม่ให้สัญญาใด)'}</button></div></div>`;
  if(!campJump) window.scrollTo({top:0,behavior:'smooth'});
  $app.querySelectorAll('[data-cust]').forEach(b=>b.onclick=()=>custModal(id=>{ if(!campSel.includes(id)){ if(campSel.length>=MAXP) toast(`⚠️ เลือกครบ ${MAXP} ข้อแล้ว สร้างนโยบายของฉันไว้แล้ว เอาข้ออื่นออกก่อนถึงจะใส่ได้`); else campSel.push(id); } campTab=PCAT[id]; const y=window.scrollY; renderCampaign(ev); window.scrollTo(0,y); }));
  $app.querySelectorAll('[data-ct]').forEach(b=>b.onclick=()=>{ campTab=b.dataset.ct; campJump=true; renderCampaign(ev); campToFirst(); });
  $app.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{ const id=b.dataset.p; if(campSel.includes(id)) campSel=campSel.filter(x=>x!==id); else if(campSel.length<MAXP) campSel.push(id); else { toast(`⚠️ เลือกได้สูงสุด ${MAXP} ข้อ ถ้าอยากเปลี่ยน แตะข้อที่เลือกไว้แล้ว (มีเครื่องหมายถูกที่มุมการ์ด) เพื่อเอาออกก่อน`); return; } const y=window.scrollY; renderCampaign(ev); window.scrollTo(0,y); });
  campSearchBind();
  { const cs=$app.querySelector('.csrch'); const setH=()=>document.documentElement.style.setProperty('--csh',(cs?cs.offsetHeight:0)+'px'); setH(); if(cs&&typeof ResizeObserver!=='undefined') new ResizeObserver(setH).observe(cs); } /* b214 · B03-T4: แถบหมวดนโยบายติดใต้ช่องค้นหา */
  document.getElementById('go').onclick=()=>{ const res=campaignConfirm(ev, campSel); campSel=[]; campTab=null; campQ=''; renderCampaignResult(res); };
}
function renderCampaignResult(res){
  const rv=res.rev;
  $app.innerHTML = hud(res.before) + `<div class="sheet fade">
   <div class="news"><small>ข่าวการเมือง · เวทีหาเสียง</small><h2>${res.sel.length?'ประกาศ '+res.sel.length+' นโยบายหาเสียง':'หาเสียงโดยไม่ให้สัญญาใด'}</h2></div>
   ${res.sel.length?`<div class="deltas">${res.sel.map(id=>`<span class="d">${PRD[id].icon} ${PRD[id].n}</span>`).join('')}</div>`:''}
   ${rv.kept.length||rv.broken.length?`<p>ผลการทวงสัญญาสมัยที่แล้ว: ทำแล้ว ${rv.kept.length} ข้อ · ผิดสัญญา ${rv.broken.length} ข้อ${rv.broken.length?' ประชาชนในภูมิภาคเป้าหมายลงโทษท่าน':''}</p>`:''}
   ${deltaChips(res.before,res.after)!=='<span class="d">ไม่มีผลกระทบชัดเจน</span>'?`<div class="deltas">${deltaChips(res.before,res.after)}</div>`:''}
   ${regChips(res.rBefore,res.rAfter)}
   <button class="u-w100 u-mt10 btn cta" id="nx">ไปวันเลือกตั้ง →</button></div>`;
  window.scrollTo({top:0,behavior:'smooth'});
  document.getElementById('nx').onclick=()=>{ evIndex++; renderEvent(); };
}
function promisePanel(d){
  if(!G.promises.length) return '<p class="sechint">ยังไม่มีสัญญาหาเสียงในสมัยนี้</p>';
  return `<div class="ptable">`+G.promises.map(p=>{ const P=PRD[p.id];
    return `<div class="prow ${p.done?'coal':''}" data-prid="${p.id}"><div class="ptop"><b>${P.icon} ${P.n}</b><small>${p.done?'✅ ทำแล้ว':`ให้สัญญาปีที่ ${p.made}${G.year-p.made>=2?' · <span class="noq">ฝ่ายค้านเริ่มทวงถาม</span>':''}`}</small></div>
     ${P.leg?`<div class="plike legline">${p.done?'ส่งผลทุกปี':'ถ้าทำได้ ส่งผลทุกปี'}: ${legTxt(P.leg)}</div>`:''}
     ${!p.done&&P.how?`<div class="plike">📍 ${P.how}${P.tab?` <button class="lvb golink" data-go="${P.tab}"${promEl(p.id)?` data-el="${promEl(p.id)}"`:''}>ไปที่แท็บ${TABN[P.tab]||''} →</button>`:''}</div>`:''}
     ${p.done||P.nobtn?'':`<div class="plike">${/ครม\. อนุมัติ/.test(P.how||'')?`เสนอได้ทันทีโดยไม่เสียทุน เลขาฯ บรรจุเป็นวาระ ครม. ในแฟ้มปีนี้ · ทุนใช้ตอนลงมติ ครม.: 🎖️${Math.round(P.cost.pc*seatMult())}${P.cost.cash?' · 💸'+P.cost.cash:''}`:`ยื่นร่างได้ทันทีโดยไม่เสียทุน เลขาฯ บรรจุเป็นวาระสภาในแฟ้มปีนี้ · ทุนใช้ตอนลงมติในสภา: 🎖️${Math.round(P.cost.pc*seatMult())}${P.cost.cash?' · 💸'+P.cost.cash:''} · ${/ครม\. อนุมัติ/.test(P.how||'')?'✅ เป็นอำนาจ ครม. ไม่ต้องผ่านสภา':`🏛️ โอกาสผ่านครบทุกขั้น ~${Math.round(promVoteP(p.id,false).p*(1-(G.sen&&G.sen.type!=='none'?senVetoP({refm:1,t:P.n}):0))*100)}%`}`}</div>${G.promTry&&G.promTry[p.id]===G.year?'<div class="mst">ถูกตีตกปีนี้ ลองใหม่ปีหน้า</div>':(G.promBill||{})[p.id]===G.year?`<div class="mst">📥 แทรกเป็นวาระในแฟ้มปีนี้แล้ว รอพิจารณา${/ครม\. อนุมัติ/.test(P.how||'')?'ใน ครม.':'ในสภา'}</div>`:`<button class="btn mbtn u-w100 u-mt8" data-f="${p.id}">📥 ${/ครม\. อนุมัติ/.test(P.how||'')?'เสนอ ครม. อนุมัติ (แทรกเป็นวาระปีนี้)':'เสนอร่างเข้าสภา (แทรกเป็นวาระปีนี้)'}</button>`}`}</div>`; }).join('')+`</div>`;
}

function renderEvent(){
  legLockOrder();
  const ev = G.turnEvents[evIndex];
  if(!ev){ delete G._agOn; endYear(); return; }
  G._agOn=G.year; /* b206: เปิดแฟ้มวาระแล้ว ห้ามออกไปหน้าปีงบประมาณจนกว่าจะพิจารณาครบ (ดู agLocked) */
  if(ev.campaign) return renderCampaign(ev);
  /* b207: วาระแรกของเกมต้องไม่ใช่วาระฉุกเฉินแห่งชาติ · ถ้าเจอ สลับเอาวาระปกติตัวถัดไปขึ้นมาก่อน */
  if(!G.agFirst&&G.year<=2){ const isU=e=>!!e&&(!!e.urgent||/ฉุกเฉิน/.test(e.cat||'')); if(isU(ev)){ const j=G.turnEvents.findIndex((e,i)=>i>evIndex&&!e.campaign&&!isU(e)); if(j>0){ const t=G.turnEvents.splice(j,1)[0]; G.turnEvents.splice(evIndex,0,t); return renderEvent(); } } G.agFirst=1; }
  if((G.trips||[]).some(x=>x.y===G.year) && ev.c && ev.c.some(c=>c.trip&&!c.trip.rev) && !ev._tripDone) ev.c=ev.c.filter(c=>!c.trip||c.trip.rev);
  const order = `<div class="dots">${G.turnEvents.map((e,i)=>`<i class="${i<evIndex?'done':i===evIndex?'now':''}"></i>`).join('')}<span>วาระ ${evIndex+1}/${G.turnEvents.length}</span></div>`;
  const stamp = ev.coup?'ด่วนที่สุด':ev.cat==='ราชสำนัก'?'ราชสำนัก':ev.system&&ev.cat!=='การเลือกตั้ง'?'การเมือง':ev.mission?'ภารกิจชาติ':ev.project?'โครงการชาติ':(ev.cat==='การเลือกตั้ง'?'ตามวาระ':(SHOCK.includes(ev)?'เหตุฉุกเฉิน':'ลับมาก'));
  $app.innerHTML = hud() + `<div class="sheet fade ${ev.mission||ev.project?'msheet':''}"><div class="memo-head"><div><small>บันทึกข้อความ · สำนักนายกรัฐมนตรี</small>${order}</div><div class="stamp">${stamp}</div></div>
   <span class="cat">${esc(ev.cat)}</span><span class="yr">${yrLbl(ev)}</span>
   <h2 class="ev-title">${esc(ev.title)}</h2>${tipOnce('event')}<p class="ev-desc">${ev.html?ev.d.split('<br>').map(esc).join('<br>'):esc(ev.d)}</p>${advWhisper(ev)}
   <div class="choices">${ev.c.map((c,i)=>`<button class="ch" data-i="${i}"><span class="tag ${c.k}">${TAGS[c.k]}</span>${c.p!==undefined?' <span class="tag">🎲 มีความเสี่ยง</span>':''}${choiceDanger(c)}${ideoTag(c)}<br>${esc(c.t)}${costLine(c,ev)}${c.trip?`<div class="cost tripline">${c.trip.rev?'✈️ ไม่นับเป็นการเยือน':'✈️ นับเป็นการเยือนต่างประเทศปีนี้'} · 💸 ค่าเดินทาง ${tripCost(TRIPC.find(x=>x.id===c.trip.c)).cash} · โอกาสเจรจา${tripOddsTxt(tripChance(TRIPC.find(x=>x.id===c.trip.c),false))} (ขึ้นกับภาพลักษณ์และความเชื่อมั่นโลก)</div>`:''}</button>`).join('')}</div></div>`;
  window.scrollTo({top:0,behavior:'smooth'});
  if(window._emT){ clearInterval(window._emT); window._emT=null; }
  if(ev.urgent && ev.late){ let left=ev.urgent; const tb=document.createElement('div'); tb.className='emtimer'; tb.innerHTML=`<b>⏱️ ต้องตัดสินใจภายใน <span>${left}</span> วินาที</b><div class="bar"><i class="u-w100"></i></div><small>ถ้าหมดเวลา ถือว่านายกฯ สั่งการล่าช้า ความเสียหายจะลุกลาม</small>`; const ttl=$app.querySelector('.ev-title'); if(ttl) ttl.parentNode.insertBefore(tb,ttl);
    window._emT=setInterval(()=>{ left--; const sp=tb.querySelector('span'); if(sp) sp.textContent=left; const ib=tb.querySelector('i'); if(ib) ib.style.width=(left/ev.urgent*100)+'%'; if(left<=0){ clearInterval(window._emT); window._emT=null; const res=choose(ev, ev.late); res.k=ev.late.k; res.late=true; renderResult(ev,res); } },1000); }
  let selI=null; const bar=document.createElement('div'); bar.className='confirmbar'; let hear=false; const canHear=hearOk(ev);
  bar.innerHTML=`<div class="cbtxt">แตะตัวเลือกเพื่อดูก่อน แล้วกดยืนยัน</div>${canHear?`<button class="hearb" id="hearb">⬜ 🗣️ ทำประชาพิจารณ์ก่อน<span class="tag pccap hpc">🎖️ 2</span><small>${hearHint(null)}</small></button>`:''}<button class="btn red" id="cfm" disabled>✅ ยืนยันการตัดสินใจ</button>`; $app.querySelector('.sheet').appendChild(bar);
  const hb=bar.querySelector('#hearb'); if(hb) hb.onclick=()=>{ if(!hear && G.pc<2){ toast('🔒 '+whyPC(2)); return; } hear=!hear; hb.classList.toggle('on',hear); hb.firstChild.nodeValue=(hear?'☑️':'⬜')+' 🗣️ ทำประชาพิจารณ์ก่อน'; };
  const hearUpd=C=>{ if(hb) hb.querySelector('small').innerHTML=hearHint(C); };
  const cfm=bar.querySelector('#cfm');
  $app.querySelectorAll('.ch').forEach(b=>b.onclick=()=>{ selI=+b.dataset.i; $app.querySelectorAll('.ch').forEach(x=>x.classList.toggle('picked',x===b)); const C=ev.c[selI], kd=(ev.cat||'').includes('รัฐธรรมนูญ')||C.charter?'charter':undefined, pch=C.legis&&!ev.system?passChance(kd):1;
    bar.querySelector('.cbtxt').innerHTML=`เลือก: <b>${esc(C.t)}</b>${pch<.75?`<div class="passwarn">⚠️ เสียงในสภาอาจไม่พอ ถ้าไม่ผ่านจะเสียทุนการเมืองและเสถียรภาพ<ul>${passWhy(kd).map(x=>`<li>${x}</li>`).join('')}</ul></div>`:''}`; cfm.disabled=false; bar.classList.add('ready'); hearUpd(C); });
  cfm.onclick=()=>{ if(selI===null) return; if(window._emT){ clearInterval(window._emT); window._emT=null; } const g0={...G.grp}; if(hear) G.pc-=2; const res=choose(ev, ev.c[selI]); res.k=ev.c[selI].k; res.major=canHear; if(hear){ applyHearing(res,g0); res.pcBefore+=2; } renderResult(ev,res); };
}

function deltaChips(a,b,pa,pb){
  let out = KEYS.filter(k=>b[k]!==a[k]).map(k=>{const d=b[k]-a[k];const good=k==='cor'?d<0:d>0;
    return `<span class="d ${good?'good':'bad'}">${STATS[k].i} ${STATS[k].n} ${d>0?'+':''}${d}</span>`}).join('');
  if(pa!==undefined && pb!==pa){const d=pb-pa; out+=`<span class="d ${d>0?'good':'bad'}">🎖️ ทุนการเมือง ${d>0?'+':''}${d}</span>`;}
  return out || '<span class="d">ไม่มีผลกระทบชัดเจน</span>';
}
/* หลังหน้าผลของวาระ: ไปวาระถัดไป (ใช้ทั้งปุ่ม ดำเนินการต่อ และตอนกลับมาเล่นต่อ) */
function resNext(){
    if(G.over) return renderEnd();
    if(G.cabPending){ G.cabPending=false; return cabForm(()=>{ evIndex++; renderEvent(); toast(G.flash||'✅ ตั้ง ครม. แล้ว'); G.flash=null; Motion.play('gov',2,{ic:'👔',t:'ตั้ง ครม. ครบแล้ว',sub:'รัฐบาลพร้อมทำงาน',key:'cab_'+G.year}); }, 'หลังได้เป็นรัฐบาล: จัดคณะรัฐมนตรีชุดใหม่'); }
    evIndex++; maybePersonal(renderEvent);
}
function renderResult(ev,res){
  const m = res.mres;
  const mblock = m ? `<div class="mresult ${m.win?'win':'lose'}"><div class="big">${m.win?m.icon+' 🎉':m.icon+' ✖'}</div><small>ผลภารกิจใหญ่</small><h2>${esc(m.h)}</h2><p>${esc(m.r)}</p><div class="u-jc deltas">${deltaChips(m.before,m.after)}</div></div>` : '';
  $app.innerHTML = hud(res.before, res.pcBefore) + `<div class="sheet fade">
   ${tipOnce('result')}
   <div class="paper"><div class="mast"><span>ฉบับที่ ${G.log.length}</span><b>ทำเนียบรายวัน</b><span>${res.risky?(res.ok?'🎲 เดิมพันสำเร็จ':'🎲 เดิมพันล้มเหลว'):'ข่าวหน้าหนึ่ง'}</span></div>
   ${res.chT?`<div class="youchose">🖊️ ท่านตัดสินใจ: <b>${esc(res.chT)}</b></div>`:''}<div class="kicker">${esc(ev.cat||'')}</div><h2 class="hl">${esc(res.h)}</h2><p class="deck">${esc(res.r)}</p>${newsVoices(res)}</div><div class="dlabel">ผลต่อประเทศ</div><div class="deltas">${deltaChips(res.before, m?m.before:res.after, res.pcBefore, G.pc)}</div>
   ${(grpChips(res.gBefore,res.gAfter)+regChips(res.rBefore,res.rAfter))?`<div class="dlabel">ความพอใจของกลุ่มและฐานเสียง</div>${grpChips(res.gBefore,res.gAfter)}${regChips(res.rBefore,res.rAfter)}`:''}
   ${res.relB&&NEIGH.some(n=>Math.round(res.relA[n.id])!==Math.round(res.relB[n.id]))?`<div class="dlabel">ผลต่อเพื่อนบ้าน</div><div class="deltas gdeltas">${NEIGH.filter(n=>Math.round(res.relA[n.id])!==Math.round(res.relB[n.id])).map(n=>{const d=Math.round(res.relA[n.id]-res.relB[n.id]);return `<span class="d ${d>0?'good':'bad'}">${n.i} ความสัมพันธ์กับ${n.n} ${d>0?'+':''}${d}</span>`}).join('')}</div>`:''}
   ${res.legWhy?`<div class="legwhy"><b>🏛️ ทำไมร่างนี้แพ้</b><p>${esc(res.legWhy.t)}</p><ul>${res.legWhy.L.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}${(res.promPaid||[]).map(x=>`<div class="al warn">${esc(x)}</div>`).join('')}
   ${res.over?`<p class="note warnnote">ท่านฝืนผลักดันโดยไม่มีทุนการเมืองพอ (ขาด ${res.over}) พรรคร่วมและข้าราชการต่อต้าน เสถียรภาพและความนิยมลดลง</p>`:''}
   ${res.provIdx!==undefined?`<div class="namebox"><div class="dlabel">🏷️ ตั้งชื่อจังหวัดที่ ${77+res.provIdx+1}</div><p class="u-m206 sechint">ชาวบ้านเสนอชื่อ "${esc(G.provs[res.provIdx].n)}" ตามชื่ออำเภอเดิม ท่านจะใช้ชื่อนี้ เลือกชื่อมงคล หรือพิมพ์เองก็ได้</p><input class="inp" id="provName" maxlength="20" value="${esc(G.provs[res.provIdx].n)}"><div class="row" style="gap:6px;margin-top:6px"><button class="lvb" data-pn="${esc(G.provs[res.provIdx].n)}">ใช้ชื่อเดิม</button><button class="lvb" data-pn="ศรี${esc(G.provs[res.provIdx].n)}">ศรี${esc(G.provs[res.provIdx].n)}</button><button class="lvb" data-pn="${esc(G.provs[res.provIdx].n)}นคร">${esc(G.provs[res.provIdx].n)}นคร</button></div></div>`:''}
   ${res.el?electionTable(res.el):''}
   ${mblock}
   <button class="u-w100 btn cta" id="nx">${G.over?'ดูชะตากรรมประเทศ →':'ดำเนินการต่อ →'}</button></div>`;
  window.scrollTo({top:0,behavior:'smooth'});
  $app.querySelectorAll('[data-pn]').forEach(b=>b.onclick=()=>{ document.getElementById('provName').value=b.dataset.pn; });
  document.getElementById('nx').onclick=()=>{
    if(res.provIdx!==undefined){ const P=G.provs[res.provIdx], nm=cleanName(document.getElementById('provName').value)||P.n; P.name=nm;
      if(nm!==P.n){ const A=G.ach[P.achI]; if(A) A.t=`ตั้งจังหวัดที่ ${78+res.provIdx}: จังหวัด${nm} (เดิมคืออำเภอ${P.n}) แยกจาก${P.from}`; } }
    resNext(); };
}
function partyPanel(){
  const sh=polls();
  return `<div class="ptable">`+['gov',...OPP].map(id=>{
    const P=PT[id], inC=G.coalition.includes(id), h=id==='gov'?null:G.pty[id].h;
    const role = id==='gov'?'แกนนำรัฐบาล':inC?'พรรคร่วมรัฐบาล':'ฝ่ายค้าน';
    return `<div class="prow ${inC?'coal':''}" data-pty="${id}"><div class="ptop"><span class="pdot" style="background:${P.color}"></span><b>${P.icon} ${P.name}</b><small>${id==='gov'?'แกนนำรัฐบาล':P.type+' · '+role}</small></div>
     <div class="pnums"><span>ที่นั่ง <b>${G.seats[id]}</b></span><span>โพล <b>${Math.round(sh[id])}%</b></span>${h!==null?`<span>ความโกรธ <b class="${h>=70?'noq':h<35?'okq':''}">${h}</b></span>`:''}</div>
     ${h!==null?`<div class="bar hbar"><i style="width:${h}%;background:${h>=70?'#c0392b':h>=45?'#d49a2a':'#6fae6a'}"></i></div><div class="plike">👍 ${P.likes}<br>👎 ${P.hates}</div>${inC&&h>=65?`<div class="plike grphow">💡 ส่วนนี้ไม่มีปุ่มกด ความโกรธลดลงเมื่อพรรคได้โควตารัฐมนตรีครบ (แท็บ 👔 ครม.) และเมื่อท่านเลือกทางที่พรรคชอบ (👍) ในแฟ้มวาระ</div>`:''}`:''}</div>`;
  }).join('')+`</div>`;
}
function renderParkConfig(id, d){
  const P=PD[id];
  const locCards = Object.entries(PLOCS).map(([k,L])=>{
    const syn = L.syn.filter(x=>G.pDone[x]&&G.pDone[x].q>=0).map(x=>PD[x].icon).join('');
    return `<button class="opt ${pk.loc===k?'sel':''}" data-l="${k}"><b>${L.n}</b><small>${L.note}</small><span class="mini">ทำเล ${'★'.repeat(L.fit+3)}${'☆'.repeat(5-(L.fit+3))} · ที่ดิน 💸${L.cost}${syn?' · เสริมจาก '+syn:''}</span></button>`;}).join('');
  const modelCards = P.models.map(k=>{ const M=PMODELS[k]; const bad = M.need && Object.keys(M.need).some(x=>G.s[x]<M.need[x]);
    return `<button class="opt ${pk.model===k?'sel':''}" data-m="${k}"><span class="tag ${M.k}">${TAGS[M.k]}</span><b>${M.n}</b><small>${M.sub}</small><small class="nt">${M.note}</small><span class="mini">🎖️${M.cost.pc} · 💸${M.cost.cash}${bad?' · <span class="noq">ทุนในประเทศยังไม่พอ</span>':''}</span></button>`;}).join('');
  let sum='';
  if(pk.loc && pk.model){ const c=parkCost(id,pk.loc,pk.model); sum=`<div class="psum">รวมต้นทุนเริ่มต้น 🎖️ ${c.pc} · 💸 ${c.cash} + งบดูแลปีละ 1 · เปิดให้บริการปีที่ ${G.year+P.years}${c.pc>G.pc?' <span class="noq">(ทุนการเมืองไม่พอ)</span>':''}</div>`; }
  const can = pk.loc && pk.model && parkCost(id,pk.loc,pk.model).pc<=G.pc;
  $app.innerHTML = hud() + `<div class="sheet fade msheet"><div class="memo-head"><div><small>แผนการลงทุนระดับชาติ</small></div><div class="stamp">ลับมาก</div></div>
   <h2 class="ev-title">${P.icon} ${P.title}</h2><p class="ev-desc">${P.d} ความสำเร็จขึ้นกับทำเล รูปแบบการลงทุน ภาพลักษณ์ประเทศ เศรษฐกิจ และโครงสร้างพื้นฐานที่สร้างเสร็จแล้ว ถ้าตั้งดิสนีย์แลนด์และยูนิเวอร์แซลในทำเลเดียวกันจะได้แต้มเสริมแบบออร์แลนโด</p>
   <h3>1. เลือกทำเล</h3><div class="opts">${locCards}</div>
   <h3 style="margin-top:14px">2. เลือกรูปแบบการลงทุน</h3><div class="opts">${modelCards}</div>
   ${sum}
   <div class="row"><button class="btn ghost" id="back">← กลับ</button><button class="u-f1 btn red" id="go" ${can?'':'disabled'}>${!pk.loc?'เลือกทำเลก่อน':!pk.model?'เลือกรูปแบบการลงทุนก่อน':can?'ลงนามสัญญา':lockPC(parkCost(id,pk.loc,pk.model).pc)}</button></div></div>`;
  window.scrollTo({top:0,behavior:'smooth'});
  $app.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{ pk.loc=b.dataset.l; const y=window.scrollY; renderParkConfig(id,d); window.scrollTo(0,y); });
  $app.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{ pk.model=b.dataset.m; const y=window.scrollY; renderParkConfig(id,d); window.scrollTo(0,y); });
  document.getElementById('back').onclick=()=>{ pk={loc:null,model:null}; renderYear(d); };
  document.getElementById('go').onclick=()=>{ if(startPark(id,pk.loc,pk.model)){ pk={loc:null,model:null}; if(G.over) return renderEnd(); renderYear(d); } };
}
function cabModal(post, d){
  if(!G.candCache[post+G.year]) G.candCache[post+G.year]=candidates(post);
  const cands=G.candCache[post+G.year], P=POSTS.find(p=>p.id===post), cur=G.cab[post];
  const o=document.createElement('div'); o.className='overlay';
  o.innerHTML=`<div class="sheet modal"><div class="memo-head"><div><small>ปรับคณะรัฐมนตรี</small><h2>${P.n}</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
   <p class="sechint">ตอนนี้: ${cur.name} (${FROMN[cur.from]}) ถ้าปลด กลุ่มที่ส่งมาจะไม่พอใจ</p>
   <div class="ptable">${cands.map((c,i)=>`<button class="opt" data-pick="${i}"><b>${c.name}</b><span class="mini">🎖️4 · ${FROMN[c.from]} · ฝีมือ ${'★'.repeat(c.sk)}${'☆'.repeat(5-c.sk)} · เสี่ยงอื้อฉาว ${Math.round(c.sc*100)}%</span><small>${c.from==='pro'?'ไม่มีฐานในพรรค มุ้งต่างๆ อาจไม่พอใจที่เสียเก้าอี้':OPP.includes(c.from)?'ช่วยรักษาโควตาพรรคร่วม':c.from==='mil'?'กองทัพพอใจ':'เพิ่มความพอใจของมุ้งนี้'}</small></button>`).join('')}</div></div>`;
  document.body.appendChild(o);
  o.addEventListener('click',e=>{ if(e.target===o||e.target.dataset.close) o.remove(); });
  o.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{
    if(G.pc<4){ G.flash='ทุนการเมืองไม่พอปรับ ครม.'; o.remove(); renderYear(d); return; }
    G.pc-=4; const c=cands[+b.dataset.pick]; setMinister(post,c);
    if(c.from==='pro') FACS.forEach(f=>{ G.fac[f.id]=Math.max(0,G.fac[f.id]-2); });
    if(c.from==='mil') G.pty.mil.h=clamp(G.pty.mil.h-5);
    G.candCache[post+G.year]=cands.filter(x=>x!==c);
    G.flash=`👔 แต่งตั้ง ${c.name} เป็น${P.n}`; o.remove(); const y=window.scrollY; renderYear(d); window.scrollTo(0,y); });
}
function recPanel(recs){
  if(G.secDead) return `<div class="recs calm">🕯️ ไม่มีเลขาฯ คอยสรุปว่าปีนี้ควรทำอะไรแล้ว ${SEC().i} ${SEC().name} เลขาฯ คนใหม่ช่วยได้แค่เรื่องส่วนตัว ท่านต้องเปิดดูทุกแท็บเอง</div>`;
  if(!recs.length) return `<div class="recs calm">📌 เลขาฯ: ปีนี้ไม่มีอะไรต้องปรับเป็นพิเศษ กดเปิดแฟ้มวาระได้เลย</div>`;
  const TN={pol:'นโยบาย',bud:'งบ',cab:'ครม.',inv:'ลงทุน',gov:'การเมือง',me:'ส่วนตัว',sum:'สรุป'};
  return `<div class="recs"><div class="advhead">📌 เลขาฯ แนะนำให้ดูก่อนเปิดแฟ้ม <small>แท็บที่ไม่มีเรื่องจะถูกซ่อนไว้ กด ⋯ ทั้งหมด เพื่อดูทุกแท็บ</small></div>${recs.map(r=>`<button class="recb" ${r.tab==='cab'?'data-cabrec="1"':`data-go="${r.tab}"`}${r.sec?` data-sec="${r.sec}"`:''}${r.el?` data-el="${r.el}"`:''}><span>${r.i}</span><b>${esc(r.t)}</b><small>${r.tab==='cab'?'แตะเพื่อปรับ ครม. ตามคำแนะนำ →':`ไปที่แท็บ${TN[r.tab]} →`}</small></button>`).join('')}</div>`;
}
function lockBox(t){ return `<div class="mst lock">🔒 ${t}</div>`; }
function cant(why){ return why?` cant" data-why="${esc(String(why).replace(/<br>/g,' · '))}`:''; }
function renderYear(d){
  const pending = G.queue.length;
  const cardOf = P=>{
    const st = projStatus(P);
    const act = G.projects.find(p=>p.id===P.id);
    const extra = act ? `เสร็จปีที่ ${act.start+P.years}` : st==='done' ? (G.pDone[P.id].q<0?'เสร็จแบบมีปัญหา ใช้งานได้ไม่เต็มที่':'ให้ผลทุกปี') : '';
    const syn = (Object.keys(P.syn).length ? `<div class="mreq">ช่วยภารกิจ: ${synText(P.syn)}</div>` : '') + (P.req?`<div class="mreq">${Object.entries(P.req).map(([k,v])=>`<span class="${G.s[k]>=v?'okq':'noq'}">${STATS[k].i}${STATS[k].n} ${G.s[k]}/≥${v}</span>`).join(' ')}</div>`:'');
    if(P.park){
      const dn=G.pDone[P.id], ac=G.projects.find(p=>p.id===P.id);
      const info = dn ? `${PLOCS[dn.loc].n} · ${PMODELS[dn.model].n} · ${dn.win?'สำเร็จ':'ต่ำกว่าเป้า'}` : ac ? `${PLOCS[ac.loc].n} · ${PMODELS[ac.model].n} · เปิดปีที่ ${ac.start+P.years}` : '';
      return `<div class="mcard park ${dn?(dn.win?'win':'lose'):st}"><div class="mhead"><span class="micon">${P.icon}</span><div><b>${P.title}</b><small>${P.years} ปี · ต้นทุนขึ้นกับทำเลและรูปแบบการลงทุน</small></div></div>
      <p>${P.d}</p>${syn}
      ${st==='ok'?`<button class="btn mbtn kbtn" data-k="${P.id}">📍 วางแผนลงทุน</button>${projLateNote(P)}`:(st==='active'||st==='done'?`<div class="mst">${PST[st]||''}${info?' · '+info:''}</div>`:projWhy(P,st)+(info?`<div class="mst">${info}</div>`:''))}</div>`;
    }
    return `<div class="mcard ${st==='done'?(G.pDone[P.id].q<0?'lose':'win'):st}"><div class="mhead"><span class="micon">${P.icon}</span><div><b>${P.title}</b><small>${P.years} ปี · 🎖️${P.cost.pc} · 💸${P.cost.cash} + ปีละ 1</small></div></div>
      <p>${P.d}</p>${syn}
      ${st==='ok'?`<button class="btn mbtn pbtn" data-p="${P.id}">${pjVerb(P)}</button>${projLateNote(P)}`:(st==='active'||st==='done'||st==='late'&&false?`<div class="mst">${PST[st]}${extra?' · '+extra:''}</div>`:projWhy(P,st)+(extra?`<div class="mst">${extra}</div>`:''))}</div>`;
  };
  const projCards = PROJECTS.filter(P=>!P.park).map(cardOf).join('');
  const parkCards = PROJECTS.filter(P=>P.park).map(cardOf).join('');
  const missionCards = MISSIONS.map(M=>{
    const st = missionStatus(M);
    const req = Object.entries(M.req).map(([k,v])=>`<span class="${G.s[k]>=v?'okq':'noq'}">${STATS[k].i}${STATS[k].n} ${G.s[k]}/≥${v}</span>`).join(' ');
    const sb = synBonus(M.id);
    return `<div class="mcard ${st}"><div class="mhead"><span class="micon">${M.icon}</span><div><b>${M.title}</b><small>${M.stages.length} ปี · 🎖️${M.cost.pc} · 💸${M.cost.cash} + ปีละ 1</small></div></div>
      <p>${M.d}</p><div class="mreq">${req}</div>${bidRival(M.id)?`<div class="mreq noq">🏁 คู่แข่งชิงเจ้าภาพ: ${bidRival(M.id).i} ${bidRival(M.id).n} (${Math.round(G.rival[bidRival(M.id).id])} · ไทย ${thaiComp()}) คะแนนประมูล −${bidPenalty(M.id).toFixed(1)}</div>`:''}${sb?`<div class="mreq okq">แต้มเสริมจากโครงการและภารกิจเดิม +${sb}</div>`:''}
      ${st==='ok'?`<button class="btn mbtn" data-m="${M.id}">ประกาศเสนอตัว</button>`:misWhy(M,st)}${bidLine(M)}${hostLine(M)}${M.id===hostSuggest()&&!G.mDone[M.id]?`<div class="hsug">🧑‍💼 เลขาฯ แนะนำ: เหมาะกับแนวทาง${G.ideo&&IDEO[G.ideo]?IDEO[G.ideo].n:'ของท่าน'} ถ้าสำเร็จในสมัยที่ 2 (ปีที่ 5–8) จะได้ความนิยมถล่มทลาย และการปฏิรูปใหญ่ผ่านง่ายขึ้น</div>`:''}</div>`;
  }).join('');
  const doneBlock = d&&d.done&&d.done.length ? d.done.map(x=>`<div class="mresult ${x.q<0?'lose':'win'}"><div class="big">${x.P.icon}</div><small>โครงการพัฒนาชาติสร้างเสร็จ</small><h2>${esc(x.h||x.P.done.h)}</h2>${x.r?`<p>${esc(x.r)}</p>`:x.q<0?'<p>แต่ปัญหาระหว่างก่อสร้างทำให้ได้ผลแค่ครึ่งเดียว และไม่ได้ผลประโยชน์รายปี</p>':''}<div class="u-jc deltas">${deltaChips(x.before,x.after)}</div></div>`).join('') : '';
  const term = Math.ceil(G.year/4);
  const al = alerts();
  const festRes = d&&d.fest&&d.fest.length ? d.fest.map(x=>`<div class="mresult ${x.inc?'lose':'win'}" style="padding:10px"><small>${x.F.icon} ${x.F.n} · ${FLV[x.lv].n}</small><p class="u-my4">${x.inc?'⚠️ '+esc(x.inc):'คนแน่นทั้งงาน ภาพสวยไปทั่วโลก'}${x.tired?' · จัดใหญ่ติดกันหลายปี ความตื่นเต้นลดลง':''}${x.slump?` · 💹 เศรษฐกิจซบเซา เทศกาลช่วยกระตุ้นเป็นพิเศษ (เศรษฐกิจ ×${x.slump.toFixed(1)} และเงินเข้าคลังเพิ่ม)`:''}</p><div class="u-jc u-my4 deltas">${deltaChips(x.before,x.after)}</div></div>`).join('') : '';
  const cats = {}; G.turnEvents.forEach(e=>{ const c=e.campaign?'หาเสียง':e.cat.split(':')[0].replace(/[^฀-๿a-zA-Z ]/g,'').trim()||e.cat; cats[c]=(cats[c]||0)+1; });
  const nPromPend = G.promises.filter(p=>!p.done).length;
  const nInvest = PROJECTS.filter(P=>projStatus(P)==='ok').length + MISSIONS.filter(M=>missionStatus(M)==='ok').length;
  const nPol = al.filter(x=>x.l==='bad').length;
  const recs = yearRecs(al, nPromPend);
  const recN = id=>recs.filter(r=>r.tab===id).length;
  const allTabs = [['sum','📋','สรุป',advIssues().filter(I=>!advDone(I.id)).length],['pol','📜','นโยบาย',recN('pol')],['bud','💰','งบ',recN('bud')],['cab','👔','ครม.',recN('cab')],['inv','🏗️','ลงทุน',recN('inv')],['gov','🏛️','การเมือง',recN('gov')],['intl','🌐','ต่างประเทศ',recN('intl')],['me','🧑','ส่วนตัว',recN('me')],['hon','🎖️','เกียรติยศ',0]];
  if(G.preElection) yearTab='sum';
  const tabs = G.preElection ? allTabs.slice(0,1) : true ? allTabs : allTabs.filter(t=>t[0]==='sum'||t[0]==='me'||t[3]>0||t[0]===yearTab);
  let body='';
  if(yearTab==='hon') body=honPane();
  if(yearTab==='me') body = `<p class="sechint">เรื่องส่วนตัวของนายกฯ: ความเครียด พักผ่อน ลาพักร้อน และความสัมพันธ์ส่วนตัวกับขั้วอำนาจ</p><div class="tabdiv">🧘 สุขภาพและความเครียด</div>${stressPanel()}<div class="tabdiv">🤝 ความสัมพันธ์กับขั้วอำนาจ</div>${relPanel()}${tiltPanel()}<div class="tabdiv">🏖️ พักผ่อนและภารกิจส่วนตัว</div>${vacPanel()}${rtourPanel()}`;
  const effTxt = m=>[...new Set([...Object.keys(m.now),...Object.keys(m.long)])].map(k=>STATS[k].i+STATS[k].n).join(' ')+(m.grp?' '+Object.keys(m.grp).map(g=>GR[g].icon).join(''):'')+(m.pcg?' 🎖️ทุนการเมือง':'');
  const bc = budgetCost();
  const tf = taxFlow(), mins = allMinis();
  if(yearTab==='bud') body = `
   <h3>💳 หนี้สาธารณะ</h3>
   <div class="kv"><div><small>หนี้ต่อ GDP</small><b class="${G.debt>70?'noq':G.debt<55?'okq':''}">${Math.round(G.debt)}%</b></div><div><small>อันดับเครดิต</small><b>${rating()}</b></div><div><small>ดอกเบี้ยต่อปี</small><b>−${(G.debt*.03).toFixed(1)} 💸</b></div><div><small>เพดานหนี้</small><b>70%</b></div></div>
   <p class="sechint">กู้ได้ตอนคลังร่อยหรอ ครั้งละ 🎖️4 · ดอกเบี้ยกินงบทุกปี · หนี้เกิน 70% ถูกลดอันดับเครดิต ถึง 100% เกิดวิกฤตหนี้</p>
   <div class="row" style="margin-top:0"><button class="btn ghost${G.pc<Math.round(6*seatMult())?cant(whyPC(Math.round(6*seatMult()))):''}" style="flex:1" data-borrow="1">💳 ออก พ.ร.ก.กู้เงิน<br>💸 +15 · หนี้ +5% · 🎖️${Math.round(6*seatMult())}<br><small>ได้เงินทันที แล้วต้องเสนอรัฐสภาอนุมัติในวาระประจำปี ถ้าถูกคว่ำ รัฐบาลต้องรับผิดชอบ</small></button><button class="btn ghost${G.s.cash<40?cant(`ชำระหนี้ได้เมื่อเงินคลังมีอย่างน้อย 40 (ตอนนี้ ${G.s.cash})`):''}" style="flex:1" data-repay="1">${G.s.cash<40?'🔒 ':''}ชำระหนี้<br>💸 −12 · หนี้ −4%</button></div>${nosalRow()}
   ${loanPanel()}
   <div class="fybox"><b>📅 ปีงบประมาณที่ ${G.year}</b><span>ประมาณการเงินคลังจากงบและภาษีปีนี้: <b class="${tf.net<0?'noq':'okq'}">${tf.net>0?'+':''}${tf.net} 💸</b></span>
   <small>ภาษี ${tf.rev>0?'+':''}${tf.rev} · ฐานภาษี ${tf.base>0?'+':''}${tf.base} · มาตรการลดหย่อน −${tf.inc} · งบกระทรวง ${tf.bud>0?'+':''}${tf.bud}</small>
   <small>รวมภาระอื่น: สังคมสูงวัย −${agingCost()} (เพิ่มขึ้นทุกปี) · สัญญาหาเสียงที่มีภาระต่อเนื่อง ${legacyCash()} · โครงการและภารกิจ −${G.missions.length+G.projects.length} · รายได้จากเศรษฐกิจ ${Math.round(((G.s.eco-50)/10+0.5)*10)/10}</small>
   <span>สุทธิทั้งปีโดยประมาณ: <b class="${fiscalNet()<0?'noq':'okq'}">${fiscalNet()>0?'+':''}${fiscalNet()} 💸</b>${fiscalYearsLeft()?` · <b class="noq">ถ้าไม่ปรับ คลังจะหมดในราว ${fiscalYearsLeft()} ปี</b>`:''}</span></div>
   <h3>🧾 ภาษี <small class="hsub">แก้กฎหมายภาษีต้องผ่านสภา</small></h3>
   <p class="sechint">ระดับ "หน้าเลือด" ดึงเงินเข้ารัฐได้มากในช่วงคลังร่อยหรอ แต่จะกัดกร่อนความนิยมทุกปี คนจะหนีภาษีจนฐานภาษีหด และฝ่ายค้านจะหยิบไปโจมตี รายได้จากการขึ้นภาษีจะได้มากขึ้นถ้าฐานภาษีกว้าง</p>
   ${taxReactHint()}<p class="sechint noclamp">⚖️ ลดหรือคงอัตรา: ครม. ออกพระราชกฤษฎีกา (ภาษีบาปออกเป็นกฎกระทรวง) มีผลทันที ไม่ต้องผ่านสภา · ขึ้นเกินอัตราตามกฎหมาย (🏛️): ต้องออก พ.ร.บ. ผ่านสภาผู้แทนฯ แล้ว ส.ว. พิจารณาต่อ อาจถูกตีตกหรือยับยั้ง</p><div class="ptable">${TAXES.map(T=>{const lv=G.tax[T.id]; return `<div class="prow ${lv===3?'harsh':''}"><div class="ptop"><b>${T.i} ${T.n}</b><small>รายได้ ${T.rev[lv]>0?'+':''}${T.rev[lv]}/ปี${senWait('tax',T.id)?' · ⏳ ร่างอยู่ที่ ส.ว.':''}</small></div>
     <div class="lvrow">${T.lv.map((n,i)=>(()=>{ const need=lv===i?0:Math.round((i===3?10:i>lv?6:3)*seatMult()); const no=need>G.pc; return `<button class="lvb ${lv===i?'on':''} ${i===3?'red':''}${no?cant(whyPC(need)):''}" data-tx="${T.id}" data-tl="${i}">${n}<small>💸 ${T.rev[i]>0?'+':T.rev[i]<0?'−':''}${Math.abs(T.rev[i])}${need?`<br>${no?'🔒':''}🎖️${need}${taxForm(T.id,i)==='act'?' 🏛️':''}`:''}</small></button>`; })()).join('')}</div></div>`}).join('')}</div>
   <h3>🎁 มาตรการภาษีกระตุ้นสังคม</h3>${incNote()}
   <p class="sechint">ลดหย่อนภาษีเพื่อเพิ่มการเกิด การแต่งงาน การมีบ้านและรถ การลงทุน การเที่ยวเมืองรอง หรือดึงคนเข้าระบบภาษี · ออกโดย ครม. ไม่ต้องผ่านสภา เปลี่ยนได้ทุกเมื่อ ครั้งละ 🎖️2</p>
   <div class="ptable">${INCENT.map(I=>{const lv=G.inc[I.id]; return `<div class="prow ${lv?'coal':''}"><div class="ptop"><b>${I.i} ${I.n}</b></div>
     <div class="lvrow">${[0,1,2].map(i=>`<button class="lvb ${lv===i?'on':''}${lv!==i&&G.pc<2?cant(whyPC(2)):''}" data-ic="${I.id}" data-il="${i}">${I.lvn?I.lvn[i]:INCLV[i]}<small>${I.cost[i]?'💸 −'+I.cost[i]:'ไม่ใช้งบ'}${lv!==i?`<br>${G.pc<2?'🔒':''}🎖️2`:''}</small></button>`).join('')}</div></div>`}).join('')}</div>
   <h3>📊 ตัวชี้วัดสังคม</h3>
   <div class="socgrid">${Object.entries(SOC).map(([k,o])=>{const v=Math.round(G.soc[k]); return `<div><span>${o.i} ${o.n}</span><b>${v}</b><div class="bar hbar"><i style="width:${v}%;background:${v>=55?'#6fae6a':v<=35?'#c0392b':'#c9a24a'}"></i></div></div>`}).join('')}</div>
   <p class="sechint">อัตราการเกิดที่สูงขึ้นช่วยเศรษฐกิจและความนิยมในระยะยาว การแต่งงานและการมีบ้านช่วยเสถียรภาพ ฐานภาษีที่กว้างทำให้รัฐเก็บรายได้ได้มากขึ้นโดยไม่ต้องขึ้นอัตรา</p>
   <h3>💰 งบประมาณ ${mins.length} ส่วนราชการระดับกระทรวง</h3>
   ${G.year>=2&&G.bbDone!==G.year?`<p class="sechint">🏛️ โอกาสที่ร่าง พ.ร.บ.งบประมาณจะผ่านสภา: <b>${Math.round(bbChance(0)*100)}%</b> · 85% ขึ้นไปผ่านทันทีตอนเปิดแฟ้มวาระ ต่ำกว่านั้นวาระแรกของปีจะเป็นการเจรจาร่างงบ · ยิ่งทุ่มงบหลายกระทรวง โอกาสยิ่งลด</p>`:G.bbDone===G.year?'<p class="sechint">🏛️ ร่าง พ.ร.บ.งบประมาณปีนี้ลงมติไปแล้ว</p>':''}
   <p class="sechint">ตั้งงบแต่ละกระทรวงได้ 4 ระดับ ใช้อัตราเดิมทุกปีจนกว่าจะเปลี่ยน · ด้านที่พัฒนาเกิน 50 ได้ผลดีขึ้นทุกปี ต่ำกว่า 50 จะถดถอย · งบท่องเที่ยวและวัฒนธรรมช่วยผลักดันมรดกโลกด้วย</p>
   <div class="kv"><div><small>งบต่อปีเทียบปกติ</small><b class="${bc<0?'noq':bc>0?'okq':''}">${bc>0?'+':''}${bc} 💸</b></div><div><small>เพิ่ม/ทุ่ม</small><b>${mins.filter(m=>(G.bud[m.id]||0)>0).length}</b></div><div><small>ตัด</small><b>${mins.filter(m=>(G.bud[m.id]||0)<0).length}</b></div><div><small>เงินคลัง</small><b>${G.s.cash}</b></div></div>
   <div class="ptable bm">${mins.map(m=>{const lv=G.bud[m.id]||0, dv=Math.round(G.dev[m.id]); return `<div class="prow ${lv>0?'coal':''}"><div class="ptop"><b>${m.i} ${m.n}</b><small>พัฒนา <b class="${dv>=60?'okq':dv<=40?'noq':''}">${dv}</b></small></div>
     <div class="bar hbar"><i style="width:${dv}%;background:${dv>=60?'#6fae6a':dv<=40?'#c0392b':'#c9a24a'}"></i></div><div class="plike">${m.why?'🆕 '+m.why+' · ':''}ส่งผลต่อ: ${effTxt(m)}</div>
     <div class="lvrow">${[-1,0,1,2].map(v=>`<button class="lvb ${lv===v?'on':''}" data-bm="${m.id}" data-bl="${v}">${BLV[v].n}<small>${BLV[v].cash?'💸 '+(BLV[v].cash>0?'+':'−')+Math.abs(BLV[v].cash):'ไม่ใช้งบเพิ่ม'}</small></button>`).join('')}</div></div>`}).join('')}</div>
   <h3>➕ ตั้งกระทรวงใหม่ <small class="hsub">ตั้งได้อีก ${MAXNEWMIN-G.newMin.length} กระทรวงตลอดไป</small></h3>
   <p class="sechint">ต้องผ่าน พ.ร.บ.ปรับปรุงกระทรวงในสภา ใช้ 🎖️${Math.round(15*seatMult())} และ 💸6 กระทรวงใหม่ดูแลด้านที่สำคัญต่ออนาคตโดยเฉพาะ จึงได้ผลระยะยาวสูงกว่ากระทรวงเดิม</p>
   <div class="mgrid">${NEWMIN.map(M=>{const done=G.newMin.includes(M.id); return `<div class="mcard ${done?'win':''}"><div class="mhead"><span class="micon">${M.i}</span><div><b>${M.n}</b><small>ส่งผลต่อ: ${effTxt(M)}</small></div></div><p>${M.why}</p>${done?'<div class="mst">ตั้งแล้ว</div>':G.newMin.length>=MAXNEWMIN?'<div class="mst">ครบ 3 กระทรวงแล้ว</div>':((G.turnEvents||[]).some(e=>e.nmOf===M.id)?'<div class="mst">📥 เสนอแล้ว รอสภาพิจารณาในแฟ้มวาระปีนี้</div>':G.pc<Math.round(15*seatMult())?lockBox(whyPC(Math.round(15*seatMult()))):`<button class="btn mbtn" data-nm="${M.id}">เสนอตั้งกระทรวง</button>`)}</div>`}).join('')}</div>`;
  if(yearTab==='sum' && G.preElection) body = `
   <div class="recs"><div class="advhead">🗳️ ก่อนเข้าทำเนียบ <small>ตอนนี้ท่านยังเป็นแค่หัวหน้าพรรค ยังตั้งงบ ภาษี หรือรัฐมนตรีไม่ได้</small></div>
   <div class="steps"><div>1️⃣ <b>หาเสียง</b> เลือกนโยบายที่จะสัญญากับประชาชน</div><div>2️⃣ <b>เลือกตั้ง</b> ลุ้นจำนวนที่นั่งในสภา</div><div>3️⃣ <b>ตั้งรัฐบาล</b> ถ้าที่นั่งไม่ถึง 251 ต้องหาพรรคร่วม</div><div>4️⃣ <b>เลือกรัฐมนตรีชุดแรก</b> 8 กระทรวงหลัก</div><div>5️⃣ <b>บริหารประเทศ</b> งบ ภาษี และแท็บอื่นๆ จะเปิดให้ตั้งแต่ปีที่ 2</div></div></div>`;
  else if(yearTab==='sum') body = `${planPanel()}
   ${tipOnce('year')}
   ${goalPanel()}
   ${rivalBoard()}
   ${advPanel()}
   ${recPanel(recs)}${invSuggest()}${secStatusPanel()}
   <h3>📊 ตัวเลขเศรษฐกิจ สัญญาณเตือน และผลปีที่แล้ว</h3>
   <div class="indstrip">${[['GDP โต',G.ind.gdp+'%',G.ind.gdp>=3?'okq':G.ind.gdp<1?'noq':''],['เงินเฟ้อ',G.ind.inf+'%',G.ind.inf>4?'noq':''],['ว่างงาน',G.ind.unemp+'%',G.ind.unemp>3?'noq':''],['คนจน',G.ind.pov+'%',G.ind.pov>8?'noq':G.ind.pov<4?'okq':''],['หนี้/GDP',G.ind.debt+'%',G.ind.debt>70?'noq':'']].map(([n,v,c])=>`<div><small>${n}</small><b class="${c}">${v}</b></div>`).join('')}</div>
   ${G.budYear!==G.year?`<div class="fybox remind"><b>📅 ปีงบประมาณใหม่เริ่มแล้ว</b><span>ทบทวนงบ ${allMinis().length} กระทรวงและภาษีก่อนเปิดแฟ้มวาระ${G.s.cash<30?' · ⚠️ คลังร่อยหรอ':''}</span><div class="u-mt6 row"><button class="u-f1 u-p8 btn ghost" data-budkeep="1">ใช้ของเดิม</button><button class="u-f1 u-p8 btn red" data-budgo="1">ไปที่แท็บงบ</button></div></div>`:''}
   ${al.length?`<h3>สิ่งที่ต้องระวังตอนนี้</h3><div class="alerts">${al.map(x=>`<div class="al ${x.l}">${esc(x.t)}</div>`).join('')}</div>`:`<div class="al ok">✅ ไม่มีเรื่องน่ากังวลเร่งด่วน</div>`}
   ${festRes?`<h3>🎉 ผลเทศกาลปีที่แล้ว</h3>${festRes}`:''}
   <!-- b180: ตัดสรุปงบ/ภาษีปีที่แล้ว (ซ้ำกับสรุปข่าวรอบปี #26) -->
   ${(G.pl&&G.pl.risk&&G.pl.risk.length)?`<div class="recs calm">🕶️ <b>ความลับที่${secTitle()}เก็บไว้ ${G.pl.risk.length} เรื่อง</b><div class="plike">โอกาสหลุดปีหน้า: ${G.pl.risk.map(r=>Math.round(leakP({...r,y:r.y})*100)+'%').join(' · ')} (ขึ้นกับสื่อเสรี ${Math.round(G.press??50)} และความโกรธของฝ่ายค้าน ยิ่งเรื่องเก่ายิ่งเงียบ ครบ 6 ปีหมดอายุ) · กลยุทธ์สื่อตอนนี้: ${MEDIA[G.media].i} ${MEDIA[G.media].n} <button class="lvb golink" data-go="pol" data-sec="🎙️">ไปจัดการสื่อ →</button></div></div>`:''}
   ${[...(G.infraOpen||[]).map(x=>'🚄 เปิดใช้'+x+' แล้ว ผลตอบแทนเริ่มเข้าทุกปี'),...(G.loanMsg||[]),...(G.tripMsg||[]),...(G.plMsg||[]),...(G.worldMsg||[]),...(G.senMsg||[]),...(G.gigMsg||[]),...(G.vacMsg||[])].length?`<div class="recs calm">📰 <b>ข่าวต้นปี</b>${[...(G.infraOpen||[]).map(x=>'🚄 เปิดใช้'+x+' แล้ว ผลตอบแทนเริ่มเข้าทุกปี'),...(G.loanMsg||[]),...(G.tripMsg||[]),...(G.plMsg||[]),...(G.worldMsg||[]),...(G.senMsg||[]),...(G.gigMsg||[]),...(G.vacMsg||[])].map(x=>`<div class="plike">${esc(x)}</div>`).join('')}</div>`:''}
   ${(G.minLog||[]).length?`<div class="recs calm">👔 <b>รัฐมนตรีช่วยงานให้แล้วปีนี้</b>${G.minLog.map(x=>`<div class="plike">✅ ${esc(x)}</div>`).join('')}</div>`:''}
   ${pcPlan()}
   ${forecastPanel()}
   ${G.ideo&&IDEO[G.ideo].like.length?`<p class="sechint">${IDEO[G.ideo].i} อุดมการณ์${IDEO[G.ideo].n}: ตัดสินใจตรงอุดมการณ์มาแล้ว ${G.ideoOk||0} ครั้ง · ขัด ${G.ideoBreak||0} ครั้ง${G.ideoBonus===G.year-1?' · ปีที่แล้วยึดมั่นอุดมการณ์ ได้ความน่าเชื่อถือ +3 และทุน +4':''} ปีนี้ขัดไปแล้ว ${(G.ideoYr||{}).bad||0}/5 แต้ม (ขัดรุนแรงนับ 2) ถ้าถึง 5 ฐานเสียงจะลุกขึ้นต่อต้าน ถ้าทำตรง 3 ครั้งและขัดไม่เกิน 1 แต้ม จะได้ความน่าเชื่อถือและทุนเพิ่ม</p>`:''}
   ${G.pcGain?`<p class="sechint">🎖️ ทุนการเมืองที่ได้ปีนี้ +${Object.values(G.pcGain).reduce((x,y)=>x+y,0)}: ฐาน ${G.pcGain.base} · ความนิยม ${G.pcGain.pop>=0?'+':''}${G.pcGain.pop} · เสถียรภาพ ${G.pcGain.stab>=0?'+':''}${G.pcGain.stab} · ความโปร่งใส +${G.pcGain.clean} · ความน่าเชื่อถือ ${G.pcGain.trust>=0?'+':''}${G.pcGain.trust} ยิ่งคอร์รัปชันต่ำ ยิ่งได้ทุนมาก</p>`:''}
   <h3>วาระที่รออยู่ปีนี้ (${G.turnEvents.length} เรื่อง)</h3>
   <div class="deltas">${Object.entries(cats).map(([c,n])=>`<span class="d">${esc(c)}${n>1?' ×'+n:''}</span>`).join('')}</div>
   ${pending?`<p class="sechint">⏳ ผลจากการตัดสินใจในอดีตอีก ${pending} เรื่องรอย้อนกลับมาในปีต่อๆ ไป</p>`:''}
`;
  if(yearTab==='pol') body = `
   <div class="tabdiv">📜 สัญญาหาเสียงและฐานเสียง</div>
   <h3>📜 สัญญาหาเสียง <small class="hsub">ทำแล้ว ${G.promises.filter(p=>p.done).length}/${G.promises.length} · ความน่าเชื่อถือ ${G.trust}</small></h3>
   ${promisePanel(d)}
   ${balPanel()}
   <div class="tabdiv">🧰 เครื่องมือนโยบายเสริม${(G.promises||[]).some(p=>p.id==='evote'&&!p.done)?' (เลือกตั้งออนไลน์อยู่ในสัญญาหาเสียงของท่าน)':''}</div>
   ${evotePanel()}
   <div class="tabdiv">🎙️ สื่อและวัฒนธรรม</div>
   <h3>🎙️ สื่อมวลชนและกลยุทธ์สื่อสาร <small class="hsub">เสรีภาพสื่อ ${Math.round(G.press)}/100</small></h3>
   ${mediaRelPanel()}
   <div class="ptable">${Object.entries(MEDIA).map(([k,M])=>`<button class="opt ${G.media===k?'sel':''}" data-media="${k}"><b>${M.i} ${M.n}</b><small>${M.d}</small><span class="mini">🕶️ ถ้ามีข่าวส่วนตัว: โอกาสหลุด ×${MEDIALEAK[k].p} · ความเสียหาย ×${MEDIALEAK[k].dmg}</span></button>`).join('')}</div>
   ${prdcPanel()}
   <h3>🎭 นโยบายศิลปะและวัฒนธรรม <small class="hsub">กำหนดท่าทีเมื่อเกิดข้อพิพาทกับเพื่อนบ้าน</small></h3>
   <div class="ptable">${Object.entries(CULT).map(([k,C])=>`<button class="opt ${G.cult===k?'sel':''}" data-cult="${k}"><b>${C.i} ${C.n}</b><small>${C.d}</small></button>`).join('')}</div>
   <div class="tabdiv">🚐 พื้นที่และเทศกาล</div>
   <h3>🚐 ลงพื้นที่ปีนี้ <small class="hsub">ลงพื้นที่ได้อีก ${2-(G.visit.year===G.year?G.visit.used:0)} ครั้ง · ครม.สัญจร ${G.visit.year===G.year&&G.visit.big?'ใช้แล้ว':'1 ครั้ง'}</small></h3>
   ${(G.visit&&G.visit.year===G.year&&(G.visit.log||[]).length)?`<div class="al ok">📝 ลงพื้นที่ปีนี้แล้ว: ${G.visit.log.map(v=>`${v.big?'🚐 ครม.สัญจร':'👟 ลงพื้นที่'}${RG[v.r].n} (ฐานเสียง +${rpD(v.rp||(v.big?3:4))}${v.ev?` · ชาวบ้านยื่น "${esc(v.ev)}" เข้าแฟ้มวาระ`:''})`).join(' · ')}</div>`:''}
   ${visitPick()}
   <h3>🎉 เทศกาลประจำชาติปีนี้</h3>
   ${G.s.eco<50?`<div class="al ok">💹 เศรษฐกิจซบเซาตอนนี้ (${Math.round(G.s.eco)}) เทศกาลใหญ่จะกระตุ้นท่องเที่ยวและเม็ดเงินได้มากกว่าปกติ ผลด้านเศรษฐกิจ ×${festSlump().toFixed(1)} และมีเงินเข้าคลังเพิ่ม</div>`:''}
   <p class="sechint">งบโปรโมตระดับประเทศ จ่ายตอนนี้ เห็นผลตอนปลายปี เปลี่ยนระดับได้จนสิ้นปี (คืนส่วนต่าง) · ไม่ใช่การไปเป็นประธานงานเอง · งานยิ่งใหญ่ยิ่งเสี่ยง ถ้าจัดใหญ่ติดกันทุกปี ความตื่นเต้นจะลดลง และเทศกาลประจำภาคทำให้ภาคอื่นน้อยใจ</p>
   <div class="ptable">${FESTS.map(F=>{const cur=G.festSel[F.id]||0; return `<div class="prow ${cur?'coal':''}"><div class="ptop"><b>${F.icon} ${F.n}</b><small>${F.where} · ${Object.keys(F.reg).map(r=>RG[r].icon).join('')}${F.rk?' · ความเสี่ยง: '+F.rk:''}</small></div>
     <div class="lvrow">${[0,1,2].map(lv=>(()=>{ const need=FLV[lv].cost.pc-FLV[cur].cost.pc; const no=cur!==lv&&need>G.pc; return `<button class="lvb ${cur===lv?'on':''}${no?cant(whyPC(need)):''}" data-fe="${F.id}" data-lv="${lv}">${no?'🔒 ':''}${FLV[lv].n}${lv?`<small>🎖️${FLV[lv].cost.pc} 💸${FLV[lv].cost.cash}</small>`:''}</button>`; })()).join('')}</div>${G.festGo&&G.festGo.y===G.year&&festPFid(FESTP[G.festGo.i])===F.id?`<span class="mini">🎉 นายกฯ ตอบรับเป็นประธาน${esc(FESTP[G.festGo.i][3])}ปีนี้ ถ้าโปรโมตด้วยนับเป็นงานเดียวกัน ฐานเสียงและความนิยมคิดครั้งเดียว</span>`:''}<span class="mini">${[1,2].map(lv=>`<span class="festfx"><b>${FLV[lv].n}:</b> ${wwFestFx(F,lv).filter(x=>!/^ฐานเสียง/.test(x)).join(' ')}${F.risk?` · ${wwRisk(F,lv)[0]}`:''}</span>`).join('')}</span></div>`}).join('')}</div>`; /* b215 · B04-T1: ผลของแต่ละระดับให้เห็นในตาราง เหมือนในข้อเสนอของเลขาฯ */
  if(yearTab==='inv') body = `
   <div class="tabdiv">⏳ งานที่กำลังเดินอยู่ ต้องดูแลต่อ</div>
   ${hostEvPanel()}
   ${megaPanel()}
   ${hostPanel()}
   ${gigPanel()}
   ${infraPanel()}
   <div class="tabdiv">🆕 เริ่มลงทุนใหม่</div>
   <h3>🎢 สวนสนุกระดับโลก <small class="hsub">ดิสนีย์แลนด์และยูนิเวอร์แซล</small></h3>
   <p class="sechint">เลือกทำเลและรูปแบบการลงทุนเองได้ (โตเกียว ฮ่องกง–เซี่ยงไฮ้ ปารีส สิงคโปร์) นับรวมในโควตาโครงการที่สร้างพร้อมกันได้ 3 โครงการ</p>
   <div class="mgrid">${parkCards}</div>
   <h3>🏗️ โครงการพัฒนาชาติ <small class="hsub">กำลังสร้าง ${G.projects.length}/3</small></h3>
   <p class="sechint">ลงทุนวันนี้ เห็นผลในอีก 2–4 ปี ระหว่างสร้างกินงบปีละ 1 เมื่อเสร็จจะให้ผลถาวร และบางโครงการช่วยการประมูลงานใหญ่</p>
   <div class="mgrid">${projCards}</div>
   <h3>🏅 ภารกิจใหญ่ระดับนานาชาติ <small class="hsub">กำลังทำ ${G.missions.length}/2</small></h3>
   <p class="sechint">เสนอตัวแล้วจะมีขั้นตอนให้ตัดสินใจทุกปีจนรู้ผล โอกาสชนะขึ้นกับการตัดสินใจ ค่าสถานะ ภาพลักษณ์ และแต้มเสริม</p>
   <div class="mgrid">${missionCards}</div>
   ${vanityPanel()}`;
  if(yearTab==='cab') body = `
   <h3>👔 คณะรัฐมนตรี (ตำแหน่งหลัก 8 ตำแหน่ง)</h3>
   <p class="sechint">รัฐมนตรีฝีมือดีช่วยให้กระทรวงพัฒนาเร็วขึ้นทุกปี ส่วนรัฐมนตรีที่เสี่ยงอื้อฉาวอาจถูกแฉ พรรคร่วมต้องได้โควตาตามจำนวนที่นั่ง และมุ้งในพรรคต้องได้เก้าอี้ตามสัดส่วน ไม่อย่างนั้นจะไม่พอใจ ปรับ ครม. ครั้งละ 🎖️4</p>
   ${G.coalition.length?`<div class="deltas">${G.coalition.map(id=>{const have=POSTS.filter(P=>G.cab[P.id]&&G.cab[P.id].from===id).length,need=quotaNeed(id);return `<span class="d ${have<need?'bad':'good'}">${PT[id].icon} โควตา${PT[id].name} ${have}/${need}</span>`}).join('')}</div>`:''}
   <div class="deltas">${FACS.map(f=>{const v=Math.round(G.fac[f.id]),posts=POSTS.filter(P=>G.cab[P.id]&&G.cab[P.id].from===f.id).length;return `<span class="d ${v<35?'bad':v<45?'warnd':'good'}">${f.i} ${f.n.replace('มุ้ง','')} พอใจ ${v}${v<35?' 🔴 จะโหวตสวน':v<45?' 🟠 เริ่มไม่พอใจ':''} · เก้าอี้ ${posts}/${(facExp()[f.id]||0)}</span>`}).join('')}</div>
   <div class="row" style="gap:6px;margin:6px 0 8px"><button class="u-f1 btn red" data-cabrec="1">✨ ปรับตามคำแนะนำเลขาฯ</button><button class="u-f1 btn ghost" data-cabfull="1">🔄 ปรับเอง</button></div>
   <div class="pcplan ${Object.entries(cabFxTotal()).reduce((a,[k,v])=>a+(k==='cor'?-v:v),0)<0?'bad':'ok'}">👔 <b>ผลงาน ครม. รวมต่อปี:</b> ${Object.entries(cabFxTotal()).filter(([,v])=>Math.round(v*10)).map(([k,v])=>`${STATS[k].i}${v>0?'+':''}${Math.round(v*10)/10}`).join(' · ')||'เสมอตัว'}<br><small>รัฐมนตรีฝีมือ 4–5 ดาวทำให้ค่าของกระทรวงนั้นขึ้นทุกปี ฝีมือ 1–2 ดาวทำให้ลดทุกปี ส่วนคนที่เสี่ยงอื้อฉาว 25% ขึ้นไปดันคอร์รัปชันขึ้น แต่ถ้าปลดคนของมุ้งหรือพรรคร่วม กลุ่มนั้นจะไม่พอใจ</small></div>
   <div class="ptable">${POSTS.map(P=>{const c=G.cab[P.id];return `<div class="prow"><div class="ptop"><b>${P.n}</b><small>${c.name}</small></div>
     <div class="cabrow"><span class="ctag ${c.from}">${FROMN[c.from]}</span><span>ฝีมือ ${'★'.repeat(c.sk)}${'☆'.repeat(5-c.sk)}</span><span class="${c.sc>=.25?'noq':c.sc<=.1?'okq':''}">เสี่ยงอื้อฉาว ${Math.round(c.sc*100)}%</span><span class="mfx">ผลต่อปี: ${Object.entries(minFx(c,P.id)).filter(([,v])=>+v).map(([k,v])=>`<b class="${(k==='cor'?-v:v)>0?'okq':(k==='cor'?-v:v)<0?'noq':''}">${STATS[k].i}${v>0?'+':''}${v}</b>`).join(' ')||'—'}</span><button class="btn mbtn cabbtn" data-cab="${P.id}">เปลี่ยนคน</button></div></div>`}).join('')}</div>
   <h3>🏠 มุ้งในพรรคของท่าน</h3>
   <p class="sechint">ถ้าความพอใจต่ำกว่า 35 ส.ส.ของมุ้งจะเริ่มโหวตแตกแถว ถ้าต่ำกว่า 30 อาจแยกตัวไปซบพรรคอื่น</p>
   <div class="ptable">${FACS.map(f=>{const v=Math.round(G.fac[f.id]),posts=POSTS.filter(P=>G.cab[P.id]&&G.cab[P.id].from===f.id).length;return `<div class="prow"><div class="ptop"><b>${f.i} ${f.n}</b><small>${Math.round(G.seats.gov*G.facShare[f.id])} ที่นั่ง · เก้าอี้ ${posts}/${(facExp()[f.id]||0)} · พอใจ <b class="${v<35?'noq':v>=60?'okq':''}">${v}</b></small></div>
     <div class="bar hbar"><i style="width:${v}%;background:${v<35?'#c0392b':v<50?'#d49a2a':'#6fae6a'}"></i></div><div class="plike">${f.d} · 👍 ${f.likes.map(k=>TAGS[k]).join(' ')} · 👎 ${f.hates.map(k=>TAGS[k]).join(' ')}</div></div>`}).join('')}</div>
   <h3>🏢 ระบบราชการ</h3>
   <div class="bar hbar" style="height:9px"><i style="width:${G.bureau}%;background:${G.bureau<35?'#c0392b':G.bureau>=60?'#6fae6a':'#c9a24a'}"></i></div>
   <p class="sechint">ประสิทธิภาพ ${Math.round(G.bureau)}/100 · งบกระทรวงได้ผล ×${bureauMult().toFixed(2)}${G.bureau<35?' · ⚠️ ข้าราชการเกียร์ว่าง โครงการเสี่ยงล่าช้าและได้ผลไม่เต็มที่':''}</p>
   ${G.heir?`<p class="sechint">ทายาททางการเมือง: ${esc(G.heir)}</p>`:''}`;
  if(yearTab==='gov') body = `
   <div class="tabdiv">🏛️ อำนาจรัฐและการปฏิรูป</div>
   <h3>🪖👑 ดุลอำนาจกองทัพกับสถาบัน</h3>
   <div class="u-h10 bar hbar"><i style="width:${G.milRoy}%;background:${G.milRoy>=70?'#c0392b':G.milRoy>=55?'#d49a2a':'#6fae6a'}"></i></div>
   <p class="sechint">ความใกล้ชิด ${Math.round(G.milRoy)}/100 · ${G.milRoy>=70?'<b class="noq">อันตราย: กองทัพอาจรัฐประหารโดยอ้างการปกป้องสถาบัน</b>':G.milRoy>=55?'เริ่มเอียง ควรถ่วงดุล':'สมดุล'} · การอ้างสถาบันและการพึ่งกองทัพจะเพิ่มความใกล้ชิด ส่วนการปฏิรูปกองทัพให้อยู่ใต้รัฐบาลพลเรือนจะลดลง</p>
   <div class="al ${G.antiCoup>=1?'ok':G.antiCoup>0?'warn':'bad'}">${G.antiCoup>=1?'🛡️ รัฐธรรมนูญระบุว่ารัฐประหารเป็นกบฏทุกกรณี โอกาสถูกยึดอำนาจลดลงมาก และถ้ายึด ก็มีโอกาสล้มเหลว':G.antiCoup>0?'🛡️ รัฐธรรมนูญห้ามคณะรัฐประหารนิรโทษกรรมตัวเอง (ป้องกันได้บางส่วน)':'⚠️ ยังไม่มีบทบัญญัติต้านรัฐประหาร รอเหตุการณ์ "แก้รัฐธรรมนูญ: รัฐประหารคือกบฏแผ่นดิน"'}</div>
   ${bigReformPanel()}
   ${failPanel()}
   ${rrefPanel()}
   ${senPanel()}
   <div class="tabdiv">🗳️ สภา พรรค และฐานเสียง</div>
   <h3>🏛️ สภาและฝ่ายค้าน</h3>
   ${parlBar()}
   <div class="kv"><div><small>สถานะ</small><b>${houseLabel()}</b></div><div><small>เสียงที่เชื่อถือได้</small><b>${Math.round(effSeats())}</b></div><div><small>ร่างผ่านสภา</small><b>${Math.round(passChance()*100)}%</b></div><div><small>ตัวคูณทุน</small><b>×${seatMult()}</b></div></div>
   <p class="sechint">ที่นั่งคงที่จนถึงการเลือกตั้ง ส่วนโพลเปลี่ยนตามการตัดสินใจ ถ้าพรรคไหนโกรธมาก จะหาเรื่องที่สร้างความเดือดร้อนจริงมาโจมตี และพรรคร่วมอาจถอนตัว</p>
   ${partyPanel()}
   <h3>🗺️ ฐานเสียงรายภูมิภาค</h3>
   <p class="sechint">ทุ่มให้ภาคหนึ่ง ภาคอื่นจะน้อยใจ (ยกเว้นการได้มรดกโลก เพราะเป็นหน้าตาของทั้งประเทศ) ผลจะไปปรากฏในจำนวน ส.ส.เขตเมื่อเลือกตั้ง (ตัวเลขเขตประมาณจากปี 2566)</p>
   ${regionPanel()}
   <p class="u-mt8 sechint">🏷️ จังหวัดทั้งหมด ${77+G.provs.length} จังหวัด${G.provs.length?` · ตั้งใหม่ในรัฐบาลนี้: ${G.provs.map(p=>`${esc(p.name)} (${RG[p.r].n}, ปี ${p.year})`).join(', ')} · ค่าบริหารจังหวัดใหม่ ${Math.round(G.provs.length*0.4*10)/10} เงินคลังต่อปี · ยิ่งตั้งมาก ยิ่งมีอำเภอขอแยกตาม`:' · ยังไม่มีการตั้งจังหวัดใหม่'}${(G.provQ||[]).filter(q=>q.type==='again').length?` · รอผลศึกษา: ${G.provQ.filter(q=>q.type==='again').map(q=>q.c.n+' (ปี '+q.due+')').join(', ')}`:''}</p>
   <h3>📢 กลุ่มพลังทางสังคม</h3>
   <p class="sechint">ถ้าแรงกดดันถึง 60 กลุ่มจะเริ่มเคลื่อนไหว ถ้าถึง 75 จะกัดกร่อนเสถียรภาพทุกปี</p>
   ${groupPanel()}
   <div class="tabdiv">🛡️ ความปลอดภัยและคุณภาพชีวิต</div>
   ${crimePanel()}
   ${envPanel()}
`;
  if(yearTab==='intl') body = `
   <p class="sechint">🌐 การเยือนต่างประเทศ ความร่วมมือระดับภูมิภาค จุดยืน เพื่อนบ้าน และคู่แข่งการพัฒนา</p>
   ${tripPanel()}
   <h3>🌐 จุดยืนระหว่างประเทศ</h3>
   <div class="prow coal"><div class="ptop"><b>${ALIGN[G.align].i} ${ALIGN[G.align].n}</b></div><div class="plike">💪 ${ALIGN[G.align].s}<br>⚠️ ${ALIGN[G.align].w}<br>จะเปลี่ยนได้ก็ต่อเมื่อมีเหตุการณ์โลกผันผวน</div></div>
   <h3>🤝 ความสัมพันธ์กับเพื่อนบ้านและคู่ค้า</h3>
   <div class="ptable">${NEIGH.map(n=>{const v=Math.round(G.rel[n.id]);return `<div class="prow"><div class="ptop"><b>${n.i} ${n.n}${n.partner?' <small class="hsub">(คู่ค้าอาเซียน ไม่มีพรมแดนติดกัน)</small>':''}</b><small>${v>=70?'แนบแน่น':v>=50?'ปกติ':v>=30?'ตึงเครียด':'<span class="noq">วิกฤต</span>'} · ${v}/100</small></div><div class="bar hbar"><i style="width:${v}%;background:${v<30?'#c0392b':v<50?'#d49a2a':'#6fae6a'}"></i></div></div>`}).join('')}</div>
   <p class="sechint">ความสัมพันธ์ที่ดีช่วยการค้าชายแดนทุกปี ถ้าความสัมพันธ์กับกัมพูชาต่ำกว่า 25 จะเสี่ยงปะทะชายแดน ข้อพิพาทศิลปะและวัฒนธรรมจะออกมาตามนโยบายวัฒนธรรมที่ท่านตั้งไว้ในแท็บนโยบาย</p>
   <h3>🏁 คู่แข่งการพัฒนา <small class="hsub">ไทยอันดับ ${rivalRank()} จาก 6</small></h3>
   <div class="ptable">${[{id:'th',n:'ไทย',i:'🇹🇭',v:thaiComp(),imd:26,gdp:2.4},...RIVALS.map(r=>({...r,v:Math.round(G.rival[r.id])}))].sort((a,b)=>b.v-a.v).map((r,i)=>`<div class="prow ${r.id==='th'?'coal':''}"><div class="ptop"><b>${i+1}. ${r.i} ${r.n}</b><small style="margin-left:auto">${r.v}</small></div><div class="rvdata">ข้อมูลจริง: IMD 2026 อันดับ ${r.imd} จาก 70 · GDP ปี 2025 โต ${r.gdp.toFixed(1)}%</div><div class="bar hbar"><i style="width:${r.v}%;background:${r.id==='th'?'#2f5a6b':'#a89878'}"></i></div>${r.edges?`<div class="edges">${r.edges.map(e=>`<span class="edge">💪 ${e.n}</span>`).join('')}</div>`:'<div class="edges"><span class="edge th">ประเทศของท่าน: เพิ่มคะแนนด้วยเศรษฐกิจ ความเชื่อมั่นโลก ความโปร่งใส และงบการศึกษา วิจัย อุตสาหกรรม ดิจิทัล</span></div>'}</div>`).join('')}</div>
   <p class="sechint">ที่มาของตัวเลข: ค่าเริ่มต้นอิงอันดับ IMD อันดับขีดความสามารถในการแข่งขันโลก 2026 (70 ประเทศ) ทุก 1 อันดับเท่ากับ 0.5 แต้ม โดยให้ไทยเป็นจุดอ้างอิง ส่วนสิงคโปร์ซึ่งอยู่อันดับ 1 ของโลก ตั้งไว้ที่ 82 ความเร็วการพัฒนาต่อปีอิงอัตราการเติบโต GDP จริงเฉลี่ยปี 2024–2025 ของแต่ละประเทศ ส่วนไทยไม่มีค่าตายตัว ขึ้นกับการตัดสินใจของท่าน</p>
   <p class="sechint">ทุกประเทศพัฒนาขึ้นเองทุกปี ถ้าไทยแซงประเทศไหน เศรษฐกิจจะได้แรงหนุน ถ้าตามหลัง ทุนต่างชาติจะไหลไปประเทศนั้น ความสามารถในการแข่งขันของไทยมาจากเศรษฐกิจ ความเชื่อมั่นโลก ความโปร่งใส และงบด้านการศึกษา วิจัย อุตสาหกรรม และดิจิทัล ความร่วมมือกับเวียดนามและมาเลเซียทำให้พัฒนาไปพร้อมกันได้ อันดับยังมีผลกับเรื่องอื่นด้วย ถ้าไทยอยู่อันดับ 1–2 นักท่องเที่ยวและคอนเสิร์ตระดับโลกจะมาบ่อยขึ้น และภาพลักษณ์กับความเชื่อมั่นโลกจะดีขึ้นทุกปี ถ้าตกไปอันดับ 4 ขึ้นไป ทุนต่างชาติ ทัวร์ และคอนเสิร์ตจะย้ายไปประเทศอื่น ส่วนการชิงเจ้าภาพโอลิมปิก ฟุตบอลโลก และเวิลด์เอ็กซ์โป จะต้องแข่งกับคู่แข่งที่แข็งที่สุด</p>
   <h3>🌏 ความร่วมมือระดับภูมิภาค <small class="hsub">ทำแล้ว ${G.coop.length}/${REGCOOP.length}</small></h3>
   <div class="mgrid">${REGCOOP.map(Rc=>{const st=coopStatus(Rc);return `<div class="mcard ${st==='done'?'win':''}"><div class="mhead"><span class="micon">${Rc.i}</span><div><b>${Rc.n}</b><small>🎖️${Rc.cost.pc} · 💸${Rc.cost.cash}</small></div></div><p>${Rc.d}</p><div class="mreq">${Object.entries(Rc.rel||{}).map(([k,v])=>`${NB[k].i}+${v}`).join(' ')}${Rc.al&&Rc.al[G.align]?' · มีผลกับจุดยืน'+ALIGN[G.align].i:''}</div>${st==='ok'?`<button class="btn mbtn" data-coop="${Rc.id}">เริ่มความร่วมมือ</button>`:(st==='done'?'<div class="mst">ดำเนินการแล้ว</div>':st==='blocked'?lockBox('ขัดกับนโยบายวัฒนธรรมแบบชาตินิยมที่ท่านเลือกไว้ ถ้าจะทำ ให้เปลี่ยนนโยบายศิลปวัฒนธรรมในแท็บนโยบายก่อน'):lockBox(whyPC(Rc.cost.pc)))}</div>`}).join('')}</div>`;
  if(yearTab!=='sum' && !G.preElection) body = tabTodo(yearTab, recs) + body;
  $app.innerHTML = hud(d?d.before:undefined, d?d.pcBefore:undefined) + `<div class="sheet fade">
   <div class="u-tc"><small class="pgkick">${d?'ผ่านไปอีกหนึ่งปีงบประมาณ':'วันแรกในทำเนียบรัฐบาล'}</small>
   <h2 class="pgtitle">ปีที่ ${G.year} ของรัฐบาล</h2>
   <div class="termbar">${[1,2,3,4].map(t=>`<span class="${t<term?'past':t===term?'now':''}">สมัย ${t}</span>`).join('')}</div>
   ${G.year%4===0?`<div class="u-mt8 al warn">🗳️ ปีสุดท้ายของสมัย ${term} จะมีการหาเสียงและเลือกตั้งปลายปี</div>`:''}
   ${d?`<div class="u-jc u-mt8 deltas">${deltaChips(d.before, d.done&&d.done.length?d.done[0].before:G.s, d.pcBefore, G.pc)}</div>`:''}</div>
   ${(d&&d.done&&d.done.length)?d.done.map(x=>`<div class="mresult ${x.q<0?'lose':'win'}"><div class="big">${x.P.icon}</div><small>โครงการพัฒนาชาติสร้างเสร็จ</small><h2>${esc(x.h||x.P.done.h)}</h2>${x.r?`<p>${esc(x.r)}</p>`:x.q<0?'<p>แต่ปัญหาระหว่างก่อสร้างทำให้ได้ผลแค่ครึ่งเดียว และไม่ได้ผลประโยชน์รายปี</p>':''}<div class="u-jc deltas">${deltaChips(x.before,x.after)}</div></div>`).join(''):''}
   ${hostBanner()}
   <div class="tabs" id="ytabs" style="grid-template-columns:repeat(${tabs.length+1},1fr)">${tabs.map(([id,ic,n,c])=>`<button class="tab ${yearTab===id?'on':''}" data-tab="${id}"><span>${ic}</span>${n}${c?`<i>${c}</i>`:''}</button>`).join('')}</div>
   <div class="tabbody fade">${body}</div>
   <button class="u-w100 btn cta" id="nx">▶ เปิดแฟ้มวาระประจำปี</button></div>`;
  if(G.flash) toast(G.flash); G.flash=null; setHudH(); sectionize(yearTab);
  const keep = ()=>{ const t=document.getElementById('ytabs'); return t?t.getBoundingClientRect().top+window.scrollY-120:0; };
  const rerender = ()=>{ const y=window.scrollY; renderYear(d); window.scrollTo(0,y); };
  if(yearTab==='bud'&&!(typeof budFirstY==='function'&&budFirstY())) G.budYear=G.year;
  $app.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{ yearTab=b.dataset.tab; renderYear(d); window.scrollTo({top:keep(),behavior:'auto'}); });
  $app.querySelectorAll('.mbtn[data-m]').forEach(b=>b.onclick=()=>{ const id=b.dataset.m; if(HOSTREQ[id]) return siteModal(id, site=>{ if(launchMission(id)){ assignSite(id,site); return modelModal(id,site,m=>{ applyModel(id,m); if(G.over) return renderEnd(); rerender(); }); } if(G.over) return renderEnd(); rerender(); }, d); launchMission(id); if(G.over) return renderEnd(); rerender(); });
  $app.querySelectorAll('.kbtn').forEach(b=>b.onclick=()=>renderParkConfig(b.dataset.k, d));
  $app.querySelectorAll('[data-bm]').forEach(b=>b.onclick=()=>{ G.bud[b.dataset.bm]=+b.dataset.bl; rerender(); });
  $app.querySelectorAll('[data-cab]').forEach(b=>b.onclick=()=>{ cabSel=Object.fromEntries(POSTS.map(P=>[P.id,P.id===b.dataset.cab?'expert':'keep'])); cabForm(()=>{ const y=window.scrollY; renderYear(d); window.scrollTo(0,y); }, 'ปรับคณะรัฐมนตรี', true); });
  $app.querySelectorAll('[data-cult]').forEach(b=>b.onclick=()=>{ G.cult=b.dataset.cult; promiseTrigger('cult:'+G.cult); rerender(); });
  $app.querySelectorAll('[data-coop]').forEach(b=>b.onclick=()=>{ startCoop(b.dataset.coop); if(G.over) return renderEnd(); rerender(); });
  $app.querySelectorAll('[data-uiall]').forEach(b=>b.onclick=()=>{ uiAll=!uiAll; try{localStorage.setItem('pm_uiAll',uiAll?'1':'0')}catch(e){} if(!uiAll && yearTab!=='sum' && !recs.some(r=>r.tab===yearTab)) yearTab='sum'; renderYear(d); window.scrollTo({top:keep()}); });
  $app.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{ yearTab=b.dataset.go; const sec=b.dataset.sec, el=b.dataset.el; renderYear(d); window.scrollTo({top:keep()});
    if(el && goEl(el)) return;
    if(sec){ const det=[...document.querySelectorAll('details.sec')].find(x=>x.querySelector('h3')&&x.querySelector('h3').textContent.trim().startsWith(sec)); if(det){ det.open=true; det.dispatchEvent(new Event('toggle')); const tgt=[...det.querySelectorAll('.secbody .opt,.secbody .mcard,.secbody .prow,.secbody button')].find(e=>!e.classList.contains('cant')&&!e.disabled&&!e.classList.contains('coal')); if(tgt){ const sel=null; setTimeout(()=>{ window.scrollTo({top:tgt.getBoundingClientRect().top+window.scrollY-stickyOff(),behavior:'smooth'}); tgt.classList.add('flashme'); setTimeout(()=>tgt.classList.remove('flashme'),2400); },80); return; } setTimeout(()=>window.scrollTo({top:det.getBoundingClientRect().top+window.scrollY-230,behavior:'smooth'}),50); } } });
  $app.querySelectorAll('[data-hsite]').forEach(b=>b.onclick=()=>{ const id=b.dataset.hsite, H=G.hostEv[id]; siteModal(id,site=>{ assignSite(id,site); const h=hostOf(id); if(h) h.need=Math.min(100,Math.max(20,HOSTREQ[id]+HOSTCON[H.con].needD)); H.site=site; modelModal(id,site,m=>{ applyModel(id,m); renderYear(null); }); },null); });
  $app.querySelectorAll('[data-prison]').forEach(b=>b.onclick=()=>{ prisonInvest(); rerender(); });
  $app.querySelectorAll('[data-rel]').forEach(b=>b.onclick=()=>{ relAct(b.dataset.rel); rerender(); });
  $app.querySelectorAll('[data-bigref]').forEach(b=>b.onclick=()=>{ if(b.classList.contains('cant')) return; refSubmit('big',b.dataset.bigref); rerender(); });
  $app.querySelectorAll('[data-loan]').forEach(b=>b.onclick=()=>{ takeLoan(b.dataset.loan,+b.dataset.lp); checkCollapse(); if(G.over) return renderEnd(); rerender(); });
  $app.querySelectorAll('[data-acc]').forEach(b=>b.onclick=()=>{ accelSite(b.dataset.acc,!!b.dataset.big); checkCollapse(); if(G.over) return renderEnd(); rerender(); });
  $app.querySelectorAll('[data-hsr]').forEach(b=>b.onclick=()=>hsrModal(()=>{ checkCollapse(); if(G.over) return renderEnd(); rerender(); }));
  $app.querySelectorAll('[data-inf]').forEach(b=>b.onclick=()=>infraFlow(b.dataset.inf,b.dataset.iid,()=>{ checkCollapse(); if(G.over) return renderEnd(); rerender(); }));
  $app.querySelectorAll('[data-senref]').forEach(b=>b.onclick=()=>{ if(b.classList.contains('cant')) return; refSubmit('sen',b.dataset.senref); rerender(); });
  $app.querySelectorAll('[data-gigboost]').forEach(b=>b.onclick=()=>{ gigBoost(+b.dataset.gigboost); rerender(); });
  $app.querySelectorAll('[data-vac]').forEach(b=>b.onclick=()=>{ window.scrollTo(0,0); renderVacation(); });
  $app.querySelectorAll('[data-wk]').forEach(b=>b.onclick=()=>{ if(b.dataset.wk==='plan'){ if(b.classList.contains('cant')||!restOk()||G.pc<2) return; wkSel={r:null,p:null}; window.scrollTo(0,0); renderWeekend(); return; } doWeekend(b.dataset.wk); rerender(); });
  $app.querySelectorAll('[data-nosal]').forEach(b=>b.onclick=()=>{ doNosal(b.dataset.nosal); rerender(); });
  $app.querySelectorAll('[data-trip]').forEach(b=>b.onclick=()=>tripModal(()=>{ checkCollapse(); if(G.over) return renderEnd(); rerender(); }));
  $app.querySelectorAll('[data-raud]').forEach(b=>b.onclick=()=>{ doRAud(b.dataset.raud); checkCollapse(); if(G.over) return renderEnd(); rerender(); });
  $app.querySelectorAll('[data-gonx]').forEach(b=>b.onclick=()=>{ const n=document.getElementById('nx'); if(n) n.scrollIntoView({behavior:'smooth',block:'center'}); n&&n.classList.add('pulse'); });
  if(d!==undefined) minReport();
  if(d && (G.worldMsg||[]).length && G.worldShown!==G.year){ G.worldShown=G.year; G.worldMsg.filter(x=>/แซง|ติดหล่ม|ชะลอ|สงคราม/.test(x)).slice(0,2).forEach(x=>toast('🌏 '+x)); }
  $app.querySelectorAll('[data-evote]').forEach(b=>b.onclick=()=>{ doEvote(); checkCollapse(); if(G.over) return renderEnd(); rerender(); });
  $app.querySelectorAll('[data-cabrec]').forEach(b=>b.onclick=()=>{ cabSel=cabRecSel(); cabForm(()=>{ const y=window.scrollY; renderYear(d); window.scrollTo(0,y); }, 'ปรับ ครม. ตามคำแนะนำเลขาฯ (แก้ได้ก่อนยืนยัน)', true); });
  $app.querySelectorAll('[data-cabfull]').forEach(b=>b.onclick=()=>{ cabSel=null; cabForm(()=>{ const y=window.scrollY; renderYear(d); window.scrollTo(0,y); }, 'ปรับคณะรัฐมนตรี', true); });
  $app.querySelectorAll('[data-mg]').forEach(b=>b.onclick=()=>{ doMG(b.dataset.mg); checkCollapse(); if(G.over) return renderEnd(); rerender(); });
  $app.querySelectorAll('[data-rref]').forEach(b=>b.onclick=()=>{ if(b.classList.contains('cant')) return; refSubmit('roy',b.dataset.rref); rerender(); });
  $app.querySelectorAll('[data-adv]').forEach(b=>b.onclick=()=>{ advAct(b.dataset.adv,+b.dataset.ai); if(G.over) return renderEnd(); rerender(); });
  $app.querySelectorAll('[data-prdc]').forEach(b=>b.onclick=()=>{ doPRDC(b.dataset.prdc); if(G.over) return renderEnd(); rerender(); });
  $app.querySelectorAll('[data-media]').forEach(b=>b.onclick=()=>{ G.media=b.dataset.media; rerender(); });
  $app.querySelectorAll('[data-visit]').forEach(b=>b.onclick=()=>{ visit(b.dataset.visit, !!b.dataset.big); rerender(); });
  $app.querySelectorAll('[data-borrow]').forEach(b=>b.onclick=()=>{ borrow(); rerender(); });
  $app.querySelectorAll('[data-repay]').forEach(b=>b.onclick=()=>{ repay(); rerender(); });
  $app.querySelectorAll('[data-tx]').forEach(b=>b.onclick=()=>{ setTax('tax',b.dataset.tx,+b.dataset.tl); checkCollapse(); if(G.over) return renderEnd(); rerender(); });
  $app.querySelectorAll('[data-ic]').forEach(b=>b.onclick=()=>{ setTax('inc',b.dataset.ic,+b.dataset.il); checkCollapse(); if(G.over) return renderEnd(); rerender(); });
  $app.querySelectorAll('[data-nm]').forEach(b=>b.onclick=()=>{ nmModal(b.dataset.nm,()=>rerender()); });
  $app.querySelectorAll('[data-mega]').forEach(b=>b.onclick=()=>{ megaModal(()=>rerender()); });
  $app.querySelectorAll('[data-fe]').forEach(b=>b.onclick=()=>{ setFest(b.dataset.fe, +b.dataset.lv); if(G.over) return renderEnd(); rerender(); });
  $app.querySelectorAll('button[data-f]').forEach(b=>b.onclick=()=>{ if(b.classList.contains('cant')) return; promBillAdd(b.dataset.f); rerender(); });
  $app.querySelectorAll('.pbtn').forEach(b=>b.onclick=()=>{ const id=b.dataset.p; if(HOSTREQ[id]) return siteModal(id, site=>{ if(startProject(id)){ assignSite(id,site); return modelModal(id,site,m=>{ applyModel(id,m); if(G.over) return renderEnd(); rerender(); }); } if(G.over) return renderEnd(); rerender(); }, d); startProject(id); if(G.over) return renderEnd(); rerender(); });
  document.getElementById('nx').onclick=()=>{
    if(G.preElection){ G.budYear=G.year; G.advSeen=G.year; }
    if(G.advSeen!==G.year && advIssues().some(I=>I.lv==='crit'&&!advDone(I.id))) return advReminder(d);
    if(G.budYear!==G.year) return budgetReminder(d);
    const bg=budgetBillGate(); if(bg&&bg.ev) G.turnEvents.unshift(bg.ev);
    const go=()=>{ const co=cutObjection(); if(co) G.turnEvents.unshift(co); evIndex=0; yearTab='sum'; renderEvent(); };
    if(bg) return bbModal(!!bg.pass, bg.pass?bg.pr:bbChance(0), go);
    go(); };
  $app.querySelectorAll('[data-budgo]').forEach(b=>b.onclick=()=>{ yearTab='bud'; Object.keys(secOpen).forEach(k=>{ if(k.startsWith('bud:💰')) delete secOpen[k]; }); renderYear(d); window.scrollTo({top:keep()}); });
  $app.querySelectorAll('[data-budkeep]').forEach(b=>b.onclick=()=>{ G.budYear=G.year; rerender(); });
}
function sectionize(tab){
  const tb=$app.querySelector('.tabbody'); if(!tb || tab==='sum') return;
  const hs=[...tb.children].filter(e=>e.tagName==='H3'); if(hs.length<3) return;
  const keys=[];
  hs.forEach((h,i)=>{
    const title=(h.childNodes[0]?.textContent||'').trim(), key=tab+':'+title;
    const det=document.createElement('details'); det.className='sec';
    const def=(SEC_DEF[tab]||[]).some(p=>title.startsWith(p)) || (!SEC_DEF[tab] && i===0); /* b230: มือถือเปิดไว้หัวข้อเดียวในแท็บการเมือง */ const phone=tab==='gov'&&typeof innerWidth==='number'&&innerWidth<700;
    det.open = key in secOpen ? secOpen[key] : phone ? title.includes('สภาและฝ่ายค้าน') : def;
    const sum=document.createElement('summary'); h.parentNode.insertBefore(det,h); sum.appendChild(h); det.appendChild(sum);
    const body=document.createElement('div'); body.className='secbody'; det.appendChild(body);
    let n=det.nextSibling; while(n && !(n.nodeType===1 && (n.tagName==='H3'||n.classList.contains('tabdiv')))){ const nx=n.nextSibling; body.appendChild(n); n=nx; }
    det.addEventListener('toggle',()=>{ secOpen[key]=det.open; });
    keys.push([key,det]);
  });
  const bar=document.createElement('div'); bar.className='secbar';
  bar.innerHTML=`<span>${hs.length} หัวข้อ · แตะหัวข้อเพื่อขยายหรือย่อ</span><button data-sa="1">ขยายทั้งหมด</button><button data-sa="0">ย่อทั้งหมด</button>`;
  tb.insertBefore(bar, tb.firstChild);
  bar.querySelectorAll('button').forEach(b=>b.onclick=()=>keys.forEach(([k,d])=>{ d.open=b.dataset.sa==='1'; secOpen[k]=d.open; }));
}

function renderEnd(){
  const dev = isDeveloped();
  const key = G.over || 'slow';
  const di = devIndex();
  const tagsOnly = Object.entries(G.tags).filter(([k])=>TAGS[k]);
  const yearsServed = Math.min(G.year, TOTAL_YEARS)-(G.oppDone?4:0); /* b182: หลังเป็นฝ่ายค้าน นับเฉพาะปีที่เป็นรัฐบาล */
  const fullTerm = !G.over && G.year>TOTAL_YEARS;
  const N = pmNick();
  const tenure = fullTerm ? `<p class="tenure ok">✅ ท่านดำรงตำแหน่งครบ 4 สมัย 16 ปี</p>` : `<p class="tenure bad">⛔ ท่านพ้นตำแหน่งในปีที่ ${yearsServed} (สมัยที่ ${Math.ceil(yearsServed/4)}) ไปไม่ถึงเป้าหมาย 4 สมัย</p>`;
  let banner;
  if(fullTerm){ /* ครบวาระ: ตอนจบเป็นแบบของแนวทางที่เลือก · ประเทศพัฒนาแล้วเป็นตอนจบพิเศษซ้อนได้ */
    const Q=endGrade(), W=Q.Z.X.W, ok=Q.g[0]!=='B';
    banner = `<div class="end-banner good"><div class="big">${W.i}${dev?'🇹🇭':''}</div><h1>${W.n}</h1><h3>${dev?'ตอนจบพิเศษ: ประเทศพัฒนาแล้ว':ok?'ประเทศในแบบของท่าน':'ประเทศในแบบของท่าน ที่ยังไปไม่สุด'}</h3><p>${ok?W.ok:W.mid}</p>${dev?`<p>และไทยก้าวข้ามกับดักรายได้ปานกลางได้ในรัฐบาลของ ${esc(G.name)}</p>`:''}</div>`;
  } else {
    const c = COLLAPSE[key];
    banner = `<div class="end-banner bad"><div class="big">${c.icon}</div><h1>${ENDHEAD[key]||'สิ้นสุดการดำรงตำแหน่ง'}</h1><h3 style="margin:4px 0 8px">${c.t}</h3><p>${c.d}</p></div>`;
  }
  const tagRows = tagsOnly.map(([k,v])=>`<span class="d">${TAGS[k]} × ${v}</span>`).join('');
  const mRows = Object.entries(G.mDone).map(([id,v])=>`<span class="d ${v==='win'?'good':'bad'}">${MD[id].icon} ${MD[id].title}: ${v==='win'?'สำเร็จ':'ล้มเหลว'}</span>`).join('') || '<span class="d">ไม่ได้ทำภารกิจใหญ่</span>';
  const pRows = Object.entries(G.pDone).map(([id,v])=>`<span class="d ${v.q<0?'bad':'good'}">${PD[id].icon} ${PD[id].title}</span>`).join('') || '<span class="d">ไม่ได้สร้างโครงการใด</span>';
  const prom = `<p class="u-my6 sechint">📜 สัญญาหาเสียงตลอดวาระ: ทำแล้ว ${G.kept+(G.promises||[]).filter(p=>p.done).length} ข้อ · ผิดสัญญา ${G.broken} ข้อ · ความน่าเชื่อถือสุดท้าย ${G.trust}</p>`;
  $app.innerHTML = hud() + `<div class="sheet fade endsheet">${banner}${tenure}
   <div class="news endnick"><small>บันทึกประวัติศาสตร์ · ฉายาที่คนไทยจดจำ</small><h2>"${esc(N.n)}"</h2><p>${esc(N.why)}</p></div>
   <div id="endtr" hidden>${termReport(0,true,G.career)}</div>
   <details class="endsec" open><summary>🧭 ประเทศที่ท่านทิ้งไว้</summary><div id="es_country"></div><p class="sechint">ดำรงตำแหน่ง ${yearsServed} ปี${G.overreachTotal?` · ฝืนใช้ทุนการเมืองเกินตัวรวม ${G.overreachTotal}`:''}</p></details>
   <details class="endsec" open><summary>🏆 ผลงาน</summary><div id="es_good"></div><h4>ภารกิจใหญ่</h4><div class="deltas">${mRows}</div><h4>โครงการพัฒนาชาติที่สร้างเสร็จ</h4><div class="deltas">${pRows}</div>${lateBuiltHtml()}${sloganEnd()}${prom}</details>
   <details class="endsec"><summary>🕳️ จุดที่ติดหล่ม</summary><div id="es_bad"></div></details>
   <details class="endsec" open><summary>🗣️ เสียงของผู้คน</summary><div id="es_sec"></div><div id="es_voice"></div>${memoriesHtml()}</details>
   <details class="endsec"><summary>🏛️ การเมืองและสไตล์การปกครอง</summary><h4>สภาวันสุดท้าย</h4>${parlBar()}<h4>สไตล์การปกครอง</h4><div class="deltas">${tagRows||'<span class="d">ยังไม่มีแนวทางเด่น</span>'}</div></details>
   <details class="endsec"><summary>🏅 ทำเนียบตำนาน</summary>${legendBoard()}${longestBoard()}</details>
   <details class="endsec"><summary>📜 เส้นทางการตัดสินใจ (${G.log.length} เรื่อง)</summary><div class="log">${G.log.map(l=>`<div><b>ปี ${l.year} · ${esc(l.ev)}</b><br>${TAGS[l.k]||({project:'🏗️',campaign:'📣',promise:'✅',broken:'❌'}[l.k]||'🏅')} ${esc(l.ch)}${l.ok?'':' <i style="color:var(--red)">(ล้มเหลว)</i>'}</div>`).join('')}</div></details>
   <div class="row"><button class="u-f1 btn red" id="again">เริ่มต้นใหม่</button></div></div>`;
  endSplit();
  window.scrollTo({top:0,behavior:'smooth'});
  document.getElementById('again').onclick=()=>renderStart();
}
function facCards(){ return FACS.map(f=>{ const v=Math.round(G.fac[f.id]), posts=POSTS.filter(P=>G.cab[P.id]&&G.cab[P.id].from===f.id).length, exp=(facExp()[f.id]||0), seats=Math.round(G.seats.gov*G.facShare[f.id]);
  return `<div class="prow fcard"><div class="fch"><b>${f.i} ${f.n}</b><span class="fsat ${v<35?'bad':v>=60?'ok':'mid'}">พอใจ ${v}</span></div><div class="bar hbar"><i style="width:${v}%;background:${v<35?'#c0392b':v<50?'#d49a2a':'#6fae6a'}"></i></div>
   <div class="facst ${v<30?'x':v<35?'bad':v<45?'warn':'ok'}">${v<30?'⛔ อาจแยกตัวไปซบพรรคอื่น':v<35?'🔴 เริ่มโหวตสวนในสภา':v<45?'🟠 เริ่มไม่พอใจ':'😊 พอใจ'}</div><div class="fchips"><span>🪑 ${seats} ที่นั่ง</span><span class="${posts<exp?'lack':''}">👔 เก้าอี้ ${posts}/${exp}${posts<exp?` · ขาด ${exp-posts}`:' ✅'}</span></div><p class="fdesc">${f.d}</p>
   <div class="ftags"><small>👍 ชอบ</small>${f.likes.map(k=>`<span class="tg ok">${TAGS[k]}</span>`).join('')}</div><div class="ftags"><small>👎 ไม่ชอบ</small>${f.hates.map(k=>`<span class="tg bad">${TAGS[k]}</span>`).join('')}</div></div>`; }).join(''); }

/* ---- โครงการระยะยาว: เป็นหมวดสุดท้ายของโครงการพัฒนาชาติ ---- */
function rpCards(){ return `<div class="catdiv" id="cat_rproj">🧭 โครงการระยะยาว (สั่งการผ่านวาระ) · ${RPROJ.length}</div><p class="rpnote">ยังเป็นแนวคิด ไม่มีปุ่มลงทุนเอง จะเข้าวาระสภาเมื่อถึงขั้น: ข่าว → ศึกษา → ทบทวน → แผนแม่บท → ปีที่งบพร้อม → อนุมัติสร้าง → เปิดใช้</p>`+RPROJ.map(R=>{ const [i,n,s]=rpStatus(R);
  return `<div class="mcard rpcard"><div class="mhead rphead"><span class="micon">${R.i}</span><div class="rphn"><b>${R.n}</b><small>สร้าง 3 ปีหลังอนุมัติ · 🎖️${R.cost.pc} · 💸${R.cost.cash}</small></div><span class="rpcap" title="${esc(s||'')}">${i} ${n}</span></div><p>${R.d}</p>${s?`<small class="rpnext">➡️ ${s}</small>`:''}<div class="mperk"><span class="pk">🏁 เมื่อเปิดใช้ ${fxTxt(R.fx)}</span><span class="pk yr">🔁 หลังเปิดใช้ ทุกปี ${fxTxt(R.yb,1)}</span></div></div>`; }).join('')+(typeof MEGA!=='undefined'?MEGA.filter(M=>M.id==='landbridge').map(M=>`<div class="mcard rpcard"><div class="mhead rphead"><span class="micon">${M.i}</span><div class="rphn"><b>${M.n}</b><small>อยู่ในรายการเมกะโปรเจกต์ (สมัยละ 1 โครงการ)</small></div><span class="rpcap">${(()=>{ const x=(G.infra||[]).find(z=>z.type==='mega'&&z.id===M.id); return x?(x.done?'✅ เปิดใช้แล้ว':'🏗️ กำลังสร้าง'):'💭 ยังไม่เริ่ม'; })()}</span></div><p>${M.d||''}</p><button class="btn mbtn" data-mega="1" type="button">🏗️ ดูในเมกะโปรเจกต์</button></div>`).join(''):''); }



/* b100-30) แถบวาระฉุกเฉินแสดงเฉพาะหน้าวาระฉุกเฉิน ไม่ค้างไปหน้าสรุปสมัย/หน้าปี */
function urgClear(){ if(typeof document==='undefined') return; document.body.classList.remove('urgbody'); clearInterval(window._urgW); const sh=$app&&$app.querySelector('.sheet'); if(sh){ sh.classList.remove('urgentmode'); sh.querySelectorAll('.urgban').forEach(x=>x.remove()); } }

/* b101) ยุบพรรคแล้วตั้งพรรคใหม่: ผู้เล่นตั้งชื่อพรรคเอง ชื่อจะแสดงต่อท้ายชื่อนายกฯ มุมซ้ายบน */
function partyNameModal(){ if(typeof document==='undefined'||document.querySelector('.pnameov')) return; const o=document.createElement('div'); o.className='overlay pnameov';
  o.innerHTML=`<div class="sheet modal cabsheet"><div class="memo-head"><div><small>ศาลยุบพรรคเดิมแล้ว สมาชิกทั้งหมดย้ายมาอยู่พรรคใหม่ของท่าน</small><h2>🏳️ ตั้งชื่อพรรคใหม่</h2></div></div>
   <input id="pnin" class="u-w100" maxlength="${PTY_MAX+6}" placeholder="ชื่อภาษาไทย เช่น ก้าวใหม่" aria-label="ชื่อพรรคใหม่" aria-describedby="pnerr"><div class="namerr" id="pnerr" role="alert"></div><button class="btn red u-w100 u-mt10" id="pnok">✅ ใช้ชื่อนี้</button></div>`;
  document.body.appendChild(o); const i=o.querySelector('#pnin'); setTimeout(()=>i.focus(),50);
  const pe=o.querySelector('#pnerr'); i.oninput=()=>{ pe.textContent=ptyErr(i.value); }; o.querySelector('#pnok').onclick=()=>{ const m=ptyErr(i.value); if(m){ pe.textContent=m; i.focus(); return; } let v=ptyClean(i.value); if(!v) v='ก้าวใหม่'; G.partyName=v; o.remove(); toast('🏳️ ก่อตั้งพรรค'+G.partyName+'แล้ว'); const t=document.querySelector('.hud-top'); if(t&&typeof renderYear==='function'&&document.querySelector('#app .tabbody')) renderYear(null); else document.querySelectorAll('.hud').forEach(h=>{ const b=h.querySelector('.hud-top>b'); if(b&&!b.querySelector('.ptyname')) b.insertAdjacentHTML('beforeend',` <span class="ptyname">พรรค${esc(G.partyName)}</span>`); }); }; }

/* b101) noti กระชับ: ประเด็นหลักเป็นหัวตัวหนา 1 บรรทัด รายละเอียดย่อยแยกบรรทัดเล็ก ไม่เกิน 2 บรรทัด */
function toastTidy(d){ try{ const m=d.querySelector('.tmsg'); if(!m||m._td) return; m._td=1; const t=m.textContent.trim(); if(t.length<=60) return; let P=splitTop(t.replace(/\s+(?:·|—)\s+/g,' · ')); if(P.length<2){ const k=t.search(/[ ](แต่|เพราะ|ทำให้|ถ้า|ซึ่ง)/); if(k>18&&k<70) P=[t.slice(0,k),t.slice(k+1)]; else return; } const head=P.shift(); m.innerHTML=`<b class="thead">${esc(head)}</b>${P.map(x=>`<small class="tline">${esc(x)}</small>`).join('')}<button type="button" class="tmore" aria-label="ดูรายละเอียด" aria-expanded="false">▾</button>`; m.title=t; }catch(e){} }
/* L2 ส่วนตัว: กลับจากพักร้อน/เยือน/โรงพยาบาล/วันเกิด ใช้ backAnim เดิม แต่เป็นธีมของระบบ และสั้นลง */


/* b104) ต่อรองรัฐบาลผสม: ที่นั่งรวมเป็นแถบเหมือนผลเลือกตั้ง (เส้น 251 = เกินครึ่ง) · เงื่อนไขพรรคร่วมบอกผลจริงและบอกว่าต้องทำอะไร */
function coalSeatBar(coal,seats){ const segs=[['gov',G.seats.gov||0],...coal.map(id=>[id,G.seats[id]||0])]; const over=seats-251;
  return `<div class="csbar" role="img" aria-label="รวม ${seats} จาก 500 ที่นั่ง ${over>=0?'เกินครึ่ง '+over:'ขาด '+(-over)}"><div class="cstrack">${segs.map(([id,v])=>`<i class="csseg" style="width:${(v/5).toFixed(1)}%;background:${(PT[id]&&PT[id].color)||'#888'}" title="${esc(PT[id]?PT[id].name:id)} ${v}"></i>`).join('')}<b class="cs251"></b></div><div class="cslab"><span><b>${seats}</b>/500 ที่นั่ง</span><span class="${over>=0?'okq':'noq'}">${over>=0?(over<=10?'🟡 เกินครึ่งแค่ '+over+' (ปริ่มน้ำ)':'🟢 เกินครึ่ง '+over):'🔴 ขาดอีก '+(-over)}</span></div></div>`; }
function saCard(L){ const S=saState(), C=saCount(), Sx=SEC(); const todo=L.filter(x=>S.st[x.key]==='todo'), fin=Object.keys(S.st).filter(k=>S.st[k]!=='todo');
  const conf=x=>S.conf===x.key?`<div class="saconf" role="alert"><b>ข้ามเรื่องนี้ไปทั้งปี?</b><small>${esc(x.lv==='must'?'เป็นเรื่องที่ต้องทำ ':'')}${esc(x.why||'เลขาฯ จะไม่เตือนเรื่องนี้อีกจนถึงปีหน้า')}</small><div class="saact"><button class="sabtn" data-sa-skip="${esc(x.key)}">ยืนยัน ข้ามไป</button><button class="sabtn pri" data-sa-nc="1">ไม่ข้ามแล้ว</button></div></div>`:'';
  const row=x=>`<li class="saitem lv-${x.lv}"><div class="sait"><span class="sapri">${FLVN[x.lv][0]} ${FLVN[x.lv][1]}${S.nw&&S.nw[x.key]?' <i class="sanew">ใหม่</i>':''}</span><b>${x.i||'📌'} ${esc(x.head)}</b>${x.why||x.auto?`<small>${esc(x.why||'')}${x.auto?`${x.why?' · ':''}⚡ ${esc(x.auto.fx)}`:''}</small>`:''}</div>
     ${conf(x)||`<div class="saact">${x.auto?`<button class="sabtn pri" data-sa-auto="${esc(x.key)}" title="${esc(x.auto.fx)}">⚡ ${esc(x.auto.lb)}</button>`:''}${x.tab==='sum'&&!x.el?`<button class="sabtn pri" data-sa-ack="${esc(x.key)}">👌 รับทราบ</button>`:`<button class="sabtn ${x.auto?'':'pri'}" data-sa-go="${esc(x.key)}">${x.auto?'↗ เลือกเองที่':'📍 พาไปที่ปุ่ม · '}แท็บ${SA_TN[x.tab]||x.tab}</button>`}${x.lv==='know'?'':`<button class="saskip" data-sa-skip="${esc(x.key)}" aria-label="ข้ามเรื่องนี้ปีนี้">ข้าม</button>`}</div>`}</li>`;
  const nM=todo.filter(x=>x.lv==='must').length, nK=todo.filter(x=>x.lv==='know').length;
  const msg=!C.tot?'ปีนี้ไม่มีอะไรต้องสะสางเป็นพิเศษค่ะ เปิดแฟ้มวาระได้เลย':!todo.length?'สะสางครบแล้วค่ะ พร้อมเปิดแฟ้มวาระ':nM?`มีเรื่อง${FLVN.must[1]} ${nM} เรื่อง${nK?` และเรื่องต้องรู้ ${nK} เรื่อง`:''} ควรจัดการก่อนเปิดแฟ้มวาระนะคะ`:nK?`มีเรื่องต้องรู้ ${nK} เรื่อง อ่านก่อนเปิดแฟ้มวาระนะคะ`:`เหลือ ${todo.length} เรื่อง ไม่มีเรื่องเร่งด่วน ทำหรือข้ามก็ได้ ท่านเลือกเองค่ะ`;
  const top=todo.filter(x=>x.lv==='must'||x.lv==='know'); todo.forEach(x=>{ if(top.length<3&&!top.includes(x)) top.push(x); }); const rest=todo.filter(x=>!top.includes(x));
  const chip=k=>S.st[k]==='skip'?`<button class="sk" data-sa-undo="${esc(k)}" title="แตะเพื่อเอากลับมาในรายการ">⏭️ ${esc(S.ttl[k]||'')} <u>เอากลับมา</u></button>`:`<span title="${S.st[k]==='resolved'?'เรื่องนี้คลี่คลายเองโดยไม่ต้องทำอะไร':S.st[k]==='ack'?'รับทราบแล้ว':S.st[k]==='auto'?'เลขาฯ ทำให้แล้ว':'ท่านจัดการแล้ว'}">${S.st[k]==='auto'?'⚡':S.st[k]==='ack'?'👌':S.st[k]==='resolved'?'➖':'✅'} ${esc(S.ttl[k]||'')}</span>`;
  return `<section class="sacard" data-theme="secretary" id="sacard" aria-label="เลขาฯ ผู้ช่วยสะสางงาน"><div class="sahd"><span class="pmav">${Sx.i}</span><div class="sahdt"><b>${esc(secNm())} · ผู้ช่วยสะสางงาน</b><small>${msg}</small></div>${C.tot?`<div class="saprog"><small>สะสางแล้ว</small><b>${C.tot-C.todo}/${C.tot}</b><progress max="${C.tot}" value="${C.tot-C.todo}" aria-label="สะสางแล้ว"></progress></div>`:''}</div>
   ${todo.length?`<ol class="salist">${top.map(row).join('')}</ol>${rest.length?`<details class="samore"${rest.some(x=>S.conf===x.key)?' open':''}><summary>ดูอีก ${rest.length} เรื่อง (${[...new Set(rest.map(x=>FLVN[x.lv][1]))].join(' · ')})</summary><ol class="salist">${rest.map(row).join('')}</ol></details>`:''}<p class="sahint">ปุ่มสีทึบคือทางที่เลขาฯ แนะนำ · ทำ ไม่ทำ หรือเลือกเองได้ทุกเรื่อง</p>`:''}
   ${fin.length?`<div class="safin">${fin.map(chip).join('')}</div>`:''}</section>`; }
function saModal(){ document.querySelectorAll('.samodal').forEach(x=>x.remove()); const L=saSync().L; const o=document.createElement('div'); o.className='overlay samodal';
  const C0=saCount(); o.innerHTML=`<div class="sheet modal pmemo"><div class="pmhead"><span class="pmav">${SEC().i}</span><div><b>${secTitle()}</b><small>บทสรุปประจำปี · สะสางแล้ว ${C0.tot-C0.todo}/${C0.tot}</small></div><button class="hbtn dark samx" data-close="1" aria-label="ปิด">✕</button></div>${saCard(L).replace('<section class="sacard"','<section class="sacard inmodal"')}<p class="sechint">ตอนนี้อยู่ระหว่างพิจารณาวาระ ปุ่ม 📍 พาไปที่ปุ่ม ใช้ได้เมื่อกลับไปหน้าปีงบประมาณ ส่วน ⚡ และ 👌 กดได้เลย</p></div>`;
  document.body.appendChild(o); o.querySelectorAll('[data-sa-go]').forEach(b=>{ b.disabled=true; b.title='กลับไปหน้าปีงบประมาณก่อน'; }); o.querySelector('[data-close]').onclick=()=>o.remove(); }
function saGateList(){ if(!G||G.secDead||G.preElection||G.elecMode||G.over||G.year<1) return null; const {S,L}=saSync(); const T=L.filter(x=>S.st[x.key]==='todo');
  const hard=T.filter(x=>x.lv==='must'||x.lv==='know'); let adv=[]; try{ if(G.advSeen!==G.year) adv=advIssues().filter(I=>I.lv==='crit'&&!advDone(I.id)); }catch(e){}
  if(!hard.length&&!adv.length) return null; return {hard,adv,soft:T.filter(x=>x.lv==='should').length,bud:G.budYear!==G.year}; }
function newsHtml(N){ return `<div class="sheet modal"><div class="newsmast"><small>${JOURNO.outlet} · ฉบับพิเศษส่งท้ายปีงบประมาณ ${realY(N.Y)}</small><h2>📰 สรุปข่าวรอบปี</h2><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
  <p class="newsnick">🏷️ ฉายาประจำปี <b>${esc(N.nick)}</b></p><h3 class="newshead">${esc(N.main.t)}</h3><small class="newskick">${esc(N.main.ev)}</small>
  ${N.subs.length?`<ul class="newssub">${N.subs.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`:''}
  ${N.ds.length?`<div class="pillrow"><small>📊 ตัวชี้วัดตลอดปี</small>${N.ds.map(x=>`<span class="cpill ${fxGood(x.k,x.d)?'good':'bad'}">${STATS[x.k].i} ${STATS[x.k].n} ${x.d>0?'▲':'▼'}${Math.abs(x.d)}</span>`).join('')}</div>`:''}
  <figure class="newstoon"><div aria-hidden="true">${N.toon[0]}</div><figcaption><small>✏️ การ์ตูนล้อการเมือง</small><span>${esc(N.toon[1])}</span></figcaption></figure>
  ${N.opp?`<blockquote class="newsquote" data-theme="opposition"><div class="nqh"><span class="nqav" aria-hidden="true">🗣️</span><div><b>${esc(N.opp.name)}</b><small>หัวหน้า${esc(N.opp.party)} · ผู้นำฝ่ายค้าน</small></div></div><p class="nqq">"${esc(N.opp.q)}"</p></blockquote>`:''}</div>`; }
function cbPanel(){ const used=G.cbY===G.year, M=ncMaterial().slice(0,2), a=cbAngry(), term=Math.ceil(G.year/4), tp=cbTalkP();
  const why=[G.s.pop<35?'ความนิยมต่ำ':'',G.s.img<30?'ภาพลักษณ์ต่ำ':'',ncMaterial().length>=3?`ฝ่ายค้านมีเรื่องโจมตี ${ncMaterial().length} เรื่อง`:'',a&&G.pty[a].h>60?`${PT[a].name} ไม่พอใจหนัก`:''].filter(Boolean).join(' · ');
  const opt=(attr,t,d,cost,dis)=>`<button class="opt${dis?cant(dis):''}" ${attr}><b>${t}</b><small>${d}</small><span class="mini">${cost}</span></button>`;
  return `<div id="cbpanel"><div class="tabdiv"><span>🆘 ทางพลิกสถานการณ์ · เลือกได้ปีละ 1 ทาง</span></div><div class="al warn">สถานการณ์เริ่มเสี่ยง: ${why} · ยังพลิกได้ ไม่ต้องรอให้ฝ่ายค้านยื่นญัตติ</div>
   ${used?`<div class="al ok">✅ ปีนี้ใช้ทางพลิกสถานการณ์ไปแล้ว ปีหน้าเลือกได้อีก</div>`:`<div class="ptable">
   ${M.map(l=>{ const c=2+Math.round(l.sev), pc=4; return opt(`data-cb="heal" data-cbi="${l.i}"`,`🩹 เยียวยาแผลเก่า: ${esc(cutQ(l.ch,50))}`,`ชดเชยคนที่เดือดร้อนจากเรื่องนี้ (ปี ${realY(l.year)}) ฝ่ายค้านจะหยิบมาโจมตีไม่ได้อีก · ความนิยมดีขึ้นเล็กน้อย`,`💸 ${c} · 🎖️ ${pc}`,G.s.cash<c?'เงินคลังไม่พอ':G.pc<pc?whyPC(pc):''); }).join('')}
   ${a&&G.pty[a].h>40?opt('data-cb="talk"',`🤝 เปิดโต๊ะคุยกับ${PT[a].name}`,'ฟังข้อเรียกร้องตรงๆ ลดความไม่พอใจลงชัดเจน ไม่ต้องยกกระทรวงให้','🎖️ 6',G.pc<6?whyPC(6):''):''}
   ${G.cbTalkT===term?'':opt('data-cb="speech"','📣 แถลงต่อหน้าประชาชน ยอมรับสิ่งที่พลาดและบอกแผนใหม่',`ลุ้นได้ผล ${tp}% · ถ้าได้ผล ความนิยมและภาพลักษณ์ดีขึ้นมาก ถ้าไม่ได้ผล ภาพลักษณ์ลดเล็กน้อย · สมัยละครั้ง`,'🎖️ 8',G.pc<8?whyPC(8):'')}</div>`}</div>`; }
function capInfoModal(){ if(document.querySelector('.capiov')) return; const P=capParts(), v=capV(), o=document.createElement('div'); o.className='overlay capiov';
  o.innerHTML=`<div class="sheet modal capisheet" role="dialog" aria-label="ประสิทธิภาพรัฐ"><div class="memo-head"><div><small>ระหว่างพิจารณาวาระ</small><h2>⚙️ ประสิทธิภาพรัฐ ${v}</h2></div><button class="hbtn dark" data-k="x" aria-label="ปิด">✕</button></div>
   <div class="deltas"><span class="d">🏢 ระบบราชการ ${P.bur}</span><span class="d">🧑‍💼 บุคลากร ${P.staff}</span><span class="d">🤝 ความร่วมมือ ครม. ${P.coop}</span><span class="d">💸 การเบิกจ่าย ${P.disb}</span><span class="d">📡 ติดตามโครงการ ${P.mon}</span></div>
   <p class="sechint">ปรับปรุงได้ที่แท็บ การเมือง หลังจบวาระปีนี้</p></div>`;
  document.body.appendChild(o); const x=()=>o.remove(); o.querySelector('[data-k=x]').onclick=x; o.addEventListener('click',e=>{ if(e.target===o) x(); }); }
function capCards(){ const B=b10(); B.capY=B.capY||{};
  const card=M=>{ const A=CAPACT.find(a=>a.id===M.id), left=M.plan?(B[M.plan]||0):0, done=B.capY[M.id]===G.year;
   const prog=M.plan&&left>0?`<div class="plike">⏳ กำลังได้ผล ${'✅'.repeat(Math.max(0,M.yrs-Math.min(M.yrs,left)))}${'⬜'.repeat(Math.min(M.yrs,left))} เหลือ ${left} ปี</div>`:'';
   const why=done?'ทำไปแล้วปีนี้ ปีหน้าทำซ้ำได้':G.pc<A.pc?whyPC(A.pc):G.s.cash<A.cash?'เงินคลังไม่พอ':'';
   return `<div class="mcard capm"><div class="mhead"><span class="micon">${M.i}</span><div><b>${M.n}</b><small>ใช้ 🎖️${A.pc} · 💸${A.cash} · ปีละครั้ง</small></div></div><p>${M.d}</p>${prog}${done?lockBox(why):`<button class="lvb${why?cant(why):''}" data-cap10="${M.id}">▶ ${M.v}${M.plan&&left>0?' (ต่อเวลา)':''}<small>${M.fx}</small></button>`}</div>`; };
  const ep=`<div class="mcard capm"><div class="mhead"><span class="micon">🖥️</span><div><b>ระบบจัดซื้อจัดจ้างออนไลน์</b><small>${G.eproc?'ใช้แล้ว':'อยู่ในกล่องลดคอร์รัปชัน'}</small></div></div><p>${G.eproc?'✅ ทุกโครงการตรวจสอบได้ การติดตามงานดีขึ้นถาวร':'เปิดข้อมูลจัดซื้อทุกโครงการ ลดคอร์รัปชันและตามงานง่ายขึ้นถาวร'}</p>${G.eproc?'':'<button class="lvb" data-capep="1">📍 พาไปที่ปุ่ม</button>'}</div>`;
  const cb=`<div class="mcard capm"><div class="mhead"><span class="micon">🤝</span><div><b>จัด ครม. ให้ทำงานเป็นทีม</b><small>🎖️ 0</small></div></div><p>รัฐมนตรีที่ภักดีหรือฝีมือดีทำงานเข้าขากัน คู่ที่ขัดแย้งกันทำให้ทุกกระทรวงช้า</p><button class="lvb" data-sa-tab="cab">➜ ไปแท็บ ครม.</button></div>`;
  return `<div class="mgrid">${CAPM.map(card).join('')}${cb}${ep}</div>`; }
function attrList(){ const has=id=>G.pDone&&G.pDone[id]&&G.pDone[id].q>=0; return Object.keys(ATTR_REG).filter(has).map(id=>({id,r:ATTR_REG[id]})).concat(PROJECTS.filter(p=>p.park&&has(p.id)).map(p=>({id:p.id,r:PLOC_REG[G.pDone[p.id].loc]||'bkk'}))); }
function scCard(grp,quick){ const S=grp[0], T=SCTIER[S.t], el=document.createElement('div'); el.className='scfly scsq t'+(grp.length===1?S.t:Math.max(...grp.map(x=>x.t))); el.setAttribute('role','status');
  el.innerHTML=grp.length>1?`<span class="scic" aria-hidden="true">${grp.slice(0,2).map(x=>x.i).join('')}</span><div><b>เกียรติประวัติใหม่อีก ${grp.length} รายการ</b><small>${esc(grp.slice(0,3).map(x=>x.n).join(' · '))}${grp.length>3?' …':''}</small></div>`:`<small class="sck">เกียรติประวัติใหม่</small><span class="scmed t${S.t}" aria-hidden="true">${T[0]}</span><div><b>${S.i} ${esc(S.n)}</b><small>ระดับ${T[1]}</small></div>`;
  const hold=quick?2000:S.t>=4?4200:S.t>=3?3400:2600, red=typeof Motion!=='undefined'&&Motion.reduced();
  document.body.appendChild(el); if(red){ setTimeout(()=>el.remove(),hold+600); return; } el.animate([{opacity:0,transform:'translate(-50%,calc(-50% + 14px)) scale(.85)'},{opacity:1,transform:'translate(-50%,-50%) scale(1)'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'}); if(S.t>=3&&grp.length===1){ const md=el.querySelector('.scmed'); if(md) md.animate([{transform:'scale(.5) rotate(-25deg)'},{transform:'scale(1.3) rotate(8deg)',offset:.6},{transform:'scale(1)'}],{duration:650,easing:'ease-out'}); }
  setTimeout(()=>{ const t=scTarget(), r=el.getBoundingClientRect(); let dx=0,dy=-window.innerHeight/2; if(t){ const q=t.getBoundingClientRect(); dx=q.left+q.width/2-(r.left+r.width/2); dy=q.top+q.height/2-(r.top+r.height/2); }
    const a2=el.animate([{opacity:1,transform:'translate(-50%,-50%) scale(1)'},{opacity:.9,transform:`translate(calc(-50% + ${dx*.6}px),calc(-50% + ${dy*.6}px)) scale(.5)`,offset:.7},{opacity:0,transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.15)`}],{duration:quick?550:800,easing:'cubic-bezier(.5,0,.75,0)',fill:'forwards'});
    a2.onfinish=()=>{ el.remove(); if(t) t.animate([{transform:'scale(1)'},{transform:'scale(1.25)'},{transform:'scale(1)'}],{duration:320,easing:'ease-out'}); }; },hold); }
/* จดหมายเหตุรัฐบาล (หน้าเริ่มเกม) */
function archiveModal(){ const A=arcLoad(), o=document.createElement('div'); o.className='overlay archov';
  const row=r=>`<li class="arcrow"><details><summary><span class="egb egb-${r.grade}" aria-hidden="true">${r.grade}</span><span><b>${esc(r.nm)}</b><small>${r.y0?'พ.ศ. '+r.y0+' · ':''}${r.yrs} ปี · ${esc(r.gradeN)}</small></span></summary>
   <p>${r.styleI||''} ประเทศที่สร้างไว้: <b>${esc(r.style)}</b>${r.nick?` · ฉายา "${esc(r.nick)}"`:''}</p>${r.top?`<p class="sechint">มรดกเด่น: ${esc(r.top)}${r.neg&&r.neg.length?' · จุดด่าง: '+esc(r.neg.join(', ')):''}</p>`:''}
   ${r.sc&&r.sc.length?`<p class="arcsc">${r.sc.map(id=>SCMAP[id]).filter(Boolean).sort((a,b)=>b.t-a.t).slice(0,10).map(x=>`<span class="tag">${x.i} ${esc(x.n)}</span>`).join('')}${r.sc.length>10?`<span class="tag">+${r.sc.length-10}</span>`:''}</p>`:''}</details></li>`;
  o.innerHTML=`<div class="sheet modal arcsheet"><div class="arch-h"><h2>📜 จดหมายเหตุรัฐบาล</h2><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div><p class="sechint">บันทึกรัฐบาลที่ท่านเคยนำจนจบ ${A.runs.length} รัฐบาล (เก็บในเบราว์เซอร์เครื่องนี้)</p>
   ${A.runs.length?`<ul class="arclist">${A.runs.map(row).join('')}</ul>`:'<p>ยังไม่มีรัฐบาลที่บันทึกไว้ เริ่มรัฐบาลแรกได้เลย</p>'}</div>`;
  document.body.appendChild(o); o.querySelector('[data-close]').onclick=()=>o.remove(); o.onclick=e=>{ if(e.target===o) o.remove(); }; }
function honPane(){ const X=achLoad(), got={}; (G.scenes||[]).forEach(e=>{ got[e.id]=e; });
  const nA=ACHS.filter(a=>X.got[a.id]).length, nS=SCENES.filter(S=>got[S.id]).length, pA=Math.round(nA/ACHS.length*100), pS=Math.round(nS/SCENES.length*100);
  const dt=t=>{ try{ return new Date(t).toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'numeric'}); }catch(e){ return ''; } };
  const aCard=a=>{ const g=X.got[a.id], T=SCTIER[a.t];
    if(a.hidden&&!g) return `<li class="achcard secret lock" data-hcat="${a.cat}"><span class="scmed" aria-hidden="true">🔒</span><div><b>ความสำเร็จลับสุดยอด</b><small class="achtz">"${esc(a.tz)}"</small><small>${T[0]} ระดับ${T[1]} · เงื่อนไขจะเปิดเผยเมื่อได้รับ</small><span class="achseal" aria-hidden="true">ลับที่สุด</span></div></li>`;
    const P=!g&&a.prog?(()=>{ try{ return a.prog(); }catch(e){ return null; } })():null;
    return `<li class="achcard ${g?'got':'lock'}${a.hidden?' secret open':''} t${a.t}" data-hcat="${a.cat}">${a.t>=3&&!a.hidden?`<span class="tribbon">${TIERX[a.t]}</span>`:''}<span class="scmed" aria-hidden="true">${g?a.i:'🔒'}</span><div><b>${esc(a.n)}</b><small>${esc(a.d)}</small><small class="achtier">${T[0]} ระดับ${T[1]}${g?` · ${esc(eraOf(g))}`:''}</small>${P&&!G.preElection?`<span class="achprog"><progress max="${P[1]}" value="${Math.max(0,Math.min(P[0],P[1]))}"></progress><small>รัฐบาลนี้ ${Math.min(P[0],P[1])}/${P[1]}</small></span>`:''}${a.hidden&&g?'<span class="achseal open" aria-hidden="true">ปลดล็อกแล้ว</span>':''}</div></li>`; };
  const sCard=S=>{ const g=got[S.id], T=SCTIER[S.t]; return `<li class="sccard t${S.t} ${g?'got':'lock'}" data-hcat="s-${S.c}">${S.t>=3?`<span class="tribbon">${TIERX[S.t]}</span>`:''}<span class="scmed t${S.t}" aria-hidden="true">${g?T[0]:'🔒'}</span><div><b>${S.i} ${esc(S.n)}</b><small>${esc(S.h)}</small>${g?`<small class="scwho">ได้เมื่อ พ.ศ. ${realY(g.year)}</small>`:''}</div></li>`; };
  const chips=[['all','ทั้งหมด'],...Object.entries(ACHCAT).map(([k,v])=>[k,v[0]+' '+v[1]]),['sc','🎖️ เกียรติประวัติ']];
  const lv=G.decor||0;
  return `<p class="sechint">ความสำเร็จสะสมข้ามทุกรัฐบาล · เกียรติประวัตินับเฉพาะรัฐบาลนี้</p>
   <div class="infobox honsum"><b>🏆 ความสำเร็จ ${nA}/${ACHS.length} · ${pA}%</b><progress max="100" value="${pA}" aria-label="ความสำเร็จ ${pA}%"></progress><b>🎖️ เกียรติประวัติ ${nS}/${SCENES.length} · ${pS}%</b><progress max="100" value="${pS}" aria-label="เกียรติประวัติ ${pS}%"></progress></div>
   ${G.preElection?'':`<div class="tabdiv">🏵️ เครื่องราชอิสริยาภรณ์ของรัฐบาลนี้</div><ol class="decortrack">${DECOR.map((D,i)=>`<li class="${i<lv?'got':''}"><span aria-hidden="true">${i<lv?'🏵️':'○'}</span><b>${D.n}</b><small>(${D.ab})</small></li>`).join('')}</ol><p class="sechint">สลค. เสนอชื่อให้เองทุกปีตอนปิดปีงบประมาณ ไม่ต้องยื่นขอ · <u class="term" data-term="เครื่องราชอิสริยาภรณ์">📖 ดูเกณฑ์</u></p>`}
   <div class="hfilter" role="group" aria-label="กรองหมวด">${chips.map(([k,n])=>`<button class="hfchip${_hf===k?' on':''}" data-hf="${k}" aria-pressed="${_hf===k}">${n}</button>`).join('')}</div>
   <div class="honlist" data-hfon="${_hf}"><div class="tabdiv honA">🏆 ความสำเร็จ</div><ul class="scgrid">${ACHS.slice().sort((a,b)=>b.t-a.t||(!!a.hidden)-(!!b.hidden)).map(aCard).join('')}</ul>
   ${Object.entries(SCCAT).map(([c,[ic,n]])=>{ const L=SCENES.filter(S=>S.c===c).sort((a,b)=>b.t-a.t); return `<div class="tabdiv honS" data-hcat="s-${c}">🎖️ ${ic} ${n} <small>${L.filter(S=>got[S.id]).length}/${L.length}</small></div><ul class="scgrid" data-hgrp="s-${c}">${L.map(sCard).join('')}</ul>`; }).join('')}</div>`; }
/* การ์ดเหตุการณ์สำคัญ: ตระกูลเดียวกับป้ายเกียรติประวัติ · ระดับทอง = การ์ดใต้ HUD ไม่ขวางจอ · ระดับทองคำขาว = การ์ดประวัติศาสตร์กลางจอ */
/* หน้าแท็บเกียรติยศ: บันทึกรัฐบาลนี้ (ไทม์ไลน์) อยู่บนสุด */
function tlHtml(L,max){ if(!L.length) return '<p class="sechint">ยังไม่มีเหตุการณ์ที่ประวัติศาสตร์จดไว้</p>'; return `<ol class="govtl">${L.slice(0,max||99).map(m=>`<li class="tl-${m.kind} tlv${m.lv}"><span class="tly">พ.ศ. ${realY(m.y)}</span><div><b>${m.i} ${esc(m.head)}</b><small>${m.kind==='honor'?'🎖️ เกียรติประวัติ':m.kind==='turn'?'🔀 จุดเปลี่ยน':'⚠️ บทเรียน'} · ${esc(m.catN)}${m.t?' · ระดับ'+SCTIER[m.t][1]:''}</small><span>${esc(m.desc)}</span></div></li>`).join('')}</ol>`; }
/* b243 · แฟ้มด่วน: หน้าเดียวจบ บอกว่าเกิดอะไร แล้วเลือก 1 ใน 3 ทางแบบการ์ดวาระ (แตะเลือก → ยืนยัน) · เดิมแตะแล้วสั่งทันทีและกรอบซ้อน 4 ชั้น */
function advFx(A){ const fx={...(A.fx||{})}, ex=[]; if(A.run==='borrow') fx.cash=15; String(A.note||'').split(' · ').forEach(t=>{ t=t.trim(); if(!t) return; const m=t.match(/^(?:⚠️ )?(\S.*?) ([+−-])(\d+)(.*)$/), K=m&&Object.keys(STATS).find(k=>STATS[k].n===m[1]); if(K&&!m[4].trim()){ if(fx[K]===undefined) fx[K]=(m[2]==='+'?1:-1)*+m[3]; } else ex.push(t); }); return {fx,ex}; }
function advModal(id,key){ const I=advIssues().find(x=>x.id===id); if(!I) return; const done=advDone(I.id); let sel=null;
  const o=document.createElement('div'); o.className='overlay advov'; const pcOf=A=>A.run==='borrow'?Math.round(6*seatMult()):(A.pc||0);
  const why=A=>pcOf(A)>G.pc?whyPC(pcOf(A)):A.run==='repay'&&G.s.cash<40?'ต้องมีเงินคลังอย่างน้อย 40':'';
  o.innerHTML=`<div class="sheet modal" role="dialog" aria-label="แฟ้มด่วนจากเลขาธิการนายกฯ"><div class="memo-head"><div><small>🗂️ แฟ้มด่วน · เลขาธิการนายกฯ</small><h2>${I.icon} ${esc(I.t)}</h2></div><button class="hbtn dark" data-k="x" aria-label="ปิด">✕</button></div>
   <p class="advwhy ${I.lv}">${I.lv==='crit'?'🚨':'⚠️'} ${esc(I.why)}</p>
   ${done?'<div class="al good">✔ ท่านสั่งการเรื่องนี้แล้วปีนี้ สั่งใหม่ได้ปีหน้า</div>':`<div class="advq"><b>ท่านจะสั่งการอย่างไร</b><small>เรื่องละ 1 ครั้งต่อปี ไม่บังคับ</small></div><div class="ptable">${I.acts.map((A,i)=>{ const F=advFx(A), w=why(A), rec=i===I.rec; return `<button type="button" class="opt advc haspc${w?cant(w):''}" data-advi="${i}"><span class="tag pccap pccor">🎖️ ${pcOf(A)}</span><b class="opt-t">${esc(A.t)}</b>${rec?`<span class="tag advrec">⭐ ${secN()}แนะนำ</span>`:A.k==='grey'||A.k==='shady'?'<span class="tag danger">🤫 ทางลัดสีเทา</span>':''}<span class="advfx">${fxKxs(F.fx)}</span>${F.ex.length||A.grey?`<small class="opt-m">${[...F.ex,A.grey?'⚠️ อาจรั่วเป็นข่าวภายหลัง':''].filter(Boolean).map(esc).join(' · ')}</small>`:''}</button>`; }).join('')}</div>`}
   <button type="button" class="u-w100 u-mt8 btn red" id="advok" ${done?'data-k="x"':'disabled'}>${done?'รับทราบ':'เลือก 1 ทางก่อน'}</button></div>`;
  document.body.appendChild(o); try{ const S=saState(); (S.touch=S.touch||{})[key]=1; }catch(e){}
  o.querySelectorAll('[data-k=x]').forEach(b=>b.onclick=()=>o.remove()); o.addEventListener('click',e=>{ if(e.target===o) o.remove(); });
  o.querySelectorAll('[data-advi]').forEach(b=>b.onclick=()=>{ if(b.classList.contains('cant')){ toast('🔒 '+(b.dataset.why||'ยังทำไม่ได้')); return; } sel=+b.dataset.advi; o.querySelectorAll('[data-advi]').forEach(x=>x.classList.toggle('sel',x===b)); const k=o.querySelector('#advok'); k.disabled=false; k.textContent=`สั่งการ · ใช้ทุน 🎖️ ${pcOf(I.acts[sel])}`; });
  if(!done) o.querySelector('#advok').onclick=()=>{ if(sel===null) return; advAct(I.id,sel); o.remove(); if(G.over) return renderEnd(); if(G.flash){ toast(G.flash); G.flash=null; } renderYear(null); }; }
/* ---- b167 · หน้ารายงานปัญหา: ให้ผู้เล่นเห็นสิ่งที่ถูกบันทึกและคัดลอกส่งเองได้ ---- */
function errModal(){ const L=errGet().slice().reverse(); const o=document.createElement('div'); o.className='overlay errov';
  const txt=L.map(r=>`[${new Date(r.t).toISOString().slice(0,16)}] ${r.b} ปี${r.y||0} ${r.scr||''}${r.ov?' / '+r.ov:''}${r.ev?' / '+r.ev:''} · ${r.m}${r.n>1?' ×'+r.n:''} · ${r.s}`).join('\n');
  o.innerHTML=`<div class="sheet modal errsheet" role="dialog" aria-label="รายงานปัญหา"><div class="memo-head"><div><small>ระบบบันทึกเบื้องหลัง</small><h2>🐞 รายงานปัญหา</h2></div><button class="hbtn dark" data-k="x" aria-label="ปิด">✕</button></div>
   <p class="sechint">เมื่อระบบสะดุด จะจดว่าเกิดที่หน้าไหน ปีที่เท่าไร และข้อความผิดพลาด โดยไม่เก็บชื่อหรือข้อมูลส่วนตัว ถ้าเปิดผ่าน claude.ai รายการจะถูกส่งให้ผู้พัฒนาแบบนิรนามเพื่อแก้ในรุ่นถัดไป</p>
   ${L.length?`<ul class="tlog errlist">${L.slice(0,12).map(r=>`<li><b>${esc(r.m)}</b>${r.n>1?` ×${r.n}`:''}<small>ปีที่ ${r.y||0} · ${esc(r.scr||'-')}${r.ov?' · '+esc(r.ov):''} · ${r.sent?'ส่งแล้ว':'เก็บในเครื่อง'}</small></li>`).join('')}</ul>
   <div class="row"><button class="btn ghost" id="errcp">📋 คัดลอกรายงาน</button><button class="btn ghost" id="errclr">🗑️ ล้างรายการ</button></div>`:`<div class="al ok">✅ ยังไม่พบปัญหาที่บันทึกไว้</div>`}</div>`;
  document.body.appendChild(o); const x=()=>o.remove(); o.querySelector('[data-k=x]').onclick=x; o.addEventListener('click',e=>{ if(e.target===o) x(); });
  const cp=o.querySelector('#errcp'); if(cp) cp.onclick=()=>{ try{ navigator.clipboard.writeText(txt).then(()=>toast('คัดลอกรายงานแล้ว'),()=>toast('คัดลอกไม่สำเร็จ')); }catch(e){ toast('คัดลอกไม่สำเร็จ'); } };
  const cl=o.querySelector('#errclr'); if(cl) cl.onclick=()=>{ errPut([]); x(); toast('ล้างรายการแล้ว'); }; }
/* ชิปกลุ่มคน: รวมกลุ่มที่ได้คำเดียวกันเป็นชิปเดียว · h<0 = หนุน, h>0 = ไม่ไว้ใจ/ต้าน */
function whoChips(L){ const verdict=h=>h<0?(h<=-6?'หนุนมาก':'หนุน'):(h>=6?'ต้านมาก':'ไม่ไว้ใจ'), byW={}; L.forEach(([i,n,h])=>{ if(h) (byW[verdict(h)]=byW[verdict(h)]||[]).push([i,n]); }); return ['หนุนมาก','หนุน','ไม่ไว้ใจ','ต้านมาก'].filter(w=>byW[w]).map(w=>{ const n=byW[w].map(x=>x[1]); return `${byW[w].map(x=>x[0]).join('')} ${n.length>2?n.slice(0,-1).join(' ')+' และ'+n[n.length-1]:n.join('และ')}${w}`; }); }
function genderChips(k){ const D=GENDERS[k]; if(!D) return []; const out=[], sg=v=>(v>0?'+':'−')+Math.abs(v);
  const byV={}; for(const s in D.fx||{}){ const v=D.fx[s]; (byV[v]=byV[v]||[]).push(s); }
  Object.keys(byV).map(Number).sort((a,b)=>(a>0)===(b>0)?(a>0?b-a:a-b):b-a).forEach(v=>{ const L=byV[v].map(s=>GCH_STAT[s]||[STATS[s]?STATS[s].i:'',STATS[s]?STATS[s].n:s]); out.push(`${L.map(x=>x[0]).join('')} ${L.map(x=>x[1]).join('และ')} ${sg(v)}`); });
  const W=[]; for(const p in D.pty||{}){ const h=(D.pty[p]||{}).h; if(h){ const x=GCH_WHO[p]||['🏛️',(PT[p]||{}).name||p]; W.push([x[0],x[1],h]); } }
  for(const g in D.grp||{}){ const h=D.grp[g]; if(h){ const x=GCH_WHO[g]||[(GR[g]||{}).icon||'',GCH_GRP[g]||(GR[g]||{}).name||g]; W.push([x[0],x[1],h]); } }
  out.push(...whoChips(W));
  if(D.reg){ const R=Object.entries(D.reg).filter(([,v])=>v); if(R.length) out.push('ฐานเสียง '+R.map(([r,v])=>`${(GCH_REG[r]||['',r])[0]} ${(GCH_REG[r]||['',r])[1]} ${sg(rpD(v))}`).join(' · ')); }
  const ga=(typeof GAFF!=='undefined'&&GAFF[k])||[]; if(ga.length) out.push(`📣 นโยบายหาเสียงที่เข้ากับภาพ ${ga.length} เรื่อง คะแนน +15%`);
  if(D.atk!=null) out.push(`⚔️ ถูกโจมตีเรื่องเพศ${D.atk>=.3?'บ่อยที่สุด':D.atk>=.2?'บ่อยขึ้น':'น้อย'}`);
  return out; }
function rulesModal(){ const rb=$app&&$app.querySelector('.rulesbox'); if(!rb) return; const o=document.createElement('div'); o.className='overlay rulesov';
  o.innerHTML=`<div class="sheet modal rulessheet" role="dialog" aria-label="กติกาแบบละเอียด"><div class="memo-head"><div><small>อ่านก่อนหรือระหว่างดำรงตำแหน่งก็ได้</small><h2>📖 กติกาแบบละเอียด</h2></div><button class="hbtn dark" data-k="x" aria-label="ปิด">✕</button></div><div class="rulesbody"></div></div>`;
  const ph=document.createComment('rulesbox'); rb.before(ph); o.querySelector('.rulesbody').appendChild(rb); rb.open=true; document.body.appendChild(o);
  const x=()=>{ rb.open=false; if(ph.parentNode) ph.replaceWith(rb); o.remove(); }; o.querySelector('[data-k=x]').onclick=x; o.addEventListener('click',e=>{ if(e.target===o) x(); }); }
function saIntroCard(){ if(typeof document==='undefined'||!document.getElementById('ytabs')||document.querySelector('.overlay')||(G&&(G.alignNeed||G._alignJust))||saIntroSeen()) return; const S=SEC(), o=document.createElement('div'); o.className='overlay saintroov'; o.dataset.theme='secretary';
  o.innerHTML=`<div class="sheet modal saintro" role="dialog" aria-label="แนะนำเลขาฯ ผู้ช่วย"><div class="memo-head"><div><small>เลขาฯ ผู้ช่วยสะสางงาน</small><h2>${S.i} ${esc(sx('{me}ช่วยท่านได้ 3 อย่าง{k}'))}</h2></div></div>
   <ul class="saiul saisteps"><li><span aria-hidden="true">📋</span><div><b>สรุปงานต้นปี</b><small>${esc(sx('เรียงให้ว่าเรื่องไหนต้องทำ ควรทำ หรือแค่ควรรู้'))}</small></div></li>
   <li><span aria-hidden="true">📍</span><div><b>พาไปที่ปุ่ม</b><small>${esc(sx('แตะแล้ว{me}พาไปถึงปุ่มที่ต้องกดเลย'))}</small></div></li>
   <li><span aria-hidden="true">⚡</span><div><b>ทำแทนในปุ่มเดียว</b><small>${esc(sx('บางเรื่อง{me}จัดการให้ ท่านแค่อนุมัติ'))}</small></div></li></ul>
   <p class="saikey"><b>สีกรอบเลขาฯ ด้านล่างจอ</b> 🔴 ต้องทำ · 🟠 ควรทำ · 🔵 ควรรู้</p>
   <button class="btn red u-w100" data-k="ok">เข้าใจแล้ว</button></div>`;
  document.body.appendChild(o); const x=()=>{ try{ localStorage.setItem('pm_saintro','1'); }catch(e){} saDockHello(o); }; o.querySelectorAll('[data-k]').forEach(b=>b.onclick=x); } function toastLive(){ const b=document.getElementById('toastbox'), now=Date.now(); _tRecent=_tRecent.filter(x=>now-x<300); return (b?b.querySelectorAll('.toast').length:0)+_tRecent.length; }
function toastPump(){ while(_tq.length&&toastLive()<2){ const [t,o]=_tq.shift(); _tRecent.push(Date.now()); _toastRaw(t,o); } if(_tq.length) setTimeout(toastPump,400); }

/* b180 · นักข่าวทำเนียบถามตรง = ป๊อปอัปคั่นระหว่างวาระ ปีละครั้ง ไม่ใช่วาระ ไม่นับโควตาวาระ (ผู้ใช้อนุมัติ) */
function jqPopup(m,next){ const ev=jqEvent(m), o=document.createElement('div'); o.className='overlay jqov'; let sel=null; const ord=Object.keys(STATS);
  const fxl=c=>{ const ks=Object.keys(c.fx||{}).filter(k=>STATS[k]&&c.fx[k]).sort((a,b)=>ord.indexOf(a)-ord.indexOf(b)); const up=ks.filter(k=>fxGood(k,c.fx[k])).map(k=>fxNum(k,c.fx[k])), dn=ks.filter(k=>!fxGood(k,c.fx[k])).map(k=>fxNum(k,c.fx[k])); const ex=[c.trust?[c.trust>0,`🤝 ความน่าเชื่อถือ ${c.trust>0?'+':'−'}${Math.abs(c.trust)}`]:null,c.prel?[c.prel>0,`📰 ความสัมพันธ์กับสื่อ ${c.prel>0?'+':'−'}${Math.abs(c.prel)}`]:null,c.coalH?[false,'🤝 พรรคร่วมไม่พอใจขึ้น']:null,c.pty?[true,'🤝 พรรคร่วมพอใจขึ้น']:null].filter(Boolean); up.push(...ex.filter(x=>x[0]).map(x=>x[1])); dn.push(...ex.filter(x=>!x[0]).map(x=>x[1])); if(c.p!==undefined){ const fd=Object.keys(c.ff||{}).filter(k=>STATS[k]).map(k=>fxNum(k,c.ff[k])); dn.push(`🎲 ลุ้น ${Math.round(c.p*100)}% ถ้าพลาด ${fd.join(' ')}`); }
    return `${up.length?`<div class="pros">👍 ${up.join(' · ')}</div>`:''}${dn.length?`<div class="cons">👎 ${dn.join(' · ')}</div>`:''}`; };
  o.innerHTML=`<div class="sheet modal jqsheet" role="dialog" aria-labelledby="jqh"><div class="memo-head"><div><small>${esc(JOURNO.outlet)} · ระหว่างพักวาระ</small><h2 id="jqh">${esc(ev.title)}</h2></div></div><p class="jqq">${esc(ev.d)}</p>
   <div class="choices">${ev.c.map((c,i)=>{ const no=c.pc&&G.pc<c.pc; return `<button class="ch${no?' cant':''}" data-jq="${i}"${no?` data-why="${esc(whyPC(c.pc))}"`:''}><span class="tag pccap${no?' short':''}">🎖️ ${c.pc||0}</span><br><b>${esc(c.t)}</b><div class="asmt">${fxl(c)}</div></button>`; }).join('')}</div>
   <button class="u-w100 u-mt10 btn red" id="jqok" disabled>เลือกคำตอบก่อน</button></div>`;
  document.body.appendChild(o); const ok=o.querySelector('#jqok');
  o.querySelectorAll('[data-jq]').forEach(b=>b.onclick=()=>{ if(b.classList.contains('cant')) return; sel=+b.dataset.jq; o.querySelectorAll('[data-jq]').forEach(x=>x.classList.toggle('picked',x===b)); ok.disabled=false; ok.textContent='✅ ตอบแบบนี้'; });
  ok.onclick=()=>{ if(sel===null) return; let res=null; try{ res=choose(ev,ev.c[sel]); }catch(e){} const c=ev.c[sel]; try{ jqAfter(ev,c,res); }catch(e){} o.remove(); const rr=res&&res.ok===false?(c.fr||c.r):c.r; toast(`🎤 ${(res&&res.h)||c.h}${rr?' · '+rr:''}`); next&&next(); }; }
function divPanel(){ return `<details class="sec divsec"><summary><h3>🎭 กลยุทธ์คุมกระแสต่อต้าน <small class="hsub">สมัยละ 1 ครั้งต่อวิธี</small></h3></summary>
  <p class="sechint">ลดแรงต้านจากกลุ่มเคลื่อนไหวได้ทันทีและต่อเนื่อง 3–4 ปี แต่ปีต่อๆ ไปจะมีราคาที่ต้องจ่าย และนับเป็นสไตล์การปกครองแบบใช้กำลัง</p>
  <div class="ptable">${Object.entries(DIVT).map(([k,D])=>{ const S=divSum(D), why=divUsed(k)?'ใช้ไปแล้วในสมัยนี้':G.pc<D.pc?whyPC(D.pc):''; return `<button class="ch${why?' cant':''}" data-div="${k}" ${why?`data-why="${esc(why)}"`:''}><span class="tag pccap${G.pc<D.pc?' short':''}">🎖️ ${D.pc}</span><br><b>${D.i} ${esc(D.n)}</b><small class="divd">${esc(D.d)}</small><div class="asmt"><div class="pros">👍 ได้ตอนนี้ (รวม 4 ปี): ${D.cash<0?`💰 เงินคลัง +${-D.cash} · `:''}${S.now.join(' · ')}</div><div class="cons">👎 จ่ายภายหลัง (ปีถัดไปเป็นต้นไป): ${S.later.join(' · ')}</div><div class="asmtq">${D.cash>0?`ใช้งบ 💸${D.cash} · `:''}นับเป็น 🔫 ใช้กำลัง</div></div></button>`; }).join('')}</div></details>`; }
function oppLocCard(L,k){ const D=OPP_LOCAL[L.i], C=OPP_CAT[D[1]], R=RG[D[0]];
  return `<button class="ch oppl${L.ch!==null?' done':''}" data-oppl="${k}" ${L.ch!==null?'disabled':''}><b>${C.i} ${esc(D[2])}</b><small class="oppd">${R.icon} ${R.n} · ${C.n}</small><div class="asmtq">${L.ch===null?'แตะเพื่อเลือกวิธีช่วย':L.ch===3?'⏭️ ปล่อยผ่านปีนี้':'✅ '+esc(C.o[L.ch])}</div></button>`; }
function oppAudCard(A,k){ const P=PROMISES.find(p=>p.id===A.id)||{n:A.id,icon:'📜'}, dn=A.done[G.year]||[];
  return `<div class="mcard oppa"><b>${P.icon||'📜'} ${esc(P.n)}</b><div class="oppbar" role="meter" aria-valuenow="${Math.round(A.info)}" aria-valuemin="0" aria-valuemax="100" aria-label="ข้อมูลที่มี"><i class="w${Math.round(A.info/10)*10}"></i></div>
   <small class="oppd">ข้อมูล ${Math.round(A.info)}% · ความแม่นยำ ${A.info?Math.round(A.acc*100)+'%':'—'} · ยื่นอภิปรายได้เมื่อข้อมูลถึง 60%</small>
   ${A.filed?'<div class="asmtq">🗂️ ยื่นอภิปรายเรื่องนี้แล้ว</div>':A.info>=60?`<button class="btn red u-w100 u-mt8" data-oppf="${k}">⚖️ ยื่นอภิปรายไม่ไว้วางใจเรื่องนี้</button>`:''}
   ${A.filed||A.info>=100?'':`<button class="btn mbtn u-w100 u-mt8" data-oppm="${k}">🔎 ตรวจสอบเพิ่ม · ปีนี้ ${dn.length}/${OPP_AUD.length}</button>`}</div>`; }
function oppAudModal(k){ const A=G.opp.aud[k], P=PROMISES.find(p=>p.id===A.id)||{n:A.id}, dn=A.done[G.year]||[], o=document.createElement('div'); o.className='overlay oppov'; const sel={v:null};
  o.innerHTML=`<div class="sheet modal" role="dialog" aria-labelledby="opah"><div class="memo-head"><div><small>ตรวจสอบนโยบายหาเสียงของรัฐบาล</small><h2 id="opah">${esc(P.n)}</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div><p class="sechint">ข้อมูลตอนนี้ ${Math.round(A.info)}% · ยื่นอภิปรายได้เมื่อถึง 60%</p>
   <div class="choices">${OPP_AUD.map((m,i)=>{ const used=dn.includes(m.id), no=used||!oppCost(m.fund,m.pc); return `<button class="ch${no?' cant':''}" data-pk="${i}" ${no?'disabled':''}><span class="tag pccap">🎖️ ${m.pc}</span><br><b>${m.i} ${m.n}</b><small class="oppd">${m.d}</small><div class="asmt"><div class="pros">👍 ข้อมูล +${oppAudGain(m)}% · แม่นยำ ${Math.round(m.acc*100)}%</div>${m.risk?`<div class="cons">👎 โอกาสถูกจับได้ ${Math.round(m.risk*100)}% · เรื่องอื้อฉาว +6</div>`:''}${used||m.fund?`<div class="asmtq">${used?'ใช้แล้วปีนี้':`💰 เงินพรรค ${m.fund}`}</div>`:''}</div></button>`; }).join('')}</div>
   <button class="u-w100 u-mt10 btn red" id="opok" disabled>เลือกวิธีก่อน</button></div>`;
  document.body.appendChild(o); const ok=o.querySelector('#opok'); oppPick(o,sel,ok,'✅ ตรวจสอบด้วยวิธีนี้'); o.querySelector('[data-close]').onclick=()=>o.remove();
  ok.onclick=()=>{ if(sel.v===null) return; const r=oppAudit(k,OPP_AUD[sel.v].id); if(!r) return; o.remove(); toast(`🔎 ได้ข้อมูลเพิ่ม ${r.g}%${r.caught?' · ⚠️ คนในถูกจับได้ สื่อตีข่าว':''}`); const y=window.scrollY; renderOpp(); window.scrollTo(0,y); }; }
function renderOpp(){ if(typeof document==='undefined'||!$app) return; const O=G.opp, left=O.loc.filter(x=>x.ch===null).length;
  document.documentElement.classList.remove('elecmode');
  $app.innerHTML=`<div class="sheet fade oppsheet"><div class="elechead"><small>🗣️ ผู้นำฝ่ายค้าน · พรรค${esc(G.partyName||'ฟ้าใหม่')}</small><h2>ฝ่ายค้าน พ.ศ. ${realY()}</h2></div>
   ${oppMeters()}
   <p class="sechint">ฝ่ายค้านใช้ได้แค่ทุนพรรคและเงินพรรค ไม่มีอำนาจสั่งการรัฐ เป้าหมายคือชนะเลือกตั้งปลายปีที่ 4 และตั้งรัฐบาลให้ได้${O.sc?` · ⚠️ เรื่องอื้อฉาวสะสม ${O.sc}${O.press>=60?' (นักข่าวยังช่วยบรรเทา)':''}`:''}</p>
   <details class="sec" open><summary><h3>📍 ลงพื้นที่ช่วยชาวบ้าน <small class="hsub">เหลือ ${left}/${oppYN()} เรื่องปีนี้</small></h3></summary><div class="ptable">${O.loc.map(oppLocCard).join('')}</div></details>
   <details class="sec" open><summary><h3>🔎 ตรวจสอบนโยบายหาเสียงของรัฐบาล <small class="hsub">3 เรื่อง</small></h3></summary>${O.aud.map(oppAudCard).join('')}</details>
   <button class="btn red u-w100 u-mt10" id="oppnext" ${left?'disabled':''}>${left?`ลงพื้นที่ให้ครบอีก ${left} เรื่องก่อนจบปี`:O.snap?'🗳️ ไปสู่การเลือกตั้งใหม่ →':G.year>=4?'🗳️ ไปสู่การเลือกตั้งก่อนสมัยที่ 2 →':`▶ จบปีที่ ${G.year}`}</button></div>`;
  $app.querySelectorAll('[data-oppl]').forEach(b=>b.onclick=()=>oppLocModal(+b.dataset.oppl));
  $app.querySelectorAll('[data-oppm]').forEach(b=>b.onclick=()=>oppAudModal(+b.dataset.oppm));
  $app.querySelectorAll('[data-oppf]').forEach(b=>b.onclick=()=>oppFileModal(+b.dataset.oppf));
  const nx=document.getElementById('oppnext'); if(nx) nx.onclick=()=>{ const r=oppYearEnd(); if(r==='elec'){ toast('🗳️ เข้าสู่ช่วงเลือกตั้ง'); return oppToElection(); } toast(`📅 เริ่มปีที่ ${G.year} ของการเป็นฝ่ายค้าน`); try{ if(typeof saveGame==='function') saveGame('year'); }catch(e){} renderOpp(); window.scrollTo({top:0}); }; }
function oppLocModal(k){ const L=G.opp.loc[k], D=OPP_LOCAL[L.i], C=OPP_CAT[D[1]], R=RG[D[0]], o=document.createElement('div'); o.className='overlay oppov'; const sel={v:null};
  o.innerHTML=`<div class="sheet modal" role="dialog" aria-labelledby="opph"><div class="memo-head"><div><small>${R.icon} ${R.n} · ${C.i} ${C.n}</small><h2 id="opph">${esc(D[2])}</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div><p class="sechint">${esc(D[3])}</p>
   <div class="choices">${C.o.map((t,i)=>{ const F=OPP_OFX[i], no=!oppCost(F[0],F[1]); return `<button class="ch${no?' cant':''}" data-pk="${i}" ${no?'disabled':''}><span class="tag pccap">🎖️ ${F[1]}</span><br><b>${esc(t)}</b><div class="asmt"><div class="pros">👍 ฐานเสียง${R.n} +${rpD(F[2])} · ฐานเสียงพรรค +${F[3]}%${F[4]?` · 📰 นักข่าว +${F[4]}`:''}</div><div class="asmtq">💰 เงินพรรค ${F[0]}</div></div></button>`; }).join('')}
    <button class="ch" data-pk="3"><b>ยังไม่ช่วยเรื่องนี้ในปีนี้</b><div class="asmt"><div class="cons">👎 ฐานเสียง${R.n} −2</div></div></button></div>
   <button class="u-w100 u-mt10 btn red" id="opok" disabled>เลือกวิธีก่อน</button></div>`;
  document.body.appendChild(o); const ok=o.querySelector('#opok'); oppPick(o,sel,ok,'✅ ยืนยันวิธีนี้'); o.querySelector('[data-close]').onclick=()=>o.remove();
  ok.onclick=()=>{ if(sel.v===null) return; if(oppLocal(k,sel.v)){ o.remove(); toast(sel.v===3?'⏭️ ปล่อยผ่านเรื่องนี้':'🤝 ชาวบ้านจำได้ว่าใครมาช่วย'); const y=window.scrollY; renderOpp(); window.scrollTo(0,y); } }; }
function oppFileModal(k){ const A=G.opp.aud[k], P=PROMISES.find(p=>p.id===A.id)||{n:A.id}, clean=oppFinding(A), o=document.createElement('div'); o.className='overlay oppov'; const sel={v:null};
  const opts=clean?OPP_SPIN.map((S,i)=>({i,t:`${S.i} ${S.n}`,pros:[S.gp?`🏛️ นิยมรัฐบาล ${S.gp}`:'',S.base?`📊 ฐานเสียงพรรค +${S.base}%`:'',S.fall?`โอกาสรัฐบาลแพ้มติ ${Math.round(rcSpinFall(S)*100)}%${rcSpinFall(S)>S.fall?' (พรรคร่วมระหองระแหง)':''}`:'',S.press?`📰 นักข่าว +${S.press}`:''].filter(Boolean),cons:S.caught?[`โอกาสถูกจับได้ ${Math.round(S.caught*100)}% · ถ้าถูกจับ เรื่องอื้อฉาว +${S.sc} มีผลกับเลือกตั้งถ้าสัมพันธ์กับนักข่าวต่ำกว่า 60`]:[],cost:S.pc?`🎖️ ทุนพรรค ${S.pc}${S.fund?` · 💰 เงินพรรค ${S.fund}`:''}`:'🎖️ 0',no:!oppCost(S.fund,S.pc),why:oppNoCost(S.fund,S.pc),mode:S.id}))
   :[{i:0,t:'⚖️ อภิปรายตรงๆ ตามหลักฐาน',pros:[`โอกาสรัฐบาลแพ้มติ ${Math.round(oppFallP(A)*100)}%${A.invBoost?' (รวมผลจากการซักในสภา)':''}`,'ถ้ารอด คะแนนนิยมรัฐบาลจะดิ่งหนัก'],cons:[`ความแม่นยำของข้อมูล ${Math.round(A.acc*100)}% ถ้าผลตรวจผิด ฝ่ายค้านจะเสียเครดิต`],cost:'🎖️ ทุนพรรค 10',no:!oppCost(0,10),why:oppNoCost(0,10),mode:'direct'}];
  o.innerHTML=`<div class="sheet modal" role="dialog" aria-labelledby="opfh"><div class="memo-head"><div><small>ยื่นอภิปรายไม่ไว้วางใจ</small><h2 id="opfh">${esc(P.n)}</h2></div><button class="hbtn dark" data-close="1" aria-label="ปิด">✕</button></div>
   <p class="sechint">ผลตรวจของพรรค (ข้อมูล ${Math.round(A.info)}% · แม่นยำ ${Math.round(A.acc*100)}%): <b>${clean?'โครงการนี้ดูโปร่งใส ไม่พบการทุจริต':'พบหลักฐานความไม่โปร่งใส'}</b></p>
   <div class="choices">${opts.map(x=>`<button class="ch${x.no?' cant':''}" data-pk="${x.i}" ${x.no?'disabled':''}>${/🎖️\s?\d/.test(x.cost)?pcSplit(x.cost).chip+'<br>':''}<b>${esc(x.t)}</b><div class="asmt">${x.pros.length?`<div class="pros">👍 ${x.pros.join(' · ')}</div>`:''}${x.cons.length?`<div class="cons">👎 ${x.cons.join(' · ')}</div>`:''}${/🎖️\s?\d/.test(x.cost)?pcSplit(x.cost).line:`<div class="asmtq">${x.cost}</div>`}</div></button>`).join('')}</div>
   <button class="u-w100 u-mt10 btn red" id="opok" disabled>เลือกวิธีก่อน</button></div>`;
  document.body.appendChild(o); const ok=o.querySelector('#opok'); oppPick(o,sel,ok,'✅ ยืนยัน'); o.querySelector('[data-close]').onclick=()=>o.remove();
  ok.onclick=()=>{ if(sel.v===null) return; const x=opts.find(z=>z.i===sel.v); const r=oppFile(k,x.mode); if(!r) return; o.remove(); toast((r.fall?'🏛️ ':r.caught?'⚠️ ':'⚖️ ')+r.txt); renderOpp(); }; }
/* ---------- ชุด 1: สถานการณ์รัฐบาล ---------- */
function ovSnap(){ if(!G||G.preElection||G.oppMode) return; if(G._ovY!==G.year){ G.ovPrev=G.ovCur||null; G.ovCur={y:G.year,s:{...G.s},di:(typeof devIndex==='function'?devIndex():null)}; G._ovY=G.year; }
  /* บันทึกเฉพาะปีแรกที่เป็นรัฐบาลจริง เซฟเก่าที่ไม่มีบันทึกจะไม่แต่งข้อมูลขึ้นเอง */ if(!G.govStart&&G.year===(G.oppDone?5:1)) G.govStart={y:G.year,s:{...G.s},di:(typeof devIndex==='function'?devIndex():null),seats:G.seats?G.seats.gov:null,coal:(G.coalition||[]).slice()}; }
function ovTrend(k){ const P=G.ovPrev&&G.ovPrev.s; if(!P||P[k]===undefined) return 0; const d=G.s[k]-P[k]; return Math.abs(d)<3?0:(k==='cor'?-d:d); }
function ovItems(){ const s=G.s, L=[], pt=n=>n>0?'↗ ดีขึ้นจากปีก่อน':n<0?'↘ แย่ลงจากปีก่อน':'';
  /* เศรษฐกิจและค่าครองชีพ */ { const t=ovTrend('eco'), tc=ovTrend('cash'); let w=0, txt=[];
    if(s.eco<40){ txt.push('เศรษฐกิจซบเซา ค่าครองชีพเป็นแรงกดดันหลัก'); w+=3; } else if(s.eco>=65){ txt.push('เศรษฐกิจขยายตัวดี'); w-=1; }
    if(s.cash<30){ txt.push('เงินคลังตึงตัว ต้องระวังโครงการใหม่'); w+=3; } else if(s.cash<45){ txt.push('สถานะการคลังต้องเฝ้าระวัง'); w+=1; }
    if(txt.length||t||tc) L.push({k:'eco',i:'💰',h:'เศรษฐกิจและการคลัง',txt:txt.join(' · ')||'ทรงตัว',tr:pt(t||tc),w,go:'bud'}); }
  /* เสถียรภาพทางการเมือง */ { const hl=typeof houseLabel==='function'?houseLabel():'', sour=(G.coalition||[]).filter(id=>G.pty[id]&&G.pty[id].h>65), t=ovTrend('stab'); let w=0, txt=[];
    if(/ข้างน้อย|ปริ่มน้ำ/.test(hl)){ txt.push(`รัฐบาล${hl}`); w+=2; }
    if(sour.length){ txt.push(`${sour.map(id=>PT[id].name).join(' และ ')}ในพรรคร่วมเริ่มไม่พอใจ`); w+=2; }
    if(s.stab<40){ txt.push('เสถียรภาพต่ำ เสี่ยงแรงกดดันนอกสภา'); w+=3; }
    if(txt.length||t) L.push({k:'stab',i:'🏛️',h:'เสถียรภาพทางการเมือง',txt:txt.join(' · ')||`รัฐบาล${hl||'ทรงตัว'}`,tr:pt(t),w,go:'gov'}); }
  /* การพัฒนาประเทศ */ { const di=typeof devIndex==='function'?devIndex():null, pdi=G.ovPrev&&G.ovPrev.di, run=(G.projects||[]).length+(G.infra||[]).filter(x=>!x.done).length; const txt=[];
    if(run) txt.push(`มีงานก่อสร้างที่กำลังเดิน ${run} งาน`); const dd=(di!=null&&pdi!=null)?di-pdi:0;
    if(txt.length||Math.abs(dd)>=2) L.push({k:'dev',i:'🏗️',h:'การพัฒนาประเทศ',txt:txt.join(' · ')||'ยังไม่มีงานก่อสร้างที่กำลังเดิน',tr:Math.abs(dd)>=2?pt(dd):'',w:run?0:1,go:'inv'}); }
  /* ประชาชนและกลุ่มผลประโยชน์ */ { const hot=GROUPS.filter(g=>(G.grp[g.id]??0)>=75), t=ovTrend('pop'); let w=0; const txt=[];
    if(hot.length){ txt.push(`${hot.map(g=>g.icon+' '+g.name).join(', ')} กดดันหนัก`); w+=2+hot.length; }
    if(s.pop<40){ txt.push('ความนิยมรัฐบาลต่ำ'); w+=2; } else if(s.pop>=65) txt.push('ประชาชนส่วนใหญ่ยังให้โอกาส');
    if(txt.length||t) L.push({k:'pop',i:'👥',h:'ประชาชนและกลุ่มผลประโยชน์',txt:txt.join(' · ')||'ไม่มีกลุ่มที่กดดันหนัก',tr:pt(t),w,go:'pol'}); }
  /* ชุด 4: แนวทางรัฐบาลจากการตัดสินใจจริง (นับจาก G.tags) และด้านที่แนวทางนั้นต้องจ่าย */ { const T=G.tags||{}, top=Object.keys(T).filter(k=>STYLE[k]&&T[k]>=3).sort((a,b)=>T[b]-T[a])[0];
    const COST={populist:'cash',force:'law',mil:'law',grey:'cor',shady:'cor',gamble:'cor',traffic:'intl',tech:'pop',law:'mil',royal:'intl',nation:'intl',foreign:'pop'};
    if(top){ const c=COST[top], v=c&&Math.round(G.s[c]), weak=c&&(c==='cor'?v>=45:v<45); L.push({k:'style',i:'🧭',h:'แนวทางรัฐบาลท่าน',txt:`${STYLE[top]} · เลือกแนวนี้ ${T[top]} ครั้ง${c?` · ด้านที่แนวทางนี้ต้องจ่าย: ${STATS[c].n} ${v}${weak?' (เริ่มเห็นผล)':''}`:''}`,tr:'',w:weak?2:0,go:'pol'}); } }
  return L; }
function ovHeadline(L){ const bad=L.filter(x=>x.w>=2).sort((a,b)=>b.w-a.w), good=L.filter(x=>x.w<=0&&/ดีขึ้น|ขยายตัวดี|ให้โอกาส|กำลังเดิน/.test(x.txt+x.tr));
  if(!bad.length&&!good.length) return 'ปีนี้ยังไม่มีประเด็นที่น่ากังวลเป็นพิเศษ';
  const b=bad.slice(0,2).map(x=>x.txt.split(' · ')[0]), g=good.slice(0,1).map(x=>x.txt.split(' · ')[0]);
  const sp=x=>/^\p{Extended_Pictographic}/u.test(x)?' '+x:x; return `${b.length?`รัฐบาลกำลังเผชิญ${sp(b[0])}${b[1]?' และ'+sp(b[1]):''}`:'รัฐบาลยังไม่มีแรงกดดันหนัก'}${g.length?` ขณะที่${g[0]}`:''}`; }
function ovPanel(){ const L=ovItems(), mem=(G.dmem||[]).filter(x=>x.y===G.year);
  return `<details class="sec ovsec" open><summary><h3>🧭 สถานการณ์รัฐบาลตอนนี้</h3></summary>
   <p class="ovhead">${esc(ovHeadline(L))}</p>
   <ul class="ovlist">${L.sort((a,b)=>b.w-a.w).map(x=>`<li class="${x.w>=2?'ovw':x.w<=0?'ovk':''}"><b>${x.i} ${x.h}</b><span>${esc(x.txt)}${x.tr?` <em>${x.tr}</em>`:''}</span><button class="btn ghost" data-ovgo="${x.go}" aria-label="ไปดูรายละเอียด ${x.h}">ดู →</button></li>`).join('')}</ul>
   ${mem.length?`<div class="secsub">🧠 ผลจากการตัดสินใจในอดีตที่เกิดขึ้นปีนี้</div><ul class="ovmem">${mem.map(m=>`<li class="${m.tone==='bad'?'ovw':'ovk'}"><b>${esc(m.src)}${m.sy?` (ปีที่ ${m.sy})`:''}</b><span>${dmTerm(m)} · ${esc(m.txt)}</span></li>`).join('')}</ul>`:''}
   <p class="sechint">คำนวณจากค่าจริงของรัฐบาลตอนนี้ เทียบกับต้นปีก่อน</p></details>`; }
function ovForecastRows(){ const P=G.ovPrev&&G.ovPrev.s, F=[]; if(P){ const dc=G.s.cash-P.cash; if(dc<=-3&&G.s.cash>20){ const y=Math.max(1,Math.ceil((G.s.cash-20)/-dc)), d=Math.round(-dc); F.push({i:'🏦',h:'เงินคลังจะต่ำกว่า 20',d:`ถ้าลดลงปีละราว ${d} เท่าปีที่ผ่านมา`,w:`ราว ${y} ปี`,k:y<=2?'bad':'warn',tx:`ถ้าเงินคลังลดลงปีละราว ${d} เท่าปีที่ผ่านมา จะต่ำกว่า 20 ในราว ${y} ปี`}); }
   const dp=G.s.pop-P.pop; if(dp<=-3&&G.s.pop>30){ const y=Math.max(1,Math.ceil((G.s.pop-30)/-dp)), d=Math.round(-dp); F.push({i:'❤️',h:'ความนิยมจะต่ำกว่า 30',d:`ถ้าลดลงปีละราว ${d} ต่อไป`,w:`ราว ${y} ปี`,k:y<=2?'bad':'warn',tx:`ถ้าความนิยมลดลงปีละราว ${d} ต่อไป จะต่ำกว่า 30 ในราว ${y} ปี`}); } }
  if(G.year%4===0&&G.year<TOTAL_YEARS) F.push({i:'🗳️',h:'การเลือกตั้ง',d:'ครบวาระ 4 ปีของสภา',w:'ปลายปีนี้',k:'warn',tx:'ปลายปีนี้มีการเลือกตั้ง'}); else if(G.year%4===3) F.push({i:'🗳️',h:'การเลือกตั้ง',d:'เหลือเวลาทำตามสัญญาอีกปีกว่า',w:'ปีหน้า',k:'',tx:'ปีหน้าเป็นปีเลือกตั้ง'}); return F; }
function ovForecast(){ return ovForecastRows().map(x=>x.tx); }
function oppAudList(A){ const L=OPP_AUD.slice(), J=OPP_JOB_AUD[G.job]; if(J) L.push({...J,id:'job'}); const P=PROMISES.find(p=>p.id===A.id); if(P&&P.camp&&G.home&&P.camp[G.home]) L.push({id:'home',i:RG[G.home].icon,n:`เครือข่ายบ้านเกิด${RG[G.home].n}`,pc:2,fund:0,info:22,acc:.85,d:'นโยบายนี้หาเสียงในภาคบ้านเกิดของท่าน คนในพื้นที่ช่วยเก็บข้อมูลให้'}); return L; }
function renderOppIssue(reg,j){ const L=G.opp.pool[reg][j], D=OPP_LOCAL[L.i], C=OPP_CAT[D[1]], R=RG[D[0]];
  oppPage({kick:`📍 ลงพื้นที่ · ${R.icon} ${R.n} · ${C.i} ${C.n}`,title:D[2],desc:D[3],okTxt:'✅ ลงพื้นที่ด้วยวิธีนี้',
   opts:[...C.o.map((t,i)=>{ const F=OPP_OFX[i]; return {t,chips:[oppCostTxt(F[0],F[1])],pros:[`ฐานเสียง${R.n} +${rpD(F[2])}`,`ฐานเสียงพรรค +${F[3]}%`,...(F[4]?[`📰 สื่อ +${F[4]}`]:[])],no:!oppCost(F[0],F[1])}; }),{t:'ยังไม่ช่วยเรื่องนี้ในปีนี้',chips:['🎖️ 0'],cons:[`ฐานเสียง${R.n} −2`]}],
   onPick:i=>{ if(!oppLocal(reg,j,i)) return toast('⚠️ ทุนพรรคและเงินพรรคไม่พอ'); toast(i===3?`⏭️ ${D[2]} ยังรอความช่วยเหลือ`:OPP_TOAST[i](D[2],R,OPP_OFX[i])); renderOpp(); }}); }
function renderOppAudit(k){ const A=G.opp.aud[k], P=PROMISES.find(p=>p.id===A.id)||{n:A.id,icon:'📜'}, dn=A.done[G.year]||[], L=oppAudList(A);
  oppPage({kick:`🔎 ตรวจสอบนโยบายหาเสียงของรัฐบาล · ข้อมูลตอนนี้ ${Math.round(A.info)}%`,title:`${P.icon||'📜'} ${P.n}`,desc:'แต่ละวิธีใช้ได้ปีละครั้งต่อเรื่อง ข้อมูลถึง 60% จึงยื่นอภิปรายไม่ไว้วางใจได้',okTxt:'✅ ตรวจสอบด้วยวิธีนี้',
   extra:(A.clues||[]).length?`<section class="evsec" aria-label="เบาะแสที่ได้แล้ว"><div class="evhead"><b>🗂️ เบาะแสที่ได้แล้ว (${A.clues.length})</b></div>${A.clues.slice().reverse().map(c=>`<article class="evcard sm"><b class="evt">${esc(c.t)}</b><p class="evrow"><span>ได้จาก</span>${esc(c.m)} · พ.ศ. ${realY(c.y)}</p>${c.w?`<p class="evrow"><span>ทำไมสำคัญ</span>${esc(c.w)}</p>`:''}${c.xn?`<p class="evrow"><span>ตรวจต่อ</span>${esc(c.xn)}</p>`:''}</article>`).join('')}</section>`:'',
   opts:L.map(m=>{ const used=dn.includes(m.id); return {t:`${m.i} ${m.n}`,sub:m.d,chips:[oppCostTxt(m.fund,m.pc)],pros:[`ข้อมูล +${oppAudGain(m)}%`,`แม่นยำ ${Math.round(m.acc*100)}%`,...(m.press?[`📰 สื่อ +${m.press}`]:[])],cons:m.risk?[`โอกาสถูกจับได้ ${Math.round(m.risk*100)}% · เรื่องอื้อฉาว +6`]:[],no:used||!oppCost(m.fund,m.pc),mid:m.id}; }),
   onPick:i=>{ const r=oppAudit(k,L[i].id); if(!r) return; toast(`🔎 ได้ข้อมูลเพิ่ม ${r.g}% · ${r.ev&&r.ev.none?'ไม่มีเบาะแสใหม่':'เบาะแส: '+r.clue}${r.caught?' · ⚠️ คนในถูกจับได้':''}`); renderOpp(); }}); }
function renderOppFile(k){ const A=G.opp.aud[k], P=PROMISES.find(p=>p.id===A.id)||{n:A.id}, clean=oppFinding(A);
  const opts=clean?OPP_SPIN.map(S=>({t:`${S.i} ${S.n}`,chips:[S.pc||S.fund?oppCostTxt(S.fund,S.pc):'🎖️ 0'],pros:[S.gp?`🏛️ นิยมรัฐบาลคู่แข่ง ${S.gp}`:'',S.base?`📊 ฐานเสียงพรรค +${S.base}%`:'',S.fall?`โอกาสรัฐบาลแพ้มติ ${Math.round(rcSpinFall(S)*100)}%${rcSpinFall(S)>S.fall?' (พรรคร่วมระหองระแหง)':''}`:'',S.press?`📰 สื่อ +${S.press}`:''].filter(Boolean),cons:S.caught?[`โอกาสถูกจับได้ ${Math.round(S.caught*100)}% · ถ้าถูกจับ เรื่องอื้อฉาว +${S.sc}`]:[],no:!oppCost(S.fund,S.pc),why:oppNoCost(S.fund,S.pc),mode:S.id}))
   :[{t:'⚖️ อภิปรายตรงๆ ตามหลักฐาน',chips:[oppCostTxt(0,10)],pros:[`โอกาสรัฐบาลแพ้มติ ${Math.round(oppFallP(A)*100)}%${A.invBoost?' (รวมผลจากการซักในสภา)':''}`,'ถ้ารอด นิยมรัฐบาลคู่แข่ง −15'],cons:[`ข้อมูลแม่นยำ ${Math.round(A.acc*100)}% ถ้าผลตรวจผิด ฝ่ายค้านเสียเครดิต`],no:!oppCost(0,10),why:oppNoCost(0,10),mode:'direct'}];
  oppPage({memo:{k:'บันทึกการประชุมสภา',s:'อภิปราย'},title:P.n,desc:`ผลตรวจของพรรค (ข้อมูล ${Math.round(A.info)}% · แม่นยำ ${Math.round(A.acc*100)}%): ${clean?'โครงการนี้ดูโปร่งใส ไม่พบการทุจริต':'พบหลักฐานความไม่โปร่งใส'}`,okTxt:'✅ ยื่นด้วยวิธีนี้',opts,
   onPick:i=>{ const r=oppFile(k,opts[i].mode); if(!r) return; toast((r.fall?'🏛️ ':r.caught?'⚠️ ':'⚖️ ')+r.txt); renderOpp(); }}); }
/* b186 · บันทึกอัตโนมัติ: เด้งเฉพาะเมื่อข้อมูลที่บันทึกเปลี่ยนจริง */
/* b186 · noti ที่ขยายดูได้: ปิดการขยายหรือแตะนอก noti แล้วแถบเวลาวิ่งต่อ */
function toastResume(d){ const b=d.querySelector('.tbar'); if(b){ b.style.animation='none'; void b.offsetWidth; b.style.animation=''; b.style.animationDuration='3000ms'; b.style.animationPlayState='running'; } }
function renderOppVisit(z){ const O=G.opp, L=O.pool[z.reg][z.j], D=OPP_LOCAL[L.i], C=OPP_CAT[D[1]], R=RG[D[0]], n=O.queue.indexOf(z), opts=oppVisitOpts(D,R);
  const dots=`<div class="dots">${O.queue.map((q,i)=>`<i class="${i<n?'done':i===n?'now':''}"></i>`).join('')}<span>วาระ ${n+1}/${O.queue.length}</span></div>`;
  oppPaint(`<div class="sheet fade oppsheet pg-event"><div class="memo-head"><div><small>บันทึกข้อความ · พรรค${esc(G.partyName||'')} (ฝ่ายค้าน)</small>${dots}</div><div class="stamp">ลงพื้นที่</div></div>
   <span class="cat">${C.i} ${esc(C.n)}</span><span class="yr">${R.icon} ${esc(R.n)}</span>
   <h2 class="ev-title">${esc(D[2])}</h2><p class="ev-desc">${esc(D[3])}</p>
   <div class="choices">${opts.map((x,i)=>`<button class="ch${x.no?' cant':''}" data-i="${i}"${x.no?' data-why="ทุนพรรคและเงินพรรครวมกันไม่พอ"':''}><span class="tag pccap">${x.cost}</span><br>${esc(x.t)}<div class="asmt">${x.pros.length?`<div class="pros">👍 ${x.pros.join(' · ')}</div>`:''}${x.cons.length?`<div class="cons">👎 ${x.cons.join(' · ')}</div>`:''}</div></button>`).join('')}</div></div>`);
  let sel=null; const bar=document.createElement('div'); bar.className='confirmbar'; bar.innerHTML='<div class="cbtxt">แตะตัวเลือกเพื่อดูก่อน แล้วกดยืนยัน</div><button class="btn red" id="cfm" disabled>✅ ยืนยันการตัดสินใจ</button>'; $app.querySelector('.sheet').appendChild(bar);
  const cfm=bar.querySelector('#cfm');
  $app.querySelectorAll('.ch').forEach(b=>b.onclick=()=>{ if(b.classList.contains('cant')) return; sel=+b.dataset.i; $app.querySelectorAll('.ch').forEach(x=>x.classList.toggle('picked',x===b)); cfm.disabled=false; });
  cfm.onclick=()=>{ if(sel===null) return; if(!oppLocal(z.reg,z.j,sel)) return toast('⚠️ ทุนพรรคและเงินพรรครวมกันไม่พอ'); renderOppVisitResult(); }; }
function renderOppVisitResult(){ const O=G.opp, L=O.last; if(!L) return renderOpp(); const D=OPP_LOCAL[L.i], C=OPP_CAT[D[1]], R=RG[L.reg], done=O.yHelp||0, B=L.before;
  const chT=L.ci===3?'ยังไม่ลงพื้นที่เรื่องนี้ในปีนี้':C.o[L.ci];
  const h=L.ci===3?`${D[2]} ยังรอความช่วยเหลือ`:[`ของจากพรรคถึงมือชาวบ้าน${D[2]}ภายในวันเดียว`,`อาสาพรรคลงแรงกับชาวบ้าน${D[2]}`,`ปัญหาที่${D[2]}ขึ้นข่าวหน้าหนึ่ง`][L.ci];
  const r=L.ci===3?`ชาวบ้านจำได้ว่าพรรคไม่ได้มา คนใน${R.n}เริ่มพูดว่าฝ่ายค้านเก่งแต่พูด`:[`คนทั่ว${R.n}พูดถึงพรรคท่านว่าลงมือจริง ไม่ได้มาแค่ถ่ายรูป`,`ภาพทีมพรรคทำงานกับชาวบ้านถูกแชร์ไปทั่ว${R.n}`,`รัฐบาลถูกกดดันให้ลงมาแก้ปัญหา ชาวบ้านเห็นว่าฝ่ายค้านทำให้เรื่องขยับ`][L.ci];
  const A=L.aud&&O.aud[L.aud.k], P=A&&(PROMISES.find(p=>p.id===A.id)||{n:A.id});
  const chips=[oppDelta('ฐานเสียง'+R.n,rpL(B.rp),rpL(G.rp[L.reg])),oppDelta('ฐานเสียงพรรค',B.base,O.base,'%'),oppDelta('📰 สื่อ',B.press,O.press),oppDelta('🏛️ นิยมรัฐบาลคู่แข่ง',B.gov,O.govPop),oppDelta('🎖️ ทุน',B.pc,G.pc),oppDelta('💰 เงินพรรค',B.fund,O.fund)].join('');
  oppPaint(`<div class="sheet fade oppsheet"><div class="paper"><div class="mast"><span>ฝ่ายค้าน พ.ศ. ${realY()} · ลงพื้นที่ ${done}/${oppYN()}</span><b>ข่าวพรรค${esc(G.partyName||'')}</b><span>${R.icon} ${esc(R.n)}</span></div>
   <div class="youchose">🖊️ ท่านตัดสินใจ: <b>${esc(chT)}</b></div><div class="kicker">${C.i} ${esc(C.n)}</div><h2 class="hl">${esc(h)}</h2><p class="deck">${esc(r)}</p></div>
   ${oppEvSec(A,P,A?L.aud.g:0,L.aud&&(L.aud.ev||L.aud.clue))}
   ${chips?`<div class="dlabel">ผลต่อพรรค</div><div class="deltas">${chips}</div>`:''}
   <button class="btn red u-w100 u-mt10" id="oppnx">${O.phase==='review'?'📋 เข้าห้องยุทธศาสตร์ฝ่ายค้าน →':`▶ วาระถัดไป (${done+1}/${oppYN()})`}</button></div>`);
  document.getElementById('oppnx').onclick=()=>{ if(O.phase==='review') oppTab='sum'; renderOpp(); }; }
function renderOppReview(){ const O=G.opp; oppPressFold(); const tabs=[['sum','📋','สรุปปี'],['aud','🔎','ตรวจสอบ'],['med','📰','สื่อ']]; if(!tabs.some(t=>t[0]===oppTab)) oppTab='sum';
  const body=oppTab==='aud'?oppAudTab():oppTab==='med'?oppMedTab():oppSumTab(), last=G.year>=4||O.snap;
  oppPaint(`<div class="sheet fade oppsheet"><div class="u-tc opphead"><small>ห้องยุทธศาสตร์ฝ่ายค้าน · สรุปหลังจบปี · ${oppYrTxt()}</small><h2>ฝ่ายค้าน พ.ศ. ${realY()}</h2><div class="termbar">${[1,2,3,4].map(y=>`<span class="${y<G.year?'past':y===G.year?'now':''}">ปี ${y}</span>`).join('')}</div>${O.snap?'<div class="u-mt8 al warn">🗳️ รัฐบาลแพ้มติไม่ไว้วางใจ จะมีการเลือกตั้งใหม่หลังจบปีนี้</div>':G.year>=4?'<div class="u-mt8 al warn">🗳️ ปีสุดท้ายของสมัยฝ่ายค้าน จะมีการเลือกตั้งหลังจบปีนี้</div>':''}</div>
   <div class="ytwrap"><div class="tabs t3" id="otabs">${tabs.map(([id,ic,n])=>`<button class="tab ${oppTab===id?'on':''}" data-otab="${id}"><span>${ic}</span>${n}</button>`).join('')}</div></div>
   <div class="tabbody fade">${body}</div>
   <button class="u-w100 btn cta" id="oppnext">${O.snap?'🗳️ ไปสู่การเลือกตั้งใหม่ →':G.year>=4?'🗳️ ไปสู่การเลือกตั้งก่อนสมัยที่ 2 →':`▶ เปิดแฟ้มลงพื้นที่ปีหน้า`}</button></div>`);
  $app.querySelectorAll('[data-otab]').forEach(b=>b.onclick=()=>{ oppTab=b.dataset.otab; renderOpp(); });
  $app.querySelectorAll('[data-oppm]').forEach(b=>b.onclick=()=>renderOppAudit(+b.dataset.oppm));
  $app.querySelectorAll('[data-oppf]').forEach(b=>b.onclick=()=>renderOppFile(+b.dataset.oppf));
  $app.querySelectorAll('[data-med]').forEach(b=>b.onclick=()=>{ if(b.classList.contains('cant')) return; const M=OPP_MEDIA.find(x=>x.id===b.dataset.med), r=oppMedia(b.dataset.med,b.dataset.mact); if(!r) return; toast(`${M.i} ${M.n} สนิทกับพรรคมากขึ้น (+${r.d})${r.x?' · '+r.x:''}`); const y=window.scrollY; renderOpp(); window.scrollTo(0,y); });
  document.getElementById('oppnext').onclick=()=>{ const r=oppYearEnd(); oppTab='sum'; if(r==='elec'){ toast('🗳️ เข้าสู่ช่วงเลือกตั้ง'); return oppToElection(); } toast(`📅 ฝ่ายค้าน พ.ศ. ${realY()} · ${oppYrTxt()} · ลงพื้นที่ ${oppLeft()} เรื่อง`); oppAutoSave(); renderOpp(); }; }

/* ---------- หน้าแนะนำหน้าที่ผู้นำฝ่ายค้าน (ครั้งแรกก่อนเปิดแฟ้ม) ---------- */
function renderOppIntro(){ const O=G.opp, P=O.aud.map(A=>PROMISES.find(p=>p.id===A.id)||{n:A.id,icon:'📜'});
  oppPaint(`<div class="sheet fade oppsheet"><div class="u-tc opphead"><small>บทบาทใหม่ของท่าน</small><h2>ผู้นำฝ่ายค้าน</h2></div>
   <p class="oppdesc">พรรค${esc(G.partyName||'')}ได้ ${(G.seats&&G.seats.gov)||0} ที่นั่ง ไม่พอตั้งรัฐบาล พรรคอื่นจับมือกันตั้งรัฐบาลผสมไปก่อน ท่านจึงเป็นผู้นำฝ่ายค้านตลอดสมัยที่ 1 ทั้ง 4 ปี</p>
   <h3 class="opph3">หน้าที่ของท่าน</h3>
   <div class="mcard"><b>🔎 ตรวจสอบรัฐบาล</b><small>รัฐบาลผสมหาเสียงไว้ 3 เรื่อง: ${P.map(p=>`${p.icon||'📜'} ${esc(p.n)}`).join(' · ')} เก็บข้อมูลให้ถึง 60% แล้วยื่นอภิปรายไม่ไว้วางใจ</small></div>
   <div class="mcard"><b>📍 สร้างฐานเสียง</b><small>ลงพื้นที่ช่วยชาวบ้านปีละ ${OPP_YN} วาระ ช่วยแล้วฐานเสียงภาคนั้นขึ้น ได้ข้อมูลตรวจสอบเพิ่ม และได้ทุนคืนตอนจบปี</small></div>
   <div class="mcard"><b>🗳️ ชนะเลือกตั้งครั้งหน้า</b><small>ปลายปีที่ 4 มีเลือกตั้ง ได้ 251 ที่นั่งขึ้นไปเป็นนายกรัฐมนตรีแน่นอน 170–250 ที่นั่งมีโอกาสตามจำนวนที่นั่ง ต่ำกว่านั้นจบโดยไม่ได้เป็นนายกรัฐมนตรี</small></div>
   <aside class="opside"><h3 class="opph3">หนึ่งปีของฝ่ายค้าน</h3>
   <ol class="oppsteps"><li><b>เปิดแฟ้มลงพื้นที่</b> ${OPP_YN} เรื่องจากทั่วประเทศ</li><li><b>ห้องยุทธศาสตร์ฝ่ายค้าน</b> ดูโฟกัสปีนี้ ตรวจสอบรัฐบาล กระชับสื่อ เลือกภาคเป้าหมายปีหน้า</li><li><b>ขึ้นปีใหม่</b> ได้ทุนการเมืองและเงินพรรคเพิ่ม</li></ol>
   <button class="btn cta u-w100 u-mt10" id="oppgo">▶ เปิดแฟ้มลงพื้นที่ประจำปี</button></aside></div>`);
  document.getElementById('oppgo').onclick=()=>{ O.intro=1; renderOpp(); }; }
function renderOppRecap(){ const O=G.opp, D=oppRecapData(), r1=v=>Math.round(v*10)/10, cnt=(a,b,suf)=>`${r1(a)}${suf||''} → <span class="ocount" data-a="${r1(a)}" data-b="${r1(b)}" data-s="${suf||''}">${r1(b)}${suf||''}</span>`;
  const sign=(a,b)=>b>a?'good':b<a?'bad':'';
  oppPaint(`<div class="sheet fade oppsheet opprecap"><div class="u-tc opphead"><small>สรุปผลงานลงพื้นที่ทั้งปี · ${oppYrTxt()}</small><h2>ฝ่ายค้าน พ.ศ. ${realY()}</h2><p class="sechint">ช่วยชาวบ้านจริง ${D.help} เรื่อง · ยังไม่ได้ไป ${D.skip} เรื่อง</p></div>
   <h3 class="opph3">🗺️ ฐานเสียงรายภาค</h3><div class="orows">${D.reg.map((x,i)=>`<div class="orow d${Math.min(i,5)}"><b>${x.R.icon} ${esc(x.R.n)}</b><small>${x.n} เรื่อง</small><span class="d ${sign(x.a,x.b)}">${cnt(x.a,x.b)}</span></div>`).join('')||'<p class="sechint">ปีนี้ไม่ได้ลงพื้นที่ภาคไหนเลย</p>'}</div>
   <aside class="opside"><h3 class="opph3">📈 ภาพรวมพรรค</h3><div class="deltas"><span class="d ${sign(...D.base)}">📊 ฐานเสียงพรรค ${cnt(D.base[0],D.base[1],'%')}</span><span class="d ${sign(...D.press)}">📰 สื่อ ${cnt(D.press[0],D.press[1])}</span><span class="d ${sign(D.gov[1],D.gov[0])}">🏛️ นิยมรัฐบาลคู่แข่ง ${cnt(D.gov[0],D.gov[1])}</span></div>
   ${D.info.length?`<h3 class="opph3">🔎 เบาะแสที่ชาวบ้านให้มา</h3><div class="deltas">${D.info.map(x=>`<span class="d good">${x.P.icon||'📜'} ${esc(x.P.n)} ${cnt(x.a,x.b,'%')}</span>`).join('')}</div>`:''}
   <div class="orefund"><small>ทุนการเมืองที่ได้คืนจากงานลงพื้นที่</small><b>🎖️ +<span class="ocount" data-a="0" data-b="${D.rf.pc}">${D.rf.pc}</span></b><small>${D.rf.n} เรื่อง × ${OPP_REFPER}${D.rf.n*OPP_REFPER>OPP_REFMAX?` (สูงสุด ${OPP_REFMAX})`:''} · ใช้ตรวจสอบรัฐบาลในห้องยุทธศาสตร์</small></div>
   <button class="btn cta u-w100 u-mt10" id="oppro">📋 เข้าห้องยุทธศาสตร์ฝ่ายค้าน →</button></aside></div>`);
  const still=typeof Motion!=='undefined'&&Motion.reduced&&Motion.reduced();
  if(!still) $app.querySelectorAll('.ocount').forEach((el,i)=>{ const a=+el.dataset.a, b=+el.dataset.b, s=el.dataset.s||'', dec=Math.abs(b-Math.round(b))>.01||Math.abs(a-Math.round(a))>.01, t0=performance.now()+120*Math.min(i,8), dur=900;
    const f=t=>{ const k=Math.max(0,Math.min(1,(t-t0)/dur)), e=1-Math.pow(1-k,3), v=a+(b-a)*e; el.textContent=(dec?Math.round(v*10)/10:Math.round(v))+s; if(k<1) requestAnimationFrame(f); }; el.textContent=a+s; requestAnimationFrame(f); });
  document.getElementById('oppro').onclick=()=>{ O.recapY=G.year; oppTab='sum'; renderOpp(); }; }
function wwModal(W,next){ const B=W.build(), S=SEC(), o=document.createElement('div'); o.className='overlay secwork wwov'; o.dataset.theme='secretary'; let sel=null;
  o.innerHTML=`<div class="sheet modal" role="dialog" aria-labelledby="wwh"><div class="memo-head"><div><small>${S.i} ${esc(secNm())} · เรื่องงาน</small><h2 id="wwh">${B.ico} ${esc(B.topic||B.t)}</h2></div></div>
   <p class="sechint">${sx(String(B.say||'').replace(/^"|"$/g,''))}${B.d?` · ${esc(B.d)}`:''}</p>${B.topic?`<p class="wwq">${esc(B.t)}</p>`:''}
   <div class="choices">${B.opts.map((x,i)=>`<button class="ch${x.no?' cant':''}" data-wi="${i}"${x.no?` data-why="${esc(whyPC(+(String(x.chip).match(/\d+/)||[0])[0]))}"`:''}>${pcSplit(x.chip).chip}<br>${esc(x.t)}${pcSplit(x.chip).line}${x.pros.length||x.cons.length?`<div class="asmt">${x.pros.length?`<div class="pros">👍 ${x.pros.join(' · ')}</div>`:''}${x.cons.length?`<div class="cons">👎 ${x.cons.join(' · ')}</div>`:''}</div>`:''}</button>`).join('')}</div>
   <button class="u-w100 u-mt10 btn red" id="wwok" disabled>เลือก 1 ทางก่อน</button></div>`;
  document.body.appendChild(o); const ok=o.querySelector('#wwok');
  o.querySelectorAll('[data-wi]').forEach(b=>b.onclick=()=>{ if(b.classList.contains('cant')) return; sel=+b.dataset.wi; o.querySelectorAll('[data-wi]').forEach(x=>x.classList.toggle('picked',x===b)); ok.disabled=false; ok.textContent='✅ ยืนยัน'; });
  ok.onclick=()=>{ if(sel===null) return; let msg=''; try{ msg=B.opts[sel].run()||''; }catch(e){} o.remove(); if(msg) toast(msg); next&&next(); }; }
function oppSaList(){ const {S,L}=oppSaSync(), keys=Object.keys(S.seen), now=Object.fromEntries(L.map(x=>[x.key,x])), todo=L.filter(x=>!S.st[x.key]), fin=keys.filter(k=>S.st[k]), o=document.createElement('div'); o.className='overlay samodal'; o.dataset.theme='secretary';
  /* b200: ใช้รูปแบบรายการเดียวกับบทสรุปประจำปีของรัฐบาล (.salist/.saitem/.safin) ไม่สร้างชุดใหม่ */
  const row=x=>`<li class="saitem lv-${x.lv}"><div class="sait"><span class="sapri">${(FLVN[x.lv]||['💡','แนะนำ'])[0]} ${(FLVN[x.lv]||['💡','แนะนำ'])[1]}</span><b>${esc(x.t)}</b>${x.why?`<small>${esc(x.why)}</small>`:''}</div><div class="saact">${x.ack?`<button class="sabtn pri" data-osa-skip="${x.key}">👌 รับทราบ</button>`:`<button class="sabtn pri" data-osa-go="${x.key}">📍 พาไปที่ปุ่ม · ${OPP_TABN[x.tab]||''}</button><button class="saskip" data-osa-skip="${x.key}" aria-label="ข้ามเรื่องนี้ปีนี้">ข้าม</button>`}</div></li>`;
  const chip=k=>S.st[k]==='skip'?`<button class="sk" data-osa-undo="${k}" title="แตะเพื่อเอากลับมาในรายการ">⏭️ ${esc(S.seen[k])} <u>เอากลับมา</u></button>`:`<span>${S.st[k]==='ack'?'👌':'✅'} ${esc(S.seen[k])}</span>`;
  const msg=!keys.length?'ปีนี้ไม่มีเรื่องค้างค่ะ':!todo.length?'สะสางครบแล้วค่ะ พร้อมเปิดแฟ้มลงพื้นที่':`เหลือ ${todo.length} เรื่อง ทำหรือข้ามก็ได้ ท่านเลือกเองค่ะ`;
  o.innerHTML=`<div class="sheet modal pmemo" role="dialog" aria-label="งานในห้องยุทธศาสตร์ปีนี้"><div class="pmhead"><span class="pmav">${SEC().i}</span><div><b>${esc(secNm())} · ฝ่ายค้าน พ.ศ. ${realY()}</b><small>${msg}</small></div><button class="hbtn dark samx" data-close="1" aria-label="ปิด">✕</button></div>
   <section class="sacard inmodal" data-theme="secretary">${todo.length?`<ol class="salist">${todo.map(row).join('')}</ol>`:''}${fin.length?`<div class="safin">${fin.map(chip).join('')}</div>`:''}</section></div>`;
  document.body.appendChild(o); o.addEventListener('click',e=>{ if(e.target===o||e.target.closest('[data-close],[data-osa-go],[data-osa-undo],[data-osa-skip]')) setTimeout(()=>o.remove(),0); }); }
function oppSaIntroCard(){ if(oppSaIntroSeen()||!document.getElementById('otabs')) return; const S=SEC(), o=document.createElement('div'); o.className='overlay saintroov'; o.dataset.theme='secretary';
  o.innerHTML=`<div class="sheet modal saintro" role="dialog" aria-label="แนะนำเลขาฯ พรรค"><div class="memo-head"><div><small>เลขาฯ พรรค · ห้องยุทธศาสตร์ฝ่ายค้าน</small><h2>${S.i} ${esc(sx('{me}ช่วยท่านได้ 3 อย่าง{k}'))}</h2></div><button class="hbtn dark" data-k="x" aria-label="ปิด">✕</button></div>
   <ul class="saiul saisteps"><li><span aria-hidden="true">📋</span><div><b>สรุปงานหลังจบปี</b><small>${esc(sx('เรียงให้ว่าเรื่องไหนต้องทำ ควรทำ หรือแค่ควรรู้ ก่อนเปิดแฟ้มลงพื้นที่ปีหน้า'))}</small></div></li>
   <li><span aria-hidden="true">📍</span><div><b>พาไปที่ปุ่ม</b><small>${esc(sx('แตะแล้ว{me}พาไปถึงปุ่มที่ต้องกด ทั้งตรวจสอบ ยื่นอภิปราย และสื่อ'))}</small></div></li>
   <li><span aria-hidden="true">🧮</span><div><b>คิดจากตัวเลขจริงของพรรค</b><small>${esc(sx('{me}บอกวิธีที่คุ้มที่สุดเท่าที่ทุนและเงินพรรคจ่ายไหว'))}</small></div></li></ul>
   <p class="saikey"><b>สีกรอบเลขาฯ ด้านล่างจอ</b> 🔴 ต้องทำ · 🟠 ควรทำ · 🔵 ควรรู้</p>
   <button class="btn red u-w100" data-k="ok">เข้าใจแล้ว</button></div>`;
  document.body.appendChild(o); const x=()=>{ try{ localStorage.setItem('pm_saintro_opp','1'); }catch(e){} saDockHello(o); }; o.querySelectorAll('[data-k]').forEach(b=>b.onclick=x); }
/* ปุ่มบน HUD = เลขาฯ ผู้ช่วยสะสางงาน (ถ้าเลขาฯ ไม่อยู่ เป็นสมุดงานนายกฯ) */
function tbSecIcon(){ try{ if(!G||G.secDead||G.preElection) return; document.querySelectorAll('.hud .tbk').forEach(b=>{ const t=b.firstChild; if(t&&t.nodeType===3&&t.nodeValue.includes('📒')){ t.nodeValue=SEC().i; b.setAttribute('aria-label','เลขาฯ ผู้ช่วยสะสางงาน'); } }); }catch(e){} }
function histBox(t){ return `<details class="histx"><summary>📚 เรื่องจริงเบื้องหลัง</summary><p>${esc(t)}</p></details>`; }
