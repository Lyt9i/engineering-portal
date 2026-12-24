"use strict";

// Один формат для сайта, публикации, генератора автономной копии и тестов.
const GuideStore = (() => {
  const paths = ["data/settings.json","data/equipment.json","data/instructions.json","data/macros.json"];
  const mirror = "offline/guide.js";
  function split(guide) {
    const {equipment,sections,topics,macros,...settings}=guide;
    return Object.fromEntries([settings,equipment,{sections,topics},macros].map((item,i)=>
      [paths[i],JSON.stringify(item,null,2)+"\n"]));
  }
  async function read(getText) {
    const [settings,equipment,instructions,macros]=await Promise.all(paths.map(async path=>JSON.parse(await getText(path))));
    if(!settings.edition || !Array.isArray(equipment) || !equipment.length ||
       !Array.isArray(instructions.sections) || !Array.isArray(instructions.topics) || !Array.isArray(macros)){
      throw Error("Ошибка структуры данных портала. Проверьте файлы в data.");
    }
    return {...settings,equipment,sections:instructions.sections,topics:instructions.topics,macros};
  }
  function photos(guide) {
    return [...new Set(guide.topics.flatMap(t=>t.steps.flatMap(s=>s.images||[])).filter(x=>!x.startsWith("data:")))];
  }
  function safePhoto(path){
    if (!/^Файлы\/Инструкции\/[a-zA-Z0-9_-]+\/[a-f0-9]+\.(webp|jpg|png)$/.test(path)) throw Error("Некорректный путь к снимку.");
    return path;
  }
  function mirrorSource(guide,photos){
    // Порядок полей может отличаться у черновиков до версии 3.
    const {equipment,sections,topics,macros,...settings}=guide;
    return source("localGuide",{guide:{...settings,equipment,sections,topics,macros},photos});
  }
  function source(name,obj) {
    const text=JSON.stringify(JSON.stringify(obj)).replaceAll("<","\\u003c");
    return "// Создано автоматически. См. tools/sync-local.mjs\nwindow."+name+"=JSON.parse("+text+");\n";
  }
  function viewPaths(dir) {
    return [dir+"style.css",dir+"view.html"];
  }
  function componentPaths(tool) {
    const dir=tool.module.slice(0,tool.module.lastIndexOf("/")+1);
    const view=tool.viewDir || dir;
    const files=[dir+"data.json",...viewPaths(view)];
    if(tool.scans)files.push("modules/components/common.css","modules/components/scan.html");
    return files;
  }
  function extraPaths(catalog) {
    const names=["data/catalog.json","CHANGELOG.md"];
    for(const t of catalog.filter(t=>t.enabled)){
      if(t.kind==="component")names.push(...componentPaths(t));
      else if(t.viewDir)names.push(...viewPaths(t.viewDir));
    }
    return [...new Set(names)];
  }
  function binaryPaths(catalog) {
    const paths=["assets/logo/cuberpress.jpg"];
    for(const t of catalog.filter(t=>t.enabled && t.kind==="component")){
      paths.push(t.document);
      if(t.figures)paths.push(...Object.values(t.figures));
      if(t.products)paths.push(...Object.values(t.products));
      for(let i=1;i<=t.pages;i++) paths.push(scanPath(t,i));
    }
    return paths;
  }
  function scanPath(t,i){return t.scans+"p-"+String(i).padStart(2,"0")+".png";}
  function scripts(catalog){
    const files=new Set();
    for(const entry of catalog.filter(t=>t.enabled)){
      for(const path of [...(entry.dependencies||[]),entry.module]){
        if(!/^modules\/[a-z0-9_/-]+\.js$/.test(path))throw Error("Некорректный модуль каталога.");
        files.add(path);
      }
    }
    return [...files];
  }
  return {mirrorSource,scripts,paths,read,split,photos,safePhoto,source,mirror,viewPaths,componentPaths,extraPaths,binaryPaths,scanPath};
})();
if(typeof module!=="undefined") module.exports=GuideStore;
