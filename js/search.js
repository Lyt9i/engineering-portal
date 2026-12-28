"use strict";

let portalQuery="";

function initSearch() {
  const input=el("query"), matches=el("matches");
  const finder=el("finder");
  finder.prepend(icon("search"));
  finder.addEventListener("submit",event=>event.preventDefault());
  const lower=text=>text.toLocaleLowerCase("ru").replaceAll("ё","е");
  function search() {
    const q=lower(input.value.trim());
    matches.replaceChildren();
    matches.hidden=!q;
    if(!q) return;
    const terms=q.split(/\s+/);
    const ranked=[[],[],[],[]];
    function highlight(tag,label){
      const item=node(tag);
      const index=lower(label).indexOf(q);
      if(index<0)item.textContent=label;
      else item.append(label.slice(0,index),node("mark",label.slice(index,index+q.length)),label.slice(index+q.length));
      return item;
    }
    function add(name,kind,content,action) {
      const text=lower([name,kind,...content].join(" "));
      if (!terms.every(term=>text.includes(term))) return;
      const b=button("",()=>{clearSearch();action();});
      b.append(highlight("strong",name),highlight("span",kind));
      const title=lower(name);
      ranked[title===q?0:title.startsWith(q)?1:title.includes(q)?2:3].push(b);
    }
    data.equipment.forEach((e,i)=>{
      const fields=e.fields.flatMap(f=>[f.name,f.unit,f.on,f.off,f.code,...(f.options||[]).flatMap(o=>[o.name,o.code])]);
      let horizontal=false;
      const example=e.prefix+e.fields.map(f=>{
        if(f.whenHorizontal && !horizontal) return "";
        if(f.type==="number") return f.initial;
        if(f.type==="separator") return f.sign;
        if(f.type==="choice") {
          const code=f.options[0]?.code||"";
          if(f.key==="orientation") horizontal=code==="Г";
          return code;
        }
        return f.checked?f.code:"";
      }).join("");
      add(e.name+" · "+e.prefix,"Обозначения",[example,e.note,e.noun,...fields],()=>go("naming","model",i));
    });
    for(const [tab,title] of [["model","Конструктор"],["tree","Дерево сборок"],["items","Самостоятельные позиции"],["verify","Проверить имя"]]) {
      add(title,"Обозначения",[],()=>go("naming",tab));
      el(tab).querySelectorAll("details").forEach(d=>add(d.querySelector("summary").textContent,title,[d.textContent],()=>{
        go("naming",tab);d.open=true;d.scrollIntoView({block:"center"});
      }));
    }
    el("outline").querySelectorAll(".node").forEach(b=>add(b.innerText||b.textContent,"Дерево сборок",[b.textContent],()=>{
      go("naming","tree");b.click();b.focus();
    }));
    for(const sec of data.sections) {
      for(const g of sec.groups) add(g.name,sec.name,[],()=>{
        go("pdm",sec.id);sub=g.id;topic=-1;render();
      });
      add(sec.name,"Раздел",[],()=>go("pdm",sec.id));
      data.topics.forEach((t,i)=>{
        if(t.section!==sec.id || !viewing(t))return;
        const name=sec.groups.find(x=>x.id===t.sub)?.name||"";
        const title=[sec.name,name,t.name].filter(Boolean).join(" / ");
        add(t.name,sec.name,[name],()=>go("pdm",sec.id,i));
        t.steps.forEach((step,j)=>add(step.title,title,[step.body,step.note,...(step.captions||[])],()=>{
          go("pdm",sec.id,i);
          const li=el("topic-reader").querySelectorAll("li")[j];
          li.tabIndex=-1;li.focus();li.scrollIntoView({block:"center"});
        }));
      });
    }
    data.macros.forEach((m,i)=>add(m.name,"Макросы",[m.usage,m.description,m.versions],()=>{
      go("macros");el("macro-"+i).scrollIntoView({block:"center"});
    }));
    for(const tool of catalog.filter(t=>t.enabled && t.kind==="component")){
      add(tool.name+" · "+tool.standard,"Подбор комплектующих", [tool.category,...tool.keywords],()=>go("components",tool.id));
    }
    operations.forEach((op,i)=>add(op.name,"Расчёты",[...op.fields.map(f=>f[0]),...(op.keywords||[])],()=>go("calc",i)));
    const hydro=hydroTool();
    if(hydro)add(hydro.name,hydro.category,hydro.keywords,()=>go("hydraulics"));
    matches.append(...ranked.flat());
    if(!matches.childElementCount)matches.append(node("p","Ничего не найдено. Попробуйте другой запрос."));
  }
  // При смене раздела браузер может подставить номер чертежа вместо запроса.
  // Вне фокуса поле закрыто для автозаполнения. Принимаем только ввод в поиске.
  input.onfocus=()=>{
    input.readOnly=false;
    if(input.value!==portalQuery)input.value=portalQuery;
    if(portalQuery && matches.hidden)search();
  };
  input.onblur=()=>{input.readOnly=true;};
  function ignoreAutofill(){
    if(document.activeElement===input && !input.matches(":autofill"))return false;
    if(input.value!==portalQuery)input.value=portalQuery;
    return true;
  }
  input.oninput=()=>{
    if(ignoreAutofill())return;
    portalQuery=input.value;
    search();
  };
  input.onchange=ignoreAutofill;
  document.addEventListener("keydown",event=>{
    if(event.target.shadowRoot && (event.composedPath()[0].matches("input,select") || event.target.shadowRoot.querySelector("dialog[open]")))return;
    if(event.key==="Escape" && !document.querySelector("dialog[open]")){
      if(matches.contains(event.target))input.focus();
      clearSearch();menu(false);
    }
    if(el("rail").classList.contains("open"))return;
    if(event.key==="/" && !event.target.matches("input,textarea,select") && !document.querySelector("dialog[open]")){
      event.preventDefault();input.focus();
    }
    if (!matches.hidden && event.key==="Enter" && event.target===input && !event.isComposing) {
      event.preventDefault();
      input.blur();
      matches.querySelector("button")?.click();
    }
    if(!matches.hidden && event.key==="ArrowDown" && el("finder").contains(event.target)) {
      event.preventDefault();
      (event.target===input?matches.querySelector("button"):event.target.nextElementSibling)?.focus();
    }
    if(!matches.hidden && event.key==="ArrowUp" && matches.contains(event.target)){
      event.preventDefault();(event.target.previousElementSibling||input).focus();
    }
  });
  document.addEventListener("click",event=>{if(!el("finder").contains(event.target)) matches.hidden=true;});
}
function clearSearch() {
  portalQuery="";
  el("query").value="";el("matches").hidden=true;el("matches").replaceChildren();
}
