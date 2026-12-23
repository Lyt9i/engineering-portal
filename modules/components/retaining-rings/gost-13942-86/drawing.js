"use strict";

function ringDiagram(root,fmt){
    const $=id=>root.getElementById(id);
    function dim(key,path,x,y,text,angle=0){
     return `<g data-key="${key}" class="dim"><path d="${path}"/><text text-anchor="middle" transform="translate(${x} ${y}) rotate(${angle})">${text}</text></g>`
    }
    const horizontal=(x1,x2,y)=>`M${x1} ${y}H${x2}m-8 -3 8 3 -8 3M${x1+8} ${y-3}l-8 3 8 3`;
    const vertical=(x,y1,y2)=>`M${x} ${y1}V${y2}m-3 -8 3 8 3 -8M${x-3} ${y1+8}l3 -8 3 8`;
    function draw(r){
     const small=r.d<=9,big=r.d>=170;
     const main=`M144 276A113 113 0 1 1 244 276`;
     const outline=main+' '+(small?'Q237 284 229 293L216 296V286a6 6 0 0 0 0-12L216 270Q228 269 238 265':big?'L204 290V270Q224 269 238 265':'Q237 280 237 289Q237 305 220 305Q204 305 204 285L204 278Q204 271 212 270Q227 269 238 265')+' A96 96 0 1 0 150 265 '+(small?'Q160 269 172 270V274a6 6 0 0 0 0 12V296L159 293Q151 284 144 276Z':big?'Q164 269 184 270V290L144 276Z':'Q161 269 176 270Q184 271 184 278L184 285Q184 305 168 305Q151 305 151 289Q151 280 144 276Z');
     const holes=small?'': [168,220].map(x=>`M${x-7} ${big?279:287}a7 7 0 1 0 14 0a7 7 0 1 0 -14 0`).join('');
     const ring=`<svg role="img" aria-label="Кольцо в свободном состоянии" viewBox="0 0 388 365">
     <defs><linearGradient id="metal" x1="0" x2="0.9" y1="0.05" y2="1"><stop stop-color="#293b42"/><stop offset=".18" stop-color="#8c9ea2"/><stop offset=".32" stop-color="#475c62"/><stop offset=".57" stop-color="#283941"/><stop offset=".75" stop-color="#83969b"/><stop offset=".93" stop-color="#2b4147"/></linearGradient></defs>
     <path fill-rule="evenodd" d="${outline+holes}" fill="#173035" transform="translate(0 3)"/>
     <path fill-rule="evenodd" d="${outline+holes}" fill="url(#metal)" stroke="#192e32" stroke-width="1.6"/>
     <path d="M194 50V316M54 174H334" class="axis"/>
     ${dim('d3','M81 167V24M307 167V24'+horizontal(81,307,31),194,25,'d₃ ≈ '+fmt(r.d3))}
     ${dim('d2',horizontal(98,290,180),194,166,'d₂ = '+fmt(r.d2))}
     ${dim('d4','M'+(small?'169 281':big?'166 279':'166 287')+'L121 313H22',75,307,'d₄ = '+fmt(r.d4))}
     <text class="caption" text-anchor="middle" x="194" y="350">Кольцо в свободном состоянии</text></svg>`;
     const groove=`<svg role="img" aria-label="Канавка на валу" viewBox="0 0 388 365">
     <defs><linearGradient id="shaft" x2="0" y2="1"><stop stop-color="#87999f"/><stop offset=".08" stop-color="#d5dfe2"/><stop offset=".24" stop-color="#fbfdfd"/><stop offset=".46" stop-color="#bdcbd0"/><stop offset=".74" stop-color="#84979e"/><stop offset=".89" stop-color="#647b82"/><stop offset="1" stop-color="#c1ccce"/></linearGradient>
     <linearGradient id="slot" x2="0" y2="1"><stop stop-color="#125844"/><stop offset=".22" stop-color="#9ad7b8"/><stop offset=".75" stop-color="#147655"/><stop offset="1" stop-color="#0b4536"/></linearGradient></defs>
     <g stroke="#354d50" stroke-width="1.7" fill="url(#shaft)">
     <path d="M82 75H208V277H82Q72 227 82 176T82 75Z"/><path d="M208 89H251V263H208Z" fill="url(#slot)"/><path d="M251 75H308V277H251Z"/></g>
     <path class="axis" d="M50 176H339"/>
     ${dim('d','M75 75H34M75 277H34'+vertical(41,75,277),30,176,'d = '+r.d,-90)}
     ${dim('d1','M257 89H353M257 263H353'+vertical(346,89,263),366,176,'d₁ = '+fmt(r.d1),-90)}
     ${dim('m','M208 71V26M251 71V26'+horizontal(208,251,36)+'M208 36H93',143,28,'m = '+fmt(r.m)+' H13')}
     ${dim('h','M251 282V318M308 282V318'+horizontal(251,308,308)+'M251 308H133',184,301,'h ≥ '+fmt(r.h))}
     <text class="caption" text-anchor="middle" x="194" y="350">Канавка на валу</text></svg>`;
     $('draw').innerHTML=ring+groove;
    }
    return draw;
}
