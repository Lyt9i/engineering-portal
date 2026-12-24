'use strict';

// В режиме file: браузер запрещает читать пиксели локальных картинок с холста.
async function rgcPDF(tool,name,fields,rows){
 const local=!hosted&&!standalone?(await exportResources()).assets:null;
 const images=new Map();
 async function picture(path,x,y,w,h){
  if(!images.has(path)){
   const img=new Image();
   img.src=local?local[path]:assetURL(path);
   await img.decode();
   images.set(path,img);
  }
  const img=images.get(path),scale=Math.min(w/img.width,h/img.height);
  const width=img.width*scale,height=img.height*scale;
  ctx.drawImage(img,x+(w-width)/2,y+(h-height)/2,width,height);
 }
 const canvas=document.createElement('canvas');
 canvas.width=595*3;canvas.height=842*3;
 const ctx=canvas.getContext('2d',{alpha:false});
 ctx.scale(3,3);
 const pages=[],green='#103e34',ink='#172822',muted='#465f56',soft='#e6f4eb';
 function text(value,x,y,size=10,color=ink,bold=false,width=525){
  ctx.fillStyle=color;
  ctx.font=(bold?'bold ':'')+size+'px Arial, sans-serif';
  ctx.fillText(value,x,y,width);
 }
 function bar(y,height,color){
  ctx.fillStyle=color;ctx.fillRect(35,y,525,height);
 }
 let y;
 function start(){
  ctx.fillStyle='white';ctx.fillRect(0,0,595,842);
  text('Комплект уплотнений',35,46,19,green,true);
  text('RGC № 10.1',482,45,12,green,true);
  if(name)text(name,35,66,12,ink,true);
  y=name?78:58;
  bar(y,1.5,green);y+=20;
 }
 async function finish(){
  bar(785,1,green);
  text('Размеры в мм. Перед заказом проверьте материал, исполнение, допуски и зазоры по каталогу.',35,801,9,muted);
  text('Вне выборки — проверьте соответствие размерам цилиндра.   * Изделие на стадии освоения.',35,815,9,muted);
  text('Лист '+(pages.length+1),510,801,10,green,true);
  const jpeg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.94));
  if(!jpeg)throw Error('Не удалось подготовить страницу PDF');
  pages.push(jpeg);
 }
 function columns(values,bold=false){
  values.forEach((value,i)=>text(value,[41,66,200,302,514][i],y,9.5,bold?green:ink,bold,[21,129,97,207,44][i]));
 }
 function header(){
  bar(y-13,19,soft);
  columns(['№','Место установки','Индекс','Размеры, мм','Кол-во'],true);
  y+=20;
 }
 function description(r){
  const lines=[];
  ctx.font='10px Arial, sans-serif';
  for(const [label,value] of [['Назначение',r.info.purpose],['Материалы',r.info.materials],['Условия работы',r.info.limits],['Посадка',r.note]]){
   if(!value)continue;
   let line='',heading=label;
   for(const word of value.replace(/(\d) (°C|МПа|мм|м\/с|Н\/мм²)/g,'$1\u00a0$2').split(' ')){
    const next=line?line+' '+word:word;
    if(ctx.measureText(next).width>430){
     lines.push([heading,line]);heading='';line=word;
    }else line=next;
   }
   lines.push([heading,line]);
  }
  return lines;
 }
 start();
 fields.forEach((value,i)=>text(value,35+270*(i%2),y+16*Math.floor(i/2),10,ink,false,250));
 y+=Math.ceil(fields.length/2)*16;
 text('Рабочие среды по каталогу — минеральные масла и водно-масляные эмульсии.',35,y,10,muted);
 y+=24;
 text('Спецификация',35,y,13,green,true);
 text('Позиций — '+rows.length+'   /   '+rows.reduce((n,r)=>n+r.qty,0)+' шт.',390,y,10,green,true,170);
 y+=23;header();
 for(const [i,r] of rows.entries()){
  ctx.font='9.5px Arial, sans-serif';
  const lines=[];
  for(const size of r.sizes){
   const next=lines.at(-1)+' · '+size;
   if(lines.length&&ctx.measureText(next).width<203)lines[lines.length-1]=next;
   else lines.push(size);
  }
  const extra=12*Math.max(lines.length-1,r.warning?1:0);
  if(y+extra>765){await finish();start();header()}
  columns([i+1,r.title,r.index,lines[0],r.qty]);
  if(r.warning)text(r.warning,200,y+12,9,'#9b391e',true,97);
  lines.slice(1).forEach((line,j)=>text(line,302,y+12*(j+1),9.5,ink,false,207));
  y+=extra;
  bar(y+6,.6,'#b5c7bf');y+=20;
 }
 y+=10;
 for(const [i,r] of rows.entries()){
  const lines=description(r);
  const height=223+lines.length*12.5;
  if(y+height>775){await finish();start()}
  bar(y-13,21,soft);
  text((i+1)+'.  '+r.index,41,y+1,11,green,true,145);
  text(r.title,190,y+1,10,green,true,230);
  text(r.qty+' шт.',488,y+1,10,green,true,66);
  text(r.sizes.join('   ·   '),35,y+25,11,ink,true);
  await picture(tool.products[r.k],35,y+36,135,164);
  await picture(tool.figures[r.k],180,y+34,380,168);
  lines.forEach(([label,value],j)=>{
   const baseline=y+216+j*12.5;
   if(label)text(label,35,baseline,10,green,true);
   text(value,127,baseline,10,ink,false,433);
  });
  y+=height;
  text('RGC № 10.1 (PDF)  ·  Описание, стр. '+(r.drawing-1)+'  ·  Чертёж, стр. '+r.drawing+'  ·  '+(r.k==='G5'?'Под заказ':'Размеры, стр. '+r.page),35,y,9,muted);
  if(r.warning)text(r.warning,430,y,10,'#9b391e',true);
  y+=30;
 }
 await finish();

 // Один JPEG на лист A4. Смещения в xref отсчитываются в байтах от начала файла.
 const chunks=[],offsets=[0],kids=[];
 let bytes=0;
 function write(data){
  chunks.push(data);
  bytes+=typeof data==='string'?data.length:data.size;
 }
 function object(id,body,stream){
  offsets[id]=bytes;
  write(id+' 0 obj\n<< '+body+(stream?' /Length '+stream.size:'')+' >>\n');
  if(stream){write('stream\n');write(stream);write('\nendstream\n')}
  write('endobj\n');
 }
 write('%PDF-1.4\n');
 object(1,'/Type /Catalog /Pages 2 0 R');
 object(3,'',new Blob(['q 595 0 0 842 0 0 cm /Im Do Q']));
 for(const [i,jpeg] of pages.entries()){
  const id=4+i*2;
  kids.push(id+' 0 R');
  object(id,'/Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 3 0 R /Resources << /XObject << /Im '+(id+1)+' 0 R >> >>');
  object(id+1,'/Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',jpeg);
 }
 object(2,'/Type /Pages /Count '+kids.length+' /Kids ['+kids.join(' ')+']');
 const xref=bytes;
 write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
 for(const offset of offsets.slice(1))write(String(offset).padStart(10,'0')+' 00000 n \n');
 write('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 return new Blob(chunks,{type:'application/pdf'});
}
