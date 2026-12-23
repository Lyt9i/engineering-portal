"use strict";

function showRetainingRings(host,tool,assets,config) {
  const {internal,diagram,bounds,scanHeight,ringNote}=config;
  const part=internal?"отверстия":"вала";
  const notes=Number(Object.keys(bounds).at(-1));
  const rows=assets.rows;
  let current,tab='groove';
  const {root,$,scan}=mountComponent(host,tool,assets,p=>{
    if(current?.page!==p){
      return {title:['','Область применения','Чертёж и варианты исполнения',...Array(notes-3).fill('Размеры'),'Размеры и примечания','Примеры обозначений','Теоретическая масса','Информационные данные'][p]};
    }
    const a=bounds[p],i=current.index;
    return {title:'Строка для '+part+' ⌀ '+current.d+' мм',mark:{
      left:internal?'6%':'6.7%',width:internal?'87.5%':'87.2%',
      top:a[i]/scanHeight*100+'%',height:(a[i+1]-a[i])/scanHeight*100+'%'
    }};
  });
  root.querySelectorAll("[data-notes]").forEach(el=>el.textContent=notes);
  $("purpose").textContent="Эксцентрические кольца для "+(internal?"отверстий":"валов");
  $("count").textContent="("+rows.length+")";
  $("diamLabel").textContent=internal?"Диаметр отверстия":"Диаметр вала (штока)";
  $("diam").setAttribute("aria-label","Диаметр "+part+" в миллиметрах");
  $("examples").textContent=notes+1;
  $("mount").textContent=internal?"в отверстии":"на валу";
  root.querySelector("[data-part]").textContent=part;
  $("notes").onclick=()=>scan(notes);
  $("openText").textContent="Открыть документ · "+tool.pages+" стр.";
  $("filter").placeholder="⌀ "+part;
  const fmt=(x,n=1)=>x==null?'—':x.toLocaleString('ru-RU',{minimumFractionDigits:n,maximumFractionDigits:Math.max(n,3),useGrouping:false});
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
  $('verify').onclick=()=>scan(current.page);
  refresh();
}
