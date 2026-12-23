"use strict";

const standalone=Boolean(el("offline-data").textContent.trim());
const hosted = location.protocol !== "file:" && !standalone;
const canSignIn = hosted && location.origin === "https://lyt9i.github.io" &&
  ["/engineering-portal/", "/engineering-portal/index.html"].includes(location.pathname);
const api = "https://api.github.com/repos/Lyt9i/engineering-portal";
const toggle = el("edit-mode");
const saveStatus = el("save-state");
const dialog = el("github-login");
const keyField = el("github-key");
const publish = el("publish");
let session = null;
let busy = false;
function showEditor(enabled) {
  editing = enabled;
  if (!editing && page==="bin") page="home";
  toggle.textContent = editing ? (hosted ? "Предпросмотр" : "Готово") : "Редактировать";
  toggle.setAttribute("aria-pressed", String(editing));
  el("export").hidden = false;
  publish.hidden = !session;
  el("sign-out").hidden = !session;
  saveStatus.textContent = storageIssue || (session
    ? (editing ? "Проверьте изменения перед публикацией." : "Предпросмотр. Изменения ещё не опубликованы.")
    : (editing ? "Изменения сохраняются в этом браузере." : ""));
  render();
}

async function github(key, path, options = {}) {
  const headers = {Authorization:"Bearer "+key, Accept:"application/vnd.github+json"};
  if (options.body) headers["Content-Type"] = "application/json";
  if (options.raw) headers.Accept = "application/vnd.github.raw+json";
  const response = await fetch(api+path,{
    headers, method:options.method || (options.body ? "POST" : "GET"), body:options.body,
    cache:"no-store", credentials:"omit", redirect:"error", referrerPolicy:"no-referrer"
  });
  if (!response.ok) {
    const messages = {
      401:"Ключ недействителен или истёк. Проверьте ключ GitHub.",
      403:"GitHub отклонил запрос. Проверьте доступ к репозиторию, права Contents и лимит запросов.",
      404:"Проверьте доступ к Lyt9i/engineering-portal и наличие данных в ветке main.",
      409:"Версия на GitHub изменилась. Скачайте HTML с вашими правками и войдите снова, чтобы сверить версии.",
      422:options.method==="PATCH"?"Ветка main изменилась или защищена. Черновик сохранён в этой вкладке. Скачайте HTML и сверьте версии.":"GitHub не принял изменения. Проверьте актуальность версии и правила ветки main."
    };
    throw new Error(messages[response.status] || "Ошибка GitHub ("+response.status+"). Повторите попытку позже.");
  }
  return options.raw ? response.text() : response.json();
}

function describeError(error) {
  return error instanceof TypeError
    ? "Не удалось связаться с GitHub. Проверьте соединение и последнюю версию перед повтором."
    : error.message;
}

toggle.onclick = () => {
  if (!hosted || session) return showEditor(!editing);
  el("login-error").textContent = "";
  dialog.showModal();
  keyField.focus();
};
if (hosted) {
  toggle.hidden = !canSignIn;
  toggle.textContent = "Вход редактора";
}
dialog.onclose = () => {keyField.value = "";};
el("cancel-login").onclick = () => dialog.close();
keyField.addEventListener("keydown",event=>{
  if (event.key==="Enter") el("confirm-login").click();
});
el("confirm-login").onclick = async () => {
  if (!canSignIn || busy) return;
  const key = keyField.value.trim();
  keyField.value = "";
  const errorBox = el("login-error");
  if (!/^github_pat_[A-Za-z0-9_]+$/.test(key)) {
    errorBox.textContent = "Используйте персональный ключ GitHub с точечным доступом (fine-grained).";
    return;
  }
  busy = true;
  el("confirm-login").disabled = true;
  errorBox.textContent = "Проверяем права редактора…";
  try {
    const repo = await github(key,"");
    if (!repo.permissions?.push) throw new Error("У вашего аккаунта нет права записи в этот репозиторий.");
    const latest = await currentPage(key);
    if (!dialog.open) return;
    const userResponse = await fetch("https://api.github.com/user",{headers:{Authorization:"Bearer "+key},credentials:"omit",cache:"no-store",redirect:"error"});
    if (!userResponse.ok) throw new Error("Проверьте доступ GitHub.");
    const user = await userResponse.json();
    if (!dialog.open) return;
    session = {key, ...latest,author:user.login};
    data = structuredClone(latest.guide);
    storageKey = draftKey(data.edition);
    group = 0;
    topic = 0;
    samples.clear();
    storageIssue = "";
    const restored = restoreDraft();
    resetState(restored);
    dialog.close();
    showEditor(true);
    if (restored) saveStatus.textContent = "Открыт ваш черновик. Проверьте изменения перед публикацией.";
  } catch (error) {
    errorBox.textContent = describeError(error);
  } finally {
    busy = false;
    el("confirm-login").disabled = false;
  }
};
el("sign-out").onclick = () => {
  if (busy || loadingSteps.size) return;
  if (dirty && !confirm("Есть неопубликованные изменения. Выйти из редактора?")) return;
  data = structuredClone(session.guide);
  session = null;
  group = 0;
  topic = 0;
  samples.clear();
  storageIssue = "";
  resetState(false);
  showEditor(false);
  toggle.textContent = "Вход редактора";
  saveStatus.textContent = "Вы вышли из редактора.";
};
window.addEventListener("pagehide",()=>{
  keyField.value = "";
  session = null;
});
window.addEventListener("pageshow",event=>{
  if (hosted && event.persisted) location.reload();
});
publish.onclick = async () => {
  if (!session || busy || !canSignIn || !validated()) return;
  if (!dirty) {saveStatus.textContent="Нет изменений для публикации.";return;}
  if (!confirm("Опубликовать тексты и все снимки в открытом репозитории Lyt9i/engineering-portal?")) return;
  busy = true;
  publish.disabled = true;
  el("sign-out").disabled = true;
  toggle.disabled = true;
  el("shell").inert = true;
  saveStatus.textContent = "Отправляем изменения в GitHub…";
  try {
    const next = {...data,edition:crypto.randomUUID(),updated:new Date().toISOString(),author:session.author};
    const published=await publishFiles(session,next);
    session.sha=published.sha;
    session.tree=published.tree;
    session.guide=structuredClone(published.guide);
    try {
      if (localStorage.getItem(storageKey)===JSON.stringify(data)) localStorage.removeItem(storageKey);
    } catch {}
    data=published.guide;
    resetState(false);
    render();
    loadHistory();
    storageKey = draftKey(data.edition);
    storageIssue = "";
    saveStatus.textContent = "Изменения записаны в GitHub. Обновление сайта может занять несколько минут.";
  } catch (error) {
    saveStatus.textContent = describeError(error);
  } finally {
    busy = false;
    publish.disabled = false;
    el("sign-out").disabled = false;
    toggle.disabled = false;
    el("shell").inert = false;
  }
};
