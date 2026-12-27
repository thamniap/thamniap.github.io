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
