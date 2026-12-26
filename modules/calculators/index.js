"use strict";

const D=["Диаметр поршня D, мм",80], d=["Диаметр штока d, мм",50], L=["Ход L, мм",1050], rho=["Плотность ρ, кг/м³",7850];
const fmt=n=>n.toLocaleString("ru-RU",{maximumSignificantDigits:7});
const calculatorTypes=new Map();
let operations=[];
function prepareCalculators(){
  operations=catalog.filter(t=>t.enabled && t.kind==="calculator").map(t=>{
    if(!calculatorTypes.has(t.id)) throw Error("Нет калькулятора "+t.id);
    return {...t,...calculatorTypes.get(t.id)};
  });
}
async function calculators() {
  const calc=operations[calcIndex], menu=node("nav",undefined,"chips");
  menu.setAttribute("aria-label","Выбор расчёта");
  operations.forEach((c,i)=>menu.append(button(c.name,()=>{
    go("calc",i);
    el("calculators").querySelector("[aria-pressed=true]").focus({preventScroll:true});
  },i===calcIndex)));
  compactPicker(menu,"Вид расчёта");
  if(calc.host){
    el("calculators").replaceChildren(menu,calc.host);
    return;
  }
  if(calc.mount){
    const host=node("article","Загружаем расчёт…");
    el("calculators").replaceChildren(menu,host);
    try{
      const [css,template]=await Promise.all(GuideStore.viewPaths(calc.viewDir).map(resourceText));
      if(!host.isConnected)return;
      host.replaceChildren();
      const root=host.attachShadow({mode:"open"});
      root.innerHTML=template;
      root.prepend(node("style",css));
      calc.mount(root);
      calc.host=host;
    }catch(error){
      host.replaceWith(node("p","Не удалось загрузить расчёт. "+error.message,"warning"),button("Повторить",calculators));
    }
    return;
  }
  const main=node("article"), box=node("div",undefined,"controls"), answer=node("div",undefined,"calc-answer");
  answer.setAttribute("aria-live","polite");
  main.className=calc.compute?"mass-layout":"conversion";
  main.setAttribute("aria-label",calc.name);
  main.append(box);
  calc.host=main;
  if(calc.compute) {
    box.append(node("h2","Параметры"));
    main.append(stockDrawing(calc.id==="tube-weight"));
  }
  el("calculators").replaceChildren(menu,main);
  const inputs=calc.fields.map(([label,initial])=>{
    const input=field(label,initial,compute);input.inputMode="decimal";labeled(row(box),label,input);return input;
  });
  let groupSelect,from,to;
  if (!calc.compute) {
    const pairs=keys=>keys.map(k=>[k,k]);
    groupSelect=choice(row(box),"Величина",pairs(Object.keys(measures)),"Давление",refresh);
    box.prepend(groupSelect.parentElement.parentElement);
    const units=row(box);
    const swap=button("⇄",()=>{
      [from.value,to.value]=[to.value,from.value];
      compute();
    });
    swap.setAttribute("aria-label","Поменять единицы местами");
    swap.title="Поменять единицы местами";
    units.classList.add("unit-pair");
    function refresh() {
      units.replaceChildren();
      const keys=Object.keys(measures[groupSelect.value]);
      from=choice(units,"Из",pairs(keys),keys[0],compute);
      units.append(swap);
      to=choice(units,"В",pairs(keys),keys[1],compute);
      compute();
    }
    refresh();
  }
  box.append(answer);
  if(calc.formula) box.append(node("code",calc.formula,"formula"));
  if(calc.id==="tube-weight") box.append(node("p","Теоретическая масса прямоугольной трубы без учёта радиусов углов и сварного шва."));
  function compute() {
    const values=inputs.map(i=>Number(i.value.trim().replace(",",".")));
    const [a,b,c]=values;
    answer.replaceChildren();
    answer.classList.remove("warning");
    const invalid=values.map((n,i)=>!inputs[i].value.trim()||!Number.isFinite(n)||(calc.compute&&n<=0));
    const thick=calc.id==="tube-weight" && !invalid.some(Boolean) && 2*c>=Math.min(a,b);
    inputs.forEach((input,i)=>input.setAttribute("aria-invalid",String(invalid[i] || (thick&&i===2))));
    if(invalid.some(Boolean)||thick){
      answer.classList.add("warning");
      answer.textContent=thick?"Двойная толщина стенки должна быть меньше обеих сторон.":calc.compute?"Введите положительные числа в отмеченные поля.":"Введите число.";
      return;
    }
    function result(label,value,unit) {
      answer.append(node("span",label),node("strong",Number.isFinite(value)?fmt(value)+" "+unit:"Значение вне диапазона"));
    }
    if(calc.compute) result("Расчётная масса",calc.compute(values),calc.unit);
    else {
      const u=measures[groupSelect.value];
      result(fmt(a)+" "+from.value+" × "+fmt(u[from.value]/u[to.value]),a*u[from.value]/u[to.value],to.value);
    }
  }
  compute();
}
function stockDrawing(tube){
  const figure=node("figure",undefined,"stock");
  const metal=tube?`
    <path class="top-face" d="M92 101 293 26H424L223 101Z"/>
    <path class="edge-face" d="M223 101 424 26V127L223 202Z"/>
    <path fill="#344e53" d="M102 111H213V192H102Z"/>
    <path fill="#64858b" d="M102 192 213 151V192Z"/>
    <path fill="#cedcd9" fill-rule="evenodd" d="M92 101H223V202H92ZM102 111H213V192H102Z"/>
    <path class="dims" d="M92 210V244M223 210V244M92 236H223M87 241l10-10m121 10 10-10
      M84 101H46M84 202H46M54 101V202M49 106l10-10M49 207l10-10
      M241 205l12 23m179-95 12 23M249 220l191-71m-196 66 10 10m181-81 10 10
      M145 106l-43-48H60"/>
    <text x="158" y="229">B</text><text x="34" y="158">H</text>
    <text x="350" y="207">L</text><text x="76" y="49">t</text>`:`
    <path class="top-face" d="M63 150 178 55H436L321 150Z"/>
    <path class="edge-face" d="M321 150 436 55V68L321 163Z"/>
    <path fill="#91acae" d="M63 150H321V163H63Z"/>
    <path class="dims" d="M63 174V220M321 174V220M63 212H321M58 217l10-10m248 10 10-10
      M333 169l21 24m90-120 21 24M348 186l111-96m-116 91 10 10m101-106 10 10
      M124 157 91 91H50"/>
    <text x="192" y="204">L</text><text x="422" y="156">B</text><text x="66" y="82">t</text>`;
  figure.innerHTML=`<svg viewBox="0 0 500 268" aria-hidden="true">
    <defs><linearGradient id="steel" x2="0.35" y2="1"><stop stop-color="#92abad"/><stop offset=".45" stop-color="#e6efee"/><stop offset="1" stop-color="#a1bbbf"/></linearGradient></defs>
    ${metal}</svg>`;
  figure.append(node("figcaption",tube?"Профиль трубы · Схема без масштаба":"Лист · Схема без масштаба"));
  return figure;
}
