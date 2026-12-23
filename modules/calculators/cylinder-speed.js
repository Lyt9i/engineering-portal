"use strict";

calculatorTypes.set("cylinder-speed", {fields:[D,d,["Подача Q, л/мин",40]],cylinder:true,
     formula:"v = Q × 10⁶ / (60 × A)",unit:"мм/с",compute:([D,d,Q],A)=>Q*1e6/(60*A)});
