"use strict";

let commits=[],historyPage=1,more=false,readingHistory=false,historyError="";
const prettyDate=date=>new Date(date).toLocaleDateString("ru-RU");
function latestInfo() {
  const first=commits[0];
  const current=data.updated && (!first || Date.parse(data.updated)>Date.parse(first.date))
    ? data : {updated:first?.date||data.updated||"2026-12-23T09:40:49+02:00",author:first?.author||data.author||"Lyt9i"};
  el("updated").replaceChildren(node("span","Обновлено "+prettyDate(current.updated)),node("strong",current.author));
}
async function loadHistory(pageNumber=1) {
  if(readingHistory)return;
  readingHistory=true;
  historyError="";
  try {
    const response=await fetch(api+"/commits?sha=main&per_page=20&page="+pageNumber,{credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(10000)});
    if(!response.ok) throw Error();
    const list=await response.json();
    const rows=list.map(c=>({sha:c.sha,date:c.commit.author.date,author:c.author?.login||c.commit.author.name,message:c.commit.message.split("\n")[0]}));
    commits=pageNumber===1?rows:commits.concat(rows);
    historyPage=pageNumber;more=rows.length===20;
  } catch {historyError="Не удалось загрузить историю GitHub. Проверьте соединение и повторите запрос.";}
  finally {
    readingHistory=false;latestInfo();
    if(page==="history") historyView();
  }
}
function initHistory() {
  latestInfo();
  if(canSignIn) loadHistory();
}
function historyView() {
  const box=el("versions");box.replaceChildren();
  if(standalone && !navigator.onLine){
    box.append(node("p","Для истории коммитов нужен доступ к GitHub. Список изменений доступен по кнопке версии в меню.","lead"));
    return;
  }
  const tools=row(box);
  tools.append(button(readingHistory?"Загружаем…":"Обновить историю",()=>loadHistory()),anchor("Открыть на GitHub ↗","https://github.com/Lyt9i/engineering-portal/commits/main"));
  if(historyError) box.append(node("p",historyError,"warning"));
  if(!commits.length) box.append(node("p",hosted?"Здесь отображаются изменения страницы в ветке main.":"Для просмотра версий загрузите историю с GitHub. Восстановление доступно на сайте после входа.","lead"));
  commits.forEach((commit,index)=>{
    const item=node("article",undefined,"step-card");
    const heading=node("div",undefined,"topic-heading");
    heading.append(node("h3",commit.message),anchor(commit.sha.slice(0,7),"https://github.com/Lyt9i/engineering-portal/commit/"+commit.sha));
    item.append(heading,node("p",prettyDate(commit.date)+" · "+commit.author));
    if(editing && session && session.sha!==commit.sha) item.append(button("Восстановить содержимое",async()=>{
      if (busy || !confirm("Заменить текущий черновик данными этой версии? Изменения появятся на сайте после публикации."))return;
      busy=true;
      const editor=session;
      el("shell").inert=true;
      try {
        const old=await currentPage(editor.key,commit.sha);
        if(editor!==session) return;
        const edition=data.edition;
        data=old.guide;data.edition=edition;
        normalize();samples.clear();group=0;topic=-1;sub="";
        update();saveStatus.textContent="Данные восстановлены в черновик. Проверьте их перед публикацией.";
      } catch(error) {saveStatus.textContent=describeError(error);}
      finally {busy=false;el("shell").inert=false;}
    }));
    box.append(item);
  });
  if(more) box.append(button("Ещё версии",()=>loadHistory(historyPage+1)));
}
