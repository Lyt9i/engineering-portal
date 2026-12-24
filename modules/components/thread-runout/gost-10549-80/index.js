"use strict";

componentTypes.set("gost-10549-80",(host,tool,assets)=>{
  const tables=assets.rows;
  const drawings=[null,[1,"1–6"],[3,"7, 8"],[5,"9"],[5,"10"],[8,"11"],[9,"12"],[10,"13"]];
  const format=v=>v==null?"—":String(v).replace(".",",");
  const size=r=>r.size??format(r.p);
  const formula=r=>r.delta?"d "+(r.delta.startsWith("-")?"−":"+")+" "+format(r.delta.slice(1)):format(r.df);
  let table,rows,current,highlight,leadRow;
  let variant="normal";
  const {$,scan}=mountComponent(host,tool,assets,page=>{
    if(!highlight||page!==highlight.page)return {title:tool.standard+" · С. "+page};
    // Границы строк измерены на копиях страниц высотой 1450 пикселей.
    const [top,bottom]=highlight.y;
    const percent=value=>value/1450*100+"%";
    return {title:"Таблица "+table+" · "+(highlight.size?"Размер ":"Шаг ")+size(highlight)+(highlight.size?"":" мм"),
      mark:{top:percent(top),height:percent(bottom-top),left:"9.3%",width:"81.4%"}};
  });
  const selected=id=>$(id).selectedOptions[0].text;
  const inside=()=>$("side").value==="inner";
  const resolve=row=>({...row,...row[$("side").value]});
  const label=r=>r.size+(table===3&&r.size==="5"?(r.df==="134.5"?" (строка 24)":" (строка 26)"):"");
  const title=r=>r.size?label(r):"P = "+size(r)+" мм";
  const widths={normal:"Нормальная",narrow:"Узкая",type2:"Тип 2"};
  function chooseTable(reset){
    const base=Number($("family").value);
    table=base+(base<5&&inside()?1:0);
    rows=tables[table];
    const pitch=!!rows[0].p;
    const key=reset?(pitch?(table===7?4:1.5):"1/2"):current?.size??current?.p;
    const matches=rows.filter(r=>(r.size??r.p)===key);
    const index=matches.length===1?rows.indexOf(matches[0]):-1;
    $("sizeLabel").textContent=pitch?"Шаг P, мм":"Размер резьбы";
    $("size").replaceChildren(...rows.map((r,i)=>new Option((pitch?size(r):label(r))+(resolve(r).warning?" *":""),i)));
    if(index<0)$("size").prepend(new Option("Выберите размер",""));
    $("size").value=index<0?"":String(index);
    $("diamField").hidden=!pitch;
    $("startsField").hidden=table!==7;
    $("family").closest(".controls").dataset.fields=table===7?5:pitch?4:3;
    if(reset){$("diam").value="";$("starts").value="1";variant="normal";}
    $("figures").textContent="Черт. "+drawings[table][1];
    $("runoutPanel").hidden=table===7;
    $("runout").innerHTML=table===7?"":runoutDrawing(inside(),table===5||table===6);
    render();
  }

  function render(){
    const row=rows[$("size").value];
    $("copy").disabled=true;
    current=null;
    highlight=null;
    $("leadNote").hidden=true;
    $("hint").hidden=true;
    $("name").textContent="";
    $("source").textContent="Таблица "+table+" · мм";
    $("profileTitle").textContent="Проточка";
    $("verify").disabled=!row;
    if(!row){
      $("hint").hidden=false;
      $("hint").textContent="Нет однозначного совпадения. Выберите размер из таблицы "+table+".";
      for(const id of ["dims","groove","calc","selection","notes","conditions"])$(id).replaceChildren();
      $("variants").hidden=true;
      return;
    }
    const r=current=resolve(row);
    highlight=row;
    const warnings=r.warning?[r.warning]:[];
    const diam=$("diam").value.trim().replace(",",".");
    const d=Number(diam);
    let validD=false,computed="";
    if(r.p&&diam){
      validD=/^\d+(?:\.\d{1,6})?$/.test(diam)&&d>0;
      if(!validD)warnings.push("Введите положительный диаметр в мм, до шести знаков после запятой, или оставьте поле пустым.");
      else if(r.delta&&!r.warning){
        const result=Number((d+Number(r.delta)).toFixed(6));
        if(result<=0)warnings.push("Расчётный диаметр проточки должен быть положительным. Проверьте d и шаг.");
        else computed=format(result);
      }
    }
    const restricted=r.minD&&validD&&d<r.minD;
    if(restricted)warnings.push("При d < 6 мм ширина проточки в таблице 2 не задана.");
    const starts=$("starts").value.trim();
    leadRow=row;
    if(table===7){
      const valid=/^[1-9]\d*$/.test(starts);
      const lead=valid?r.p*Number(starts):null;
      leadRow=rows.find(item=>item.p===lead);
      if(!valid)warnings.push("Введите целое положительное число заходов.");
      else if(!leadRow)warnings.push("В таблице 7 нет шага "+format(lead)+" мм для выбора ширины f. Соседние размеры не подставляются.");
      if(valid&&lead!==r.p){
        $("leadNote").hidden=false;
        $("leadNote").querySelector("span").textContent="Ход = "+size(r)+" × "+starts+" = "+format(lead)+" мм. По ходу выбирают только f, остальные размеры — по шагу.";
        $("leadScan").hidden=!leadRow;
      }
    }
    const variants=Array.from($("variants").children);
    $("variants").hidden=table>4||!r.normal;
    for(const b of variants)b.disabled=!r[b.value];
    if(!r[variant])variant="normal";
    for(const b of variants)b.setAttribute("aria-pressed",b.value===variant);
    const type2=variant==="type2";
    const groove=r[variant];
    const f=restricted?null:table===7?leadRow?.normal[0]:groove?.[0];
    const kind=table>4?"Проточка":type2?"Проточка типа 2":widths[variant]+" проточка"+(table<3?" типа 1":"");
    if(groove)$("profileTitle").textContent=kind;
    $("selection").textContent=title(r)+(r.tpi?" · "+r.tpi+" шагов на 25,4 мм":"")+" · С. "+r.page;
    const dia=formula(r);
    const uncertain=!!r.warning;
    const minNote=r.minD?"Ширина f указана для d ≥ 6 мм. ":"";
    $("groove").innerHTML=groove?grooveDrawing(inside(),type2,format(f),computed||dia,groove,uncertain):
      '<p>Для этого шага ширина и радиусы проточки не указаны.</p>';
    $("calc").textContent=minNote+(computed?"Расчёт по номиналу d = "+format(d)+" мм. Диаметр проточки = "+dia+" = "+computed+" мм.":
      r.delta&&!uncertain?"Для расчёта диаметра проточки укажите номинальный d.": "Размеры в мм · Без масштаба");
    const summary=[selected("family")+" · "+selected("side").toLowerCase(),title(r)];
    if(validD)summary.push("d = "+format(d)+" мм");
    if(table===7)summary.push("Заходов "+starts);
    if(groove&&f)summary.push((table<=4?kind+" · ":"")+"f = "+format(f)+" мм"+(r.minD&&!validD?" при d ≥ 6 мм":""));
    if(dia!=="—"&&!uncertain)summary.push("⌀ проточки "+(computed||dia)+" мм");
    if(!groove)summary.push("z = "+format(r.z)+" мм");
    $("name").textContent=summary.join(" · ")+" · "+tool.standard;
    $("copy").disabled=warnings.length>0;
    $("hint").hidden=!warnings.length;
    $("hint").textContent=warnings.join(" ");
    const cell=(symbol,name,value,detail="")=>'<tr><td>'+symbol+'</td><td>'+name+(detail?'<small>'+detail+'</small>':'')+'</td><td>'+value+'</td></tr>';
    const lines=[];
    if(r.x){
      const paired="Нормальный / уменьшенный";
      const angle=table===1?"20° / 30° / 45°":table===3?"20° / 30°":"20°";
      const detail=inside()?(r.x.length===2?paired:""):"Угол заборной части "+angle;
      lines.push(cell("x","Сбег, не более",r.x.map(format).join(" / "),detail),
        cell("a","Недорез, не более",r.a.map(format).join(" / "),r.a.length===2?paired:""));
    }
    lines.push(cell("f","Ширина проточки",format(f),r.minD?"При d ≥ 6 мм":""),
      cell("d<sub>f</sub>","Диаметр проточки",dia));
    if(type2)lines.push(cell("R₂","Радиус скругления",format(groove[1])));
    else lines.push(cell("R / R₁","Радиусы",format(groove?.[1])+" / "+format(groove?.[2])));
    lines.push(cell("z","Фаска × 45°",format(r.z),table<3?"Для остальных случаев":""));
    if(table<3)lines.push(cell("z","Фаска × 45°",format(r.z2),"При сопряжении с внутренней резьбой с проточкой типа 2"));
    $("dims").innerHTML=lines.join("");
    $("notes").textContent=table<=2?
      "Для фаски допускается угол 60°. Проточка типа 2 снижает концентрацию напряжений под головкой"+(inside()?".":", но уменьшает площадь опорной поверхности.") :
      table===4||table===5&&inside()?"Ширину узкой проточки для внутренней резьбы допускается уменьшить до 1,5 шага.":
      table===7?"В таблице 7 заданы только проточка и фаска. Для многозаходной резьбы укажите число заходов.":
      table===5?"Трубная коническая резьба по ГОСТ 6211.":table===6?"Коническая дюймовая резьба с углом профиля 60° по ГОСТ 6111.":"Сбег указан для углов заборной части инструмента 20° и 30°.";
    $("conditions").textContent=table<3?
      "По примечанию 2 размеры проточек допускается выбирать по ближайшему табличному шагу. Подбор показывает только выбранный шаг. См. также примечания на с. "+(table===1?3:4)+".":
      "При f ≤ 2 мм допускается симметричная проточка без фаски с радиусом R с обеих сторон (п. 9)."+
      (table===3?" Для проходной резьбы и нормального недореза с нормальной проточкой рекомендован угол 20°, для уменьшенного недореза с узкой проточкой — 30°.":
       table===4?" При нарезании в упор длина заборной части рекомендуется до трёх шагов для нормального недореза и проточки, до двух — для уменьшенного недореза и узкой проточки.":"");
  }

  function showList(){
    const pitch=!!rows[0].p;
    const columns=[pitch?"P":"Размер",...(pitch?[]:["Шагов на 25,4 мм"]),"d<sub>f</sub>",
      ...(table<5?["f норм.","f узк."]:["f"]),...(table<3?["f тип 2"]:[]),"z","С."];
    $("head").innerHTML="<tr>"+columns.map(c=>"<th>"+c+"</th>").join("")+"</tr>";
    $("listTitle").textContent=selected("family")+" · "+selected("side").toLowerCase()+" · Табл. "+table+(table===7?" · Один заход":"");
    $("list").replaceChildren(...rows.map((row,i)=>{
      const r=resolve(row);
      const tr=document.createElement("tr");
      const values=[...(pitch?[]:[r.tpi]),formula(r),format(r.normal?.[0]),...(table<5?[format(r.narrow?.[0])]:[]),
        ...(table<3?[format(r.type2?.[0])]:[]),format(r.z),r.page];
      tr.innerHTML="<td><button>"+size(r)+(r.warning||r.minD?" *":"")+"</button></td>"+values.map(v=>"<td>"+v+"</td>").join("");
      if(String(i)===$("size").value)tr.className="active";
      tr.onclick=()=>{$("size").value=i;render();$("catalog").close();};
      return tr;
    }));
    $("catalog").showModal();
    $("list").querySelector(".active")?.scrollIntoView({block:"center"});
  }
  $("family").onchange=()=>chooseTable(true);
  $("side").onchange=()=>chooseTable(false);
  $("size").onchange=render;
  $("diam").oninput=$("starts").oninput=render;
  for(const b of $("variants").children)b.onclick=()=>{variant=b.value;render();};
  $("all").onclick=showList;
  $("verify").onclick=()=>{highlight=current;scan(current.page);};
  $("leadScan").onclick=()=>{highlight=leadRow;scan(leadRow.page);};
  $("drawing").onclick=$("figures").onclick=()=>{highlight=null;scan(drawings[table][0]);};

  function sheet(id,description,height,body){
    return `<svg role="img" aria-label="${description}" viewBox="0 0 510 ${height}">
      <defs>
        <pattern id="${id}Hatch" width="9" height="9" patternUnits="userSpaceOnUse">
          <rect width="9" height="9" fill="#e1f1ea"/><path d="M-1 1L1 -1M0 9L9 0M8 10L10 8" stroke="#88ac9f"/>
        </pattern>
        <marker id="${id}Arrow" markerWidth="7" markerHeight="6" refX="7" refY="3" orient="auto-start-reverse"><path d="M0 0L7 3L0 6Z" fill="#116249"/></marker>
      </defs>${body}</svg>`;
  }

  function grooveDrawing(inner,type2,width,diameter,values,uncertain){
    // Показываем верхнюю половину осевого сечения. Для отверстия металл над профилем.
    const bottom=inner?42:206;
    const face=inner?178:54;
    const end=inner?156:76;
    const start=type2?"Q154 116 216 116":"Q154 116 173 116";
    const finish=type2?"H294":inner?"H284 Q294 116 301 123":"H284 Q294 116 301 109";
    const trap=table===7;
    const endFace=trap?(inner?"H432L458 182":"H432L458 102"):"H458";
    const contour=`M92 ${face} H154 V${type2?face:inner?135:97} ${start} ${finish} L334 ${end} ${endFace}`;
    const edge=inner?186:46;
    const dim=inner?214:25;
    const base=inner?174:58;
    const leader=inner?68:164;
    const r2=type2?"R₂":"R";
    const text=uncertain?" *":"";
    return sheet("g","Профиль проточки без масштаба",255,`
      <path d="${contour} V${bottom} H92 Z" fill="url(#gHatch)"/>
      <path d="${contour}V${bottom} M92 ${face} V${bottom}" class="outline"/>
      <path d="M334 ${end}V${edge} M334 ${edge}H${trap?432:458}" class="thin"/>
      <path d="M65 225H474" class="axis"/>
      <g class="guide">
        <path d="M154 116V${dim+(inner?7:-7)} M294 116V${dim+(inner?7:-7)}"/>
        <path class="gdim" d="M154 ${dim}H294"/>
        <path d="M174 116H50 M59 225V116" marker-end="url(#gArrow)"/>
        <path d="M130 ${leader}H202 L${type2?173:159} ${inner?type2?132:122:type2?101:110}" marker-end="url(#gArrow)"/>
        ${type2?"":`<path d="M350 ${leader}H260 L297 ${inner?118:114}" marker-end="url(#gArrow)"/>`}
        <path d="M402 ${base}H364L316 ${inner?138:94}" marker-end="url(#gArrow)"/>
        ${trap?`<path d="M445 ${inner?169:89}L477 ${inner?211:32}H346" marker-start="url(#gArrow)"/>`:""}
      </g>
      <text x="224" y="${dim-8}">f = ${width}</text>
      <text x="28" y="99">⌀d<tspan baseline-shift="sub" font-size="13">f</tspan></text>
      <text transform="translate(49 171) rotate(-90)">${diameter}${text}</text>
      <text x="165" y="${leader-7}">${r2} = ${format(values[1])}${text}</text>
      ${type2?"":`<text x="312" y="${leader-7}">R₁ = ${format(values[2])}</text>`}
      <text x="382" y="${base-6}">45°</text>
      ${trap?`<text x="411" y="${inner?205:24}">z = ${format(current.z)} × 45°</text>`:""}`);
  }

  function runoutDrawing(inner,cone){
    const slope=cone?(inner?-6:6):0;
    const shapes=[0,244].map((offset,i)=>{
      const start=i?78:60;
      const end=202;
      const top=50+slope;
      const metal=inner?`M28 ${i?88:50}V22H216V${top-14}L202 ${top}L106 50H${start}${i?"L60 88":"H28"}`:
        `M28 88V${i?24:50}H${start}V50H106L202 ${top}L216 ${top+14}V88`;
      return `<g transform="translate(${offset+10} 0)">
        <g fill="${inner?"url(#rHatch)":"#e1f1ea"}" class="outline">
          <path id="half${i}" d="${metal}"/><use href="#half${i}" transform="translate(0 176) scale(1 -1)"/>
        </g>
        <path class="thin" d="M${start} 50L106 ${inner?38:62}L214 ${inner?38+slope:62+slope} M${start} 126L106 ${inner?138:114}L214 ${inner?138-slope:114-slope}"/>
        <path d="M106 50V126" class="outline"/>
        <path class="axis" d="M15 88H228"/>
        <g class="guide">
          <path d="M${start} 126V177M106 126V177"/>
          <path d="M${start} 170H106" class="rdim"/>
          ${i?"":`<path d="M${end} ${top}L167 14H95" marker-start="url(#rArrow)"/>`}
        </g>
        <text x="${(start+106)/2}" y="161">${i?"a":"x"}</text>
        ${i?"":'<text x="131" y="11">z × 45°</text>'}
      </g>`;
    });
    return sheet("r","Слева сбег x и фаска z, справа недорез a при работе в упор",198,'<g transform="translate(0 10)">'+shapes.join("")+'</g>');
  }
  chooseTable(true);
});
