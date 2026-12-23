"use strict";

const D=["Диаметр поршня D, мм",80], d=["Диаметр штока d, мм",50], L=["Ход L, мм",1050], rho=["Плотность ρ, кг/м³",7850];
const area=(D,d)=>Math.PI*(D*D-d*d)/4;
const fmt=n=>n.toLocaleString("ru-RU",{maximumSignificantDigits:7});
const calculatorTypes=new Map();
let operations=[];
function prepareCalculators(){
  operations=catalog.filter(t=>t.enabled && t.kind==="calculator").map(t=>{
    if(!calculatorTypes.has(t.id)) throw Error("Нет калькулятора "+t.id);
    return {...t,...calculatorTypes.get(t.id)};
  });
}
function calculators() {
  const calc=operations[calcIndex], menu=node("nav",undefined,"chapters");
  operations.forEach((c,i)=>menu.append(button(c.name,()=>go("calc",i),i===calcIndex)));
  const main=node("article"), box=node("div",undefined,"controls"), answer=node("div",undefined,"calc-answer");
  answer.setAttribute("aria-live","polite");
  main.append(node("h2",calc.name),box);
  el("calculators").replaceChildren(menu,main);
  const inputs=calc.fields.map(([label,initial])=>{
    const input=field(label,initial,compute);input.inputMode="decimal";labeled(row(box),label,input);return input;
  });
  let groupSelect,from,to;
  if (!calc.compute) {
    const pairs=keys=>keys.map(k=>[k,k]);
    groupSelect=choice(row(box),"Величина",pairs(Object.keys(measures)),"Давление",refresh);
    const units=row(box);
    function refresh() {
      units.replaceChildren();
      const keys=Object.keys(measures[groupSelect.value]);
      from=choice(units,"Из",pairs(keys),keys[0],compute);
      to=choice(units,"В",pairs(keys),keys[1],compute);
      compute();
    }
    refresh();
  }
  box.append(answer);
  if(calc.formula) box.append(node("code",calc.formula,"formula"));
  if(calc.cylinder) box.append(node("p","Площадь A при выдвижении равна πD²/4, при втягивании — π(D² − d²)/4. Расчёт для одностороннего штока без потерь и противодавления."));
  if(calc.id==="tube-weight") box.append(node("p","Теоретическая масса прямоугольной трубы без учёта радиусов углов и сварного шва."));
  function compute() {
    const values=inputs.map(i=>Number(i.value.trim().replace(",",".")));
    const [a,b,c]=values;
    answer.replaceChildren();
    if(values.some((n,i)=>!inputs[i].value.trim()||!Number.isFinite(n)||(calc.compute&&n<=0))) {
      answer.textContent=calc.compute?"Введите положительные числа во все поля.":"Введите число.";return;
    }
    if(calc.cylinder && b>=a){answer.textContent="Диаметр штока должен быть меньше диаметра поршня.";return;}
    if(calc.id==="pump-flow" && c>100){answer.textContent="КПД не может превышать 100 %.";return;}
    if(calc.id==="tube-weight" && 2*c>=Math.min(a,b)){answer.textContent="Двойная толщина стенки должна быть меньше обеих сторон.";return;}
    function result(label,value,unit) {
      answer.append(node("span",label),node("strong",Number.isFinite(value)?fmt(value)+" "+unit:"Значение вне диапазона"));
    }
    if(calc.cylinder) {
      for(const [label,rod] of [["Выдвижение",0],["Втягивание",b]]) {
        const n=calc.compute(values,area(a,rod));
        result(label,n,calc.unit);
        if(calc.id==="hydraulic-force") answer.append(node("span","≈ "+fmt(n/9.80665)+" тс"));
      }
    } else if(calc.compute) result("Результат",calc.compute(values),calc.unit);
    else {
      const u=measures[groupSelect.value];
      result(fmt(a)+" "+from.value+" × "+fmt(u[from.value]/u[to.value]),a*u[from.value]/u[to.value],to.value);
    }
  }
  compute();
}
