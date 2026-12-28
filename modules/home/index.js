"use strict";

function home() {
  const cylinder=cylinderRule();
  const fields=el("demo-fields");
  fields.replaceChildren();
  const jump=el("demo-open");
  el("demo-name").textContent=cylinder?"Гидроцилиндр":"Расчёт гидроцилиндра";
  const dimensions=cylinder?.fields.filter(f=>f.type==="number") || [D,d,L].map(([name,value])=>({name,initial:value}));
  const values=cylinder?sample(cylinder):{};
  const inputs=dimensions.map((f,i)=>{
    const input=field(f.name,values[f.key]??f.initial,change,"number");
    input.min="1";input.step="1";
    labeled(fields,["Поршень, мм","Шток, мм","Ход, мм"][i],input);
    return input;
  });
  function change() {
    const [a,b,l]=inputs.map(i=>Number(i.value));
    const problem=inputs.findIndex(i=>!i.validity.valid || !/^[1-9]\d*$/.test(i.value));
    const valid=problem<0 && a>b;
    jump.disabled=!valid;
    inputs.forEach((input,i)=>input.setAttribute("aria-invalid",String(problem<0?i<2 && a<=b:i===problem)));
    el("demo-error").textContent=valid?"":problem>=0?"Введите целое число больше нуля":"Диаметр штока должен быть меньше диаметра поршня";
    el("cutaway").hidden=!valid;
    el("cutaway").nextElementSibling.textContent=valid?"Размеры в мм · Схема без масштаба":"Проверьте размеры гидроцилиндра";
    if(!valid) {
      el("demo-code").textContent="—";return;
    }
    if(cylinder) inputs.forEach((input,i)=>values[dimensions[i].key]=input.value);
    const code=cylinder?modelDescription(cylinder,values).code:[a,b,l].join(" / ");
    el("demo-code").textContent=code;
    el("cutaway").setAttribute("aria-label","Диаметр поршня "+a+" мм, штока "+b+" мм, ход "+l+" мм");
    drawCylinder(a,b,l);
  }
  jump.replaceChildren(cylinder?"Создать обозначение":"К расчётам",icon("arrow"));
  jump.hidden=!cylinder && !operations.length;
  jump.onclick=()=>cylinder?go("naming","model",data.equipment.indexOf(cylinder)):go("calc",0);
  change();
  cylinderSize.disconnect();
  cylinderSize.observe(el("cutaway"));
  const quick=node("div",undefined,"quick-grid");
  el("quick").replaceChildren(quick);
  function list(title,key,action) {
    const card=node("section",undefined,"quick-card");
    const heading=linkButton(title,action,key);
    heading.className="quick-title";heading.append(icon("arrow"));
    card.append(heading);quick.append(card);return card;
  }
  function shortcut(card,title,action,tag) {
    const b=button("",action);b.className="shortcut";
    b.append(node("span",title));
    if(tag)b.append(node("code",tag));
    card.append(b);
  }
  const names=list("Оборудование","layers",()=>go("naming"));
  data.equipment.forEach((e,i)=>shortcut(names,e.name,()=>go("naming","model",i),e.prefix));
  const first=data.sections.find(s=>s.id==="pdm")||data.sections[0];
  if(first) {
    const docs=list(first.name,"db",()=>go("pdm",first.id));
    data.topics.map((t,i)=>({t,i})).filter(({t})=>t.section===first.id && viewing(t)).slice(0,6)
      .forEach(({t,i})=>shortcut(docs,t.name,()=>go("pdm",first.id,i)));
    if(docs.childElementCount===1)docs.append(node("p","Инструкций пока нет.","empty"));
  }
  const parts=catalog.filter(t=>t.kind==="component" && t.enabled);
  if(parts.length){
    const picker=list("Комплектующие","ring",()=>go("components"));
    for(const tool of parts)shortcut(picker,tool.name,()=>go("components",tool.id));
  }
  if(operations.length){
    const calc=list("Расчёты","calc",()=>go("calc"));
    operations.forEach((op,i)=>shortcut(calc,op.name,()=>go("calc",i)));
  }
  const hydro=hydroTool();
  if(hydro){
    const link=linkButton(hydro.category,()=>go("hydraulics"),"hydraulics");
    link.className="quick-title hydro-shortcut";
    link.append(node("span",hydro.name),icon("arrow"));
    el("quick").append(link);
  }
}

const cylinderSize=new ResizeObserver(([entry])=>{
  if(entry.contentRect.width>0)drawCylinder(...Array.from(el("demo-fields").querySelectorAll("input"),i=>Number(i.value)));
});

