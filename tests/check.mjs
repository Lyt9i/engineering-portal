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
for(const [id,n] of Object.entries({"hydraulic-force":80.42477,"cylinder-speed":132.6291,"oil-volume":5.277876,"pump-flow":45.6,"sheet-weight":78.5,"tube-weight":26.5644})){
  if(!catalog.find(t=>t.id===id)?.enabled)continue;
  const c=vm.runInContext("calculatorTypes.get("+JSON.stringify(id)+")",ctx);
  const a=c.fields.map(f=>f[1]);
  assert(Math.abs(c.compute(a,Math.PI*a[0]**2/4)-n)<.001,id);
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
console.log("Оборудование:",guide.equipment.length,"Разделы:",guide.sections.length,"Инструкции:",guide.topics.length,"Макросы:",guide.macros.length,"Снимки:",store.photos(guide).length,"Типоразмеры:",rows.length);
