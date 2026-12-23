"use strict";

const cleanGuidePage=document.documentElement.cloneNode(true);
const bundled=standalone ? JSON.parse(el("offline-data").textContent) : null;
const photoCache=new Map();
let catalog=[],changeLog="";

function localScript(path){
  return new Promise((ok,fail)=>{
    const script=node("script");
    script.async=false;
    script.onload=()=>{script.remove();ok();};
    script.onerror=()=>{script.remove();fail(Error("Не удалось открыть "+path));};
    script.src=path;
    document.head.append(script);
  });
}
async function requestFile(path){
  const res=await fetch(path,{cache:"no-cache",credentials:"omit"});
  if(!res.ok)throw Error("Не удалось загрузить "+path);
  return res;
}
async function resourceText(path){
  if(standalone)return bundled.extra[path];
  if(!hosted)return window.localCatalog[path];
  return (await requestFile(path)).text();
}
function assetURL(path){
  return standalone ? bundled.assets[path] : path;
}
function photoURL(path){
  if(path.startsWith("data:"))return path;
  return photoCache.get(path)||GuideStore.safePhoto(path);
}

function initVersion(){
  let list;
  const releases=el("releases");
  for(const line of changeLog.split(/\r?\n/)){
    if(line.startsWith("## ")){
      const version=line.slice(3).trim();
      if(!list)el("version").textContent="Версия "+version;
      list=node("ul");
      releases.append(node("h3",version),list);
    }else if(line.startsWith("- ") && list)list.append(node("li",line.slice(2)));
  }
  el("version").onclick=()=>el("changes").showModal();
  el("close-changes").onclick=()=>el("changes").close();
}

async function startGuide(){
  if(!hosted && !standalone){
    await Promise.all([localScript(GuideStore.mirror),localScript("offline/catalog.js")]);
  }
  const offline=bundled||(!hosted && window.localGuide);
  const [guide,registry,log]=await Promise.all([
    offline?offline.guide:GuideStore.read(resourceText),
    resourceText("data/catalog.json"),resourceText("CHANGELOG.md")
  ]);
  if(offline)for(const [path,url] of Object.entries(offline.photos))photoCache.set(path,url);
  data=guide;
  catalog=JSON.parse(registry);
  changeLog=log;
  if(!standalone)await Promise.all(GuideStore.scripts(catalog).map(localScript));
  prepareCalculators();
  storageKey=draftKey(data.edition);
  if(!hosted)restoreDraft();
  startTree();
  el("shell").hidden=false;
  initPortal();
  el("startup").hidden=true;
}

startGuide().catch(error=>{
  el("startup").textContent="Не удалось открыть памятку. "+error.message+" Обновите страницу или проверьте комплект файлов.";
  console.error(error);
});
