"use strict";

calculatorTypes.set("tube-weight", {fields:[["Ширина B, мм",60],["Высота H, мм",40],["Стенка t, мм",3],["Длина L, м",6],rho],
     formula:"m = (B × H − (B − 2t) × (H − 2t)) × L × ρ / 10⁶",unit:"кг",compute:([b,h,t,l,r])=>(b*h-(b-2*t)*(h-2*t))*l*r/1e6});