function drawCylinder(D,d,L) {
  const ctx=el("cutaway").getContext("2d");
  ctx.setTransform(2,0,0,2,0,0);
  ctx.clearRect(0,0,560,285);
  const y=145;
  function line(x1,y1,x2,y2,stroke="#a0d4c3",w=1) {
    ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.beginPath();
    ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  }
  const steel=["#637981","#c4d2d3","#f8ffff","#acbabe","#45616a","#253f46","#8aa2a5"];
  const chrome=["#617579","#e1eded","#ffffff","#92a6ac","#385557","#d6e4e6"];
  const green=["#238852","#60ce83","#42b66a","#17894a","#085236","#063e29","#20804b"];
  const graphite=["#283f44","#62807e","#2e494b","#0e282c","#233a3e"];
  function bevel(x,cy,w,h,palette,r=2) {
    const grad=ctx.createLinearGradient(0,cy-h/2,0,cy+h/2);
    palette.forEach((c,i)=>grad.addColorStop(i/(palette.length-1),c));
    ctx.fillStyle=grad;ctx.strokeStyle="#092f2e";ctx.lineWidth=1;
    ctx.beginPath();ctx.roundRect(x,cy-h/2,w,h,r);ctx.fill();ctx.stroke();
  }
  function eye(x,r) {
    ctx.lineWidth=1;
    for(const [rad,colors] of [[r,green],[r*.67,steel],[r*.48,graphite],[r*.38,["#071f20","#103a34"]]]) {
      const g=ctx.createLinearGradient(x-r,y-r,x+r,y+r);
      colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,rad,0,Math.PI*2);ctx.fill();ctx.stroke();
    }
  }
  const rod=Math.max(16,Math.min(54,65*d/D));
  const end=325+Math.min(36,Math.log10(1+L)*8);
  ctx.save();ctx.shadowColor="#00130eaa";ctx.shadowBlur=22;ctx.shadowOffsetY=16;
  bevel(73,y,end-60,90,graphite,6);ctx.restore();
  bevel(47,y,50,53,green,5);eye(44,34);
  bevel(79,y,30,106,green,6);bevel(88,y,6,104,graphite);
  bevel(101,y,end-100,90,steel,4);
  for(const x of [115,end-53]) {
    bevel(x,y-48,20,19,green);
    bevel(x-2,y-58,24,8,steel);
    bevel(x+1,y-64,18,5,graphite);
  }
  bevel(113,y,end-134,67,["#214c4c","#3c6964","#1b4644","#0e3735","#31655f"]);
  bevel(120,y,46,64,["#418879","#286459","#215449"]);
  bevel(159,y,39,65,chrome);
  for(const x of [164,175,187]) bevel(x,y,5,66,graphite,1);
  bevel(143,y,16,30,steel);bevel(137,y,8,19,graphite);
  bevel(198,y,289,rod,chrome);
  bevel(end-28,y,18,69,steel);
  bevel(end-13,y,26,103,green,4);
  for(const x of [end-9,end+3])bevel(x,y,4,103,graphite);
  bevel(end+13,y,14,rod+17,steel);
  bevel(end+24,y,6,rod+6,graphite);
  bevel(465,y,24,rod+11,steel);bevel(480,y,21,49,green);
  eye(510,34);
  ctx.setLineDash([12,4,2,4]);line(2,y,558,y,"#dcffe9a8",.7);ctx.setLineDash([]);
  ctx.font="600 "+Math.max(14,Math.min(25,Math.round(6800/el("cutaway").clientWidth)))+"px Consolas, monospace";ctx.textAlign="center";ctx.fillStyle="#d2f3e7";
  function measure(x1,x2,top,label,base) {
    line(x1,base,x1,top+Math.sign(top-base)*6,"#85b9a9",.8);
    line(x2,base,x2,top+Math.sign(top-base)*6,"#85b9a9",.8);
    line(x1,top,x2,top);
    for(const [x,dx] of [[x1,7],[x2,-7]]) {
      line(x,top,x+dx,top-3);line(x,top,x+dx,top+3);
    }
    ctx.fillText(label,(x1+x2)/2,top-9);
  }
  measure(180,end-18,53,"L = "+L,95);
  function leader(x,start,dx,text) {
    const finish=x+dx;
    line(x,start,finish,242);
    line(finish,242,finish+Math.sign(dx)*87,242);
    ctx.fillText(text,finish+Math.sign(dx)*44,233,116);
    ctx.beginPath();ctx.arc(x,start,3,0,Math.PI*2);ctx.fill();
  }
  leader(178,171,-46,"Ø "+D);
  leader(419,y+rod/2-5,33,"Ø "+d);
}
