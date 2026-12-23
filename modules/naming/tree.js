"use strict";

function startTree() {
  const byId = id => document.getElementById(id);
  const tabs = [...document.querySelectorAll("[data-tab]")];
  tabs.forEach(button => button.addEventListener("click", () => {
    for (const tab of tabs) {
      const active = tab === button;
      tab.setAttribute("aria-pressed", String(active));
      byId(tab.dataset.tab).hidden = !active;
    }
  }));

  const parts = [
   ["0000.0000","СБ","Пресс 40 тонн горизонтальный полный ход"],
   ["0100.0000","СБ","Корпус"],["0101.0000","СБ","Рама"],
   ["0101.0100","СБ","Стойка в сборе"],["0101.0101","ДТ","Плита"],
   ["0101.0102","ДТ","Втулка"],["0101.0103","СБ","Опора регулируемая"],
   ["0101.0200","ДТ","Поперечина"],["0102.0000","ДТ","Стенка боковая"],
   ["0200.0000","СБ","Гидросистема"],["0201.0000","СБ","Гидростанция"],
   ["0201.0100","СБ","Бак в сборе"],["0201.0101","СБ","Крышка заливная в сборе"],
   ["0201.0102","ДТ","Перегородка бака"],["0201.0200","ДТ","Плита монтажная"],
   ["0202.0000","ДТ","Трубка напорная"],["0300.0000","ДТ","Кожух защитный"]
  ];
  const rootList = document.createElement("ul");
  byId("outline").append(rootList);
  const containers = new Map();
  for (const [number,kind,name] of parts) {
    const pairs = number.replace(".","").match(/../g);
    const level = 1 + pairs.filter(pair => pair !== "00").length;
    const parentPairs = pairs.slice();
    if (level > 1) parentPairs[level-2] = "00";
    const parent = parentPairs.slice(0,2).join("") + "." + parentPairs.slice(2).join("");
    const li = document.createElement("li");
    let list = rootList;
    if (level > 1) {
      const parentItem = containers.get(parent);
      list = parentItem.querySelector(":scope > ul");
      if (!list) {
        list = document.createElement("ul");
        parentItem.append(list);
      }
    }
    list.append(li);
    containers.set(number,li);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "node";
    button.setAttribute("aria-pressed","false");
    for (const [tag,text] of [["b",kind],["code",number],["span",name]]) {
      const el = document.createElement(tag);
      if (tag === "b") el.className = "tag";
      el.textContent = text;
      button.append(el);
    }
    li.append(button);
    button.addEventListener("click",() => {
      byId("outline").querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed","false");
      button.setAttribute("aria-pressed","true");
      byId("part").textContent = name;
      byId("partfile").textContent = "К40ГП " + number + " " + kind + "_" + name;
      byId("level").textContent = level + " из 5";
      byId("parent").textContent = level === 1 ? "—" : "К40ГП " + parent + " СБ";
      byId("pairhint").textContent = level === 1 ? "Все пары равны 00. Это корень дерева." : "Ненулевых пар — " + (level-1) + ". Замените последнюю из них на 00, чтобы получить номер родителя.";
      if (!byId("tree").hidden && matchMedia("(max-width:760px)").matches) document.querySelector(".stamp").scrollIntoView({block:"nearest"});
    });
  }
  rootList.querySelector("button").click();
  const examples = [
   ["К1 0000.0000 ДТ_Ось ролика","Корень собственной позиции. Уровень 1, в графе «Входит в» — прочерк."],
   ["К2 0000.0000 СБ_Опора роликовая","Самостоятельная сборка со своим деревом. Уровень 1, в графе «Входит в» — прочерк."],
   ["К2 0100.0000 ДТ_Кронштейн","Первая деталь в собственной сборке К2. Уровень 2, входит в К2 0000.0000 СБ."],
   ["О1 0000.0000 СБ_Упор заготовки","Первая самостоятельная позиция для пил. Уровень 1, в графе «Входит в» — прочерк."]
  ];
  function updateItem() {
    const [file,hint] = examples[byId("item").selectedIndex];
    const variant = byId("variant").value;
    byId("itemfile").textContent = file.replace(/(\d{4}\.\d{4}) /, "$1" + variant + " ");
    const mirror = file.startsWith("К2 0000.0000 ") && variant === "-01";
    byId("itemhint").textContent = (mirror ? "Зеркальное исполнение роликовой опоры. " : "") + hint;
  }
  byId("item").addEventListener("change",updateItem);
  byId("variant").addEventListener("change",updateItem);
  updateItem();
}
