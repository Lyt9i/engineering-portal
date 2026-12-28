"use strict";

let page="home", chapter="pdm", sub="", calcIndex=0;
// На телефоне тот же набор действий доступен в одном выпадающем списке.
function compactPicker(nav,label){
  const options=Array.from(nav.querySelectorAll("button[aria-pressed]"));
  if(options.length<2)return;
  const select=node("select",undefined,"compact-picker");
  select.setAttribute("aria-label",label);
  options.forEach((b,i)=>{
    const text=b.firstChild.textContent;
    select.add(new Option(text,String(i),false,b.getAttribute("aria-pressed")==="true"));
  });
  select.onchange=()=>{
    options[select.selectedIndex].click();
    document.querySelector(".view:not([hidden]) select.compact-picker")?.focus({preventScroll:true});
  };
  nav.append(select);
}
function tabBars() {
  const eq = el("equipment-tabs"), topics = el("topics");
  eq.replaceChildren(); topics.replaceChildren();
  data.equipment.forEach((e,i) => eq.append(button(e.name || "Без названия", () => {group=i; render();}, group===i)));
  compactPicker(eq,"Вид оборудования");
  topicButtons();
  if (!editing) return;
  eq.append(button("+ Вид оборудования", () => {
    data.equipment.push({name:"Новое оборудование",prefix:"",noun:"",note:"",fields:[]});
    group=data.equipment.length-1; save(); render(); el("equipment-editor").querySelector("input").select();
  }));
}
const currentSection=()=>data.sections.find(c=>c.id===chapter);
const hydroTool=()=>catalog.find(t=>t.enabled && t.kind==="hydraulics");
const viewing=t=>editing || !t.hidden;
function menu(show) {
  el("rail").classList.toggle("open",show);
  el("shade").hidden=!show;
  el("menu").setAttribute("aria-expanded",String(show));
  el("workspace").inert=show;
  if(show) (el("navigation").querySelector("[aria-current]")||el("brand")).focus();
  else if(el("rail").contains(document.activeElement)) el("menu").focus();
}
function go(target,id,selected) {
  menu(false);
  clearSearch();
  page=target;
  if(target==="components" && id) componentId=id;
  if (target==="pdm") {
    chapter=id;
    topic=selected ?? -1;
    sub=data.topics[topic]?.sub || "";
  }
  if (target==="naming") {
    if (typeof selected==="number") group=selected;
    document.querySelector('[data-tab="'+(id||"model")+'"]').click();
  }
  if (target==="calc" && id!==undefined) calcIndex=id;
  render();
  el("top").focus({preventScroll:true});
  window.scrollTo({top:0,behavior:"instant"});
}
function refreshNav() {
  const nav=el("navigation");
  nav.replaceChildren();
  function item(title,key,target,id) {
    const b=linkButton(title,()=>go(target,id),key);
    if (page===target && (target!=="pdm" || id===chapter)) b.setAttribute("aria-current","page");
    nav.append(b);
  }
  item("Главная","home","home");
  item("Обозначения","layers","naming");
  nav.append(node("h3","Справочник"));
  for (const sec of data.sections) item(sec.name||"Без названия",sec.icon,"pdm",sec.id);
  if (editing) nav.append(linkButton("Добавить раздел",()=>{
    const section={id:crypto.randomUUID(),name:"Новый раздел",icon:"folder",groups:[]};
    data.sections.push(section);
    save();go("pdm",section.id);
    el("section-editor").querySelector("input").select();
  },"plus"));
  nav.append(node("h3","Инструменты"));
  item("Макросы","macro","macros");
  if(operations.length)item("Расчёты","calc","calc");
  const hydro=hydroTool();
  if(hydro)item(hydro.category,"hydraulics","hydraulics");
  if(catalog.some(t=>t.enabled && t.kind==="component"))item("Подбор комплектующих","ring","components");
  item("История изменений","time","history");
  if (currentSection()) el("chapter-title").textContent=currentSection().name;
  if (hosted && !session && !toggle.querySelector("svg")) toggle.prepend(icon("user"));
}
function render() {
  if (!currentSection() && data.sections.length) chapter=data.sections[0].id;
  if (page==="pdm" && !currentSection()) page="home";
  if (page==="bin" && !editing) page="home";
  if (page==="hydraulics" && !hydroTool()) page="home";
  group=Math.min(group,data.equipment.length-1);
  if(!editing && data.topics[topic]?.hidden) sub="";
  document.querySelectorAll(".view").forEach(view=>view.hidden=view.id!==page);
  refreshNav();
  showState();
  tabBars();
  renderModel();
  editEquipment();
  if (page==="home") home();
  if (page==="pdm") {sectionEditor();readTopic();editTopic();}
  if (page==="calc" && operations.length) calculators();
  if (page==="hydraulics") showHydraulics(hydroTool());
  if (page==="components") showComponents();
  if (page==="macros") library();
  if (page==="history") historyView();
  if (page==="bin") showBin();
  latestInfo();
}
function initPortal() {
  resetState(saveStatus.textContent.includes("черновик"));
  document.addEventListener("focusout",()=>{lastInput=null;});
  el("menu").append(icon("menu"));
  el("more").append(icon("more"));
  el("export").prepend(icon("download"));
  function actions(open){
    el("more").setAttribute("aria-expanded",String(open));
    el("global-actions").classList.toggle("open",open);
  }
  el("jump-result").onclick=()=>{
    el("model-output").focus({preventScroll:true});
    el("model-output").scrollIntoView({block:"nearest"});
  };
  el("more").onclick=()=>actions(!el("global-actions").classList.contains("open"));
  document.addEventListener("click",event=>{
    if(!el("more").contains(event.target)) actions(false);
  });
  document.addEventListener("focusin",event=>{
    if(!event.target.closest("#more,#global-actions"))actions(false);
  });
  document.addEventListener("keydown",event=>{
    if(event.key==="Escape" && el("global-actions").classList.contains("open")){
      actions(false);el("more").focus();
    }
  });
  matchMedia("(max-width:980px)").addEventListener("change",()=>{menu(false);actions(false);});
  el("menu").onclick=()=>menu(true);
  el("shade").onclick=()=>menu(false);
  el("brand").onclick=()=>go("home");
  el("trash").onclick=()=>go("bin");
  function theme(dark) {
    document.documentElement.dataset.theme=dark?"dark":"light";
    el("theme").replaceChildren(icon(dark?"sun":"moon"),dark?"Светлая тема":"Тёмная тема");
  }
  try {theme(localStorage.getItem("cuberpress-theme")==="dark");} catch {theme(false);}
  el("theme").onclick=()=>{
    const dark=document.documentElement.dataset.theme!=="dark";
    theme(dark);
    try {localStorage.setItem("cuberpress-theme",dark?"dark":"light");} catch {}
  };
  initSearch();
  initHistory();
  initVersion();
  render();
}
