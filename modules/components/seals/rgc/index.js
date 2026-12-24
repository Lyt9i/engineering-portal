'use strict';
componentTypes.set("rgc-seals",(host,tool,assets)=>{
const root=host.attachShadow({mode:"open"});
const style=document.createElement("style");
style.textContent=assets.css;
root.innerHTML=assets.template;
root.prepend(style);
// Строка RGC: индекс, рабочий Ø, посадочный Ø, B, страница PDF, отметка *, доп. параметр.
// Для O используются сечение и глубина H, для G4 и G4L — толщина S вместо посадочного Ø.
const {db,pages,info}=assets.rows;
db.G5=[['G5',null,null,null,pages.G5]];
const $=s=>root.querySelector(s), $$=s=>[...root.querySelectorAll(s)];
$('#standard').textContent=tool.standard;
const fmt=v=>typeof v==='number'?v.toLocaleString('ru-RU',{useGrouping:false,maximumFractionDigits:6}):v;
const round=n=>Math.round(n*1e6)/1e6;
const parts=[
 ['Манжеты штока','rod',156,180,'UR RG1 RG17 UR/P','Манжеты',2],
 ['Уплотнения штока','rod',161,210,'R2 R4 RB GR5','Уплотнения',3],
 ['Направляющие поршня','bore',120,382,'G1 G4 G4L','Направляющие',6],
 ['Уплотнения поршня','bore',120,418,'P1 P2 P20 P4 P40 P6 P60 GP5','Поршень',7],
 ['Грязесъёмники','rod',240,143,'WR WRS W50 W52','Грязесъёмники',1],
 ['Направляющие штока','rod',239,244,'G2 G4 G4L','Направляющие',4],
 ['Уплотнение крышки','bore',281,255,'O G5','Крышка',5],
 ['Уплотнение хвостовика','tail',228,387,'O','Хвостовик',8],
 ['Компактное уплотнение поршня','bore',280,418,'PBM','Компактное',9]
].map(([title,key,x,y,codes,short,order],i)=>({title,key,x,y,codes:codes.split(' '),short,order,i}));
const profiles={
 UR:'M6 7H30L39 4 43 9 37 15Q29 19 38 24L43 28 39 34 29 30H6Z',
 'UR/P':'M6 7H29L38 4 42 10 36 16Q32 20 38 24L42 28 38 34 29 30H16V23H6Z',
 RG1:'M5 8H23L39 4 42 11 22 17Q18 19 22 21L42 27 38 34 23 30H5Z',
 RG17:'M5 6H21L25 8 39 4 44 10 22 17Q19 19 22 21L42 27 38 34 22 30H15L11 32 5 30Z',
 R2:'M11 18H39V28H29L26 34 11 30Z', R4:'M11 18H39V32L11 29Z',
 RB:'M6 7H22L36 3 39 9 25 15 26 19 43 25 39 32 21 29H17V20H6Z',
 GR5:'M16 5H34L29 32H16Z',GP5:'M16 5H30L34 32H16Z',
 G1:'M4 13H46V25H4Z',G2:'M4 13H46V25H4Z',G4:'M3 14H47V24H3Z',G4L:'M7 12H43Q47 12 47 16V22Q47 26 43 26H7Q3 26 3 22V16Q3 12 7 12Z',
 P1:'M10 6H40V18H10Z',P2:'M10 7L16 4 25 7 34 4 40 7V19H10Z',P4:'M10 7Q11 4 14 4H36Q39 4 40 7V19H10Z',
 P6:'M10 8L16 5 24 8 32 5 40 8 37 18H13Z',
 PBM:'M11 9H18L21 5 25 8 29 5 32 9H39V29H31L25 26 19 29H11Z',
 WR:'M5 27 20 17V6H42V26H22L5 33Z',WRS:'M4 27 17 20V12H26V5H42V27H22L4 33Z',
 W50:'M10 19H40V33H32L30 29H20L18 33H10Z',W52:'M10 19H40V32H10Z',
 G5:'M32 6H39V32H32Z'
};
const ring=(x,y,r)=>'<circle class="black" cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
function icon(k){
 let p=profiles[k]||profiles[k.slice(0,-1)], more='', cls='';
 if(['P1','P2','P4','P6'].includes(k))more='<path class="black" d="M14 19h22v14H14Z"/>';
 if(['P20','P40','P60'].includes(k))more=ring(25,27,8);
 if(['UR','UR/P'].includes(k))more=ring(34,19,8);
 if(['RB','UR/P'].includes(k))more+='<path class="grey" d="M6 22h10v9H6Z"/>';
 if(['W50','W52','R2','R4'].includes(k))more=ring(25,11,8);
 if(k==='O')more=ring(25,19,13);
 if(k==='G5'){cls='gold';more=ring(19,19,11)}
 if(['GR5','GP5','G1','G2'].includes(k))cls='black';
 if(k==='PBM'){cls='black';more='<path d="M4 9H15V29H10V16H4ZM46 9H35V29H40V16H46Z"/><path class="grey" d="M1 7H13V12H6V18H1ZM49 7H37V12H44V18H49Z"/>'}
 return '<svg class="shape" viewBox="0 0 50 38" aria-hidden="true">'+(p?'<path class="'+cls+'" d="'+p+'"/>':'')+more+'</svg>';
}
const label={bore:'гильзы',rod:'штока',tail:'хвостовика',piston:'поршня'};
const working=$('#working'),pressure=$('#pressure'),piston=$('#piston');
working.add(new Option('Не задано',''));
for(const option of pressure.options)working.add(option.cloneNode(true));
working.add(new Option('Другое…','custom'));
const fields=$$('form input'),controls=[...fields,working,pressure];
let autoPiston=true;
const storageKey='cuberpress-rgc-10.1';
const kit=new Map();
const itemKey=(part,k,row)=>JSON.stringify([part.key,k,...row.slice(0,4)]);
try{
 const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');
 for(const field of controls){
  const value=saved.fields?.[field.id];
  if(typeof value!=='string'||value.length>80)continue;
  if(field===working&&value&&value!=='custom'){
   working.value=String(Number(value.replace(',','.')));
   if(!working.value){
    working.value='custom';
    $('#manualPressure').value=value;
   }
  }else if(!field.options||[...field.options].some(o=>o.value===value))field.value=value;
 }
 autoPiston=typeof saved.autoPiston==='boolean'?saved.autoPiston:!piston.value;
 if(Array.isArray(saved.items)){
  const catalog=new Map();
  for(const p of parts)for(const k of p.codes)for(const row of db[k])catalog.set(itemKey(p,k,row),{p,k,row});
  for(const {id,qty} of saved.items){
   if(catalog.has(id)&&Number.isInteger(qty)&&qty>0&&qty<=999999)kit.set(id,{...catalog.get(id),qty});
  }
 }
}catch{$('#storageError').hidden=false}
function save(){
 const fields=Object.fromEntries(controls.map(f=>[f.id,f.value]));
 const items=Array.from(kit,([id,{qty}])=>({id,qty}));
 try{localStorage.setItem(storageKey,JSON.stringify({fields,items,autoPiston}))}
 catch{$('#storageError').hidden=false}
}
let dims={},invalid=false,listMode=false,matched=[],pdfURL;
function read(){
 const d={},bad=new Set(),messages=[];
 const custom=working.value==='custom';
 $('#customPressure').hidden=!custom;
 if(working.value&&!custom)d.working=+working.value;
 function error(key,msg){bad.add(key);messages.push(msg)}
 for(const field of fields){
  if(field===piston&&autoPiston)continue;
  if(field.id==='manualPressure'&&!custom)continue;
  const v=field.value.trim().replace(',','.');
  if(!v&&field.id==='manualPressure')error(field.id,'Введите рабочее давление в МПа.');
  if(!v) continue;
  if(!/^(?:\d+(?:\.\d{0,6})?|\.\d{1,6})$/.test(v)||!Number.isFinite(+v)||+v<=0||+v>1e6)error(field.id,'Проверьте поле «'+field.getAttribute('aria-label')+'». Введите положительное число до 1 000 000.');
  else d[field.id==='manualPressure'?'working':field.id]=+v;
 }
 if(autoPiston){
  const D=d.bore;
  const inTable=D<=30||(D>=31&&D<=80)||(D>=81&&D<=125)||D>=126;
  if(inTable){
   const E=guideRange('G1',D)[0];
   if(D>2*E)d.piston=round(D-2*E);
  }
  piston.value=d.piston?fmt(d.piston):'';
 }
 if([...pressure.options].some(o=>+o.value===d.working))pressure.value=d.working;
 if(d.piston>=d.bore)error('piston','Наружный диаметр поршня должен быть меньше внутреннего диаметра гильзы.');
 if(d.rod>=d.bore||d.rod>=d.piston)error('rod','Шток должен быть тоньше поршня и проходить в гильзу.');
 if(d.tail>=d.rod||d.tail>=d.piston||d.tail>=d.bore)error('tail','Для этой схемы хвостовик должен быть тоньше штока и поршня.');
 if(d.piston&&d.bore&&d.piston<d.bore)d.gap=round((d.bore-d.piston)/2);
 fields.forEach(f=>f.setAttribute('aria-invalid',bad.has(f.id)));
 $('#error').hidden=!bad.size;$('#error').textContent=messages.join(' ');
 invalid=!!bad.size;
 return d;
}
// RGC 10.1, table 2 for each series. Columns are 16, 25, 32, 40, 50 and 60 MPa.
const E1={4.2:[.65,.60,.55,.50,.35,.30],6.3:[.80,.75,.70,.65,.50,.45],8.1:[1.10,1,.95,.85,.70,.60]};
const plain={2.2:[.30,.20,.15],3.2:[.35,.25,.20],4.2:[.40,.30,.25,.20],6.3:[.50,.40,.30,.25],8.1:[.60,.50,.40,.30],9.5:[.70,.60,.50,.40]};
const protectedGap={3.2:[.50,.40,.35,.20],4.2:[.60,.50,.45,.40,.20],6.3:[.75,.65,.55,.50,.30],8.1:[.90,.80,.70,.60,.40]};
function gapRange(k,r){
 const [,D,,B,,,extra]=r;
 const col=pressure.selectedIndex;
 if(k==='PBM')return [0,col>3?0:D<70?.75:D<100?.85:D<130?1:D<180?1.25:1.5];
 if(k==='P1')return [0,E1[B][col]];
 if(k.startsWith('P')){
  const index=col+Number(k==='P6'||k==='P60');
  const max=extra?protectedGap[B][index]:plain[B][index];
  return [0,max||0];
 }
 if(['G1','G4','G4L'].includes(k))return guideRange(k,dims.bore||D);
}
// RGC № 10.1, G1, таблица 2 на стр. 51 PDF. Зазоры радиальные.
function guideRange(k,v){
 const i=v<=30?0:v<=80?1:v<=125?2:v<=250?3:4;
 return [(k==='G4'?[.1,.15,.2,.25,.3]:[.2,.25,.3,.35,.4])[i],(k==='G4L'?[.35,.55,.85,1.2,1.8]:[.3,.45,.7,1,1.5])[i]];
}
const universal=k=>k==='G4'||k==='G4L';
const ref=k=>['O','G5','G4','G4L'].includes(k);
function filter(k,part){
 if(invalid)return [];
 let diameter=dims[part.key], piston=part.key==='bore';
 if(k==='G5')return diameter>650?[]:db.G5;
 return db[k].filter(row=>{
  const [,D,seat]=row;
  if(k==='O'){
   const depth=parseFloat(seat.replace(',','.'));
   if(piston)return !diameter||diameter>2*depth;
   return !(diameter&&dims.piston&&round(diameter+2*depth)>=dims.piston);
  }
  if(universal(k)){
   const size=piston?diameter:diameter+2*seat;
   if(diameter&&(size>(k==='G4'?615:400)||size<=2*seat))return false;
   if(piston&&diameter&&dims.tail&&diameter-2*seat<=dims.tail)return false;
  }else if(diameter&&D!==diameter)return false;
  if(piston){
   if(!universal(k)&&(D<=dims.piston||seat<=dims.tail||seat>=dims.piston))return false;
   if(dims.piston&&(diameter||D)){
    const range=gapRange(k,row);
    const gap=dims.gap??round((D-dims.piston)/2);
    if(range&&(gap<range[0]||gap>range[1]))return false;
   }
  }
  return true;
 });
}
function cylinderName(){
 const rule=cylinderRule(),sizes=[dims.bore,dims.rod,dims.stroke];
 if(!rule||!sizes.every(Number.isInteger)||dims.rod>=dims.bore)return {};
 const numbers=rule.fields.filter(f=>f.type==='number');
 const model=modelDescription(rule,Object.fromEntries(numbers.map((f,i)=>[f.key,String(sizes[i])])));
 return model.problem?{}:{designation:drawingDesignation(model.code),title:model.title};
}
function render(){
 dims=read();
 $('#autoPiston').setAttribute('aria-pressed',autoPiston);
 const different=!!dims.working&&dims.working!==+pressure.value;
 $('.pressure').hidden=invalid||!(different||(!dims.working&&dims.piston));
 $('#pressureNote').hidden=invalid||!different;
 matched=parts.map(part=>part.codes.map(k=>({k,rows:filter(k,part)})).filter(a=>a.rows.length));
 // Do not suggest a protective ring on its own in place of a piston seal.
 if(dims.piston){
  const piston=matched[3];
  const bores=new Set(piston.filter(a=>a.k!=='GP5'&&a.k!=='P1').flatMap(a=>a.rows.filter(r=>r[6]).map(r=>r[1])));
  const guard=piston.find(a=>a.k==='GP5');
  if(guard)guard.rows=guard.rows.filter(r=>bores.has(r[1])&&r[0].startsWith('GP5-2-'));
  matched[3]=piston.filter(a=>a.rows.length);
 }
 const count=new Set(matched.flat().map(a=>a.k)).size;
 const all=new Set(parts.flatMap(p=>p.codes)).size;
 const gap=dims.gap!=null?' · Радиальный зазор '+fmt(dims.gap)+' мм'+(autoPiston?' (мин. G1)':''):
  autoPiston&&dims.bore?' · Нет расчёта G1, задайте Ø поршня вручную':'';
 $('#status').textContent=invalid?'Проверьте ввод':(Object.keys(label).some(key=>dims[key])?'В выборке '+count+' из '+all+' профилей':'Все профили ('+all+')')+gap;
 for(const part of parts){
  const {i,title,key,codes}=part,items=matched[i];
  const el=$('#group'+i);
  el.classList.toggle('none',!items.length);
  const tag=dims[key]?'Ø'+fmt(dims[key]):'';
  const single=codes.length===1;
  el.innerHTML='<h3>'+title+'<small>'+tag+'</small></h3>'+
   '<div class="profiles '+(single?'desc':'')+'" style="--cols:'+Math.min(4,codes.length)+'">'+
   codes.map(k=>{
    const n=selection(k,part).length;
    const hint=!n?'Вне выборки':ref(k)?'Сечения и канавки':'Типоразмеров '+n;
    return '<button class="item '+(n&&highlightSizes(k,part)?'fits':'')+'" data-code="'+k+'" data-part="'+i+'" title="'+k+' · '+hint+'">'+icon(k)+k+(single?'<span>'+(k==='O'?(dims.tail?'Рассчитать Ø канавки':'Кольцо круглого сечения'):'С направляющими кольцами')+'</span>':'')+'</button>';
   }).join('')+'</div>';
 }
 renderKit();
 if(listMode)renderList();
 else {$('#results').replaceChildren();draw()}
}
const selection=(k,p)=>matched[p.i].find(a=>a.k===k)?.rows||[];
const highlightSizes=(k,p)=>!ref(k)&&(dims[p.key]!=null||(p.key==='bore'&&dims.piston!=null));
function renderList(){
 $('#results').innerHTML=parts.map(p=>'<h3>'+p.title+'</h3><div class="scroll"><table><tbody>'+p.codes.map(k=>{
 const {i,key}=p,rows=selection(k,p);
 let summary=!rows.length?'Вне выборки · выбрать вручную':ref(k)?(k==='G5'?'Под заказ':'Сечения и канавки'):dims[key]?rows.map(r=>r[0]+(r[5]?' *':'')).join(', '):'Типоразмеров в выборке — '+rows.length;
 return '<tr><td><button class="link" data-code="'+k+'" data-part="'+i+'">'+icon(k)+k+'</button></td><td style="width:76%;white-space:normal">'+summary+'</td></tr>';
 }).join('')+'</tbody></table></div>').join('')+'<p class="fine">* Изделие на стадии освоения по данным каталога. Наличие уточните у изготовителя.</p>';
}
function draw(){
 if(listMode)return;
 if(!host.isConnected||!host.clientWidth)return;
 const svg=$('#cylinder'),ctm=svg.getScreenCTM(),frame=$('.scene').getBoundingClientRect();
 const mobile=host.clientWidth<=740;
 $$('.mobilePin').forEach(e=>e.remove());
 $('#leaders').innerHTML=parts.map(({i,x,y,short})=>{
  const pt=new DOMPoint(x,y).matrixTransform(ctm),dx=pt.x-frame.left,dy=pt.y-frame.top;
  const box=$('#group'+i).getBoundingClientRect(),left=i<4;
  let sx=(left?box.right:box.left)-frame.left,sy=box.top+box.height/2-frame.top;
  if(mobile){
   const b=$('#diagram').getBoundingClientRect();
   sx=(left?b.left+26:b.right-26)-frame.left;
   sy=b.top-frame.top+[.15,.36,.61,.84,.09,.28,.46,.66,.89][i]*b.height;
   const pin=document.createElement('button');pin.className='mobilePin';pin.textContent=short;
   pin.style.cssText='top:'+sy+'px;'+(left?'left':'right')+':7px';
   pin.onclick=()=>{const el=$('#group'+i);el.scrollIntoView({block:'center'});(el.querySelector('button')||el).focus({preventScroll:true})};
   $('.scene').append(pin);
  }
  let bend=sx+(dx-sx)*.31;
  return '<g id="wire'+i+'" class="wire '+(!matched[i].length?'none':'')+'"><path d="M'+sx+' '+sy+'H'+bend+'L'+dx+' '+dy+'"/><circle cx="'+dx+'" cy="'+dy+'" r="4.3"/><circle class="target" data-location="'+i+'" cx="'+dx+'" cy="'+dy+'" r="11"><title>'+parts[i].title+'</title></circle></g>';
 }).join('');
}
function highlight(i,on){
 $('#group'+i).classList.toggle('active',on);
 $('#wire'+i)?.classList.toggle('active',on);
}
for(const part of parts){
 const node=document.createElement('section');node.className='group';node.id='group'+part.i;node.style.setProperty('--order',part.order);node.tabIndex=-1;
 $(part.i<4?'.left':'.right').append(node);
 for(const ev of ['mouseenter','mouseleave','focusin','focusout'])node.addEventListener(ev,()=>highlight(part.i,ev==='mouseenter'||ev==='focusin'));
}
for(const f of fields){
 if(!label[f.id])continue;
 f.onfocus=()=>$('#dim-'+f.id).classList.add('on');
 f.onblur=()=>$('#dim-'+f.id).classList.remove('on');
}
$('form').onsubmit=e=>e.preventDefault();
$('form').oninput=e=>{
 if(e.target===piston)autoPiston=false;
 render();save();
};
$('#autoPiston').onclick=()=>{autoPiston=true;render();save()};
$('form').onreset=e=>{e.preventDefault();controls.forEach(f=>f.value='');pressure.selectedIndex=0;autoPiston=true;render();save()};
pressure.onchange=()=>{render();save()};
$('#toKit').onclick=()=>{$('#kit').scrollIntoView({block:'start'});$('#kitTitle').focus({preventScroll:true})};
for(const mode of ['list','scheme'])$('#'+mode).onclick=()=>{
 listMode=mode==='list';$('#scheme').setAttribute('aria-pressed',!listMode);$('#list').setAttribute('aria-pressed',listMode);
 $('.scene').hidden=listMode;$('#results').hidden=!listMode;render();
};
new ResizeObserver(draw).observe($('#diagram'));
$('#leaders').addEventListener('pointerover',e=>{if(e.target.dataset.location)highlight(e.target.dataset.location,true)});
$('#leaders').addEventListener('pointerout',e=>{if(e.target.dataset.location)highlight(e.target.dataset.location,false)});
$('#leaders').onclick=e=>{
 const i=e.target.dataset.location;
 if(i==null)return;
 const el=$('#group'+i);
 if(matched[i].length===1)el.querySelector('[data-code="'+matched[i][0].k+'"]').click();
 else (el.querySelector('button')||el).focus();
};
function show(title,html){
 $('#modalTitle').textContent=title;
 $('#content').innerHTML=html;
 $('dialog').showModal();$('dialog').scrollTop=0;
}
const pageLink=(n,caption='PDF · '+n)=>'<button data-page="'+n+'" class="link">'+caption+'</button>';
function sizeTable(k,p,rows){
 const d=dims[p.key],bore=p.key==='bore',guard=k==='GP5'||k==='GR5',wipe=['WR','WRS','W50'].includes(k),guide=k==='G1'||k==='G2';
 let title='Типоразмеры',note='',head=['Индекс',bore?'Гильза D':'Шток d',bore?'Канавка d':'Канавка D',guard?'b':'B'],extra='';
 let data=rows.map(([index,v,seat,b,n,star,ext])=>[index+(star?' *':''),v,seat,b]);
 if(k==='G5'){
  title='По посадочному месту';
  head=['Профиль','Размеры'];
  data=[[k,'По чертежу заказчика']];
 }else if(k==='O'){
  title='Статическая посадка';
  head=['Сечение кольца','Глубина H','Ширина B'];
  if(d)head.push('Ø канавки ≈');
  data=rows.map(([,section,h,b])=>[section,h,b,...(d?[round(d+(bore?-2:2)*parseFloat(h.replace(',','.')))]:[])]);
  note=(bore?'Канавка на крышке. Из диаметра гильзы вычитается 2H.':'Канавка в отверстии поршня. К диаметру хвостовика прибавляется 2H.')+' '+(d?'Показан расчётный номинал.':'Задайте диаметр '+label[p.key]+' для расчёта.')+' Для выбора кольца нужны сечение, диаметр посадки и натяг.';
 }else if(universal(k)){
  title='Сечения направляющего кольца';
  head=['Толщина S','Ширина B'];
  if(d)head.push('Ø канавки');
  data=rows.map(([,v,s,b])=>[s,b,...(d?[round(d+(bore?-2:2)*s)]:[])]);
  note='Сечения по таблице 3. Диаметр посадки рассчитывается по формуле '+(bore?'d = D − 2S.':'D = d + 2S.')+' Возможность изготовления уточните у поставщика.';
 }else{
  if(guard){extra='β, °';note='Сверьте исполнение и размеры с основным уплотнением.'}
  if(wipe)extra='D₁';
  if(guide)extra='Класс';
  if(!guide&&!wipe&&!guard&&db[k].some(r=>r[6]!=null))extra='B₁';
  if(extra){head.push(extra);data.forEach((v,i)=>v.push(rows[i][6]??'—'))}
  if(k==='G2')note='В таблице G2 обозначения D и d в заголовке переставлены относительно чертежа. Размер штока взят по первому числу индекса.';
  if(bore&&!guard){
   head.push(k==='G1'?'E, мм':'E max');
   data.forEach((v,i)=>{const [min,max]=gapRange(k,rows[i]);v.push(!max?'—':min?fmt(min)+'–'+fmt(max):fmt(max))});
   note=k==='G1'?'Зазор E по таблице 2 для направляющей.':k==='PBM'?'Максимальный радиальный зазор по таблице 2 для данного диаметра гильзы.':'E max — наибольший табличный зазор при '+$('#pressure').value+' МПа для доступных исполнений. Для конкретного исполнения сверьте таблицу 2.';
  }
 }
 if((k==='O'||universal(k))&&d&&bore)for(const cells of data)if(cells.at(-1)<=0)cells[cells.length-1]='—';
 return {head,data,title,note};
}
function kitRows(){
 return Array.from(kit.values(),({p,k,row,qty})=>{
  const {head,data,note}=sizeTable(k,p,[row]);
  const start=k==='O'||universal(k)?0:1;
  const sizes=head.slice(start).map((name,i)=>{
   const value=fmt(data[0][i+start]);
   if(name==='β, °')return 'β '+value+'°';
   if(name==='Размеры')return value;
   return name.replace(', мм','')+' '+value;
  });
  if(start===0&&dims[p.key])sizes.unshift('Ø '+label[p.key]+' '+fmt(dims[p.key]));
  const warning=invalid?'Проверьте ввод':!selection(k,p).includes(row)?'Вне выборки':ref(k)?'Уточнить посадку':'';
  return {k,title:p.title,index:row[0]+(row[5]?' *':''),sizes,qty,warning,page:row[4],drawing:pages[k],info:info[k],note};
 });
}
let downloading=false;
function updateTotal(){
 const qty=Array.from(kit.values()).reduce((sum,item)=>sum+item.qty,0);
 $('#total').textContent=kit.size?'Позиций — '+kit.size+' · '+qty+' шт. · Размеры в мм':'';
 $('#toKit').textContent='Комплект ('+kit.size+') ↓';
 $('#clearKit').disabled=!kit.size;
 const badQty=!!$('#items input:invalid');
 $('#kitError').textContent=invalid?'Проверьте параметры гидроцилиндра в начале страницы.':badQty?'Укажите целое количество от 1 до 999 999.':'';
 $('#kitError').hidden=!kit.size||(!invalid&&!badQty);
 $('#download').disabled=downloading||!kit.size||invalid||badQty;
}
function renderKit(){
 $('#empty').hidden=!!kit.size;
 $('#downloadError').hidden=true;
 $('#items').innerHTML=kitRows().map(({title,index,sizes,qty,warning,k},i)=>
  '<div class="kitRow" data-pos="'+i+'"><img alt="" src="'+assetURL(tool.products[k])+'">'+
  '<div><b>'+index+'</b><small>'+title+'</small>'+(warning?'<strong>'+warning+'</strong>':'')+'</div>'+
  '<div class="measurements">'+sizes.join(' · ')+'</div>'+
  '<label><input type="number" min="1" max="999999" required value="'+qty+'" aria-label="Количество '+index+'"> шт.</label>'+
  '<button class="remove" aria-label="Удалить '+index+'">Удалить</button></div>').join('');
 updateTotal();
}
$('#items').oninput=e=>{
 const input=e.target;
 if(input.validity.valid){
  const item=Array.from(kit.values())[input.closest('.kitRow').dataset.pos];
  item.qty=input.valueAsNumber;save();
 }
 updateTotal();
};
$('#items').onclick=e=>{
 const btn=e.target.closest('.remove');
 if(!btn)return;
 const pos=+btn.closest('.kitRow').dataset.pos;
 kit.delete(Array.from(kit.keys())[pos]);
 renderKit();save();
 ($$('.remove')[Math.min(pos,kit.size-1)]||$('#kitTitle')).focus();
};
$('#clearKit').onclick=()=>{
 if(!kit.size||!confirm('Удалить все позиции из комплекта? Параметры гидроцилиндра сохранятся.'))return;
 kit.clear();renderKit();save();$('#kitTitle').focus({preventScroll:true});
};
$('#download').onclick=async()=>{
 const button=$('#download'),error=$('#downloadError');
 if(button.disabled)return;
 downloading=true;button.disabled=true;error.hidden=false;error.textContent='Готовим PDF…';
 try{
  const {designation='',title}=cylinderName();
  const name=[designation,title].filter(Boolean).join('   ·   ');
  const fields=['bore','rod','tail','piston','stroke','working'].filter(id=>dims[id]).map(id=>
   $('#'+id).getAttribute('aria-label').split(',')[0]+'  '+fmt(dims[id])+(id==='working'?' МПа':' мм'));
  if(dims.gap!=null)fields.push('Радиальный зазор  '+fmt(dims.gap)+' мм'+(autoPiston?' (мин. G1, табл. 2)':''));
  const rows=kitRows();
  if(dims.piston||rows.some(item=>item.sizes.some(s=>s.startsWith('E max'))))fields.push('Табличный зазор E при '+$('#pressure').value+' МПа');
  const blob=await rgcPDF(tool,name,fields,rows);
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download=('Комплект RGC '+designation).trim().replace(/[\\/:*?"<>|]/g,'-')+'.pdf';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  error.hidden=true;
 }catch(err){
  error.textContent='Не удалось создать PDF. Проверьте доступность изображений каталога и повторите попытку.';
  console.error(err);
 }finally{downloading=false;updateTotal()}
};
function detail(k,p){
 const rows=db[k],selected=new Set(selection(k,p));
 const {head,data,title,note}=sizeTable(k,p,rows);
 const d=dims[p.key],bore=p.key==='bore',highlight=highlightSizes(k,p);
 const narrowed=selected.size>0&&selected.size<rows.length;
 let html='<div class="intro"><img src="'+assetURL(tool.products[k])+'" alt="Профиль '+k+'"><div></div></div>';
  head.splice(1,0,'Комплект');
  head.push('Стр. PDF');
  const size=d?'Ø'+fmt(d)+' мм':bore&&dims.piston?'Поршень Ø'+fmt(dims.piston)+' мм':'';
  const count=invalid?'Проверьте ввод · доступен ручной выбор':!selected.size?'Нет совпадений · доступен ручной выбор':highlight?'Совпадений по размерам — '+selected.size:narrowed?'В выборке — '+selected.size:'';
  const summary=[size,count].filter(Boolean).join(' · ');
  html+='<div class="sizesHead"><div><h3>'+title+(k==='G5'?'':' · мм')+'</h3>'+(summary?'<small>'+summary+'</small>':'')+'</div>'+
   (narrowed?'<button id="allSizes" aria-controls="sizes">Все размеры</button>':'')+'</div>'+
   (note?'<p class="fine">'+note+'</p>':'')+
   '<div class="scroll" id="sizes"><table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody></tbody></table></div>'+
   '<p class="fine" id="starNote" hidden>* Изделие на стадии освоения по данным каталога. Уточните наличие.</p>';
 html+='<h3>Посадочное место</h3><p id="purpose" class="fine"></p><img class="figure" alt="Чертёж RGC для профиля '+k+'" src="'+assetURL(tool.figures[k])+'"><p class="fine">Каталог RGC № 10.1 · '+pageLink(pages[k]-1,'Описание и условия работы ↗')+' · '+pageLink(pages[k],'Чертёж ↗')+'</p><p class="fine">Индекс в таблице может требовать уточнения материала и исполнения для заказа. Проверьте допуски и зазоры по чертежу.</p>';
 show(k+' · '+p.title,html);
 $('.intro div').textContent=info[k].materials+' '+info[k].limits;
 $('#purpose').textContent=info[k].purpose;
 const toggle=$('#allSizes'),scroll=$('#sizes');
 scroll.onclick=e=>{
  const btn=e.target.closest('[data-pick]');
  if(!btn)return;
  const row=rows[btn.dataset.pick],id=itemKey(p,k,row);
  if(kit.has(id))kit.delete(id);
  else kit.set(id,{p,k,row,qty:1});
  btn.setAttribute('aria-pressed',kit.has(id));
  btn.textContent=kit.has(id)?'Выбрано':'Выбрать';
  renderKit();save();
 };
 function renderSizes(all){
  let hasStar=false;
  scroll.querySelector('tbody').innerHTML=data.map((cells,i)=>{
   const row=rows[i],included=selected.has(row);
   if(!all&&!included)return '';
   if(row[5])hasStar=true;
   const mark=highlight&&included?' class="match"':'';
   const picked=kit.has(itemKey(p,k,row));
   const pick='<button class="pick" data-pick="'+i+'" aria-pressed="'+picked+'">'+(picked?'Выбрано':'Выбрать')+'</button>';
   return '<tr'+mark+'><td>'+fmt(cells[0])+'</td><td>'+pick+'</td>'+cells.slice(1).map(cell=>'<td>'+fmt(cell)+'</td>').join('')+
    '<td>'+pageLink(row[4],row[4]+' ↗')+'</td></tr>';
  }).join('');
  $('#starNote').hidden=!hasStar;
  if(toggle){
   toggle.textContent=all?(highlight?'Только подходящие':'Вернуть выборку'):'Все размеры';
   toggle.onclick=()=>renderSizes(!all);
  }
  scroll.scrollTop=0;
  const first=scroll.querySelector('.match');
  if(all&&first){
   const top=first.getBoundingClientRect().top-scroll.getBoundingClientRect().top;
   scroll.scrollTop=top-scroll.querySelector('thead').offsetHeight-8;
  }
 }
 renderSizes(true);
}
root.addEventListener('click',e=>{
 const action=e.target.closest('button');
 if(!action)return;
 const {code,part,page}=action.dataset;
 if(code)detail(code,parts[part]);
 if(page){
  if(!pdfURL){
   pdfURL=assetURL(tool.document);
   if(standalone){
    const bytes=Uint8Array.from(atob(pdfURL.split(',')[1]),s=>s.charCodeAt(0));
    pdfURL=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
   }
  }
  window.open(pdfURL+'#page='+page,'_blank','noopener');
 }
});
$('#help').onclick=()=>show('Как подобрать уплотнения',`
<p>Введите известные диаметры в миллиметрах. Пустое поле оставляет все варианты для этого размера. Кнопка со стрелкой сбрасывает размеры.</p>
<h3>Гильза и поршень</h3>
<p>Обозначение ЦГ и наименование появляются в PDF, если внутренний Ø гильзы, Ø штока и ход заданы в целых миллиметрах. Для сборки используется номер 0000.0000 СБ.</p>
<p>В режиме «Авто» наружный Ø поршня равен D − 2E, где D — внутренний Ø гильзы, E — минимальный радиальный зазор G1 по таблице 2 на стр. 51 PDF. Например, при Ø100 мм и E = 0,30 мм получаем Ø99,4 мм. Это предварительный размер. Для проверки конкретного поршня введите его диаметр по металлу. Кнопка «Авто» возвращает расчёт.</p>
<p>При вводе диаметра поршня выберите давление для проверки зазора. По умолчанию принято 16 МПа. Если диаметр гильзы не задан, для проверки используются диаметры из строк таблицы. Для серий P берётся наибольший зазор по доступным исполнениям. Для PBM и направляющих используются диапазоны по диаметру гильзы. Давление не фильтрует шток и статические соединения. Подбор не учитывает смещение и допуски.</p>
<h3>Шток и хвостовик</h3>
<p>По рабочему диаметру штока подбираются манжеты, уплотнения, грязесъёмники и направляющие. Хвостовик — участок внутри поршня. В карточке O можно проверить расчётный диаметр канавки в поршне. Наружные канавки поршня должны оставлять место под хвостовик.</p>
<h3>Как читать результат</h3>
<p>Все профили доступны для ручного выбора. Зелёным отмечены совпадения по размерам. Для O и универсальных направляющих показаны сечения. G5 изготавливается по размерам посадки. GP5 и GR5 — защитные кольца.</p>
<h3>Комплект уплотнений</h3>
<p>Нажмите «Выбрать» рядом с индексом. Повторное нажатие убирает позицию. Внизу страницы укажите количество и скачайте PDF с чертежами. Поля и комплект сохраняются в этом браузере. При изменении диаметров состав сохраняется, а расчётные размеры канавок обновляются.</p>
<p>Выберите рабочее давление из списка или укажите своё через «Другое…». Для нетабличного давления отдельно выберите столбец проверки зазора. Кнопка «Очистить комплект» удаляет только выбранные позиции после подтверждения.</p>
<p class="fine">Подбор охватывает выбранные серии RGC № 10.1 для показанного разреза. Две строки с расхождениями в исходных данных исключены (RG1, стр. PDF 33 и G1, стр. PDF 54). Форма профилей на схеме условная. Проверяйте рабочее давление, материал, скорость, температуру и совместимость деталей по каталогу.</p>`);
$('#close').onclick=()=>$('dialog').close();
$('dialog').onclick=e=>{if(e.target===$('dialog')&&!e.target.matches(':hover'))$('dialog').close()};
render();
});
