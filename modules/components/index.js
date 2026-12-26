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
  compactPicker(menu,"Вид комплектующих");
  const host=componentViews.get(active.id)||node("div");
  target.replaceChildren(...(tools.length>1?[menu,host]:[host]));
  if(componentViews.has(active.id))return;
  host.textContent="Загружаем размеры…";
  try{
    const [json,css,template,common="",scan=""]=await Promise.all(GuideStore.componentPaths(active).map(resourceText));
    if(!host.isConnected)return;
    host.replaceChildren();
    componentTypes.get(active.id)(host,active,{rows:JSON.parse(json),css:common+"\n"+css,template:template+scan});
    componentViews.set(active.id,host);
  }catch(error){
    host.replaceChildren(node("p","Не удалось загрузить таблицу. "+error.message,"warning"),button("Повторить",showComponents));
  }
}

// Единая оболочка подбора и просмотр исходного документа в том числе без сети.
function mountComponent(host,tool,assets,pageInfo){
  const root=host.attachShadow({mode:"open"});
  const view=document.createElement("template");
  view.innerHTML=assets.template;
  root.append(view.content);
  const style=document.createElement("style");
  style.textContent=assets.css;
  root.prepend(style);
  const $=id=>root.getElementById(id);
  root.querySelector("h1").textContent=tool.name;
  root.querySelectorAll("[data-standard]").forEach(el=>el.textContent=tool.standard);
  const pdf=assetURL(tool.document);
  root.querySelectorAll("a[download]").forEach(a=>{
    a.href=pdf;a.download=tool.standard+".pdf";
    if(location.protocol==="file:" && !standalone){
      a.target="_blank";a.rel="noopener";a.textContent="Открыть PDF";
    }
  });
  const icons={download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',table:'M3 4h18v16H3zM3 10h18M3 15h18M10 10v10',copy:'M8 8h12v13H8zM15 5V3H4v13h1',expand:'M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6',book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',close:'M5 5l14 14M19 5 5 19'};
  root.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" class="ico" viewBox="0 0 24 24"><path d="'+icons[el.dataset.icon]+'"/></svg>'));
  let timer;
  function message(t){clearTimeout(timer);$('toast').hidden=false;$('toast').textContent=t;timer=setTimeout(()=>$('toast').hidden=true,2400)}
  $('copy').onclick=async()=>{
   if($('copy').disabled)return;
   try{await navigator.clipboard.writeText($('name').textContent);message('Обозначение скопировано')}
   catch{let s=window.getSelection(),r=document.createRange();r.selectNodeContents($('name'));s.removeAllRanges();s.addRange(r);message(document.execCommand('copy')?'Обозначение скопировано':'Нажмите Ctrl+C для копирования')}
  };
  root.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
  let zoom=1;
  function scale(z){
   zoom=Math.min(5,Math.max(1,z));const landscape=$('printed').naturalWidth>$('printed').naturalHeight;
   $('canvas').style.width=(landscape?100:Math.min(100,65000/$('scan').querySelector('.scroll').clientWidth))*zoom+'%';
   $('zoomin').disabled=zoom>=5;$('zoomout').disabled=zoom<=1;
   if(!$('mark').hidden)$('mark').scrollIntoView({block:'center',inline:'nearest'});
  }
  function scan(p){
   if(!$('scan').open)$('scan').showModal();
   $('pages').value=p;
   const {title,mark}=pageInfo(p);
   $('scanTitle').textContent=title;
   $('mark').hidden=!mark;
   if(mark)Object.assign($('mark').style,mark);
   let sc=$('scan').querySelector('.scroll');sc.scrollTop=0;sc.scrollLeft=0;
   $('printed').onload=()=>{$('canvas').hidden=false;scale(1);if(!mark)sc.scrollTop=0};
   $('canvas').hidden=true;
   $('scanError').hidden=true;
   $('printed').onerror=()=>{ $('scanError').hidden=false; };
   $('printed').src=assetURL(scanPath(tool,p));
  }
  for(let i=1;i<=tool.pages;i++)$('pages').add(new Option('Страница '+i,i));
  $('pages').onchange=e=>scan(Number(e.target.value));
  $('zoomin').onclick=()=>scale(zoom*1.5);$('zoomout').onclick=()=>scale(zoom/1.5);
  root.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>scan(Number(b.dataset.page)));
  return {root,$,scan};
}
