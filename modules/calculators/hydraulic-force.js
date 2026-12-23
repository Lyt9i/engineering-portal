"use strict";

calculatorTypes.set("hydraulic-force", {fields:[D,d,["Давление p, МПа",16]],cylinder:true,
     formula:"F = p × A / 1000", unit:"кН",compute:([D,d,p],A)=>p*A/1000});
