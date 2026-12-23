"use strict";

const starterTopics=[
  ["solid","Запуск макроса","Выберите файл .swp","Откройте нужный документ в SOLIDWORKS. Выберите **Сервис → Макрос → Выполнить**, укажите файл .swp и нажмите «Открыть». Перед запуском проверьте, какой документ активен."],
  ["rules","Имена файлов","Проверьте разделители","Используйте формат **Код Номер Суффикс_Наименование**. Между номером и суффиксом поставьте один пробел. До и после нижнего подчёркивания пробелов нет."],
  ["faq","В копии осталась связь с исходной деталью","Сверьте номер позиции","После «Сохранить как» проверьте связь с EasyPDM. Если документ относится к другой позиции, отклоните предложение обновить исходную и выберите нужную карточку."]
];
const loadingSteps=new Set();
function moveControls(parent,list,index,positions=list.map((_,i)=>i)) {
  for (const [label,delta] of [["Выше",-1],["Ниже",1]]) {
    const other=positions[positions.indexOf(index)+delta];
    const b=button(label,()=>{
      [list[index],list[other]]=[list[other],list[index]];
      if (list===data.topics) topic=other;
      update();
    });
    b.disabled=other===undefined;
    parent.append(b);
  }
}
function sectionEditor() {
  const sec=currentSection(), box=el("section-editor");
  box.replaceChildren();box.hidden=!editing;
  if (!editing) return;
  const line=row(box);
  entry(line,"Название раздела",sec,"name");
  choice(line,"Значок",[["book","Книга"],["folder","Папка"],["box","Модель"],["db","База данных"],["file","Документ"],["help","Вопрос"],["layers","Слои"]],sec.icon,v=>{sec.icon=v;update();});
  const tools=row(box);
  moveControls(tools,data.sections,data.sections.indexOf(sec));
  tools.append(button("+ Подраздел",()=>{
    sub=crypto.randomUUID();
    sec.groups.push({name:"Новый подраздел",id:sub});
    update();
    box.querySelector(".subgroup input").select();
  }));
  if (sub) {
    const g=sec.groups.find(x=>x.id===sub);
    if (g) {
      const heading=row(box);heading.classList.add("subgroup");
      entry(heading,"Название подраздела",g,"name");
      const actions=row(box);
      moveControls(actions,sec.groups,sec.groups.indexOf(g));
      actions.append(button("Убрать подраздел",()=>{
        if (!confirm("Перенести инструкции в основной список и убрать подраздел?")) return;
        sec.groups.splice(sec.groups.indexOf(g),1);
        for (const t of data.topics) if(t.section===chapter && t.sub===sub) t.sub="";
        sub="";update();
      }));
    }
  }
  tools.append(button("Удалить раздел",()=>{
    if (!confirm("Удалить раздел «"+sec.name+"» и переместить его инструкции в корзину?")) return;
    for(const t of data.topics.filter(t=>t.section===chapter)) recycle(t);
    data.sections.splice(data.sections.indexOf(sec),1);
    chapter=data.sections[0]?.id;sub="";topic=-1;
    update();rememberTrash();
  }));
}
function topicButtons() {
  const nav=el("topics"),sec=currentSection();
  if (!sec) return;
  if (!sec.groups.some(g=>g.id===sub)) sub="";
  if (sec.groups.length) {
    nav.append(button("Все инструкции",()=>{sub="";topic=-1;render();},!sub));
    for (const g of sec.groups) nav.append(button(g.name,()=>{sub=g.id;topic=-1;render();},sub===g.id));
    nav.append(document.createElement("hr"));
  }
  const indices=data.topics.flatMap((t,i)=>t.section===chapter && viewing(t) && (!sub||t.sub===sub)?[i]:[]);
  if (!indices.includes(topic)) topic=indices[0]??-1;
  for (const i of indices) {
    const t=data.topics[i];
    nav.append(button((t.hidden?"Скрыто · ":"")+(t.name||"Без названия"),()=>{topic=i;render();},topic===i));
  }
  if (editing) nav.append(button("+ Инструкция",()=>{
    data.topics.push({id:crypto.randomUUID(),section:chapter,sub,name:"Новая инструкция",steps:[]});
    topic=data.topics.length-1;
    update();el("topic-editor").querySelector("input").select();
  }));
}
function recycle(t) {
  trash.unshift({topic:t,section:structuredClone(currentSection()),time:Date.now()});
  data.topics.splice(data.topics.indexOf(t),1);
}
function showBin() {
  const area=el("discarded");
  area.replaceChildren(node("p","Удалённые инструкции хранятся в этом браузере.","lead"));
  if (!trash.length) area.append(node("p","Корзина пуста."));
  trash.forEach((item,i)=>{
    const box=node("div",undefined,"step-card");
    box.append(node("h3",item.topic.name),node("p",item.section.name+" · "+new Date(item.time).toLocaleString("ru-RU")));
    const ops=row(box);
    ops.append(button("Восстановить",()=>{
      const t=structuredClone(item.topic);
      if (!data.sections.some(s=>s.id===t.section)) data.sections.push(structuredClone(item.section));
      if (data.topics.some(x=>x.id===t.id)) t.id=crypto.randomUUID();
      data.topics.push(t);
      trash.splice(i,1);save();rememberTrash();go("pdm",t.section,data.topics.length-1);
    }),button("Удалить навсегда",()=>{
      if (!confirm("Удалить из корзины «"+item.topic.name+"»?")) return;
      trash.splice(i,1);rememberTrash();render();
    }));
    area.append(box);
  });
}
function safeLink(value) {
  try {
    const u=new URL(value);
    if (["https:","http:"].includes(u.protocol) && !u.username && !u.password) return u.href;
  } catch {}
  return "";
}
function anchor(name,url) {
  const a=node("a",name);a.href=safeLink(url);a.target="_blank";a.rel="noopener noreferrer";return a;
}
function richText(text) {
  const p=node("p");
  const tags=/\*\*([^*]+)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  let pos=0;
  for(const match of text.matchAll(tags)) {
    p.append(text.slice(pos,match.index));
    if(match[1]) p.append(node("strong",match[1]));
    else if(safeLink(match[3])) p.append(anchor(match[2],match[3]));
    else p.append(match[0]);
    pos=match.index+match[0].length;
  }
  p.append(text.slice(pos));
  return p;
}
function readTopic() {
  const t=data.topics[topic], article=el("topic-reader");
  if (!t || !viewing(t)) {
    article.replaceChildren(node("p",editing?"Добавьте первую инструкцию.":"Инструкций пока нет.","empty"));return;
  }
  const list=node("ol",undefined,"steps"), images=t.steps.flatMap(pictures);
  article.replaceChildren(node("h2",t.name),list);
  let offset=0;
  for(const s of t.steps) {
    const li=node("li",undefined,"step");
    li.append(node("h3",s.title),richText(s.body));
    if(s.note) {
      const note=node("div",undefined,s.warning?"warning":"tip");
      note.append(node("strong",s.warning?"Внимание":"Совет"),richText(s.note));
      li.append(note);
    }
    pictures(s).forEach(({src,label},i)=>{
      const number=offset++;
      const image=node("img");image.loading="lazy";image.src=photoURL(src);image.alt=label;
      const b=button("",()=>gallery(images,number));b.className="shot";
      b.append(image);
      if (s.captions?.[i]) b.append(node("span",label));
      li.append(b);
    });
    list.append(li);
  }
}
function stepTools(box,s) {
  const body=entry(row(box),"Действия",s,"body",true);
  function wrap(left,right,placeholder) {
    const a=body.selectionStart,b=body.selectionEnd;
    body.setRangeText(left+(body.value.slice(a,b)||placeholder)+right,a,b,"end");
    body.dispatchEvent(new Event("input"));body.focus();
  }
  const tools=row(box);
  tools.append(button("Жирный",()=>wrap("**","**","Текст")),button("Ссылка",()=>{
    const url=prompt("Адрес ссылки","https://");
    if(!url) return;
    if(!safeLink(url)) return alert("Укажите ссылку HTTP или HTTPS.");
    wrap("[","]("+safeLink(url).replaceAll(")","%29")+")","Открыть");
  }));
  choice(tools,"Блок под текстом",[["tip","Совет"],["warning","Внимание"]],s.warning?"warning":"tip",v=>{s.warning=v==="warning";save();readTopic();});
  entry(row(box),"Текст блока (по желанию)",s,"note");
  const file=node("input");file.type="file";file.multiple=true;file.accept="image/png,image/jpeg,image/webp";
  labeled(row(box),"Снимки · PNG, JPEG, WebP или Ctrl + V в этом шаге",file);
  file.onchange=()=>addPhotos(s,Array.from(file.files));
  box.tabIndex=0;
  box.onpaste=e=>{
    const files=Array.from(e.clipboardData.files).filter(f=>f.type.startsWith("image/"));
    if(files.length){e.preventDefault();addPhotos(s,files);}
  };
  s.images.forEach((src,i)=>{
    const line=row(box),img=node("img");img.src=photoURL(src);img.alt="Снимок "+(i+1);
    img.className="thumb";line.append(img);
    s.captions ??= [];
    entry(line,"Подпись "+(i+1),s.captions,i);
    const actions=row(box);
    for(const [text,delta] of [["Снимок выше",-1],["Снимок ниже",1]]) {
      const j=i+delta;
      const b=button(text,()=>{
        for(const arr of [s.images,s.captions]) [arr[i],arr[j]]=[arr[j],arr[i]];
        update();
      });b.disabled=j<0 || j>=s.images.length;actions.append(b);
    }
    actions.append(button("Убрать снимок "+(i+1),()=>{
      s.images.splice(i,1);s.captions.splice(i,1);update();
    }));
  });
}
function editTopic() {
  const area=el("topic-editor"), t=data.topics[topic];
  area.replaceChildren();area.hidden=!editing || !t;
  if (area.hidden) return;
  const heading=node("div",undefined,"topic-heading");
  heading.append(node("h3","Редактор инструкции"),button("Удалить инструкцию",()=>{
    if(!confirm("Переместить инструкцию «"+t.name+"» со всеми шагами в корзину?")) return;
    recycle(t);topic=-1;update();rememberTrash();
  }));
  area.append(heading);
  entry(row(area),"Название инструкции",t,"name");
  const tools=row(area);
  const indices=data.topics.flatMap((x,i)=>x.section===chapter && (!sub||x.sub===sub)?[i]:[]);
  moveControls(tools,data.topics,topic,indices);
  tools.append(button(t.hidden?"Показать читателям":"Скрыть от читателей",()=>{t.hidden=!t.hidden;update();}));
  if (t.hidden) area.append(node("p","Скрытая инструкция доступна в исходном коде публичной страницы."));
  if(currentSection().groups.length) choice(row(area),"Подраздел",[["","Без подраздела"],...currentSection().groups.map(g=>[g.id,g.name])],t.sub||"",v=>{t.sub=sub=v;update();});
  t.steps.forEach((s,i)=>{
    const box=node("div",undefined,"blockedit");area.append(box);
    toolbar(box,t.steps,i,"Шаг "+(i+1));
    entry(row(box),"Заголовок шага",s,"title");stepTools(box,s);
  });
  area.append(button("+ Шаг",()=>{t.steps.push({title:"Новый шаг",body:"",images:[]});update();}));
}
