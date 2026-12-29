/* ทำเนียบ · สถานะเกม (State): โครงสร้าง G, newGame และตัวช่วยอ่าน/เขียนสถานะ */


/* ===================== ทำเนียบนายก: รายงานผลงานแต่ละสมัย ===================== */
function termSnap(){ G.termStart={year:G.year, s:{...G.s}, ach:G.ach.length, log:G.log.length, rp:{...G.rp}, grp:{...G.grp}, di:devIndex(), kept:G.kept, broken:G.broken, seats:G.seats?G.seats.gov:0}; }
function newGame(name){
  G = { name:name||'ท่านนายกฯ', year:1, pc:40, s:{eco:50,cash:58,pop:55,stab:50,mil:50,law:45,intl:50,cor:40,img:45},
    deck:shuffle(MAIN), shock:shuffle(SHOCK), queue:[], used:new Set(), turnEvents:[], log:[], tags:{}, over:null,
    missions:[], mDone:{}, overreachTotal:0, projects:[], pDone:{},
    pty:{old:{h:30,m:0},con:{h:25,m:0},popu:{h:35,m:0},mil:{h:30,m:0},rnorth:{h:35,m:0},rce:{h:35,m:0},risan:{h:35,m:0},rsouth:{h:35,m:0},misc:{h:30,m:0}}, coalition:[], cobra:0, grp:{env:40,indep:30,farm:35,labor:30,youth:30,biz:30} };
  G.rp = Object.fromEntries(REGIONS.map(r=>[r.id,0])); G.focus={}; G.attacked=new Set();
  initSenate(); G.preElection=true; G.festSel={}; G.festHist={};
  G.milRoy=35; G.milGov=40; G.rref=[]; G.mgDone={}; G.coupHeat=0; G.antiCoup=0; G.bud={}; G.dev=Object.fromEntries(MINIS.map(m=>[m.id,50])); G.treaty={}; G.herDone=[]; G.align='neutral'; G.ach=[]; G.capital=null;
  G.tax={vat:1,pit:1,cit:1,prop:1,sin:1}; G.inc=Object.fromEntries(INCENT.map(i=>[i.id,0])); G.soc={birth:35,marry:40,home:45,base:40}; G.newMin=[]; G.budYear=0;
  G.scandalQ=[]; G.debt=62; G.fac={house:60,cap:60,young:60}; G.facShare={house:.45,cap:.3,young:.25}; G.media='show'; G.press=60; G.ioLeak=false;
  G.visit={year:0,used:0,big:false}; G.bureau=50; G.strikes=0; G.courtAt=0; G.ethDone=[]; G.loyal=0; G.heir=null; G.candCache={}; G.rel={kh:45,mm:50,la:60,my:55,vn:55}; G.rival={vn:51,my:58,sg:82,id:41,ph:42}; G.ready={}; G.hosts=[]; G.loans=[]; G.accel={}; G.advDone={}; G.advQ=[]; G.advSeen=0; G.provs=[]; G.provQ=[]; G.provDemand=0; G.protDone={}; G.wageUp=0; G.passed=[]; G.cult='none'; G.khDone=[]; G.coop=[]; initCabinet(); calcInd(); G.trust=60; G.promises=[]; G.campBonus=0; G.revBonus=0; G.kept=0; G.broken=0;
  { const es=electionSeats(0,true); G.seats=es.tot; G.regSeats=es.byReg; }
  termSnap(); G.career={...G.termStart};
  buildTurn();
}

/* ===================== ความเครียดนายกฯ ===================== */
function stressV(){ return Math.round(G.stress??20); }
function stressAdd(n){ G.stress=Math.max(0,Math.min(100,(G.stress??20)+n)); }
function grpSat(id){ return 100-(G.grp[id]||0); } /* ปีที่ 1 ของเกม = พ.ศ. 2570 */
/* b213: ปีที่ถูกตัด (ยุบสภา/เลือกตั้งก่อนครบวาระ) ลบออกเฉพาะปีที่อยู่ก่อนปีนั้น ปีในอดีตก่อนการตัดจึงคง พ.ศ. เดิม ปฏิทินต่อเนื่อง ไม่ย้อนกลับ */
function realY(y){ const v=y===undefined?G.year:y; return BE0+v-((G&&G.skipped)||[]).filter(s=>s<v).length; }
function tlInfo(y){ const v=y===undefined?G.year:y, O=G&&G.opp, oy=O?(O.years||G.year):0; return {y:v, be:realY(v), term:Math.ceil(v/4), yit:((v-1)%4)+1, role:((G&&G.skipped)||[]).includes(v)?'skip':O&&v<5&&v<=oy?'opp':'gov'}; }
function realEnd(){ return BE0+TOTAL_YEARS-((G&&G.skipped)||[]).length; }
function flowMarks(){ if(!G.flowMk||G.flowMk.y!==G.year) G.flowMk={y:G.year,m:{}}; return G.flowMk.m; }
function flowMark(k,v){ flowMarks()[k]=v; }
function flowRekey(){ const F=G.flow; if(!F||F.kv2) return; (F.items||[]).forEach(it=>{ it.key=recKey(it); }); F.kv2=1; }

