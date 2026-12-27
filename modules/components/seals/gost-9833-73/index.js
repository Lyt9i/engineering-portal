"use strict";

componentTypes.set("gost-9833-73", (host,tool,assets)=>{
const {spec,rows,threads,cone,extraFaces}=assets.rows;
// Ссылки на строки имеют вид [страница PDF, центр строки на скане высотой 1800 px].
// Отрицательная координата обозначает правую половину двухколоночной таблицы.
const {root,$,scan}=mountComponent(host,tool,assets,page=>{
 const result={title:'ГОСТ 9833-73 · с. '+page};
 if(!current||page!==source?.[0])return result;
 const y=source[1],two=page>=46&&page<=54;
 result.title=(current.code||'Сечение '+fmt(current.section)+' мм')+' · с. '+page;
 const height=page===55?44:28;
 result.mark={left:two&&y<0?'50%':'4%',width:two?'46%':'92%',top:((Math.abs(y)-height/2)/18)+'%',height:height/18+'%'};
 return result;
});
const allFaces=[...rows,...extraFaces];
for(const r of allFaces)r.section=r.s/10;
const faces=allFaces.filter(r=>r.face).sort((a,b)=>a.s-b.s||a.outer-b.outer);
const fittings=threads.map(t=>({...rows.find(r=>r.code===t.code),...t,section:Number(t.code.slice(-2))/10}));
const fmt=n=>typeof n==='number'?String(+n.toFixed(3)).replace('.',','):n;
const paths={table:'M3 4H21V20H3Z M3 10H21 M3 15H21 M10 10V20',file:'M5 2H14L19 7V22H5Z M14 2V8H19 M9 12H15 M9 16H15',expand:'M9 4H4V9 M15 4H20V9 M4 15V20H9 M15 20H20V15',copy:'M9 8H20V22H9Z M15 5V2H4V16H6',check:'M4 13L9 18L20 6',book:'M12 6Q7 2 2 5V19Q7 16 12 20Q17 16 22 19V5Q17 2 12 6V20',right:'M9 5L16 12L9 19',close:'M5 5L19 19M19 5L5 19',plus:'M4 12H20M12 4V20',minus:'M4 12H20'};
function icon(key){return '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[key]+'"/></svg>'}
root.querySelectorAll('[data-i]').forEach(i=>i.outerHTML=icon(i.dataset.i));
const kinds=['Шток','Поршень','Торец','Фаска','Резьба'],titles=['Шток','Поршень','Торец','Конусная фаска','Резьба'];
function smallDraw(i){
const shapes=[
['M4 5H80V34H55V14H29V34H4Z','M4 37H80V51H4Z',42,25.5,12,11.5],
['M4 5H80V19H4Z','M4 22H29V42H55V22H80V51H4Z',42,30.5,12,11.5],
['M7 4H49V15H27V41H49V52H7Z','M51 4H77V52H51Z',39,28,12,12],
['M37 4H79V34H56L37 15Z','M5 5H34V36H79V51H5Z',41,29,7,7],
['M5 6H49V16L35 33H5Z','M5 35H29V41H51V6H79V51H5Z',43,33,8,8]][i];
return '<svg viewBox="0 0 84 56" aria-hidden="true"><defs>'+pattern('ma'+i,1,6)+pattern('mb'+i,-1,6)+'</defs><g stroke="var(--ink)" stroke-width="1.25" stroke-linejoin="round"><path fill="url(#ma'+i+')" d="'+shapes[0]+'"/><path fill="url(#mb'+i+')" d="'+shapes[1]+'"/>'+(i===4?'<path d="M5 26H32L28 35M5 43H29" fill="none"/>':'')+'<ellipse cx="'+shapes[2]+'" cy="'+shapes[3]+'" rx="'+shapes[4]+'" ry="'+shapes[5]+'" fill="var(--rubber)" stroke="var(--edge)"/></g></svg>'
}
function pattern(id,dir=1,n=10){
return '<pattern id="'+id+'" width="'+n+'" height="'+n+'" patternUnits="userSpaceOnUse"><rect width="100%" height="100%" fill="var(--metal)"/><path d="'+(dir>0?'M0 '+n+'L'+n+' 0':'M0 0L'+n+' '+n)+'" stroke="var(--hatch)" stroke-width="1"/></pattern>'
}
function buttons(id,arr,active,fun){
 const el=$(id);
 el.innerHTML=arr.map((x,i)=>'<button class="'+(id==='kinds'?'kind':'')+'" aria-pressed="'+(i===active)+'" data-idx="'+i+'">'+x+'</button>').join('');
 el.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{fun(i);el.children[i]?.focus({preventScroll:true})});
}
let kind=0,mode=0,view=0,fixed=0,current=rows.find(x=>x.code==='050-056-36'),filter='',drawPage,source,available=[],copyText='';
const coneMode=()=>kind===3,thread=()=>kind===4,radial=()=>kind<2;
function pool(){return coneMode()?cone:thread()?fittings:kind===2&&mode===0?faces:kind===2&&mode===2?allFaces:rows}
function axis(){return mode===2?'code':mode===1?'id':['d','D','outer','section','m'][kind]}
function reset(r,forget=true){
 current=r;
 if(forget)filter='';
 fields();
 refresh();
}
function chooseKind(i){
 if(kind===i)return;
 kind=i;
 if(coneMode()||thread()||!current?.ring){mode=0;view=0}
 if(i===2&&!current?.face)mode=2;
 const list=pool(),r=list.find(x=>current?.code&&x.code===current.code)
  ||list.find(x=>x.section===current?.section&&(!x.code||x.d===50))
  ||list.find(x=>x.d===50)||list[0];
 reset(r);
}
function options(arr,x){return arr.map(([k,label])=>'<option value="'+k+'" '+(String(x)===String(k)?'selected':'')+'>'+label+'</option>').join('')}
function field(id,label,html){return '<div><label for="'+id+'">'+label+'</label>'+html+'</div>'}
function fields(){
 buttons('kinds',kinds.map((k,i)=>smallDraw(i)+'<span><span class="long">'+titles[i]+'</span><span class="short">'+k+'</span></span>'),kind,chooseKind);
 const r=current||pool()[0];
 const labels=['Диаметр штока d','Диаметр цилиндра D','Наружный Ø канавки D₂','Сечение d₂, мм','Резьба штуцера'];
 buttons('modes',coneMode()?['По сечению']:['По посадочному месту','По кольцу','По обозначению'],mode,i=>{if(i!==mode){mode=i;reset(pool().includes(r)&&r[axis()]!=null?r:pool().find(x=>x[axis()]!=null))}});
 $('hint').textContent=coneMode()?'Черт. 23 · Таблица 20':thread()?'Черт. 24 · Таблица 21':radial()?'Радиальное уплотнение':'Закрытая торцевая канавка';
 let html='';
 if(coneMode()||thread()&&mode===0){
  html=field('size',labels[kind],'<select id="size">'+options(pool().map(a=>[a[axis()],fmt(a[axis()])]),r[axis()])+'</select>');
 }else if(mode===2){
  html=field('size','Обозначение кольца','<input id="size" type="search" value="'+r.code+'" placeholder="050-056-36" autocomplete="off">')
 }else{
  html=field('size',(mode===1?'Внутренний Ø кольца d₁':labels[kind])+', мм','<div class="stepper"><button id="prev" aria-label="Предыдущий диаметр">'+icon('minus')+'</button><small>Ø</small><input inputmode="decimal" autocomplete="off" id="size" value="'+fmt(r[axis()])+'"><small>мм</small><button id="next" aria-label="Следующий диаметр">'+icon('plus')+'</button></div>')
 }
 if(!coneMode()&&mode!==2&&!thread())html+=field('section','Сечение d₂, мм','<select id="section"></select>');
 if(radial())html+=field('joint','Соединение','<select id="joint">'+options([[0,'Подвижное'],[1,'Неподвижное']],fixed)+'</select>');
 $('fields').innerHTML=html;
 $('fields').style.gridTemplateColumns=$('fields').children.length===1?'1fr':$('fields').children.length===2?'1fr 1fr':'';
 if($('joint'))$('joint').onchange=e=>{fixed=+e.target.value;refresh()};
 if($('section'))$('section').onchange=e=>{filter=e.target.value;refresh()};
 const q=$('size');
 q.oninput=()=>{refresh()};
 q.onfocus=()=>q.select?.();
 if($('next')){
  function stepper(dir){
   const ns=[...new Set(pool().map(x=>x[axis()]).filter(Number.isFinite))].sort((a,b)=>a-b);
   const v=Number(q.value.replace(',','.'));
   const next=dir>0?ns.find(a=>a>v):ns.reverse().find(a=>a<v);
   if(next!=null){q.value=fmt(next);q.oninput()}
  }
  $('prev').onclick=()=>stepper(-1);$('next').onclick=()=>stepper(1);
  q.onkeydown=e=>{if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();stepper(e.key==='ArrowUp'?1:-1)}};
 }
}
const norm=v=>String(v).replace(/ГОСТ\s*9833[-–—]73/ig,'').replace(/Кольцо/ig,'').replace(/[-—–‑−\s]/g,'').replaceAll('.',',').trim();
function matchCode(input,r){
 const raw=input.replace(/ГОСТ\s*9833[-–—]73/ig,'').replace(/Кольцо/ig,'').trim().replaceAll('.',',');
 const parts=raw.split(/\s*[-—–‑−]\s*|\s+/);
 if(parts.length===1)return norm(r.code)===raw;
 return parts.length===3&&parts.every((x,i)=>/^\d+(,\d+)?$/.test(x)&&+x.replace(',','.')===+r.code.split('-')[i].replace(',','.'));
}
function restriction(r){
 if(radial()){
  const seat=fixed?r.static:r.mobile;
  if(!seat)return 'Для этого типоразмера в приложении указана только неподвижная посадка.';
  if(seat[kind===0?1:0]==null)return 'Значение диаметра канавки в скане неполное или противоречивое. Проверьте строку до применения.';
 }
 if(kind===2&&!r.face)return r.conflict?'В таблице торцевых посадок другое обозначение. Сверьте его с основной таблицей.':'Торцевая посадка для этого кольца в приложении не приведена.';
 return '';
}
function status(r){
 if(coneMode())return '';
 if(!r.ring)return 'Нет в табл. 2–10';
 if(restriction(r))return 'Нет посадки';
 if(radial()&&fixed&&r.checkStatic)return 'Сверить посадку';
 if(r.avoid)return 'Не рекомендуется';
 return r.review?'Сверить d₁':'';
}
function refresh(){
 const q=$('size').value.trim(),key=axis(),v=q.replace(',','.');
 const list=pool();
 available=list.filter(r=>key==='code'?matchCode(q,r):key==='m'?r.m===q:/^\d+(\.\d*)?$/.test(v)&&r[key]===+v);
 if($('prev')){
  $('prev').disabled=!list.some(r=>r[key]!=null&&r[key]<+v);
  $('next').disabled=!list.some(r=>r[key]>+v)
 }
 if($('section')){
   const sizes=[...new Set(available.map(a=>a.section))].sort((a,b)=>a-b);
   const count=sizes.length;
   if(filter&&!sizes.includes(+filter))sizes.push(+filter);
   $('section').innerHTML=options([['','Все'+(count?' ('+count+')':'')],...sizes.map(s=>[s,fmt(s)])],filter);
   $('section').disabled=!sizes.length;
 }
 let items=available.filter(r=>!filter||r.section===+filter);
 const prev=current;
 current=items.includes(prev)?prev:items.find(a=>a.section===prev?.section&&!restriction(a))
   ||items.find(a=>a.s===36&&!restriction(a))||items.find(a=>!restriction(a)&&!a.avoid)
   ||items.find(a=>!restriction(a))||items[0];
 if(view===2&&!current?.ring)view=0;
 const valid=!!current;
 $('message').hidden=valid;$('work').hidden=!valid;
 $('size').setAttribute('aria-invalid',!valid);
 $('message').textContent=q?'Точного совпадения нет. Измените запрос или откройте список типоразмеров.':'Введите размер или выберите кольцо из списка.';
 $('copy').disabled=!valid;
 $('copy').innerHTML=icon('copy')+'Копировать';
 $('outLabel').textContent=coneMode()?'Конусная фаска':'Типоразмер кольца';
 $('code').textContent=!valid?'—':coneMode()?'d₂ = '+fmt(current.section)+' мм':current.code;
 copyText=!valid?'':coneMode()?'ГОСТ 9833-73, табл. 20, d₂ = '+fmt(current.section)+' мм, G ≤ '+fmt(current.G)+', M = '+fmt(current.M)+' ±0,1, R ≤ '+fmt(current.R)+', S ≥ '+fmt(current.S)+' мм':'Кольцо '+current.code+' ГОСТ 9833-73';
 $('advice').hidden=true;
 if(valid)renderDetail();
 $('resultTitle').textContent=coneMode()?'Сечения колец':valid?'Совпадения по размеру ('+items.length+')':'Для сравнения';
 const nearby=['d','D','id','outer'].includes(key)&&Number.isFinite(+v)&&q?
   list.filter(x=>x[key]!=null&&(!filter||x.section===+filter)).sort((a,b)=>Math.abs(a[key]-v)-Math.abs(b[key]-v)).slice(0,5):[];
 $('results').innerHTML=table(coneMode()?cone:valid?items:nearby);
 $('more').hidden=coneMode();$('total').textContent='('+pool().length+')';$('allLabel').textContent=coneMode()?'Сечения ':'Типоразмеры ';

}
function table(list){
 if(!list.length)return '<p class="blank">Выберите типоразмер в каталоге</p>';
 const c=list[0].G!=null,th=list.every(r=>r.m)&&thread();
 const headings=c?['Сечение d₂','G, макс.','M','R, макс.','S, мин.']:['Типоразмер',th?'Резьба':kind===2?'Канавка d₄':'Шток d',th?'d₅':kind===2?'Канавка D₂':'Цилиндр D','Кольцо d₁','Сечение d₂'];
 return '<table aria-label="Размеры в миллиметрах"><thead><tr>'+headings.map((s,i)=>'<th class="'+(i===1||i===2?'detailed':'')+'">'+s+'</th>').join('')+'<th></th></tr></thead><tbody>'+list.map(r=>'<tr data-code="'+(c?r.section:r.code)+'" aria-current="'+(r===current)+'"><td><button>'+(c?fmt(r.section):r.code)+'</button>'+(status(r)?'<small class="flag">'+status(r)+'</small>':'')+'</td>'+(c?[r.G,r.M,r.R,r.S]:[th?r.m:kind===2?r.inner:r.d,th?r.d5:kind===2?r.outer:r.D,r.id,r.section]).map((v,i)=>'<td class="'+(i<2?'detailed':'')+'">'+fmt(v??'—')+'</td>').join('')+'<td>'+icon(r===current?'check':'right')+'</td></tr>').join('')+'</tbody></table>';
}
root.addEventListener('click',e=>{
 const tr=e.target.closest('tr[data-code]');if(!tr)return;
 const r=pool().find(a=>(a.code||String(a.section))===tr.dataset.code);
 if(!r)return;
 if($('modal').open)$('modal').close();
 if(mode===1&&r.id==null)mode=2;
 reset(r,!!filter&&+filter!==r.section);
 if($('work').getBoundingClientRect().top<0||$('work').getBoundingClientRect().top>innerHeight*.6)$('work').scrollIntoView({block:'start'});
});
function dimensions(r){
 const p=kind===1,row=spec[r.s]||{};
 if(!radial()||restriction(r))return row;
 // В таблицах 2–10 приложения пары идут в порядке d₃ и D₁.
 // Третье значение указывает ширину для строк с отдельной ячейкой b.
 const seat=fixed?r.static:r.mobile;
 const diam=seat[p?0:1],t=Number(((p?r.D-diam:diam-r.d)/2).toFixed(3));
 return {p,diam,t,b:seat[2]??row.b[fixed],R:row.R,angle:p&&r.s===30?'0–15°':'0–5°'};
}
function renderDetail(){
 const r=current,a=dimensions(r),{p,diam,t,b,R,h}=a;
 let dims=[],note='',title='Размеры посадки';
 source=radial()?r.radial:kind===2?r.face||r.conflict||r.ring:thread()?r.thread:r.cone;
 drawPage=radial()?spec[r.s].draw:kind===2?spec[r.s].front:thread()?56:55;
 if(view===2){source=r.ring;drawPage=3}
 const unavailable=view===2?(r.id==null?'Уточните внутренний диаметр d₁ по контрольному экземпляру ГОСТа.':''):restriction(r);
 const warnings=[];
 if(r.avoid)warnings.push('ГОСТ не рекомендует применять этот типоразмер. <button data-page="'+r.avoid+'">Примечание на с. '+r.avoid+'</button>');
 if(r.review)warnings.push(r.review);
 if(radial()&&fixed&&view!==2&&r.checkStatic)warnings.push(r.checkStatic);
 if(!coneMode()&&!r.ring)warnings.push('Обозначение приведено только в приложении. Размеров свободного кольца в основной части нет.');
 if(r.conflict&&kind===2)warnings.push('Обозначения в исходных таблицах расходятся.');
 $('advice').hidden=!warnings.length;
 $('advice').innerHTML=warnings.join(' ');
 if(unavailable){
   title=view===2?'Требуется сверка':'Посадка не определена';
   note='Автоматический расчёт отключён.'+(view!==2&&r.id!=null?' Размеры кольца доступны на вкладке «Кольцо».':'');
 }else if(view===2){
   title='Размеры кольца';
   dims=[['d₁','Внутренний диаметр',r.id,'0 / −'+fmt(r.tol)],['d₂','Диаметр сечения',r.section,r.s<=25?'±0,10':r.s<=46?'+0,20 / −0,10':r.s<=75?'+0,30 / −0,15':'+0,30 / −0,20'],['dₙ','Наружный диаметр',fmt(r.id+2*r.section),'по номиналам'],['d','Диаметр штока',r.d],['D','Диаметр цилиндра',r.D]];
   note='Кольцо в свободном состоянии. Допуск d₂ указан для группы точности 2 по <button data-page="3">таблице 1</button>. Наружный диаметр равен d₁ + 2d₂.';
 }else if(radial()){
  dims=[[p?'D':'d',p?'Диаметр цилиндра':'Диаметр штока',p?r.D:r.d],[p?'d₃':'D₁','Диаметр канавки',fmt(diam)+(p?' h9':' H9')],['b','Ширина канавки',fmt(b)+' H13'],['t','Глубина по радиусу',t],['R','Радиус у дна',R],['α','Наклон стенок',a.angle]];
  note='По номиналам t = '+(p?'(D − d₃)':'(D₁ − d)')+' / 2. Радиус кромки до 0,2 мм. Без защитных колец. <button data-page="24">Допуски</button> · <button data-page="25">Шероховатость</button>';
 }else if(kind===2){
  dims=[['d₄','Внутренний диаметр',r.inner+' h13'],['D₂','Наружный диаметр',r.outer+' H11'],['h','Глубина канавки',h,'+0,1 / 0'],['b','Ширина по радиусу',(r.outer-r.inner)/2],['R','Радиус у дна',R]];
  note='Закрытая канавка. Ширина b = (D₂ − d₄) / 2 по номиналам. Радиус кромки до 0,2 мм. <button data-page="25">Шероховатость</button>';
 }else if(thread()){
  title='Резьбовое соединение';
  dims=[['d','Резьба',r.m],['d₅','Диаметр расточки',fmt(r.d5)+' H11'],['d₆','Диаметр фаски',fmt(r.d6)+' H11'],['d₇','Диаметр проточки',fmt(r.d7)+' h11'],['d₈','Диаметр бурта',r.d8],['b','Ширина проточки',fmt(r.b)+' H13'],['h','Глубина расточки',fmt(r.h)+' H13']];
  note='Геометрия штуцера и отверстия приведена на <button data-page="56">чертеже 24</button>.';
 }else{
  title='Размеры фаски';
  dims=[['d₂','Диаметр сечения',r.section],['G','Разность диаметров, макс.',r.G],['M','Размер фаски',fmt(r.M)+' ±0,1'],['R','Радиус, не более',r.R],['S','Ширина, не менее',r.S],['α','Угол фаски','45°']];
  note='Таблица 20 задаёт размеры по сечению. Для выбора типоразмера кольца нужен уплотняемый диаметр.';
 }
 $('drawTitle').textContent=view===2?'Свободное кольцо':coneMode()?'Конусная фаска':'Кольцо и посадка';
 $('valTitle').textContent=title;
 $('dims').innerHTML=dims.map(([k,n,v,sub])=>'<div class="dim" data-key="'+k+'"><span class="sym">'+k+'</span><span>'+n+'</span><b>'+fmt(v)+(sub?'<small>'+sub+'</small>':'')+'</b></div>').join('');
 $('note').innerHTML=note;
 $('verify').innerHTML=icon('book')+'Сверить строку · с. '+source[0];
 buttons('views',coneMode()?['В сборе','Фаска']:['В сборе',thread()?'Штуцер':'Канавка',...(r.ring?['Кольцо']:[])],view,i=>{view=i;renderDetail()});
 $('expand').disabled=!!unavailable;
 $('sheet').innerHTML=unavailable?'<p class="blank">'+unavailable+'</p>':art(r,a,host.clientWidth<=640);
}

const ringCache=new Map();
function renderRubber(r){
 // Ортогональная проекция круглого жгута, нормали к поверхности и матовый блик.
 const w=Math.min(34,Math.max(7,148*r.section/(r.id+2*r.section)));
 const key=w.toFixed(2);if(ringCache.has(key))return ringCache.get(key);
 const cv=document.createElement('canvas');cv.width=960;cv.height=660;
 const ctx=cv.getContext('2d'),img=ctx.createImageData(960,660),px=img.data;
 const A=148-w,B=A*.57;
 for(let j=0;j<660;j++)for(let i=0;i<960;i++){
  const x=i/3-160,y=j/3-110;
  const len=Math.hypot(x/A,y/B);
  if(Math.abs(len-1)>(w+2)/B)continue;
  let a=Math.atan2(y/B,x/A);
  for(let k=0;k<4;k++){
   let c=Math.cos(a),s=Math.sin(a);
   a-=((B*B-A*A)*s*c+A*x*s-B*y*c)/((B*B-A*A)*(c*c-s*s)+A*x*c+B*y*s);
  }
  const ca=Math.cos(a),sa=Math.sin(a),dx=x-A*ca,dy=y-B*sa;
  const z=(dx*B*ca+dy*A*sa)/(Math.hypot(B*ca,A*sa)*w);
  if(Math.abs(z)>1)continue;
  const nz=Math.sqrt(1-z*z),nx=dx/w,ny=dy/w;
  const soft=Math.max(0,-.25*nx-.86*ny+.44*nz),shine=Math.max(0,-.23*nx-.54*ny+.81*nz);
  const grain=((Math.sin(i*17+j*327)*4365)%1)*5;
  let v=11+30*soft+39*shine**10+12*Math.max(0,.82*nx+.5*ny+.27*nz)**4+grain+9*(1-nz)**3;
  const at=(j*960+i)*4;px[at]=v*.91;px[at+1]=v;px[at+2]=v*1.03;px[at+3]=255;
 }
 ctx.putImageData(img,0,0);
 const src=cv.toDataURL();if(ringCache.size>=6)ringCache.clear();ringCache.set(key,src);return src
}
function art(r,a,mobile=false){
 const {p,diam,t,b,R,h}=a,assembly=view===0,free=view===2;
 const path=(d,fill='none',cl='shape')=>`<path d="${d}" class="${cl}" fill="${fill}"/>`;
 const metal=(d,num=1)=>path(d,'url(#steel'+num+')');
 const axis=()=>path('M18 275H444','none','axis');
 const rubber=(x,y,w,h)=>`<ellipse cx="${x}" cy="${y}" rx="${w/2}" ry="${h/2}" fill="url(#seal)" stroke="var(--edge)" stroke-width="2"/><ellipse cx="${x}" cy="${y}" rx="${w*.41}" ry="${h*.41}" fill="url(#rubberHatch)"/>`;
 const label=(x,y,s,cl='caption')=>`<text x="${x}" y="${y}" text-anchor="middle" class="${cl}">${s}</text>`;
 const group=(key,parts)=>`<g class="measure" data-key="${key}">${parts}</g>`;
 const arrows=(x,y,X,Y,both=true)=>`<path d="M${x} ${y}L${X} ${Y}" ${both?'marker-start="url(#arrow)"':''} marker-end="url(#arrow)"/>`;
 function horizontal(key,x,X,y,Y,s){
  return group(key,`<path d="M${x} ${Y}V${y-8}M${X} ${Y}V${y-8}"/>`+arrows(x,y,X,y)+label((x+X)/2,y-9,s,''))
 }
 function vertical(key,x,y,Y,X,s){
  return group(key,`<path d="M${X} ${y}H${x+(X<x?8:-8)}"/>`+arrows(x,Y,x,y,false)+`<g transform="translate(${x-8} ${(Y+y)/2}) rotate(-90)">${label(0,0,s,'')}</g>`)
 }
 function lead(key,x,y,u,v,s){
  return group(key,arrows(u,v,x,y,false)+`<path d="M${u} ${v}h${u<x?-74:74}"/>`+label(u+(u<x?-37:37),v-8,s,''))
 }
 const pressure=(x,y,X,Y)=>`<g stroke="var(--fluid)" stroke-width="2" fill="none"><path d="M${x} ${y}L${X} ${Y}l${X===x?'-5 8':'-8 -5'}M${X} ${Y}l${X===x?'5 8':'-8 5'}"/></g>`;
 let drawing='',caption='';
 if(free){
  const ro=113,ri=ro*r.id/(r.id+2*r.section);
  drawing=`<circle class="ring-face" cx="181" cy="158" r="${(ro+ri)/2}" fill="none" stroke="url(#black)" stroke-width="${ro-ri}"/>`+path('M34 158H333M181 22V292M365 32V286','none','axis');
  drawing+=group('d₁',arrows(181-ri,158,181+ri,158)+label(181,147,'d₁ = '+fmt(r.id),''));
  drawing+=vertical('dₙ',37,45,271,181,'dₙ = '+fmt(r.id+2*r.section)).replace('M181 45','M181 271H29 M181 45').replace('<path d="M37 271','<path marker-start="url(#arrow)" d="M37 271');
  drawing+=`<rect x="${365-(ro-ri)/2}" y="${45+(ro-ri)/2}" width="${ro-ri}" height="${ro+ri}" fill="url(#black)"/>`;
  for(let y of [45+(ro-ri)/2,271-(ro-ri)/2])drawing+=rubber(365,y,ro-ri,ro-ri);
  drawing+=lead('d₂',365,45+(ro-ri)/2,408,104,'d₂ = '+fmt(r.section)).replace('h74','h38').replace('x="445"','x="417"');
  caption='Вид спереди и сечение';
 }else if(radial()){
  const w=120*b/(r.section*1.25),l=230-w/2,u=230+w/2,H=84*t/(r.section*.84);
  const floor=150-H/2,land=150+H/2-9,run=land+9;
  const y=v=>p?300-v:v;
  let main=metal(`M78 56H382L377 84L382 109V${land}H${u+4}Q${u} ${land} ${u} ${land-4}V${floor+14}Q${u} ${floor} ${u-14} ${floor}H${l+14}Q${l} ${floor} ${l} ${floor+14}V${land-4}Q${l} ${land} ${l-4} ${land}H78L83 138L78 113Z`);
  if(assembly){
   main+=metal(`M65 ${run}H395L390 218L395 248H65L70 216Z`,2);
   main+=rubber(230,150,Math.min(w-4,H*(r.section/t)**2*.9),H);
   main+=pressure(88,land+4.5,155,land+4.5);
  }else main+=path(`M64 ${run}H394`,'none','axis');
  drawing=(p?`<g transform="translate(0 300) scale(1 -1)">${main}</g>`:main)+axis();
  drawing+=horizontal('b',l,u,32,y(floor+12),'b = '+fmt(b)+' H13');
  drawing+=vertical(p?'D':'d',45,y(run),275,78,(p?'D = ':'d = ')+fmt(p?r.D:r.d));
  drawing+=vertical(p?'d₃':'D₁',435,y(floor),275,u-10,(p?'d₃ = ':'D₁ = ')+fmt(diam));
  drawing+=group('t',`<path d="M${u} ${y(floor)}H352 M${u} ${y(run)}H352"/>`+arrows(345,y(floor),345,y(run))+`<g transform="translate(336 150) rotate(-90)">${label(0,0,'t = '+fmt(t),'')}</g>`);
  if(!assembly)drawing+=lead('R',l+6,y(floor+3),137,y(84),'R '+fmt(R))+lead('α',l,y(157),132,y(143),'α '+a.angle);
  caption=assembly?(p?'Поршень в гильзе':'Шток в корпусе'):(p?'Канавка на поршне':'Канавка в корпусе');
 }else if(kind===2){
  const x=265-108*h/((r.outer-r.inner)/2);
  drawing=metal(`M88 46H265V92H${x+12}Q${x} 92 ${x} 104V188Q${x} 200 ${x+12} 200H265V248H88L94 170L88 128Z`)+axis();
  if(assembly)drawing+=metal('M265 46H361L356 150L361 248H265Z',2)+rubber((x+265)/2,146,265-x,96)+pressure(265,240,265,206);
  drawing+=horizontal('h',x,265,30,102,'h = '+fmt(h))+vertical('d₄',47,200,275,x+10,'d₄ = '+r.inner)+vertical('D₂',420,92,275,x+10,'D₂ = '+r.outer)+group('b',arrows(321,92,321,200)+`<path d="M265 200H332"/>`+label(318,151,'b = '+fmt((r.outer-r.inner)/2),''));
  if(!assembly)drawing+=lead('R',x+3,96,152,70,'R '+fmt(R));
  caption='Торцевая канавка';
 }else if(thread()){
  drawing=metal('M60 164H163L170 172V190H257V52H365L360 147L365 252H60L66 209Z',2)+path('M60 183H162L170 164')+axis();
  if(assembly)drawing+=metal('M60 50H257V86L208 128H148V163H60Z')+path('M60 143H147')+rubber(223,156,68,68);
  drawing+=horizontal('b',170,257,31,190,'b = '+fmt(r.b))+vertical('d₈',415,52,275,365,'d₈ = '+r.d8)+vertical('d₇',303,190,275,248,'d₇ = '+fmt(r.d7))+vertical('d',39,164,275,60,r.m);
  if(assembly)drawing+=horizontal('h',148,257,82,128,'h = '+fmt(r.h));
  caption=assembly?'Резьбовое соединение':'Проточка на штуцере';
 }else{
  drawing=metal('M72 55H156V191H390V245H72L79 154Z',2)+metal('M156 55H390V180H264L156 72Z')+axis();
  if(assembly)drawing+=rubber(191,156,70,70)+lead('d₂',194,164,217,232,'d₂ = '+fmt(r.section));
  drawing+=horizontal('S',156,264,31,180,'S ≥ '+fmt(r.S))+vertical('G',420,180,275,390,'d + G')+vertical('d',42,191,275,156,'d');
  drawing+=group('M',arrows(318,72,318,191)+'<path d="M156 72H330"/>'+label(324,130,'M = '+fmt(r.M),''));
  drawing+=lead('α',224,140,246,106,'45°');
  caption='Уплотнение по фаске';
 }
 const showRing=!mobile&&!!r.ring&&r.id!=null;
 const left=showRing?`<g transform="translate(9 45) rotate(-16 160 110)"><ellipse cx="160" cy="119" rx="131" ry="76" stroke="#132523" stroke-width="22" opacity=".19" filter="url(#soft)" fill="none"/><image class="rubber-view" href="${renderRubber(r)}" width="320" height="220"/></g>${label(170,317,'Кольцо '+r.code)}`:'';
 return `<svg class="${coneMode()?'cone-art':''}" role="img" aria-label="${caption}, размеры в миллиметрах" viewBox="0 0 ${showRing?800:460} 344" xmlns="http://www.w3.org/2000/svg"><defs>${pattern('steel1')}${pattern('steel2',-1)}
 <pattern id="rubberHatch" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0L8 8M0 8L8 0" stroke="var(--edge)" opacity=".42" stroke-width=".8"/></pattern>
 <linearGradient id="black" x2="0.35" y2="1"><stop stop-color="#46504e"/><stop offset="1" stop-color="#0d1311"/></linearGradient>
 <radialGradient id="seal" cx=".35" cy=".2" r=".9"><stop stop-color="var(--rubber)"/><stop offset="1" stop-color="#096448"/></radialGradient>
 <filter id="soft" x="-35%" y="-50%" width="170%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
 <marker id="arrow" orient="auto-start-reverse" markerWidth="9" markerHeight="7" refX="8" refY="3.5" markerUnits="userSpaceOnUse"><path fill="var(--blue)" d="M0 1L8 3.5L0 6L2 3.5Z"/></marker>
 </defs>${left}<g transform="translate(${showRing?340:0} 0)">${drawing}${label(230,317,caption)}</g></svg>`;
}

function openModal(title,content,wide=false){
 $('modalName').textContent=title;
 $('modal').style.width=wide?'1220px':'920px';
 $('inside').innerHTML=content;
 if(!$('modal').open)$('modal').showModal();
}
$('close').onclick=()=>$('modal').close();
$('modal').addEventListener('close',()=>{$('inside').replaceChildren()});
$('modal').onclick=e=>{if(e.target===$('modal'))$('modal').close()};
$('verify').onclick=()=>scan(source[0]);
$('original').onclick=()=>scan(drawPage);
$('note').onclick=$('advice').onclick=e=>{if(e.target.dataset.page)scan(+e.target.dataset.page)};
$('expand').onclick=()=>openModal($('drawTitle').textContent,'<div class="sheet">'+art(current,dimensions(current),false).replace(/(id="|url\(#)(steel1|steel2|black|rubberHatch|seal|arrow|soft)/g,'$1zoom$2')+'</div>',true);
function browse(){
 const c=coneMode();
 openModal(c?'Сечения для фаски':thread()?'Кольца для резьбовых соединений':'Типоразмеры колец','<div class="search"><input type="search" id="filter" placeholder="'+(c?'Сечение':thread()?'Резьба или обозначение':'Диаметр или обозначение')+'" aria-label="Поиск по выборке">'+(!c&&!thread()?'<select id="sort" aria-label="Фильтр по сечению"><option value="">Все сечения</option>'+cone.map(r=>'<option>'+fmt(r.section)+'</option>').join('')+'</select>':'')+'</div><div class="tablearea" id="catalog"></div>');
 function search(){
  const q=norm($('filter').value).toLowerCase().replace('м','m').replace('.',',').replace(/[xх]/,'×');
  const sec=$('sort')?.value;
  $('catalog').innerHTML=table(pool().filter(a=>(!sec||fmt(a.section)===sec)&&[a.code,a.d,a.D,a.inner,a.outer,a.id,a.section,a.m].some(s=>s!=null&&norm(fmt(s)).toLowerCase().includes(q))));
 }
 $('filter').oninput=search;if($('sort'))$('sort').onchange=search;search();$('filter').focus()
}
$('more').onclick=$('all').onclick=browse;
let timer;
$('copy').onclick=async()=>{
 const v=copyText;
 try{await navigator.clipboard.writeText(v)}
 catch{
  const area=document.createElement('textarea');area.value=v;root.append(area);area.select();
  const ok=document.execCommand('copy');area.remove();
  if(!ok){openModal('Скопируйте обозначение','<div class="search"><input id="manual" readonly></div>');$('manual').value=v;$('manual').select();return}
 }
 if(copyText!==v)return;
 $('copy').innerHTML=icon('check')+'Скопировано';
 clearTimeout(timer);timer=setTimeout(()=>$('copy').innerHTML=icon('copy')+'Копировать',1600);
};
function light(key){
 root.querySelectorAll('#work [data-key]').forEach(x=>x.classList.toggle('hot',x.dataset.key===key))
}
$('work').onpointerover=e=>light(e.target.closest('[data-key]')?.dataset.key);
$('work').onpointerleave=()=>light(null);
let narrow=host.clientWidth<=640;
new ResizeObserver(()=>{
 const small=host.clientWidth<=640;
 if(host.clientWidth&&small!==narrow){narrow=small;if(current)renderDetail()}
}).observe(host);
reset(current);
});
