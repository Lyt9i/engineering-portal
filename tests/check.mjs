// Проверки без сторонних пакетов. Запуск из корня проекта.
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
import vm from "node:vm";
import assert from "node:assert/strict";
import store from "../js/data.js";
process.chdir(fileURLToPath(new URL("../",import.meta.url)));
const read=p=>fs.readFileSync(p,"utf8");
const guide=await store.read(read);
const catalog=JSON.parse(read("data/catalog.json"));
const index=read("index.html");
const unique=items=>assert.equal(new Set(items).size,items.length);
unique(guide.sections.map(s=>s.id));
unique(guide.topics.map(t=>t.id));
unique(catalog.map(t=>t.id));
for(const topic of guide.topics){
  const section=guide.sections.find(s=>s.id===topic.section);
  assert(section,topic.name);
  if(topic.sub)assert(section.groups.some(g=>g.id===topic.sub),topic.name);
  for(const step of topic.steps){
    for(const src of step.images)assert(fs.statSync(store.safePhoto(src)).size>0);
  }
}
for(const name of ["README.md","AGENTS.md","CHANGELOG.md"]){
  for(const [,url] of read(name).matchAll(/\]\(([^)]+)\)/g)){
    if(!/^https?:|^#/.test(url))assert(fs.existsSync(decodeURIComponent(url.split("#")[0])),url);
  }
}
const scripts=[...index.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);
const toolScripts=store.scripts(catalog);
for(const p of [...scripts,...toolScripts])new vm.Script(read(p),{filename:p});
for(const p of [...store.binaryPaths(catalog),...store.extraPaths(catalog)])assert(fs.statSync(p).size>0);
const ctx=vm.createContext({});
const calc="modules/calculators/index.js";
vm.runInContext(read(calc),ctx);
for(const p of toolScripts.filter(p=>p.startsWith("modules/calculators/")))vm.runInContext(read(p),ctx);
for(const [id,n] of Object.entries({"sheet-weight":78.5,"tube-weight":26.5644})){
  if(!catalog.find(t=>t.id===id)?.enabled)continue;
  const c=vm.runInContext("calculatorTypes.get("+JSON.stringify(id)+")",ctx);
  const a=c.fields.map(f=>f[1]);
  assert(Math.abs(c.compute(a)-n)<.001,id);
}
const cylinder=catalog.find(t=>t.id==="hydrocylinder");
const withoutCylinder=catalog.map(t=>t===cylinder?{...t,enabled:false}:t);
assert(!store.scripts(withoutCylinder).includes(cylinder.module));
for(const file of store.viewPaths(cylinder.viewDir)){
  assert(!store.extraPaths(withoutCylinder).includes(file));
  assert.equal(store.extraPaths(catalog).includes(file),cylinder.enabled);
}
if(cylinder.enabled){
  const solve=vm.runInContext('calculatorTypes.get("hydrocylinder").solve',ctx);
  function check(inputs,expected){
    const {message,values}=solve(inputs);
    assert.equal(message,undefined,JSON.stringify(inputs)+" "+message);
    for(const [key,n] of Object.entries(expected)){
      assert.ok(Math.abs(values[key]-n)<1e-5,key+" = "+values[key]+", expected "+n);
    }
    return values;
  }
  const sample={D:80,d:50,L:1050,p:16,Q:40};
  const x=check(sample,{F:80.424772,G:49.008845,V:5.277876,U:3.216205,v:132.629119,u:217.647785,T:12.741122,H:10.666667,a:24.375,o:65.641026});
  assert.equal(check({D:80,p:16},{F:x.F}).G,undefined);
  check({F:20*9.80665,p:16},{D:124.931054});
  check({D:80,p:16,G:x.G},{d:50});
  check({D:80,F:x.F},{p:16});
  check({D:80,L:1050,t:x.t},{Q:40});
  check({v:x.v,t:x.t},{L:1050});
  check({n:1500,e:95,Q:45.6},{q:32});
  check({q:32,n:1500,e:95},{Q:45.6});
  check({q:32,n:1500,Q:45.6,p:16,h:90},{e:95,N:13.511111});
  check({F:100,v:100},{H:10});
  const losses=check({...sample,b:1,m:90},{F:69.625547,G:39.584067});
  check({d:50,p:16,b:1,m:90,F:losses.F},{D:80});
  for(const bad of [{D:50,d:50},{p:-1},{L:NaN},{e:110},{h:97,e:89},{D:80,d:75,b:5,p:16}]){
    assert.ok(solve(bad).message,JSON.stringify(bad));
  }
  const conflict=solve({...sample,F:20});
  assert.ok(conflict.conflict && conflict.keys.includes("D") && conflict.keys.includes("F"));
  assert.equal(conflict.values.F,20);
}
const rows=JSON.parse(read("modules/components/retaining-rings/gost-13942-86/data.json"));
assert.equal(rows.length,81);
unique(rows.map(r=>r.d));
assert.equal(rows[0].d,4);assert.equal(rows.at(-1).d,200);
const ring=rows.find(r=>r.d===50);
assert.deepEqual([ring.d1,ring.tol,ring.m,ring.h],[47,.25,2.2,4.5]);
assert(!rows.some(r=>r.d===51));
for(const [i,r] of rows.entries()){
  assert((!i||rows[i-1].d<r.d) && r.d1<r.d && r.m>r.s && r.h>0);
  assert.equal(r.index,rows.slice(0,i).filter(x=>x.page===r.page).length);
}
const internal=JSON.parse(read("modules/components/retaining-rings/gost-13943-86/data.json"));
assert.equal(internal.length,94);
assert(!internal.some(r=>r.d===51));
for(const [i,r] of internal.entries()){
  assert((!i||internal[i-1].d<r.d) && r.d3<r.d && r.d<r.d1 && r.d1<r.d2);
  assert(r.m>r.s && r.h>0 && r.tol>0 && r.plus>0 && r.minus>0 && r.load>0 && r.mass>0);
  assert.equal(r.page,3+Math.floor(i/17));
  assert.equal(r.index,i%17);
  for(const key of ["a","r1","r2"])assert(r.d>=170?r[key]===null:r[key]>0);
}
// ГОСТ 13943-86, с. 3–8 и приложение на с. 10.
for(const [d,...expected] of [
  [8,8.5,.09,.9,.75,8.8,.36,.18,1.68,.14],
  [30,31.5,.25,1.4,2.3,32.2,.50,.25,18,1.75],
  [50,53,.30,1.9,4.5,54.2,.92,.46,60.7,6.8],
  [115,119,.54,2.8,6,121.5,1.26,.63,183,40.9],
  [175,180,.63,3.4,7.5,182.5,1.44,.72,348,105.4],
  [320,328,.89,3.4,12,331,1.78,.89,1018,220.4]
]){
  const r=internal.find(r=>r.d===d);
  assert.deepEqual([r.d1,r.tol,r.m,r.h,r.d2,r.plus,r.minus,r.load,r.mass],expected,"Отверстие Ø"+d);
}
// ГОСТ 23360-78, табл. 1 и 2. Два специальных сечения делят диапазон с обычными.
const keys=JSON.parse(read("modules/components/parallel-keys/gost-23360-78/data.json"));
assert.equal(keys.sections.length,28);
unique(keys.sections.map(r=>r.b));
assert.deepEqual(keys.sections.filter(r=>r.cuttingOnly).map(r=>r.b),[7,24]);
let end=6;
for(const r of keys.sections){
  assert.equal(r.minD,end);
  if(!r.cuttingOnly)end=r.maxD;
  assert(r.maxD>r.minD && r.t1+r.t2>r.h);
  assert(keys.lengths.includes(r.minL)&&keys.lengths.includes(r.maxL));
  assert(keys.widthMicrons.find(row=>r.b<=row.maxB));
}
assert.equal(end,500);
for(const [b,...expected] of [
  [2,6,8,2,6,20,1.2,1], [8,22,30,7,18,90,4,3.3], [14,44,50,9,36,160,5.5,3.8],
  [18,58,65,11,50,200,7,4.4], [24,85,95,14,63,250,9,5.4], [32,110,130,18,90,360,11,7.4],
  [70,290,330,36,180,500,22,14.4], [100,440,500,50,250,500,31,19.5]
]){
  const r=keys.sections.find(r=>r.b===b);
  assert.deepEqual([r.minD,r.maxD,r.h,r.minL,r.maxL,r.t1,r.t2],expected,"Шпонка b="+b);
}
// ГОСТ 10549-80. Десятичные значения оставлены строками с точностью скана.
const threads=JSON.parse(read("modules/components/thread-runout/gost-10549-80/data.json"));
assert.deepEqual(Object.values(threads).map(t=>t.length),[24,24,26,26,16,10,23]);
for(const [table,items] of Object.entries(threads)){
  for(const [i,r] of items.entries()){
    assert(r.page>=2 && r.page<=10 && r.y[0]<r.y[1] && r.y[1]<=1450);
    if(items[i-1]?.page===r.page)assert.equal(items[i-1].y[1],r.y[0]);
    if(r.p && i)assert(items[i-1].p<r.p);
    for(const side of ["outer","inner"]){
      const row={...r,...r[side]};
      if(row.normal)assert.equal(row.normal.length,3);
      if(row.narrow)assert.equal(row.narrow.length,3);
      if(row.type2)assert.equal(row.type2.length,2);
      if(row.delta)assert.equal(Math.sign(Number(row.delta)),table==="1"||table==="7"&&side==="outer"?-1:1);
    }
  }
}
const pitch=(table,p)=>threads[table].find(r=>r.p===p);
assert.equal(pitch(1,.2).normal,null);
assert.deepEqual(pitch(1,1.5).x,["2.8","1.6","1.0"]);
assert.deepEqual(pitch(1,1.5).type2,["4.6","2.5"]);
assert.equal(pitch(1,6).delta,"-9.0");
assert.deepEqual(threads[2].filter(r=>r.minD===6).map(r=>r.p),[.5,.75]);
assert.equal(pitch(2,.8).delta,null);
assert.deepEqual(pitch(2,3).a,[null,"9.0"]);
assert.deepEqual(pitch(2,6).x,[null,null]);
assert.deepEqual(threads[3].filter(r=>r.size==="5").map(r=>r.df),["134.5","160.0"]);
assert.equal(threads[4].at(-1).df,"165.0");
assert(threads[5].find(r=>r.size==="3 1/2").outer.warning);
assert.equal(threads[6].find(r=>r.size==="1/2").inner.df,"22.0");
assert.deepEqual(pitch(7,4).normal,["6","1.6","1.0"]);
assert.equal(pitch(7,48).outer.delta,"-52.8");
const rgc=catalog.find(t=>t.id==="rgc-seals");
const {db:seals,pages:drawings,info:profiles}=JSON.parse(read(store.componentPaths(rgc)[0]));
assert.deepEqual(Object.keys(profiles).sort(),Object.keys(drawings).sort());
for(const [code,profile] of Object.entries(profiles)){
  for(const key of ["purpose","materials","limits"])assert(profile[key]?.trim(),code+" "+key);
}
assert.equal(Object.keys(seals).length,26); // G5 изготавливается по размерам посадки
assert.equal(Object.values(seals).flat().length,1500);
assert.deepEqual(Object.keys(drawings).sort(),[...Object.keys(seals),"G5"].sort());
assert.deepEqual(Object.keys(drawings).sort(),Object.keys(rgc.figures).sort());
assert.deepEqual(Object.keys(drawings).sort(),Object.keys(rgc.products).sort());
for(const [profile,table] of Object.entries(seals)){
  if(!["G4","G4L","O"].includes(profile))unique(table.map(row=>row[0]));
  for(const [,diameter,seat,width,page] of table){
    assert(width>0 && page>=drawings[profile] && page<=128);
    if(diameter===null || profile==="O")continue;
    assert(diameter>0 && seat>0);
    assert(/^(P|G1|GP5)/.test(profile)?diameter>seat:diameter<seat,profile);
  }
}
assert.deepEqual(seals.P2.find(r=>r[0]==="P2-100"),["P2-100",100,85.7,6.3,10,0,2]);
assert.deepEqual(seals.UR.filter(r=>r[1]===50).map(r=>r[2]),[60,65]);
assert(!seals.RG1.some(r=>r[0]==="RG1-100-105-12,5"));
assert.deepEqual(seals.O.find(r=>r[1]==="3,00").slice(2,5),["2,3±0,12",4,89]);
const rings9833=JSON.parse(read("modules/components/seals/gost-9833-73/data.json"));
{
  const {spec,rows,threads,cone,extraFaces}=rings9833;
  const byCode=new Map(rows.map(r=>[r.code,r]));
  assert.equal(rows.length,560);
  assert.equal(byCode.size,560);
  assert.deepEqual(Object.keys(spec).map(s=>rows.filter(r=>r.s===+s).length),[5,56,93,66,107,77,90,19,47]);
  function checkRef([page,y],start,end){
    assert(Number.isInteger(page)&&page>=start&&page<=end);
    assert(Math.abs(y)>0&&Math.abs(y)<1800);
    if(y<0)assert(page>=46&&page<=54);
  }
  for(const r of rows){
    assert.deepEqual(r.code.split("-").map(n=>Number(n.replace(",","."))),[r.d,r.D,r.s]);
    assert(r.D>r.d&&r.tol>0&&spec[r.s]);
    assert(r.id>0||r.id===null&&r.review);
    checkRef(r.ring,4,21);
    checkRef(r.radial,26,44);
    if(r.conflict)checkRef(r.conflict,45,54);
    for(const seat of [r.static,r.mobile].filter(Boolean)){
      assert(seat[0]===null||seat[0]<r.D);
      assert(seat[1]===null||seat[1]>r.d);
    }
  }
  assert.equal(rows.filter(r=>r.avoid).length,174);
  assert.equal(rows.filter(r=>!r.mobile).length,26);
  assert.equal(rows.filter(r=>r.face).length,530);
  assert.deepEqual(extraFaces.map(r=>r.code),["030-034-19","108-113-58"]);
  for(const r of [...rows.filter(r=>r.face),...extraFaces]){
    checkRef(r.face,45,54);
    assert(r.outer>r.inner&&spec[r.s].h>0);
  }
  assert.equal(threads.length,20);
  assert.equal(threads.filter(t=>!byCode.has(t.code)).length,3);
  for(const t of threads)checkRef(t.thread,56,56);
  assert.deepEqual(cone.map(r=>r.section),Object.keys(spec).map(s=>s/10));
  for(const r of cone)checkRef(r.cone,55,55);
  assert.equal(byCode.get("003,5-006,5-19").id,3.2);
  assert.deepEqual(byCode.get("050-056-36").static,[50.4,55.6]);
  assert.equal(byCode.get("070-080-58").id,null);
  assert.equal(byCode.get("022-025-19").mobile[1],null);
  assert.equal(byCode.get("056-061-30").static[0],null);
  assert.equal(byCode.get("082-095-75").mobile[0],null);
  assert.equal(byCode.get("450-465-85").static[0],null);
  assert.equal(byCode.get("500-515-85").id,493.5);
}
for(const id of ["gost-13942-86","gost-13943-86","gost-23360-78","gost-10549-80","gost-9833-73","rgc-seals"]){
  const single=catalog.map(t=>t.kind==="component"?{...t,enabled:t.id===id}:t);
  const tool=single.find(t=>t.id===id);
  assert(store.scripts(single).includes(tool.module));
  if(tool.scans)assert(store.binaryPaths(single).includes(store.scanPath(tool,tool.pages)));
  for(const image of [...Object.values(rgc.figures),...Object.values(rgc.products)])assert.equal(store.binaryPaths(single).includes(image),id===rgc.id);
  for(const file of store.componentPaths(tool))assert(store.extraPaths(single).includes(file));
  const disabled=single.find(t=>t.kind==="component" && !t.enabled);
  if(id!=="gost-10549-80"){
    const thread=single.find(t=>t.id==="gost-10549-80");
    assert(!store.scripts(single).includes(thread.module));
    assert(!store.binaryPaths(single).includes(thread.document));
    assert(!store.extraPaths(single).includes(store.componentPaths(thread)[0]));
  }
  assert(!store.scripts(single).includes(disabled.module));
  assert(!store.binaryPaths(single).includes(disabled.document));
  assert(!store.extraPaths(single).includes(store.componentPaths(disabled)[0]));
}
execFileSync(process.execPath,["tools/sync-local.mjs","--check"],{stdio:"inherit"});
if(process.argv.includes("--migration")){
  const arg=process.argv.indexOf("--migration");
  const old=process.argv[arg+1]?read(path.resolve(process.argv[arg+1])):
    execFileSync("git",["show","caefde9:index.html"],{encoding:"utf8",maxBuffer:32*1024*1024});
  const data=JSON.parse(old.split('id="guide-data">')[1].split('</script>')[0]);
  const copy=structuredClone(guide);
  for(const t of copy.topics)for(const step of t.steps)step.images=step.images.map(p=>"data:image/webp;base64,"+fs.readFileSync(p).toString("base64"));
  assert.deepEqual(copy,data,"Данные миграции отличаются от исходных");
  assert.deepEqual(rows,JSON.parse(old.split("function showRings()")[1].split("const rows=")[1].split(";")[0]));
  assert.equal(fs.readFileSync("assets/logo/cuberpress.jpg").toString("base64"),old.match(/id="brand".*?base64,([^"]+)/)[1]);
  console.log("Исходные записи, порядок, все снимки, логотип и таблица ГОСТа совпали.");
}
console.log("Оборудование:",guide.equipment.length,"Разделы:",guide.sections.length,"Инструкции:",guide.topics.length,"Макросы:",guide.macros.length,"Снимки:",store.photos(guide).length,"Стопорные кольца:",rows.length+internal.length,"Уплотнительные кольца:",rings9833.rows.length,"Сечения шпонок:",keys.sections.length);
