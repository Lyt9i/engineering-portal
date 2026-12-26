"use strict";

const separators = new Map([[".", "Точка (.)"], ["-", "Дефис (-)"], [" ", "Пробел"]]);
const blankField = type => {
  const f = {type, key:"f" + crypto.randomUUID(), name:"Новый параметр"};
  if (type === "separator") return {...f, name:"Разделитель", sign:"."};
  if (type === "number") return {...f, unit:"", initial:"1"};
  if (type === "choice") return {...f, options:[{code:"", name:"Стандартный"}]};
  return {...f, code:"", on:"", off:"", checked:false, whenHorizontal:false};
};

function sample(e) {
  if (!samples.has(e)) samples.set(e,{});
  return samples.get(e);
}
function inScope(f, e, state) {
  const orientation=e.fields.find(item=>item.key==="orientation");
  return !f.whenHorizontal || (orientation && orientation.options?.[Number(state.orientation || 0)]?.code==="Г");
}
function cylinderRule(){
  return data.equipment.find(e=>e.prefix==="ЦГ" && e.fields.filter(f=>f.type==="number").length===3);
}
function modelDescription(e,state){
  let code=e.prefix.trim(),problem="";
  const words=[e.noun.trim()];
  for(const f of e.fields){
    if(!inScope(f,e,state))continue;
    const value=state[f.key];
    if(f.type==="separator")code+=f.sign;
    else if(f.type==="number"){
      const size=value??f.initial;
      if(!/^[1-9]\d*$/.test(size))problem="Введите положительное целое число.";
      code+=size;words.push(size,f.unit);
    }else if(f.type==="choice"){
      const option=f.options[value??0];
      if(option){code+=option.code;words.push(option.name);}
      else problem="Добавьте вариант выбора в редакторе.";
    }else{
      const checked=value??f.checked;
      if(checked)code+=f.code;
      words.push(checked?f.on||f.name:f.off);
    }
  }
  return {code,title:words.filter(Boolean).join(" "),problem};
}
function drawingDesignation(code,number="0000.0000",kind="СБ",variant=""){
  return code+" "+number+(variant?"-"+variant:"")+" "+kind;
}
function renderModel() {
  const e=data.equipment[group], state=sample(e), form=el("model-form");
  form.replaceChildren(); el("model-note").textContent=e.note;
  for (const f of e.fields) {
    if (!inScope(f,e,state)) continue;
    if (f.type==="separator") continue;
    let input;
    if (f.type==="choice") {
      input=node("select");
      f.options.forEach((o,i)=>input.add(new Option(o.name + (o.code ? " · "+o.code : ""),String(i))));
      input.value=state[f.key]??"0";
    } else {
      input=node("input");input.type=f.type==="number" ? "number" : "checkbox";
      if (f.type==="number") {input.min="1";input.step="1";input.required=true;input.value=state[f.key]??f.initial;}
      else input.checked=state[f.key]??f.checked;
    }
    input.id=f.key;
    if (f.type==="flag") {
      const label=node("label",undefined,"flag");
      label.append(input,document.createTextNode(f.name+" "),node("b",f.code));form.append(label);
    } else labeled(form,f.name+(f.unit ? ", "+f.unit : ""),input);
    input.addEventListener("input",() => {
      state[f.key]=f.type==="flag" ? input.checked : input.value;
      if (f.key==="orientation") {renderModel();el(f.key)?.focus();} else preview();
    });
  }
  const client=node("input");client.id="client";client.placeholder="Например, Альфа";client.value=state.client||"";
  labeled(form,"Заказчик уникального проекта",client);
  client.addEventListener("input",()=>{state.client=client.value;preview();});
  drawOptions(state,preview);
  function preview() {
    let {code,title,problem}=modelDescription(e,state);
    const customer=client.value.trim();
    if (/[()_\\/:*?"<>|]/.test(customer)) problem="Проверьте имя заказчика: скобки, подчёркивание и служебные символы файла недопустимы.";
    if(!problem && e.prefix==="ЦГ"){
      const sizes=e.fields.filter(f=>f.type==="number").map(f=>Number(state[f.key]??f.initial));
      if(sizes[0]<=sizes[1])problem="Диаметр поршня должен быть больше диаметра штока.";
    }
    if (customer) code+="("+customer+")";
    el("result").textContent=problem?"Проверьте ввод":code || "—";
    el("explain").textContent=problem?"":(e.fields.length ? title : "Задан только вид оборудования.") + (customer?" · для «"+customer+"»":"");
    drawName(code,title,problem,state,e);
  }
  preview();
  const table=node("table",undefined,"dictionary"),head=table.createTHead().insertRow(),body=table.createTBody();
  for (const title of ["Знак","Значение","Параметр"]) head.append(node("th",title));
  function add(code,meaning,field) {const r=body.insertRow();[code||"Без буквы",meaning,field].forEach(v=>r.insertCell().textContent=v);}
  add(e.prefix,e.name,"Вид оборудования");
  for (const f of e.fields) {
    if (!inScope(f,e,state)) continue;
    if (f.type==="separator") add(separators.get(f.sign),f.name,"Обязательный знак");
    if (f.type==="number") add(f.initial,f.name+(f.unit ? ", "+f.unit : ""),"Число (пример)");
    if (f.type==="choice") f.options.forEach(o=>add(o.code,o.name,f.name));
    if (f.type==="flag") {add(f.code,f.on||f.name,f.name);if(f.off)add("",f.off,f.name);}
  }
  el("dictionary").replaceChildren(table);
}
function editEquipment() {
  const area=el("equipment-editor"), e=data.equipment[group];
  area.replaceChildren(node("h3","Редактор оборудования"));area.hidden=!editing;
  if (!editing) return;
  const meta=row(area);
  entry(meta,"Название вкладки",e,"name");entry(meta,"Код оборудования (одна или несколько букв)",e,"prefix");entry(meta,"Имя изделия в примере",e,"noun");
  entry(row(area),"Пояснение к правилам",e,"note",true);
  e.fields.forEach((f,i)=>{
    const box=node("div",undefined,"blockedit");area.append(box);
    toolbar(box,e.fields,i,(i+1)+". "+({flag:"Опция",choice:"Выбор",number:"Число",separator:"Обязательный знак"}[f.type]));
    const line=row(box);entry(line,"Название параметра",f,"name");
    if (f.type==="separator") {
      const select=node("select");
      for (const [sign,title] of separators) select.add(new Option(title,sign));
      select.value=f.sign;
      labeled(line,"Знак в обозначении",select);
      select.onchange=()=>{f.sign=select.value;save();renderModel();};
    }
    if (f.type==="number") {entry(line,"Единица измерения",f,"unit");entry(line,"Число в примере",f,"initial");}
    if (f.type==="flag") {
      entry(line,"Буквы в обозначении",f,"code");
      const labels=row(box);
      entry(labels,"Расшифровка при выборе",f,"on");entry(labels,"Расшифровка без выбора",f,"off");
      const cb=node("input");cb.type="checkbox";cb.checked=f.checked;
      labeled(row(box),"Выбрано в примере",cb);
      cb.onchange=()=>{f.checked=cb.checked;samples.clear();save();renderModel();};
      if (e.fields.some(item=>item.key==="orientation")) {
        const scope=node("input");scope.type="checkbox";scope.checked=!!f.whenHorizontal;
        labeled(row(box),"Только при ориентации Г",scope);
        scope.onchange=()=>{f.whenHorizontal=scope.checked;samples.clear();save();renderModel();};
      }
    }
    if (f.type==="choice") {
      box.append(node("p","Первый вариант выбран в примере. Для стандартного исполнения можно оставить код пустым."));
      f.options.forEach((o,j)=>{
        const entryBox=node("div",undefined,"blockedit");box.append(entryBox);
        toolbar(entryBox,f.options,j,"Вариант "+(j+1));
        const opts=row(entryBox);entry(opts,"Код варианта",o,"code");entry(opts,"Значение",o,"name");
      });
      box.append(button("+ Вариант",()=>{f.options.push({code:"",name:"Новый вариант"});save();render();}));
    }
  });
  const add=row(area);
  for (const [type,title] of [["number","Число"],["choice","Выбор из списка"],["flag","Опция"],["separator","Обязательный знак"]]) add.append(button("+ "+title,()=>{e.fields.push(blankField(type));save();render();}));
  if (data.equipment.length > 1) {
    removeSection(area,data.equipment,group,"Удалить вид оборудования",i=>{group=i;});
  }
}
function numberInfo(number) {
  if (!/^\d{4}\.\d{4}$/.test(number)) return {error:"Введите четыре пары цифр в формате 0102.0300."};
  const pairs=number.replace(".","").match(/../g);
  const count=pairs.filter(p=>p!=="00").length;
  if (pairs.slice(0,count).includes("00")) return {error:"После свободной пары 00 все последующие пары должны быть 00."};
  if (!count) return {level:1,parent:""};
  pairs[count-1]="00";
  return {level:count+1,parent:pairs.slice(0,2).join("")+"."+pairs.slice(2).join("")};
}
function drawOptions(state,preview) {
  const box=el("drawing");box.replaceChildren();
  const line=row(box);
  const number=field("Номер чертежа",state.number??"0000.0000",v=>{state.number=v;preview();});
  number.id="drawing-number";
  labeled(line,"Номер чертежа",number);
  choice(line,"Тип",[["СБ","СБ · Сборка"],["ДТ","ДТ · Деталь"]],state.kind||"СБ",v=>{state.kind=v;preview();});
  const variant=field("Исполнение",state.variant||"",v=>{state.variant=v;preview();});
  variant.placeholder="Базовое или -01";
  labeled(row(box),"Исполнение",variant);
  const title=field("Наименование",state.title||"",v=>{state.title=v;preview();});
  title.id="drawing-title";
  labeled(row(box),"Наименование",title);
}
function nameError(name) {
  if (!name || name!==name.trim() || /[_\\/:*?"<>|\r\n]/.test(name) || name.endsWith(".")) return "Проверьте наименование и служебные символы файла.";
  return "";
}
function drawName(code,auto,problem,state,e) {
  const number=state.number??"0000.0000", kind=state.kind||"СБ";
  const title=state.title||auto;
  el("drawing-title").placeholder=auto;
  const variant=(state.variant||"").replace(/^-/,"");
  const info=numberInfo(number);
  if (!e.fields.length || !e.prefix.trim()) problem="Сначала задайте параметры модели.";
  if (state.variant && !/^(?:0[1-9]|[1-9]\d)$/.test(variant)) problem="Исполнение должно быть от -01 до -99.";
  const error=problem || info.error || nameError(title);
  const prefix=drawingDesignation(code,number,kind,variant);
  const full=prefix+"_"+title;
  el("jump-result").textContent=error?"Проверить ввод ↓":"К результату · "+code+" ↓";
  el("jump-result").toggleAttribute("data-error",!!error);
  el("check-current").disabled=!!error;
  el("check-current").title=error?"Исправьте параметры в конструкторе":"";
  el("copy-status").toggleAttribute("data-error",!!error);
  el("copy-feedback").textContent="";
  el("full").textContent=error?"—":full;
  el("copy-status").textContent=error || "Уровень "+info.level+" из 5"+(info.parent?" · Входит в "+code+" "+info.parent+" СБ":"");
  const tools=el("copy-tools");tools.replaceChildren();
  for(const [text,value] of [["Копировать обозначение",prefix],["Копировать наименование",title],["Копировать полное имя",full]]) {
    const b=button(text,async()=>{
      try {await navigator.clipboard.writeText(value);el("copy-feedback").textContent="Скопировано";}
      catch {prompt("Скопируйте текст вручную",value);}
    });
    b.disabled=!!error;tools.append(b);
  }
}
function matchesCode(e,code) {
  if (!code.startsWith(e.prefix) || !e.fields.length) return false;
  const suffix=code.slice(e.prefix.length);
  // Keep every matching offset so that П and Пр, and consecutive numbers, are unambiguous.
  let states=[{offset:0,horizontal:false}];
  for(const f of e.fields) {
    const next=new Map();
    for(const {offset,horizontal} of states) {
      const rest=suffix.slice(offset);
      function take(text,h=horizontal) {
        if (!rest.startsWith(text)) return;
        const end=offset+text.length;
        next.set(end+"-"+h,{offset:end,horizontal:h});
      }
      if (f.whenHorizontal && !horizontal) take("");
      else if (f.type==="number") {
        const digits=rest.match(/^[1-9]\d*/)?.[0] || "";
        for(let n=1;n<=digits.length;n++) take(digits.slice(0,n));
      } else if (f.type==="choice") {
        for(const o of f.options) take(o.code,f.key==="orientation"?o.code==="Г":horizontal);
      } else if(f.type==="flag") {take("");take(f.code);}
      else take(f.sign);
    }
    states=Array.from(next.values());
  }
  return states.some(s=>s.offset===suffix.length);
}
function checkFile(value) {
  const text=value.replace(/\.(SLDASM|SLDPRT|SLDDRW)$/i,"");
  if (text.length>255) return "Слишком длинное имя файла.";
  if(text!==text.trim() || /  |\s_|_\s|\t/.test(text)) return "Оставьте по одному пробелу между частями и уберите пробелы вокруг подчёркивания.";
  const [designation,name,...extra]=text.split("_");
  if(extra.length || (name!==undefined && nameError(name))) return "После единственного подчёркивания укажите наименование без служебных символов.";
  const match=designation.match(/^(.+) (\d{4}\.\d{4})(-\d{2})? (СБ|ДТ)$/);
  if (!match && / \d+\.\d+(?:-\d{2})? (СБ|ДТ)$/.test(designation)) return "Укажите четыре цифры до точки и четыре после неё. Пример — 0102.0300.";
  if (!match) return "Проверьте формат «Код 0102.0300-01 ДТ». Исполнение необязательно. Укажите СБ или ДТ после пробела.";
  const [,code,number,variant,kind]=match;
  if(variant==="-00") return "Для базового исполнения уберите -00. Допустимы исполнения -01…-99.";
  if((/\.sldasm$/i.test(value)&&kind!=="СБ")||(/\.sldprt$/i.test(value)&&kind!=="ДТ")) return "Суффикс не соответствует расширению файла.";
  const model=code.replace(/\([^()_\\/:*?"<>|]+\)$/,"");
  if(/[()]/.test(model)||/\(\s|\s\)| \(/.test(code)) return "Укажите заказчика в конце кода без пробелов у скобок.";
  const e=data.equipment.find(item=>matchesCode(item,model));
  const own=data.equipment.find(item=>model.startsWith(item.prefix)&&/^[1-9]\d*$/.test(model.slice(item.prefix.length)));
  if (!e && !own) {
    const candidate=data.equipment.filter(item=>model.startsWith(item.prefix)).sort((a,b)=>b.prefix.length-a.prefix.length)[0];
    if(!candidate) return "Проверьте код вида оборудования.";
    const rules=candidate.fields.map(f=>f.type==="flag"?"["+f.code+"]":f.type==="number"?f.name:f.type==="choice"?f.options.map(o=>o.code||"без буквы").join("/"):(f.sign===" "?"пробел":f.sign));
    return "Проверьте порядок букв, чисел и разделителей. "+[candidate.prefix,...rules].join(" → ");
  }
  if(e?.prefix==="ЦГ") {
    const [D,d]=model.match(/\d+/g)?.map(Number)||[];
    if(D<=d) return "Диаметр поршня должен быть больше диаметра штока.";
  }
  const info=numberInfo(number);
  if (info.error) return info.error;
  return "Формат корректен. "+(e||own).name+(own&&!e?" · самостоятельная позиция":"")+" · уровень "+info.level+" из 5. Входит в "+(info.parent?code+" "+info.parent+" СБ":"—")+".";
}
el("filename").oninput=()=>{
  el("verdict").replaceChildren();
  el("verdict").className="";
};
el("check-name").onclick=()=>{
  const verdict=el("verdict");
  verdict.textContent=checkFile(el("filename").value);
  verdict.className=verdict.textContent.startsWith("Формат корректен")?"tip":"warning";
};
el("check-current").onclick=()=>{
  el("filename").value=el("full").textContent;
  el("check-name").click();
};
el("filename").onkeydown=e=>{if(e.key==="Enter") el("check-name").click();};
