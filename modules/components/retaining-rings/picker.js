"use strict";

function showRetainingRings(host,tool,assets,config) {
  const {internal,diagram,bounds,scanHeight,ringNote}=config;
  const part=internal?"отверстия":"вала";
  const notes=Number(Object.keys(bounds).at(-1));
  if(host.shadowRoot)return;
  const root=host.attachShadow({mode:"open"});
  const view=document.createElement("template");
  view.innerHTML=assets.template;
  root.append(view.content);
  const rows=assets.rows;
  const style=document.createElement("style");
  style.textContent=assets.css;
  root.prepend(style);
  const $=id=>root.getElementById(id);
  root.querySelector("h1").textContent=tool.name;
  root.querySelectorAll("[data-standard]").forEach(el=>el.textContent=tool.standard);
  root.querySelectorAll("[data-notes]").forEach(el=>el.textContent=notes);
  $("purpose").textContent="Эксцентрические кольца для "+(internal?"отверстий":"валов");
  $("count").textContent="("+rows.length+")";
  $("diamLabel").textContent=internal?"Диаметр отверстия":"Диаметр вала (штока)";
  $("diam").setAttribute("aria-label","Диаметр "+part+" в миллиметрах");
  $("examples").textContent=notes+1;
  $("mount").textContent=internal?"в отверстии":"на валу";
  root.querySelector("[data-part]").textContent=part;
  $("notes").dataset.page=notes;
  $("openText").textContent="Открыть документ · "+tool.pages+" стр.";
  $("filter").placeholder="⌀ "+part;
  const pdf=assetURL(tool.document);
  root.querySelectorAll("a[download]").forEach(a=>{
    a.href=pdf;a.download=tool.standard+".pdf";
    if(location.protocol==="file:" && !standalone){
      a.target="_blank";a.rel="noopener";a.textContent="Открыть PDF";
    }
  });
  const icons={download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',table:'M3 4h18v16H3zM3 10h18M3 15h18M10 10v10',copy:'M8 8h12v13H8zM15 5V3H4v13h1',expand:'M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6',book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',close:'M5 5l14 14M19 5 5 19'};
  root.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" class="ico" viewBox="0 0 24 24"><path d="'+icons[el.dataset.icon]+'"/></svg>'));
  const fmt=(x,n=1)=>x==null?'—':x.toLocaleString('ru-RU',{minimumFractionDigits:n,maximumFractionDigits:Math.max(n,3),useGrouping:false});
  let current,tab='groove',timer;
  function message(t){clearTimeout(timer);$('toast').hidden=false;$('toast').textContent=t;timer=setTimeout(()=>$('toast').hidden=true,2400)}
  const draw=diagram(root,fmt);
  const massDigits=r=>internal?(r.mass<10?2:1):3;
  const loadDigits=r=>r.load<10?2:r.load>=100?0:1;
  function table(r){
   for(let id of ['ring','groove'])$(id).setAttribute('aria-pressed',String(tab===id));
   const low=internal?r.d1:r.d1-r.tol,high=internal?r.d1+r.tol:r.d1;
   const deviation=internal?'+'+fmt(r.tol,2)+' / 0':'0 / −'+fmt(r.tol,2);
   let groove=[
   ['d','d','Диаметр '+part,r.d],
   ['d1','d₁','Диаметр канавки',fmt(r.d1)+' <small>'+deviation+'</small>'],
   ['m','m','Ширина канавки',fmt(r.m)+' H13'],
   ['h','h',internal?'До торца детали':'До торца вала','≥ '+fmt(r.h)],
   ['depth','t','Глубина по радиусу',fmt((internal?r.d1-r.d:r.d-r.d1)/2)],
   ['s','s','Толщина кольца',fmt(r.s)]],
   ring=[['d2','d₂',internal?'Наружный диаметр':'Внутренний диаметр',fmt(r.d2)+'<small>+'+fmt(r.plus,2)+' / −'+fmt(r.minus,2)+'</small>'],
   ['d3','d₃',internal?'Внутренний диаметр':'Наружный диаметр','≈ '+fmt(r.d3)],
   ['d4','d₄',!internal && r.d<=9?'Размер выемки':'Диаметр отверстий',fmt(r.d4)],
   ['s','s','Толщина',fmt(r.s)],
   ['b','b','Ширина сечения','≈ '+fmt(r.b)],
   ['a','a','Ширина ушка',r.a?'≤ '+fmt(r.a):'—'],
   ['l','l','Зазор между концами',r.l?'≈ '+fmt(r.l):'—'],
   ['r2','r₂',internal?'Радиус ушка':'Наружный радиус',r.r2?'≤ '+fmt(r.r2):'—'],
   ['r1','r₁','Радиус перехода',r.r1?'≈ '+fmt(r.r1):'—'],
   ['D','D',internal?'Просвет при сжатии':'Габарит при разведении',(internal?'≤ ':'≥ ')+fmt(r.D)],
   ['e','e','Эксцентриситет, справ. ',fmt(r.e)]];
   $('dims').innerHTML=(tab==='ring'?ring:groove).map(([k,s,t,v])=>`<tr data-key="${k}"><td>${s}</td><td>${t}</td><td>${v}</td></tr>`).join('');
   $('info').innerHTML=tab==='groove'?`<strong>Пределы d₁</strong>　${fmt(low,2)}…${fmt(high,2)} мм<br>Глубина t = (${internal?'d₁ − d':'d − d₁'}) / 2 рассчитана по номиналам. Для односторонней нагрузки см. вариант с m₁ ≥ m и углом 60° на с. 2.`:
   `<strong>Пределы d₂</strong>　${fmt(r.d2-r.minus,2)}…${fmt(r.d2+r.plus,2)} мм<br>${ringNote(r,fmt)} См. чертёж на с. 2. Прочерк означает, что размер не задан. При изготовлении допускается корректировать d₃, b, l и r₁.`;
  }
  for(const id of ['ring','groove'])$(id).onclick=()=>{tab=id;table(current)};
  for(const id of ['dims','draw']){
   $(id).onpointerover=e=>{let k=e.target.closest('[data-key]')?.dataset.key;root.querySelectorAll('[data-key]').forEach(x=>x.classList.toggle('hot',x.dataset.key===k))};
   $(id).onpointerleave=()=>root.querySelectorAll('.hot').forEach(x=>x.classList.remove('hot'));
  }
  function choose(d){$('diam').value=d;refresh()}
  function refresh(){
   let s=$('diam').value.trim().replace(',','.'),d=/^\d+(?:\.\d+)?$/.test(s)?Number(s):NaN;
   current=rows.find(x=>x.d===d);
   let lower=rows.filter(x=>x.d<d).pop(),upper=rows.find(x=>x.d>d);
   $('prev').disabled=!lower;$('next').disabled=!upper;
   $('prev').onclick=()=>choose(lower.d);$('next').onclick=()=>choose(upper.d);
   $('empty').hidden=!!current;$('board').hidden=!current;$('copy').disabled=!current;
   $('diam').setAttribute('aria-invalid',String(!current));
   if(!current){
    $('name').textContent='—';
    $('empty').innerHTML=`<h2>${!s||isNaN(d)?'Введите диаметр '+part+' в миллиметрах':'Такого диаметра в таблице нет'}</h2><p>${!lower&&!upper?'Выберите табличный размер от '+rows[0].d+' до '+rows.at(-1).d+' мм.':'Для сравнения можно открыть соседние типоразмеры. Автоматической замены нет.'}</p>`;
    for(let n of [lower,upper].filter(Boolean)){let b=document.createElement('button');b.textContent='⌀ '+n.d+' мм';b.onclick=()=>choose(n.d);$('empty').append(b)}
    return;
   }
   $('name').textContent='Кольцо '+($('steel').selectedIndex?'В'+d+'.60С2А.Кд6.хр':'А'+d)+' '+tool.standard;
   $('verify').querySelector('span').textContent='Сверить строку · с. '+current.page;
   $('weight').textContent='≈ '+fmt(current.mass,massDigits(current))+' г';
   $('force').textContent=fmt(current.load,loadDigits(current))+' кН';
   draw(current);table(current);
  }
  $('diam').oninput=refresh;$('diam').onfocus=e=>e.target.select();$('steel').onchange=refresh;
  $('diam').onkeydown=e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();$(e.key==='ArrowUp'?'next':'prev').click()}};
  $('copy').onclick=async()=>{
   if(!current)return;
   try{await navigator.clipboard.writeText($('name').textContent);message('Обозначение скопировано')}
   catch{let s=window.getSelection(),r=document.createRange();r.selectNodeContents($('name'));s.removeAllRanges();s.addRange(r);message(document.execCommand('copy')?'Обозначение скопировано':'Нажмите Ctrl+C для копирования')}
  };
  const columns=['d','d1','tol','m','h','s','d2','plus','minus','d3','d4','b','a','l','r2','r1','D','e','load','mass','page'];
  $('columns').innerHTML=['d','d₁','Откл. d₁','m H13','h ≥','s','d₂','+ d₂','− d₂','d₃ ≈','d₄','b ≈','a ≤','l ≈','r₂ ≤','r₁ ≈',internal?'D ≤':'D ≥','e','кН*','г/шт. ≈','Стр.'].map(t=>'<th>'+t+'</th>').join('');
  function cell(r,k){
   if(k==='d')return '<button>⌀ '+r.d+'</button>';
   if(k==='page')return r.page;
   if(k==='mass')return fmt(r.mass,massDigits(r));
   if(k==='load')return fmt(r.load,loadDigits(r));
   if(k==='tol')return (internal?'+':'−')+fmt(r.tol,2);
   if(k==='minus'||k==='plus')return (k==='minus'?'−':'+')+fmt(r[k],2);
   return fmt(r[k]);
  }
  function catalog(){
   let q=$('filter').value.trim(),found=rows.filter(x=>String(x.d).startsWith(q));
   $('list').innerHTML=found.map(r=>`<tr class="${current===r?'active':''}" data-d="${r.d}">${columns.map(k=>'<td>'+cell(r,k)+'</td>').join('')}</tr>`).join('')||'<tr><td colspan="21">Совпадений нет</td></tr>';
  }
  $('all').onclick=()=>{$('filter').value='';catalog();$('catalog').showModal();$('catalog').querySelector('.scroll').scrollLeft=0;$('list').querySelector('.active')?.scrollIntoView({block:'center'})};
  $('filter').oninput=catalog;
  $('list').onclick=e=>{let tr=e.target.closest('[data-d]');if(tr){choose(tr.dataset.d);$('catalog').close()}};
  root.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
  let zoom=1;
  function scale(z){
   zoom=Math.min(5,Math.max(1,z));let landscape=$('pages').value>=2&&$('pages').value<=notes;
   $('canvas').style.width=(landscape?100:Math.min(100,65000/$('scan').querySelector('.scroll').clientWidth))*zoom+'%';
   $('zoomin').disabled=zoom>=5;$('zoomout').disabled=zoom<=1;
   if(!$('mark').hidden)$('mark').scrollIntoView({block:'center',inline:'nearest'});
  }
  function scan(p){
   if(!$('scan').open)$('scan').showModal();
   $('pages').value=p;
   let marked=current?.page===p;
   $('scanTitle').textContent=marked?'Строка для '+part+' ⌀ '+current.d+' мм':['','Область применения','Чертёж и варианты исполнения',...Array(notes-3).fill('Размеры'),'Размеры и примечания','Примеры обозначений','Теоретическая масса','Информационные данные'][p];
   $('mark').hidden=!marked;
   if(marked){
    let a=bounds[p],i=current.index;
    Object.assign($('mark').style,{left:internal?'6%':'6.7%',width:internal?'87.5%':'87.2%',top:a[i]/scanHeight*100+'%',height:(a[i+1]-a[i])/scanHeight*100+'%'});
   }
   let sc=$('scan').querySelector('.scroll');sc.scrollTop=0;sc.scrollLeft=0;
   $('printed').onload=()=>{$('canvas').hidden=false;scale(1);if(!marked)sc.scrollTop=0};
   $('canvas').hidden=true;
   $('scanError').hidden=true;
   $('printed').onerror=()=>{ $('scanError').hidden=false; };
   $('printed').src=assetURL(scanPath(tool,p));
  }
  for(let i=1;i<=tool.pages;i++)$('pages').add(new Option('Страница '+i,i));
  $('pages').onchange=e=>scan(Number(e.target.value));
  $('zoomin').onclick=()=>scale(zoom*1.5);$('zoomout').onclick=()=>scale(zoom/1.5);
  $('verify').onclick=()=>scan(current.page);
  root.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>scan(Number(b.dataset.page)));
  refresh();
}
