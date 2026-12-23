"use strict";

// Схема по чертежу на с. 2. Ушки обращены внутрь, d₁ больше диаметра отверстия.
function internalRingDiagram(root,fmt){
  function dim(key,path,x,y,text,angle=0){
    return `<g data-key="${key}" class="dim"><path d="${path}"/><text text-anchor="middle" transform="translate(${x} ${y}) rotate(${angle})">${text}</text></g>`;
  }
  const horizontal=(x1,x2,y)=>`M${x1} ${y}H${x2}m-8 -3 8 3 -8 3M${x1+8} ${y-3}l-8 3 8 3`;
  const vertical=(x,y1,y2)=>`M${x} ${y1}V${y2}m-3 -8 3 8 3 -8M${x-3} ${y1+8}l3 -8 3 8`;
  return function draw(r){
    const square=r.d>=170;
    const outline='M174 286A116 116 0 1 1 214 286 '+
      (square?'L209 254Q233 250 252 255':'Q208 285 211 266C215 247 232 243 243 252Q248 257 252 255')+
      ' A94 94 0 1 0 136 255 '+
      (square?'Q155 250 179 254Z':'Q140 257 145 252C156 243 173 247 177 266Q180 285 174 286Z');
    const holes=[157,231].map(x=>`M${x-7} 265a7 7 0 1 0 14 0a7 7 0 1 0 -14 0`).join('');
    const ring=`<svg role="img" aria-label="Внутреннее кольцо в свободном состоянии" viewBox="0 0 388 365">
      <defs><linearGradient id="metal" x1="0" x2="0.9" y1="0.05" y2="1"><stop stop-color="#293b42"/><stop offset=".18" stop-color="#8c9ea2"/><stop offset=".32" stop-color="#475c62"/><stop offset=".57" stop-color="#283941"/><stop offset=".75" stop-color="#83969b"/><stop offset=".93" stop-color="#2b4147"/></linearGradient></defs>
      <path fill-rule="evenodd" d="${outline+holes}" fill="#173035" transform="translate(0 3)"/>
      <path fill-rule="evenodd" d="${outline+holes}" fill="url(#metal)" stroke="#192e32" stroke-width="1.6"/>
      <path d="M194 48V305M54 172H334" class="axis"/>
      ${dim('d2','M78 164V24M310 164V24'+horizontal(78,310,31),194,25,'d₂ = '+fmt(r.d2))}
      ${dim('d3',horizontal(100,288,181),194,165,'d₃ ≈ '+fmt(r.d3))}
      ${dim('d4','M157 265L119 311H24',74,304,'d₄ = '+fmt(r.d4))}
      <text class="caption" text-anchor="middle" x="194" y="350">Кольцо в свободном состоянии</text></svg>`;
    const groove=`<svg role="img" aria-label="Канавка в отверстии, продольный разрез" viewBox="0 0 388 365">
      <defs><pattern id="section" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="10" height="10" fill="#dce6e9"/><path d="M0 0V10" stroke="#71878c" stroke-width="2"/>
      </pattern></defs>
      <g stroke="#354d50" stroke-width="1.8" fill="url(#section)">
        <path d="M82 58H308V104H251V86H208V104H82Q74 92 82 81T82 58Z"/>
        <path d="M82 294H308V248H251V266H208V248H82Q74 260 82 271T82 294Z"/>
      </g>
      <path d="M208 104V86H251V104M208 248V266H251V248" fill="#afdfcb" stroke="#147655" stroke-width="2.5"/>
      <path class="axis" d="M50 176H339"/>
      ${dim('d','M75 104H34M75 248H34'+vertical(41,104,248),30,176,'d = '+r.d,-90)}
      ${dim('d1','M257 86H353M257 266H353'+vertical(346,86,266),366,176,'d₁ = '+fmt(r.d1),-90)}
      ${dim('m','M208 81V26M251 81V26'+horizontal(208,251,36)+'M208 36H93',143,28,'m = '+fmt(r.m)+' H13')}
      ${dim('h','M251 271V322M308 299V322'+horizontal(251,308,316)+'M251 316H133',184,310,'h ≥ '+fmt(r.h))}
      <text class="caption" text-anchor="middle" x="194" y="350">Канавка в отверстии</text></svg>`;
    root.getElementById("draw").innerHTML=ring+groove;
  };
}
