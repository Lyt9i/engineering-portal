// Снимки для режима file://. GitHub Pages читает исходники и JSON напрямую.
import fs from "node:fs";
import {gzipSync,gunzipSync} from "node:zlib";
import {fileURLToPath} from "node:url";
import {isDeepStrictEqual} from "node:util";
import store from "../js/data.js";
process.chdir(fileURLToPath(new URL("../",import.meta.url)));
const read=path=>fs.readFileSync(path,"utf8").replaceAll("\r\n","\n");
const binary=path=>{
  const ext=path.split(".").pop();
  const type={pdf:"application/pdf",jpg:"image/jpeg",webp:"image/webp",png:"image/png"}[ext];
  if(!type)throw Error(path);
  return "data:"+type+";base64,"+fs.readFileSync(path).toString("base64");
};
const checking=process.argv.includes("--check");
function emit(path,value){
  if(checking){
    if(read(path)!==value)throw Error("Обновите "+path+" командой node tools/sync-local.mjs");
  }else if(!fs.existsSync(path)||read(path)!==value)fs.writeFileSync(path,value);
}
fs.mkdirSync("offline",{recursive:true});
const guide=await store.read(read),photos={};
for(const path of store.photos(guide))photos[path]=binary(store.safePhoto(path));
emit(store.mirror,store.mirrorSource(guide,photos));
const catalog=JSON.parse(read("data/catalog.json"));
const extra=Object.fromEntries(store.extraPaths(catalog).map(path=>[path,read(path)]));
emit("offline/catalog.js",store.source("localCatalog",extra));
const paths=Array.from(read("index.html").matchAll(/<(?:script src|link rel="stylesheet" href)="([^"]+)"/g),m=>m[1]);
paths.push(...store.scripts(catalog));
const sources=Object.fromEntries(paths.map(path=>[path,read(path)]));
const assets=Object.fromEntries(store.binaryPaths(catalog).map(path=>[path,binary(path)]));
const payload={sources,assets};
const path="offline/resources.js";
const old=fs.existsSync(path) && read(path).match(/window.localResources="([a-zA-Z0-9+/=]+)"/);
if(!old || !isDeepStrictEqual(payload,JSON.parse(gunzipSync(Buffer.from(old[1],"base64"))))){
  const bytes=gzipSync(JSON.stringify(payload),{level:9});
  emit(path,"// Генерируется tools/sync-local.mjs для экспорта HTML с диска.\nwindow.localResources="+JSON.stringify(bytes.toString("base64"))+";\n");
}
console.log("Локальная версия синхронизирована.");
