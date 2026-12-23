"use strict";

calculatorTypes.set("oil-volume", {fields:[D,d,L],cylinder:true,
     formula:"V = A × L / 10⁶",unit:"л",compute:([D,d,L],A)=>A*L/1e6});
