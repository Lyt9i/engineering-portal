"use strict";

const el = id => document.getElementById(id);
const node = (tag, text, cls) => {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
function button(text, run, pressed) {
  const b = node("button", text);
  b.type = "button";
  if(/^(Удалить|Убрать)( |$)/u.test(text)) b.classList.add("destructive");
  b.addEventListener("click", run);
  if (pressed !== undefined) b.setAttribute("aria-pressed", String(pressed));
  return b;
}
function row(parent) { const r=node("div",undefined,"editline");parent.append(r);return r; }
function labeled(parent, name, input) {
  const label=node("label",undefined,"field");label.append(node("span",name),input);parent.append(label);
}
const paths = {
  more:"M5 12h.2M12 12h.2M19 12h.2",
  hydraulics:"M3 7h13v10H3ZM8 7v10M8 12h13M5 7V4m9 3V4",
  external:"M14 4h6v6M20 4 10 14M10 5H4v15h15v-6",
  download:"M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  home:"M3 10 12 3l9 7v11h-7v-7h-4v7H3Z",
  book:"M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15",
  layers:"M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5",
  box:"M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5",
  db:"M3 6a9 3.5 0 1 0 18 0 9 3.5 0 1 0-18 0v12a9 3.5 0 1 0 18 0V6M3 12c0 5 18 5 18 0",
  file:"M5 2h10l4 4v16H5ZM14 2v5h5M9 12h6M9 16h6",
  folder:"M2 5h8l2 3h10v12H2Z",
  macro:"M8 6l-6 6 6 6m8-12 6 6-6 6M14 3l-4 18",
  ring:"M9 18.5a7 7 0 1 1 6 0l1 3a10 10 0 1 0-8 0Z",
  calc:"M5 2h14v20H5ZM8 6h8v3H8ZM8 13h.5m3.3 0h.5m3.3 0h.5M8 17h.5m3.3 0h.5m3.3 0h.5",
  time:"M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v6l4 2",
  help:"M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 3h.01",
  moon:"M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z",
  sun:"M17 12a5 5 0 1 0-10 0 5 5 0 0 0 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
  search:"M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6",
  user:"M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2a8 6 0 0 1 16 0v2",
  menu:"M3 5h18M3 12h18M3 19h18",arrow:"M5 12h14m-6-6 6 6-6 6",
  plus:"M12 4v16M4 12h16"
};
function icon(key) {
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 24 24");
  svg.setAttribute("aria-hidden","true");
  const path=document.createElementNS(svg.namespaceURI,"path");
  path.setAttribute("d",paths[key] || paths.book);
  svg.append(path);
  return svg;
}
function linkButton(name,action,key) {
  const b=button(name,action);
  b.prepend(icon(key));
  return b;
}
function field(text,value,onChange,type="text") {
  const input=node("input");
  input.type=type;
  input.value=value;
  input.setAttribute("aria-label",text);
  input.oninput=()=>onChange(input.value);
  return input;
}
function choice(parent,name,options,value,change) {
  const select=node("select");
  for (const [key,label] of options) select.add(new Option(label,key));
  select.value=value;
  select.onchange=()=>change(select.value);
  labeled(parent,name,select);
  return select;
}
function size(bytes) {
  return bytes<1048576 ? Math.ceil(bytes/1024)+" КБ" : (bytes/1048576).toFixed(1)+" МБ";
}
