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
  menu.setAttribute("aria-label","Выбор комплектующих");
  if(tools.length>1){
    for(const tool of tools){
      const choice=button(tool.name,()=>{
        go("components",tool.id);
        target.querySelector(".chips [aria-pressed=true]")?.focus({preventScroll:true});
      },tool===active);
      if(tool.standard)choice.append(node("span",tool.standard));
      menu.append(choice);
    }
  }
  const host=componentViews.get(active.id)||node("div");
  target.replaceChildren(...(tools.length>1?[menu,host]:[host]));
  if(componentViews.has(active.id))return;
  host.textContent="Загружаем размеры…";
  try{
    const [json,css,template]=await Promise.all(GuideStore.componentPaths(active).map(resourceText));
    if(!host.isConnected)return;
    host.replaceChildren();
    componentTypes.get(active.id)(host,active,{rows:JSON.parse(json),css,template});
    componentViews.set(active.id,host);
  }catch(error){
    host.replaceChildren(node("p","Не удалось загрузить таблицу. "+error.message,"warning"),button("Повторить",showComponents));
  }
}
