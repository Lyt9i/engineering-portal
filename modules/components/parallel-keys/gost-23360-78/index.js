"use strict";

// ГОСТ 23360-78, изм. № 1 и 2. Таблицы 1–3, ряд длин из п. 3.
// Размеры в мм. Отклонения ширины хранятся в мкм (верхнее, нижнее).
componentTypes.set("gost-23360-78",function(host,tool,assets){
  const {sections,lengths,widthMicrons,keyEdges,slotEdges}=assets.rows;
  const range=r=>r.minD+(r.minD===6?" ≤ ":" < ")+"d ≤ "+r.maxD;
  const size=r=>r.b+"×"+r.h;
  const fmt=(v,n=1)=>v.toFixed(n).replace(".",",");
  const edge=e=>fmt(e.min,2)+"…"+fmt(e.max,2);
  const deviation=v=>v===0?"0":(v>0?"+":"−")+fmt(Math.abs(v)/1000,3);
  const fits={free:["H9","D10"],normal:["N9","Js9"],tight:["P9","P9"]};
  const pageTitles=["","Обложка","Исполнения шпонки","Таблица 1 · Шпонки","Таблица 1 · Длины и обозначения",
    "Чертёж 2 · Пазы","Таблица 2 · Пазы","Таблица 2 · Пазы","Таблица 3 · Отклонения",
    ...Array(8).fill("Теоретическая масса"),"Шероховатость","Приложение 3","Выходные данные"];
  // Координаты границ строк в сканах таблицы 2 с поворотом на 90°.
  const ranges=[...new Set(sections.map(r=>r.maxD))];
  const bounds={
    6:[469,524,568,610,652,695,765,807,849,891,933,975,1017,1059,1129,1183],
    7:[455,504,538,574,611,647,683,719,756,792,828,862]
  };
  let current,d;
  const { $,scan }=mountComponent(host,tool,assets,p=>{
    if(!current||p!==slotPage())return {title:pageTitles[p]};
    const i=ranges.indexOf(current.maxD)-(p===7?15:0);
    const y=bounds[p],height=p===6?1273:1272;
    return {title:"Таблица 2 · "+range(current)+" мм",mark:{
      left:"12.8%",width:"79.5%",top:y[i]/height*100+"%",height:(y[i+1]-y[i])/height*100+"%"
    }};
  });
  function slotPage(){return current.maxD<=110?6:7}
  function line(symbol,label,value,detail=""){
    return "<tr><td>"+symbol+"</td><td>"+label+"</td><td>"+value+
      (detail?"<small>"+detail+"</small>":"")+"</td></tr>";
  }
  function draw(){
    const form=$("form").value;
    const left=form==="2"?"H69V59":"H109A40 40 0 0 1 109 59";
    const right=form==="1"?"H251A40 40 0 0 1 251 139":"H291V139";
    $("profile").setAttribute("d","M109 59"+right+left+"Z");
    $("formLabel").textContent="Исполнение "+form;
    $("widthLabel").textContent="b = "+current.b;
    $("heightLabel").textContent="h = "+current.h;
    $("lenLabel").textContent=$("length").value?"l = "+$("length").value:"l";
  }
  // Чертёж 2 и таблица 3. Все размеры на схеме в мм, геометрия без масштаба.
  function drawControl(tol){
    const {b,t1,t2}=current;
    const nominal=x=>x.toLocaleString("ru-RU",{useGrouping:false,maximumFractionDigits:10,minimumFractionDigits:1});
    const shaft=nominal(d-t1),hub=nominal(d+t2);
    // Длинная дробная часть не должна перекрывать отклонения и стрелки.
    function dimension(id,text,limit){
      const label=$(id);
      label.textContent=text;
      label.removeAttribute("textLength");
      if(label.getComputedTextLength()>limit){
        label.setAttribute("lengthAdjust","spacingAndGlyphs");
        label.setAttribute("textLength",limit);
      }
    }
    dimension("sectionDiameter","⌀ "+String(d).replace(".",","),118);
    dimension("shaftValue",shaft,62);
    dimension("hubValue",hub,62);
    $("shaftDeviation").textContent="−"+tol;
    $("hubDeviation").textContent="+"+tol;
    $("slotWidth").textContent="b = "+b;
    $("shaftDepth").textContent="t₁ = "+fmt(t1);
    $("hubDepth").textContent="t₂ = "+fmt(t2);
    $("control").setAttribute("aria-label","Сечение А–А. Диаметр "+d+" мм. Вал d − t₁ = "+shaft+
      " мм, отклонения 0 и −"+tol+" мм. Втулка d + t₂ = "+hub+" мм, отклонения +"+tol+" и 0 мм.");
  }
  function render(){
    if(!current)return;
    const {b,h,t1,t2,minL,maxL,cuttingOnly}=current;
    const length=$("length").value,form=$("form").value;
    const group=table=>table.find(x=>b<=x.maxB);
    const [shaft,hub]=fits[$("fit").value],fields=group(widthMicrons);
    const width=(label,field)=>line("b",label,b+" "+field,fields[field].map(deviation).join(" / "));
    const tol=h<=6?"0,1":h<=18?"0,2":"0,3";
    const plus="+"+tol+" / 0";
    $("range").textContent=range(current)+" мм";
    $("size").textContent="Шпонка "+size(current)+(length?"×"+length:"");
    $("restricted").hidden=!cuttingOnly;
    $("name").textContent=length?"Шпонка "+(form==="1"?"":form+"–")+size(current)+"×"+length+" "+tool.standard:"Выберите длину для обозначения";
    $("copy").disabled=!length;
    $("keyDims").innerHTML=line("b","Ширина",b+" h9")+line("h","Высота",h+(h<=6?" h9":" h11"))+
      line("l","Длина",length?length+" h14":minL+"…"+maxL+" h14")+
      line("s, r","Фаска или радиус",edge(group(keyEdges)))+
      (form==="2"?"":line("R","Радиус торца",fmt(b/2),"b / 2"));
    $("keyNote").textContent="Минимум для s и r задан для ответственных соединений. "+
      (h<=6?"Для высот 2–6 мм по заказу допускается h11. ":"")+
      "Длины приведены в пределах таблицы 1. Исключения см. в примечании 2. Прочность соединения проверьте отдельно.";
    $("dims").innerHTML=width("Паз вала",shaft)+width("Паз втулки",hub)+
      line("t₁","Глубина на валу",fmt(t1),plus)+line("t₂","Глубина во втулке",fmt(t2),plus)+
      line("r₁, s₁","Радиус или фаска 45°",edge(group(slotEdges)));
    drawControl(tol);
    draw();
  }
  function selectSection(){
    current=sections.find(r=>r.b===Number($("section").value));
    $("length").replaceChildren(new Option("Выбрать",""));
    if(current){
      for(const l of lengths)if(l>=current.minL&&l<=current.maxL)$("length").add(new Option(l,l));
      render();
    }else{
      $("name").textContent="—";
      $("copy").disabled=true;
      $("restricted").hidden=true;
    }
  }
  function refresh(preferred){
    const value=$("diam").value.trim().replace(",",".");
    d=/^\d+(?:\.\d+)?$/.test(value)?Number(value):NaN;
    const options=sections.filter(r=>d<=r.maxD&&(d>r.minD||d===6&&r.minD===6));
    const valid=options.length>0;
    $("diam").setAttribute("aria-invalid",String(!valid));
    $("board").hidden=!valid;
    $("empty").hidden=valid;
    $("length").disabled=!valid;
    $("section").disabled=options.length<2;
    $("section").replaceChildren(...options.map(r=>new Option(size(r)+(r.cuttingOnly?" *":""),r.b)));
    const selected=options.find(r=>r.b===preferred)||options.find(r=>!r.cuttingOnly);
    if(selected)$("section").value=selected.b;
    selectSection();
  }
  $("diam").oninput=()=>refresh();
  $("diam").onfocus=e=>e.target.select();
  $("section").onchange=selectSection;
  for(const id of ["length","form","fit"])$(id).onchange=render;
  $("verify").onclick=()=>scan(slotPage());
  $("keyTable").onclick=()=>scan(current.b<=63?3:4);
  $("count").textContent="("+sections.length+")";
  $("all").onclick=()=>{
    $("list").replaceChildren();
    for(const r of sections){
      const tr=$("list").insertRow();
      const choose=document.createElement("button");
      choose.textContent=size(r)+(r.cuttingOnly?" *":"");
      if(r===current)tr.className="active";
      tr.insertCell().append(choose);
      for(const text of [range(r),r.minL+"…"+r.maxL,fmt(r.t1),fmt(r.t2)])tr.insertCell().textContent=text;
      tr.onclick=()=>{$("diam").value=r.maxD;refresh(r.b);$("catalog").close()};
    }
    $("catalog").showModal();
    $("list").querySelector(".active")?.scrollIntoView({block:"center"});
  };
  refresh();
});
