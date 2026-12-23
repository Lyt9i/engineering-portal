"use strict";

// ГОСТ 13942-86, с. 3–7, 9. Размеры в мм, нагрузка в кН, масса одного кольца в г.
componentTypes.set("gost-13942-86", function showRings(host,tool,assets) {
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
  const pdf=assetURL(tool.document);
  root.querySelectorAll("a[download]").forEach(a=>{
    a.href=pdf;
    if(location.protocol==="file:" && !standalone){
      a.target="_blank";a.rel="noopener";a.textContent="Открыть PDF";
    }
  });
  const icons={download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',table:'M3 4h18v16H3zM3 10h18M3 15h18M10 10v10',copy:'M8 8h12v13H8zM15 5V3H4v13h1',expand:'M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6',book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',close:'M5 5l14 14M19 5 5 19'};
  root.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" class="ico" viewBox="0 0 24 24"><path d="'+icons[el.dataset.icon]+'"/></svg>'));
  const fmt=(x,n=1)=>x==null?'—':x.toLocaleString('ru-RU',{minimumFractionDigits:n,maximumFractionDigits:Math.max(n,3),useGrouping:false});
  let current,tab='groove',timer;
  function message(t){clearTimeout(timer);$('toast').hidden=false;$('toast').textContent=t;timer=setTimeout(()=>$('toast').hidden=true,2400)}
  const draw=ringDiagram(root,fmt);
  function table(r){
   for(let id of ['ring','groove'])$(id).setAttribute('aria-pressed',String(tab===id));
   let groove=[
   ['d','d','Диаметр вала',r.d],
   ['d1','d₁','Диаметр канавки',fmt(r.d1)+' <small>0 / −'+fmt(r.tol,2)+'</small>'],
   ['m','m','Ширина канавки',fmt(r.m)+' H13'],
   ['h','h','До торца вала','≥ '+fmt(r.h)],
   ['depth','t','Глубина по радиусу',fmt((r.d-r.d1)/2)],
   ['s','s','Толщина кольца',fmt(r.s)]],
   ring=[['d2','d₂','Внутренний диаметр',fmt(r.d2)+'<small>+'+fmt(r.plus,2)+' / −'+fmt(r.minus,2)+'</small>'],
   ['d3','d₃','Наружный диаметр','≈ '+fmt(r.d3)],
   ['d4','d₄',r.d<=9?'Размер выемки':'Диаметр отверстий',fmt(r.d4)],
   ['s','s','Толщина',fmt(r.s)],
   ['b','b','Ширина сечения','≈ '+fmt(r.b)],
   ['a','a','Ширина ушка',r.a?'≤ '+fmt(r.a):'—'],
   ['l','l','Зазор между концами',r.l?'≈ '+fmt(r.l):'—'],
   ['r2','r₂','Наружный радиус',r.r2?'≤ '+fmt(r.r2):'—'],
   ['r1','r₁','Радиус перехода',r.r1?'≈ '+fmt(r.r1):'—'],
   ['D','D','Габарит при разведении','≥ '+fmt(r.D)],
   ['e','e','Эксцентриситет, справ. ',fmt(r.e)]];
   $('dims').innerHTML=(tab==='ring'?ring:groove).map(([k,s,t,v])=>`<tr data-key="${k}"><td>${s}</td><td>${t}</td><td>${v}</td></tr>`).join('');
   $('info').innerHTML=tab==='groove'?`<strong>Пределы d₁</strong>　${fmt(r.d1-r.tol,2)}…${fmt(r.d1,2)} мм<br>Глубина t = (d − d₁) / 2 рассчитана по номиналам. Для односторонней нагрузки см. вариант с m₁ ≥ m и углом 60° на с. 2.`:
   `<strong>Пределы d₂</strong>　${fmt(r.d2-r.minus,2)}…${fmt(r.d2+r.plus,2)} мм<br>${r.d<=9?'Для d ≤ 9 мм предусмотрены выемки. Размер 2d₄ = '+fmt(r.d4*2)+' мм.':r.d>=170?'Для d ≥ 170 мм размер l₂ ≈ 0,7(b − 2e).':'Для d от 10 до 165 мм есть два варианта ушек. Во втором l₁ ≈ 0,5a.'} См. чертёж на с. 2. Прочерк означает, что размер не задан. При изготовлении допускается корректировать d₃, b, l и r₁.`;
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
    $('empty').innerHTML=`<h2>${!s||isNaN(d)?'Введите диаметр вала в миллиметрах':'Такого диаметра в таблице нет'}</h2><p>${!lower&&!upper?'Выберите табличный размер от 4 до 200 мм.':'Для сравнения можно открыть соседние типоразмеры. Автоматической замены нет.'}</p>`;
    for(let n of [lower,upper].filter(Boolean)){let b=document.createElement('button');b.textContent='⌀ '+n.d+' мм';b.onclick=()=>choose(n.d);$('empty').append(b)}
    return;
   }
   $('name').textContent='Кольцо '+($('steel').selectedIndex?'В'+d+'.60С2А.Кд6.хр':'А'+d)+' ГОСТ 13942-86';
   $('verify').querySelector('span').textContent='Сверить строку · с. '+current.page;
   $('weight').textContent='≈ '+fmt(current.mass,3)+' г';
   $('force').textContent=fmt(current.load,current.load<10?2:current.load>=100?0:1)+' кН';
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
  $('columns').innerHTML=['d','d₁','Откл. d₁','m H13','h ≥','s','d₂','+ d₂','− d₂','d₃ ≈','d₄','b ≈','a ≤','l ≈','r₂ ≤','r₁ ≈','D ≥','e','кН*','г/шт. ≈','Стр.'].map(t=>'<th>'+t+'</th>').join('');
  function catalog(){
   let q=$('filter').value.trim(),found=rows.filter(x=>String(x.d).startsWith(q));
   $('list').innerHTML=found.map(r=>`<tr class="${current===r?'active':''}" data-d="${r.d}">${columns.map(k=>'<td>'+(k==='d'?'<button>⌀ '+r.d+'</button>':k==='page'?r.page:(k==='tol'||k==='minus'?'−':k==='plus'?'+':'')+fmt(r[k],k==='mass'?3:1))+'</td>').join('')}</tr>`).join('')||'<tr><td colspan="21">Совпадений нет</td></tr>';
  }
  $('all').onclick=()=>{$('filter').value='';catalog();$('catalog').showModal();$('catalog').querySelector('.scroll').scrollLeft=0;$('list').querySelector('.active')?.scrollIntoView({block:'center'})};
  $('filter').oninput=catalog;
  $('list').onclick=e=>{let tr=e.target.closest('[data-d]');if(tr){choose(tr.dataset.d);$('catalog').close()}};
  root.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
  const bounds={
   3:[319,370,407,445,483,521,558,616,652,690,729,767,804,840,878,915,953,990,1027],
   4:[368,406,443,481,518,555,593,630,668,705,742,779,816,854,891,929,966,1004,1041],
   5:[375,414,451,489,526,564,601,639,677,714,752,789,827,864,902,939,977,1015],
   6:[381,422,459,496,534,571,609,647,684,722,759,797,834,871,908,946,983,1020,1057],
   7:[373,413,451,488,525,562,600,637,675,712,749]};
  let zoom=1;
  function scale(z){
   zoom=Math.min(5,Math.max(1,z));let landscape=$('pages').value>=2&&$('pages').value<=7;
   $('canvas').style.width=(landscape?100:Math.min(100,65000/$('scan').querySelector('.scroll').clientWidth))*zoom+'%';
   $('zoomin').disabled=zoom>=5;$('zoomout').disabled=zoom<=1;
   if(!$('mark').hidden)$('mark').scrollIntoView({block:'center',inline:'nearest'});
  }
  function scan(p){
   if(!$('scan').open)$('scan').showModal();
   $('pages').value=p;
   let marked=current?.page===p;
   $('scanTitle').textContent=marked?'Строка для вала ⌀ '+current.d+' мм':['','Область применения','Чертёж и варианты исполнения','Размеры','Размеры','Размеры','Размеры','Размеры и примечания','Примеры обозначений','Теоретическая масса','Информационные данные'][p];
   $('mark').hidden=!marked;
   if(marked){
    let a=bounds[p],i=current.index;
    Object.assign($('mark').style,{left:'6.7%',width:'87.2%',top:a[i]/1116*100+'%',height:(a[i+1]-a[i])/1116*100+'%'});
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
});
