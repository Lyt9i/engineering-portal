"use strict";

function showHydraulics(tool){
  const card=node("article",undefined,"hydro-card");
  const body=node("div",undefined,"sample-text");
  const launch=node("a","Запустить редактор","primary");
  launch.href=tool.url;
  launch.target="_blank";
  launch.rel="noopener noreferrer";
  launch.append(icon("external"));
  launch.setAttribute("aria-describedby","hydro-hint");
  const hint=node("small","Откроется в новой вкладке. Нужен интернет.");
  hint.id="hydro-hint";
  body.append(node("h2",tool.name),
    node("p","Соберите гидравлическую схему с нуля или по шаблону, запустите симуляцию и подготовьте спецификацию."),
    launch,hint);

  // Декоративный разрез с главной страницы Hydro, без расчётных размеров.
  const drawing=node("div",undefined,"blueprint");
  drawing.innerHTML=`<svg viewBox="-6 0 514 218" aria-hidden="true">
    <defs>
      <pattern id="hydro-metal" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
        <path d="M0 0V6" stroke="#85b9a7" stroke-width="1.5"/>
      </pattern>
      <pattern id="hydro-seal" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)">
        <path d="M0 0V5" stroke="#80e3ae" stroke-width="2"/>
      </pattern>
      <g id="hydro-port">
        <path fill="url(#hydro-metal)" d="M0 64V43H23V64H15V76H8V64Z"/>
        <path d="M5 43V58H18V43M5 48H18M5 52H18M11.5 35V86" stroke-dasharray="6 2"/>
      </g>
    </defs>
    <g fill="url(#hydro-metal)">
      <path d="M85 88H55a25 25 0 1 0 0 44H85M85 93H62M85 127H62M426 95H438a25 25 0 1 1 0 30H426"/>
      <path d="M78 64H99V156H78ZM99 64H305V76H99ZM99 144H305V156H99ZM305 64H345V94H305ZM305 126H345V156H305Z"/>
    </g>
    <circle cx="43" cy="110" r="13" fill="#0c3933"/>
    <circle cx="458" cy="110" r="13" fill="#0c3933"/>
    <circle cx="43" cy="110" r="17"/>
    <circle cx="458" cy="110" r="17"/>
    <path d="M128 94H420V126H128Z" fill="#23574c"/>
    <path d="M128 98H420M128 122H420M398 94V126M403 94V126M415 94V126M424 92V128"/>
    <path fill="url(#hydro-seal)" stroke="#80e3ae" d="M148 76H183V144H148ZM312 83H319V94H312ZM312 126H319V137H312ZM331 82H338V94H331ZM331 126H338V138H331Z"/>
    <path fill="#0c3933" d="M155 76H161V85H155ZM155 135H161V144H155ZM170 76H178V85H170ZM170 135H178V144H170Z"/>
    <path d="M125 95H139V125H125ZM125 101H139M125 119H139M139 92H148V128H139ZM183 85H191V135H183Z"/>
    <use href="#hydro-port" x="108"/><use href="#hydro-port" x="273"/>
    <path d="M10 110H494M43 77V143M458 77V143" stroke-dasharray="12 3 2 3" opacity=".7"/>
  </svg>`;
  card.append(body,drawing);
  el("hydraulics").replaceChildren(node("h1",tool.category),card);
}
