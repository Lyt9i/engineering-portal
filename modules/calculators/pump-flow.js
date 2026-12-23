"use strict";

calculatorTypes.set("pump-flow", {fields:[["Рабочий объём q, см³/об",32],["Частота n, об/мин",1500],["Объёмный КПД η, %",95]],
     formula:"Q = q × n × (η / 100) / 1000",unit:"л/мин",compute:([q,n,eta])=>q*n*eta/100000});
