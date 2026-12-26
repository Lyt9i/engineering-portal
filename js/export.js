"use strict";

// На Pages читаем реальные файлы. При file: браузер запрещает fetch с диска.
async function exportResources(){
  if(standalone)return {assets:bundled.assets,extra:bundled.extra};
  if(!hosted){
    if(!window.localResources)await localScript("offline/resources.js");
    const buffer=Uint8Array.from(atob(window.localResources),x=>x.charCodeAt(0));
    const stream=new Blob([buffer]).stream().pipeThrough(new DecompressionStream("gzip"));
    return {...await new Response(stream).json(),extra:window.localCatalog};
  }
  const sources={},assets={},extra={};
  const tags=cleanGuidePage.querySelectorAll("link[rel=stylesheet],script[src]");
  const textPaths=Array.from(tags,t=>t.getAttribute("href")||t.getAttribute("src"));
  textPaths.push(...GuideStore.scripts(catalog));
  await Promise.all(textPaths.map(async path=>{sources[path]=await resourceText(path);}));
  await Promise.all(GuideStore.extraPaths(catalog).map(async path=>{extra[path]=await resourceText(path);}));
  await Promise.all(GuideStore.binaryPaths(catalog).map(async path=>{
    assets[path]=await fileURL(await (await requestFile(path)).blob());
  }));
  return {sources,assets,extra};
}
function fileURL(blob){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=()=>reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
async function collectPhotos(guide){
  const photos={};
  for(const path of GuideStore.photos(guide)){
    GuideStore.safePhoto(path);
    photos[path]=photoCache.get(path)||await fileURL(await (await requestFile(path)).blob());
  }
  return photos;
}
async function downloadGuide(){
  if(busy||((editing||dirty) && !validated()))return;
  const control=el("export");
  control.disabled=true;
  control.textContent="Собираем HTML…";
  const guide=structuredClone(data);
  guide.edition=crypto.randomUUID();
  try{
    const [{sources,assets,extra},photos]=await Promise.all([exportResources(),collectPhotos(guide)]);
    const copy=cleanGuidePage.cloneNode(true);
    if(!standalone){
      const app=copy.querySelector('script[src="js/app.js"]');
      for(const path of GuideStore.scripts(catalog)){
        const script=node("script");
        script.setAttribute("src",path);
        app.before(script);
      }
      for(const tag of copy.querySelectorAll("link[rel=stylesheet],script[src]")){
        const path=tag.getAttribute("href")||tag.getAttribute("src");
        if(!sources[path])throw Error("Отсутствует "+path);
        const replacement=node(tag.tagName==="LINK"?"style":"script");
        replacement.textContent=sources[path].replace(/<\/script/gi,"<\\/script");
        tag.replaceWith(replacement);
      }
      copy.querySelector("#brand img").src=assets["assets/logo/cuberpress.jpg"];
    }
    copy.querySelector("#offline-data").textContent=JSON.stringify({guide,photos,assets,extra}).replaceAll("<","\\u003c");
    copy.querySelector("#edit-mode").hidden=false;
    copy.querySelector("#edit-mode").textContent="Редактировать";
    copy.querySelector("#github-key").removeAttribute("value");
    const url=URL.createObjectURL(new Blob(["<!doctype html>\n",copy.outerHTML],{type:"text/html;charset=utf-8"}));
    const a=node("a");a.href=url;a.download="Инженерный портал.html";
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }catch(error){
    saveStatus.textContent="Не удалось собрать автономный файл. "+error.message;
  }finally{control.disabled=false;control.replaceChildren(icon("download"),"Скачать HTML");}
}
el("export").onclick=downloadGuide;
