"use strict";

{
const length = {"мм":1,"см":10,"м":1000}, pressure={"МПа":1,"бар":0.1,"кгс/см²":0.0980665};
const force={"кН":1,"Н":0.001,"тс":9.80665,"кгс":0.00980665}, area={"мм²":1,"см²":100};
const flow={"л/мин":1,"л/с":60,"м³/ч":1000/60}, speed={"мм/с":1,"м/с":1000,"м/мин":1000/60};
const volume={"л":1,"см³":0.001,"мл":0.001}, time={"с":1,"мин":60};
const fields={
 D:["D","Диаметр поршня",length], d:["d","Диаметр штока",length], L:["L","Ход штока",length],
 p:["p","Рабочее давление",pressure], Q:["Q","Подача насоса",flow],
 n:["n","Частота вращения","об/мин"], q:["q","Рабочий объём насоса","см³/об"],
 e:["ηᵥ","Объёмный КПД насоса","%"], h:["ηₙ","Общий КПД насоса","%"],
 m:["ηц","КПД цилиндра","%"], b:["p₀","Противодавление",pressure],
 N:["N","Мощность привода","кВт"],
 R:["Sшт","Площадь штока",area], k:["φ","Отношение площадей",""],
 r:["F₁/F₂","Отношение усилий",""], z:["v₂/v₁","Отношение скоростей",""],
 T:["T","Время цикла",time], c:["f","Циклов в минуту","1/мин"],
 X:["ΔV","Разница объёмов",volume], H:["P","Гидравлическая мощность","кВт"]
};
const pairs=[
 ["F","G","F","Усилие",force],
 ["v","u","v","Скорость штока",speed],
 ["t","s","t","Время полного хода",time],
 ["V","U","V","Объём масла",volume],
 ["A","B","S","Рабочая площадь",area],
 ["a","o","Qсл","Расход на сливе",flow],
 ["W","J","W","Работа за ход","кДж"]
];
for(const [x,y,symbol,name,unit] of pairs){
  fields[x]=[symbol+"₁",name+" при выдвижении",unit];
  fields[y]=[symbol+"₂",name+" при втягивании",unit];
}
const defaults={b:0,m:100,e:100,h:100};
const rules=[];
function rule(key,formula,compute,mode){
  const args=[...new Set(formula.match(/[a-zA-Z]+/g))];
  rules.push({key,formula,args,compute,mode});
}
// x = y × z / scale
function product(x,y,z,scale=1){
  const factor=scale===1?"":" × "+scale;
  rule(x,y+" × "+z+(scale===1?"":" / "+scale),(a,b)=>a*b/scale);
  rule(y,x+factor+" / "+z,(a,b)=>a*scale/b);
  rule(z,x+factor+" / "+y,(a,b)=>a*scale/b);
}
for(const [diameter,surface] of [["D","A"],["d","R"]]){
  rule(surface,"π × "+diameter+"² / 4",d=>Math.PI*d*d/4);
  rule(diameter,"√(4 × "+surface+" / π)",s=>Math.sqrt(4*s/Math.PI));
}
function sum(total,x,y){
  rule(total,x+" + "+y,(a,b)=>a+b);
  rule(x,total+" − "+y,(a,b)=>a-b);
  rule(y,total+" − "+x,(a,b)=>a-b);
}
sum("A","B","R");
rule("Q","q × n × e / 100000",(q,n,e)=>q*n*e/100000);
rule("q","Q × 100000 / (n × e)",(Q,n,e)=>Q*100000/(n*e));
rule("n","Q × 100000 / (q × e)",(Q,q,e)=>Q*100000/(q*e));
rule("e","Q × 100000 / (q × n)",(Q,q,n)=>Q*100000/(q*n));
product("H","p","Q",60);
product("H","N","h",100);
for(const [S,other,F,v,t,V,drain,W] of [
  ["A","B","F","v","t","V","a","W"],["B","A","G","u","s","U","o","J"]
]){
  // Без противодавления для расчёта усилия достаточно площади одной полости.
  rule(F,`p × ${S} × m / 100000`,(p,A,m)=>p*A*m/100000,"free");
  rule("p",`${F} × 100000 / (${S} × m)`,(f,A,m)=>f*100000/(A*m),"free");
  rule(S,`${F} × 100000 / (p × m)`,(f,p,m)=>f*100000/(p*m),"free");
  rule(F,`(p × ${S} − b × ${other}) × m / 100000`,(p,A,b,B,m)=>(p*A-b*B)*m/100000,"back");
  rule("p",`(${F} × 100000 / m + b × ${other}) / ${S}`,(f,m,b,B,A)=>(f*100000/m+b*B)/A,"back");
  rule(S,`(${F} × 100000 / m + b × ${other}) / p`,(f,m,b,B,p)=>(f*100000/m+b*B)/p,"back");
  rule(other,`(p × ${S} − ${F} × 100000 / m) / b`,(p,A,f,m,b)=>(p*A-f*100000/m)/b,"back");
  product(V,S,"L",1000000);
  rule(v,`Q × 1000000 / (60 × ${S})`,(Q,A)=>Q*1e6/(60*A));
  rule(S,`Q × 1000000 / (60 × ${v})`,(Q,v)=>Q*1e6/(60*v));
  rule("Q",`${v} × ${S} × 60 / 1000000`,(v,A)=>v*A*60/1e6);
  product("L",v,t);
  product(V,"Q",t,60);
  product(W,F,"L",1000);
  rule("H",`${F} × ${v} / (10 × m)`,(f,v,m)=>f*v/(10*m),"free");
  rule(F,`H × 10 × m / ${v}`,(H,m,v)=>H*10*m/v,"free");
  rule(v,`H × 10 × m / ${F}`,(H,m,f)=>H*10*m/f,"free");
  rule(drain,`${v} × ${other} × 60 / 1000000`,(v,A)=>v*A*60/1e6);
  rule(v,`${drain} × 1000000 / (60 × ${other})`,(q,A)=>q*1e6/(60*A));
  rule(other,`${drain} × 1000000 / (60 × ${v})`,(q,v)=>q*1e6/(60*v));
}
sum("T","t","s");
rule("c","60 / T",t=>60/t);
rule("T","60 / c",c=>60/c);
sum("V","U","X");
product("X","R","L",1000000);
product("A","B","k");
product("V","U","k");
product("t","s","k");
product("F","G","r");
product("u","v","z");
rule("z","k",k=>k);
rule("k","z",z=>z);
rule("r","k",k=>k,"free");
rule("k","r",r=>r,"free");
rule("A","(F × 100000 / m − b × R) / (p − b)",(f,m,b,r,p)=>(f*100000/m-b*r)/(p-b),"back");
rule("B","(G × 100000 / m + b × R) / (p − b)",(g,m,b,r,p)=>(g*100000/m+b*r)/(p-b),"back");
rule("Q","60 × (V + U) / T",(v,u,t)=>60*(v+u)/t);
rule("s","T / (1 + k)",(t,k)=>t/(1+k));
rule("R","B × (k − 1)",(b,k)=>b*(k-1));
rule("B","R / (k − 1)",(r,k)=>r/(k-1));
rule("Q","a × k",(a,k)=>a*k);
rule("a","Q / k",(Q,k)=>Q/k);
rule("o","Q × k",(Q,k)=>Q*k);
rule("k","o / Q",(o,q)=>o/q);
rule("k","Q / a",(q,a)=>q/a);
function calculate(given){
  const values={b:0,m:100,...given}, derived={};
  function problem(message,keys,conflict=false){
    const inputs=new Set();
    function trace(k){
      if(derived[k]) derived[k].args.forEach(trace);
      else if(k in given) inputs.add(k);
    }
    keys.forEach(trace);
    return {values:{...given},derived:{},message,keys:[...inputs],conflict};
  }
  for(const [key,value] of Object.entries(given)){
    if(!Number.isFinite(value)||value<0||(!value&&key!=="b"))
      return problem(fields[key][1]+" — введите "+(key==="b"?"неотрицательное":"положительное")+" число.",[key]);
    if(fields[key][2]==="%"&&value>100)return problem("КПД не может превышать 100 %.",[key]);
  }
  const mode=values.b>0?"back":"free";
  const active=rules.filter(r=>!r.mode||r.mode===mode);
  const known=r=>r.args.every(k=>k in values);
  const calc=r=>r.compute(...r.args.map(k=>values[k]));
  let changed;
  do{
    changed=false;
    if(values.p<=values.b)return problem("Рабочее давление должно превышать противодавление для обоих направлений.",["p","b"]);
    if(values.D<=values.d)return problem("Диаметр штока должен быть меньше диаметра поршня.",["D","d"]);
    if(values.A<=values.B)return problem("Площадь штоковой полости должна быть меньше площади поршня.",["A","B"]);
    for(const key of ["k","z","r"])if(values[key]<=1)return problem("Для одностороннего штока отношение должно быть больше единицы.",[key]);
    for(const rule of active){
      const {key,args}=rule;
      if(key in values||!known(rule))continue;
      const n=calc(rule);
      if(!Number.isFinite(n)||n<=0){
        if(key==="B"&&values.A<=values.R)return problem("Диаметр штока должен быть меньше диаметра поршня.",["A","R"]);
        if(mode==="back"&&["F","G"].includes(key))return problem("Давления недостаточно для движения штока. Проверьте противодавление.",args);
        return problem("Невозможно получить положительное значение поля «"+fields[key][1]+"». Проверьте исходные данные.",args);
      }
      values[key]=n;
      derived[key]=rule;
      changed=true;
    }
    // Сначала используем измеренные подачу и мощность, затем допущения по КПД.
    if(!changed&&!("e" in values)){values.e=100;changed=true}
    else if(!changed&&!("h" in values)){values.h=values.e;changed=true}
  }while(changed);
  if(values.e>100+1e-8||values.h>values.e+1e-8)
    return problem("Общий КПД насоса не может превышать объёмный, а объёмный — 100 %.",["h","e"]);
  for(const rule of active){
    if(!(rule.key in values)||!known(rule))continue;
    const a=values[rule.key], b=calc(rule);
    if(!Number.isFinite(b)||Math.abs(a-b)>1e-7*Math.max(Math.abs(a),Math.abs(b)))
      return problem("Значения не согласуются. Освободите одно из полей для пересчёта.",[rule.key,...rule.args],true);
  }
  return {values,derived,keys:[]};
}

function solve(given){
  const result=calculate(given);
  if(!result.message||given.D<=given.d||Object.values(given).some(n=>!Number.isFinite(n)||n<0))return result;
  // При избытке данных ищем поле, которое можно освободить для пересчёта.
  for(const key of Object.keys(given).reverse()){
    if(key in defaults||given[key]===0)continue;
    const rest={...given};
    delete rest[key];
    const trial=calculate(rest);
    if(!trial.derived[key]||Math.abs(trial.values[key]-given[key])<=1e-7*trial.values[key])continue;
    const keys=new Set([key]);
    function trace(k){
      if(trial.derived[k])trial.derived[k].args.forEach(trace);
      else if(k in given)keys.add(k);
    }
    trace(key);
    return {...result,conflict:true,keys:[...keys],expected:trial.values[key],key};
  }
  return result;
}
function mount(root){
const $=id=>root.getElementById(id);
const given={}, units={}, cells={};
const fmt=(n,digits=2)=>n==null||!Number.isFinite(n)?"—":n.toLocaleString("ru-RU",{
  ...(Math.abs(n)<0.1?{maximumSignificantDigits:4}:{maximumFractionDigits:digits}),useGrouping:false
});
const unitList=k=>typeof fields[k][2]==="string"?{[fields[k][2]]:1}:fields[k][2];
const display=(k,n,digits)=>fmt(n/unitList(k)[units[k]],digits);
function element(tag,parent,cls,text){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text!=null)el.textContent=text;
  parent.append(el);
  return el;
}
function label(parent,key,name,symbol){
  const l=element("label",parent);
  l.htmlFor="in-"+key;
  element("span",l,"symbol",symbol);
  l.append(name);
}
function removeInput(k){
  delete given[k];
  render();
  const input=cells[k].input;
  if(input.closest('details'))$('extras').open=true;
  input.focus();
  input.select();
}
function cell(parent,k){
  const box=element("div",parent,"cell");
  const input=element("input",box);
  input.id="in-"+k;
  input.inputMode="decimal";
  input.autocomplete="off";
  const name=fields[k][1];
  const action=element("button",box);
  action.tabIndex=-1;
  const options=Object.keys(unitList(k));
  units[k]=options[0];
  let select;
  if(options.length>1){
    select=element("select",box);
    select.setAttribute("aria-label","Единица измерения. "+name);
    for(const unit of options)select.add(new Option(unit,unit));
    select.onchange=()=>{
      units[k]=select.value;
      render();
    };
  }else if(options[0])element("span",box,"unit",options[0]);
  cells[k]={box,input,action,select};
  input.onfocus=()=>input.select();
  input.oninput=()=>{
    const str=input.value.trim().replace(",",".");
    delete given[k];
    if(str)given[k]=/^(?:\d+\.?\d*|\.\d+)$/.test(str)?Number(str)*unitList(k)[units[k]]:NaN;
    render(k);
  };
  input.onblur=()=>{if(!(k in given))input.value=state.derived[k]?display(k,state.values[k],["k","z","r"].includes(k)?4:2):""};
  input.onkeydown=e=>{
    if(e.key==="Enter")input.blur();
    if(e.key==="Escape")removeInput(k);
  };
  action.onclick=()=>k in given?removeInput(k):explain(k);
  const target=parent.classList.contains("compare")?box:parent;
  target.onmouseenter=target.onfocusin=()=>highlight(k);
  target.onmouseleave=target.onfocusout=()=>highlight("");
}
function highlight(k){
  root.querySelectorAll("[data-link]").forEach(el=>el.classList.toggle("lit",el.dataset.link.split(" ").includes(k)));
}
for(const [id,keys] of Object.entries({geo:"DdL",hydro:"pQ",pump:"nqehmbN",areas:"Rkrz",cycle:"TcXH"})){
  for(const key of keys){
    const row=element("div",$(id),"entry");
    label(row,key,fields[key][1],fields[key][0]);
    cell(row,key);
  }
}
for(const [x,y,symbol,name] of pairs){
  const row=element("div",$("rows"),"compare");
  label(row,x,name,symbol);
  cell(row,x);
  cell(row,y);
}
let state;
function render(editing){
  state=solve(given);
  const {values,derived,keys,message,conflict}=state;
  $("warning").hidden=!message;
  $("warning").className=conflict?"":"bad";
  $("warning").textContent=message||"";
  if(state.key){
    const k=state.key;
    $("warning").textContent=fields[k][1]+" по остальным данным ≈ "+display(k,state.expected,5)+" "+units[k]+". Выберите поле для пересчёта. ";
  }
  if(conflict)for(const k of keys){
    const btn=element("button",$("warning"),"",fields[k][0]+" ×");
    btn.title="Освободить поле «"+fields[k][1]+"»";
    btn.setAttribute("aria-label",btn.title);
    btn.onclick=()=>removeInput(k);
  }
  for(const [k,{input,box,action,select}] of Object.entries(cells)){
    const manual=k in given, auto=!!derived[k], error=keys.includes(k);
    if(k!==editing){
      if(manual&&Number.isFinite(values[k]))input.value=display(k,values[k],9);
      if(!manual)input.value=auto?display(k,values[k],["k","z","r"].includes(k)?4:2):"";
    }
    input.placeholder=k in defaults?display(k,values[k]??defaults[k]):"—";
    box.className="cell"+(error?conflict?" conflict":" bad":auto?" auto":"");
    input.setAttribute("aria-invalid",String(error));
    input.setAttribute("aria-label",[fields[k][1],units[k],auto?"Рассчитано":manual?"Введено":""].filter(Boolean).join(", "));
    input.title=auto?display(k,values[k],8)+" "+units[k]:"";
    action.hidden=!manual&&!auto;
    action.className=manual?"erase":"";
    action.textContent=manual?"×":"ƒx";
    action.title=(manual?"Очистить":"Показать расчёт")+" · "+fields[k][1];
    action.setAttribute("aria-label",action.title);
    action.tabIndex=action.hidden?-1:0;
    if(select)select.value=units[k];
  }
  for(const k of ["D","d","L","F","G","p"]){
    const node=$("label-"+k);
    const n=values[k];
    node.textContent=(k==="F"||k==="G"?"":k+" = ")+(Number.isFinite(n)?display(k,n)+" "+units[k]:"—");
    node.removeAttribute("textLength");
    const width=k==="F"||k==="G"?246:k==="L"?157:220;
    if(node.getComputedTextLength()>width){
      node.setAttribute("textLength",width);
      node.setAttribute("lengthAdjust","spacingAndGlyphs");
    }
  }
  $("custom").textContent=[..."nqehmbN"].some(k=>k in given)?"Задано":"";
  $("copy").disabled=!!message||!["D","d","L"].every(k=>k in values);
  $("status").textContent="";
}
function reset(example){
  for(const key in given)delete given[key];
  for(const k in fields)units[k]=Object.keys(unitList(k))[0];
  if(example)Object.assign(given,{D:80,d:50,L:1050,p:16,Q:40});
  render();
}
$("example").onclick=()=>reset(true);
$("clear").onclick=()=>{reset(false);cells.D.input.focus()};
const dialog=root.querySelector("dialog");
function modal(title){
  $("modal-title").textContent=title;
  $("content").replaceChildren();
  dialog.showModal();
}
function paragraph(text,style){element("p",$("content"),style,text)}
$("close").onclick=()=>dialog.close();
$("help").onclick=()=>{
  modal("Как пользоваться");
  paragraph("Задайте известные параметры. Голубые поля тоже можно редактировать. Точка и запятая работают одинаково. Единицы меняются рядом с числом.");
  paragraph("Чтобы найти диаметр поршня, очистите пример. Задайте давление 16 МПа, в строке «Усилие» выберите тс для выдвижения и введите 20. Получится 124,93 мм.");
  paragraph("Крестик или Esc снимает введённое значение. Если данных достаточно, поле снова заполнится автоматически. При конфликте выберите, какой параметр пересчитать.");
  paragraph("Кнопка ƒx показывает формулу в базовых единицах. Первая колонка относится к выдвижению, вторая — к втягиванию.");
  paragraph("Подача насоса целиком поступает в рабочую полость. Утечки в цилиндре и потери давления в магистралях не учитываются.");
};
function explain(k){
  const rule=state.derived[k];
  if(!rule)return;
  modal(fields[k][1]);
  const symbol=key=>fields[key][0], unit=key=>Object.keys(unitList(key))[0];
  const sub=fn=>rule.formula.replace(/[a-zA-Z]+/g,fn);
  paragraph(symbol(k)+" = "+sub(symbol),"math");
  paragraph(sub(key=>fmt(state.values[key],6))+" ≈ "+fmt(state.values[k],6)+" "+unit(k));
  if(units[k]!==unit(k))paragraph("В выбранных единицах ≈ "+display(k,state.values[k],6)+" "+units[k]);
  for(const key of rule.args)paragraph(symbol(key)+" · "+fields[key][1]+" — "+fmt(state.values[key],6)+" "+unit(key));
}
const zoom=$("zoom"),expand=$("expand");
expand.onclick=()=>{
  if(zoom.open){zoom.close();return}
  zoom.append($("drawing"));
  expand.title="Свернуть схему";
  expand.setAttribute("aria-label",expand.title);
  zoom.showModal();
  const board=zoom.querySelector(".board");
  board.scrollLeft=(board.scrollWidth-board.clientWidth)/2;
};
zoom.onclose=()=>{
  root.querySelector(".workspace").append($("drawing"));
  expand.title="Увеличить схему";
  expand.setAttribute("aria-label",expand.title);
  expand.focus({preventScroll:true});
};
$("copy").onclick=async()=>{
  const {D,d,L,p}=state.values;
  const text="Поршень Ø"+fmt(D,6)+" мм, шток Ø"+fmt(d,6)+" мм, ход "+fmt(L,6)+" мм"+(p?", давление "+fmt(p,6)+" МПа":"");
  try{await navigator.clipboard.writeText(text);$("status").textContent="Скопировано. "+text}
  catch{modal("Размеры для копирования");paragraph(text,"math")}
};
reset(true);
}

calculatorTypes.set("hydrocylinder",{
  fields:Object.values(fields).map(([symbol,name])=>[name,symbol]),
  solve,mount
});
}
