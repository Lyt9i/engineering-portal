"use strict";

const draftKey = edition => "equipment-guide:" + location.pathname + ":" + edition;
let storageKey, data;
let editing = false, group = 0, topic = 0, storageIssue = "";
const samples = new Map();
function restoreDraft() {
  try {
    const draft = localStorage.getItem(storageKey);
    if (!draft) return false;
    const parsed = JSON.parse(draft);
    if (parsed.edition!==data.edition || !parsed.equipment?.length || !Array.isArray(parsed.topics)) throw Error();
    data = parsed;
    el("save-state").textContent = "Открыт ваш локальный черновик.";
    return true;
  } catch {
    storageIssue = "Не удалось открыть черновик. Загружена версия из файла.";
    el("save-state").textContent = storageIssue;
    return false;
  }
}
function entry(parent, labelText, object, key, multiline=false) {
  const label=node("label"), input=node(multiline ? "textarea" : "input");
  label.append(node("span",labelText),input); parent.append(label);
  input.value=object[key] ?? "";
  input.addEventListener("input", () => {
    object[key]=input.value;
    samples.clear(); save(input); tabBars(); renderModel(); readTopic(); refreshNav();
  });
  return input;
}
function toolbar(parent, list, index, title, rerender=render) {
  const line=node("div",undefined,"tools");
  line.append(node("span",title,"order"));
  for (const [text,delta] of [["Выше",-1],["Ниже",1]]) {
    const b=button(text, () => {
      const neighbor=index+delta;
      [list[index],list[neighbor]]=[list[neighbor],list[index]];
      samples.clear(); save(); rerender();
    });
    b.disabled=index+delta<0 || index+delta>=list.length;
    line.append(b);
  }
  line.append(button("Удалить",() => {
    if (!confirm("Удалить «"+title+"»?")) return;
    const [removed]=list.splice(index,1);
    if (removed.key==="orientation") list.forEach(field=>{field.whenHorizontal=false;});
    samples.clear(); save(); rerender();
  }));
  parent.append(line);
}
function removeSection(parent, list, index, caption, select) {
  parent.append(button(caption, () => {
    const name = list[index].name || "Без названия";
    if (!confirm(caption + " «" + name + "» со всем содержимым?")) return;
    list.splice(index,1);
    select(Math.max(0,Math.min(index,list.length-1)));
    save();
    render();
  }));
}
function update() { save(); render(); }
let previous="", undoList=[], lastInput=null, dirty=false;
const archiveKey="guide-trash:"+location.pathname;
let trash=[];
try {trash=JSON.parse(localStorage.getItem(archiveKey)||"[]");} catch {}
function showState() {
  el("admin").hidden=!(editing || session || dirty);
  el("undo").disabled=!undoList.length;
  el("undo").hidden=el("trash").hidden=!editing;
  el("trash").textContent="Корзина ("+trash.length+")";
  el("dirty").textContent=dirty ? "Есть неопубликованные изменения" : "";
  const images=data.topics.flatMap(t=>t.steps.flatMap(s=>s.images));
  const pending=images.filter(i=>typeof i==="string" && i.startsWith("data:")).reduce((n,i)=>n+i.length,0);
  el("sizes").textContent="Данные · "+size(new Blob([previous]).size)+"   /   Снимки · "+images.length+(pending?" (встроено "+size(pending)+")":"");
}
function normalize() {
  data.sections ??= [
    {id:"pdm",name:"EasyPDM",icon:"db",groups:[]},
    {id:"solid",name:"SOLIDWORKS",icon:"box",groups:[]},
    {id:"rules",name:"Стандарты предприятия",icon:"book",groups:[]},
    {id:"faq",name:"Частые ошибки",icon:"help",groups:[]}
  ];
  data.macros ??= initialMacros();
  if (!data.portal) {
    for (const [section,name,title,body] of starterTopics) {
      data.topics.push({section,name,steps:[{title,body,images:[]}]});
    }
    data.portal=1;
  }
  for (const t of data.topics) {
    t.section ??= "pdm";
    t.id ??= crypto.randomUUID();
    for (const step of t.steps) {
      step.images ??= step.image ? [step.image] : [];
      delete step.image;
    }
  }
}
function resetState(changed) {
  normalize();
  dirty=changed;
  previous=JSON.stringify(data);
  lastInput=null;
  undoList=[];
  samples.clear();
  showState();
}
function save(input=null,record=true) {
  const current=JSON.stringify(data);
  if (previous===current) return;
  if (record && (!input || input!==lastInput)) {
    undoList.push(previous);
    while (undoList.length>15 || (undoList.length>1 && undoList.reduce((n,x)=>n+x.length,0)>16000000)) undoList.shift();
  }
  lastInput=input;
  previous=current;
  dirty=true;
  try {
    localStorage.setItem(storageKey,current);
    storageIssue="";
    saveStatus.textContent=session?"Черновик сохранён в браузере.":"Для передачи изменений скачайте HTML.";
  } catch {
    storageIssue="Не хватает места для черновика. Скачайте HTML или опубликуйте правки перед выходом.";
    saveStatus.textContent=storageIssue;
  }
  showState();
}
function rememberTrash() {
  try {localStorage.setItem(archiveKey,JSON.stringify(trash));}
  catch {saveStatus.textContent="Корзина доступна до закрытия страницы. Хранилище браузера заполнено.";}
}
el("undo").onclick=()=>{
  if (!undoList.length) return;
  data=JSON.parse(undoList.pop());
  trash=trash.filter(entry=>!data.topics.some(t=>t.id===entry.topic.id));
  rememberTrash();
  save(null,false);
  samples.clear();
  render();
};
window.addEventListener("beforeunload",event=>{
  if (dirty || loadingSteps.size) {event.preventDefault();event.returnValue=true;}
});
function validated() {
  if(loadingSteps.size){alert("Дождитесь окончания обработки снимка.");return;}
  if(!validateContent()) return false;
  const seen=new Set();
  for (const e of data.equipment) {
    const prefix=e.prefix.trim().toUpperCase();
    let error="";
    if (!e.name.trim() || !e.noun.trim()) error="Заполните название вкладки и имя изделия.";
    if (!/^[А-ЯЁA-Z]+$/i.test(e.prefix) || seen.has(prefix)) error="Укажите уникальный код оборудования из одной или нескольких букв.";
    seen.add(prefix);
    const validCode=c=>/^[А-Яа-яЁёA-Za-z]*$/.test(c);
    for (const f of e.fields) {
      if (!f.name.trim()) error="Укажите название каждого параметра.";
      if (f.type==="number" && !/^[1-9]\d*$/.test(f.initial)) error="Число в примере должно быть целым и положительным.";
      if (f.type==="flag" && (!f.code || !validCode(f.code))) error="Укажите буквы каждой опции.";
      if (f.type==="choice" && (!f.options.length || f.options.some(o=>!o.name.trim()||!validCode(o.code)) || new Set(f.options.map(o=>o.code)).size!==f.options.length)) error="У каждого варианта должны быть значение и уникальный код. Один код может быть пустым.";
    }
    if(error){alert((e.name||"Новая вкладка")+". "+error);return;}
  }
  for(const t of data.topics) {
    if(!t.name.trim() || t.steps.some(s=>!s.title.trim() || (!s.body.trim()&&!s.images.length))){alert("Проверьте инструкцию «"+t.name+"». Укажите название, заголовки и действия или снимок для каждого шага.");return;}
  }
  return true;
}
