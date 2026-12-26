"use strict";

function initialMacros() {
  return [
    ["PDM_Upload","Отправка модели, сборки или чертежа в EasyPDM.","Откройте сохранённый документ. Проверьте карточку, затем подтвердите отправку."],
    ["PDM_Dowload","Скачивание сборки с компонентами из EasyPDM.","Выберите позицию в браузере и укажите рабочую папку."],
    ["PDM_Link","Проверка и сброс связи документа с EasyPDM.","Перед сбросом проверьте номер связанной позиции."],
    ["Сортировка дерева","Сортировка компонентов по обозначению.","Откройте главную сборку. Проверьте порядок компонентов во вложенных сборках."],
    ["Переименование","Переименование компонентов по правилам предприятия.","Проверьте предложенные имена и пропустите стандартные детали перед подтверждением."]
  ].map(([name,description,usage])=>({name,description,usage,versions:"",date:"",version:"",url:""}));
}
function validateContent() {
  if(data.macros.some(m=>!m.name.trim() || (m.url && !safeLink(m.url)))) {
    alert("Проверьте названия макросов и адреса скачивания HTTP или HTTPS.");return false;
  }
  if(data.sections.some(s=>!s.name.trim()||s.groups.some(g=>!g.name.trim()))) {
    alert("Укажите названия всех разделов и подразделов.");return false;
  }
  return true;
}
function library() {
  const box=el("library");box.replaceChildren();
  if (editing) box.append(button("+ Макрос",()=>{
    data.macros.unshift({name:"Новый макрос",description:"",usage:"",versions:"",version:"",date:"",url:""});update();
  }));
  box.append(node("p","В SOLIDWORKS откройте «Сервис → Макрос → Выполнить» и выберите файл .swp.","lead"));
  const anyLinks=data.macros.some(m=>safeLink(m.url));
  if(!editing && data.macros.length && !anyLinks)box.append(node("p","Файлы макросов пока недоступны для скачивания.","empty"));
  data.macros.forEach((m,i)=>{
    const card=node("article",undefined,"step-card");card.id="macro-"+i;box.append(card);
    if (editing) {
      toolbar(card,data.macros,i,"Макрос "+(i+1));
      const meta=row(card);entry(meta,"Название",m,"name");entry(meta,"Версия",m,"version");entry(meta,"Обновлено",m,"date").type="date";
      entry(row(card),"Назначение",m,"description");
      entry(row(card),"Ссылка на скачивание из хранилища",m,"url").type="url";
      entry(row(card),"Как пользоваться",m,"usage",true);
      entry(row(card),"История версий",m,"versions",true);
    } else {
      const heading=node("div",undefined,"topic-heading");
      heading.append(node("h3",m.name));
      if(safeLink(m.url)) {
        const download=anchor("Скачать макрос",m.url);download.className="primary";download.download="";
        heading.append(download);
      } else if(anyLinks)heading.append(node("span","Файл недоступен","empty"));
      card.append(heading,node("small",[m.version&&"Версия "+m.version,m.date].filter(Boolean).join(" · ")),richText(m.description),richText(m.usage));
      if(m.versions) {
        const versions=node("details");versions.append(node("summary","История версий"),richText(m.versions));card.append(versions);
      }
    }
  });
}
