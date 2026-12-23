"use strict";

calculatorTypes.set("sheet-weight", {fields:[["Длина L, мм",2000],["Ширина B, мм",1000],["Толщина t, мм",5],rho],
     formula:"m = L × B × t × ρ / 10⁹",unit:"кг",compute:([L,B,t,r])=>L*B*t*r/1e9});