/* ================= FLOW: ท่อจังหวะกลาง (b258) =================
   ฟังก์ชันหลักที่มีหลายระบบมาต่อท้าย (renderYear renderEvent choose buildTurn) ลงทะเบียนเป็น "ขั้น" ที่มีชื่อ แทนการครอบฟังก์ชันซ้อนกันเป็นร้อยชั้น
   ลำดับ: before = ขั้นที่ลงทะเบียนทีหลังทำก่อน · after = ทำตามลำดับที่ลงทะเบียน (เท่าการครอบซ้อนแบบเดิมทุกประการ)
   wrap = ใช้เฉพาะขั้นที่ต้องข้าม/เปลี่ยนตัวเลือก/เทียบค่าก่อนหลัง · ดูลำดับจริงทั้งหมดด้วย flowList('renderYear') */
function flowOf(n){ const cur=globalThis[n]; if(cur&&cur._flow) return cur._flow;
 const F={n,lv:[{id:'base',w:cur,b:[],a:[]}]};
 F.run=(i,me,args)=>{ const v=F.lv[i]; for(let k=v.b.length-1;k>=0;k--) v.b[k].fn.apply(me,args); const r=v.w.apply(me,args); for(let k=0;k<v.a.length;k++) v.a[k].fn.call(me,r,...args); return r; };
 const g=function(...a){ return F.run(F.lv.length-1,this,a); }; g._flow=F; g.toString=()=>F.lv.map(v=>[...v.b,{fn:v.w},...v.a].map(s=>String(s.fn)).join('\n')).join('\n'); /* อ่านซอร์สรวมทุกขั้นได้ */ globalThis[n]=g; return F; }
function flowAdd(n,id,o){ const F=flowOf(n); if(F.lv.some(v=>v.id===id||v.b.concat(v.a).some(s=>s.id===id))) throw new Error('FLOW ชื่อขั้นซ้ำ '+n+'/'+id); o(F); }
function flowBefore(n,id,fn){ flowAdd(n,id,F=>F.lv[F.lv.length-1].b.push({id,fn})); }
function flowAfter(n,id,fn){ flowAdd(n,id,F=>F.lv[F.lv.length-1].a.push({id,fn})); }
function flowWrap(n,id,make){ flowAdd(n,id,F=>{ const i=F.lv.length-1; F.lv.push({id,w:make(function(...a){ return F.run(i,this,a); }),b:[],a:[]}); }); }
/* รายการขั้นตามลำดับที่ทำงานจริง (ใช้ตรวจและทดสอบ) */
function flowList(n){ const F=flowOf(n), go=i=>{ const v=F.lv[i]; return [...v.b.slice().reverse().map(s=>'ก่อน '+s.id),...(i?['ครอบ '+v.id,...go(i-1)]:['แกน '+n]),...v.a.map(s=>'หลัง '+s.id)]; }; return go(F.lv.length-1); }

/* ================= DOMWATCH: ผู้เฝ้าหน้าจอตัวเดียว (b258) =================
   เดิมมี MutationObserver ระดับทั้งหน้าเกือบ 30 ตัวเฝ้าเหตุการณ์เดียวกัน · ตอนนี้มีตัวเดียว แล้วส่งต่อให้แต่ละงานตามลำดับที่ลงทะเบียน
   top=1 รับเฉพาะตอนมีกล่องใหม่ติดกับ <body> โดยตรง (หน้าต่างเปิด/ปิด) · งานหนึ่งพังไม่ทำให้งานอื่นหยุด · ตัวเฝ้าเฉพาะหน้าต่างยังแยกอยู่ เพราะต้องหายไปพร้อมหน้าต่าง */
const DOMW={L:[],mo:null};
function domWatch(id,fn,top){ if(typeof MutationObserver==='undefined') return; if(DOMW.L.some(w=>w.id===id)) throw new Error('DOMWATCH ชื่อซ้ำ '+id); DOMW.L.push({id,fn,top:!!top});
 if(DOMW.mo) return; DOMW.mo=new MutationObserver(ms=>{ const t=ms.filter(m=>m.target===document.body); DOMW.L.forEach(w=>{ const L=w.top?t:ms; if(!L.length) return; try{ w.fn(L); }catch(e){ setTimeout(()=>{ throw e; },0); } }); });
 DOMW.mo.observe(document.documentElement,{childList:true,subtree:true}); }
