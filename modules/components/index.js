"use strict";

const componentTypes=new Map();
const componentViews=new Map();
let componentId="";
const scanPath=GuideStore.scanPath;

async function showComponents(){
  const target=el("components");
  const tools=catalog.filter(t=>t.enabled && t.kind==="component");
  const active=tools.find(t=>t.id===componentId) || tools[0];
  if(!active){ target.textContent="В каталоге пока нет комплектующих.";return; }
  componentId=active.id;
  const menu=node("nav",undefined,"chips");
  if(tools.length>1){
    for(const tool of tools) menu.append(button(tool.name,()=>go("components",tool.id),tool===active));
  }
  const host=componentViews.get(active.id)||node("div");
  target.replaceChildren(...(tools.length>1?[menu,host]:[host]));
  if(componentViews.has(active.id))return;
  host.textContent="Загружаем размеры…";
  try{
    const dir=active.module.slice(0,active.module.lastIndexOf("/")+1);
    const [json,css,template]=await Promise.all(["data.json","style.css","view.html"].map(name=>resourceText(dir+name)));
    if(!host.isConnected)return;
    host.replaceChildren();
    componentTypes.get(active.id)(host,active,{rows:JSON.parse(json),css,template});
    componentViews.set(active.id,host);
  }catch(error){
    host.replaceChildren(node("p","Не удалось загрузить таблицу. "+error.message,"warning"),button("Повторить",showComponents));
  }
}
