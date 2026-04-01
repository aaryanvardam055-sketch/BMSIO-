// Complete IO Descriptions dataset for BMS/HVAC components
// Each entry maps a description to its IO type (DI/DO/AI/AO)

export const IO_DESCRIPTIONS = {
  AHU: [
    { description: "AHU ON/OFF Command", DI: 0, DO: 1, AI: 0, AO: 0, remark: "Relay Command" },
    { description: "AHU ON/OFF Status", DI: 1, DO: 0, AI: 0, AO: 0, remark: "Potential free contact" },
    { description: "AHU Trip Status", DI: 1, DO: 0, AI: 0, AO: 0, remark: "Potential free contact" },
    { description: "AHU Auto/Manual Status", DI: 1, DO: 0, AI: 0, AO: 0, remark: "Potential free contact" },
    { description: "Return Air Temperature", DI: 0, DO: 0, AI: 1, AO: 0, remark: "4-20mA / 0-10V Input" },
    { description: "Supply Air Temperature", DI: 0, DO: 0, AI: 1, AO: 0, remark: "4-20mA / 0-10V Input" },
    { description: "CO2 Sensor", DI: 0, DO: 0, AI: 1, AO: 0, remark: "4-20mA / 0-10V Input" },
    { description: "Humidity Sensor", DI: 0, DO: 0, AI: 1, AO: 0, remark: "4-20mA / 0-10V Input" },
    { description: "Filter DP Status", DI: 1, DO: 0, AI: 0, AO: 0, remark: "Potential free contact" },
    { description: "Damper Control", DI: 0, DO: 0, AI: 0, AO: 1, remark: "4-20mA / 0-10V Output" },
    { description: "Valve Control (CHW Valve)", DI: 0, DO: 0, AI: 0, AO: 1, remark: "4-20mA / 0-10V Output" },
    { description: "VFD Speed Feedback", DI: 0, DO: 0, AI: 1, AO: 0, remark: "4-20mA / 0-10V Input" },
    { description: "VFD Speed Control", DI: 0, DO: 0, AI: 0, AO: 1, remark: "4-20mA / 0-10V Output" },
  ],
  "Cooling Tower": [
    { description: "Cooling Tower Start/Stop", DI: 0, DO: 1, AI: 0, AO: 0, remark: "Relay Command" },
    { description: "Cooling Tower Run Status", DI: 1, DO: 0, AI: 0, AO: 0, remark: "Potential free contact" },
    { description: "Cooling Tower Trip Status", DI: 1, DO: 0, AI: 0, AO: 0, remark: "Potential free contact" },
    { description: "Cooling Tower Fan Status", DI: 1, DO: 0, AI: 0, AO: 0, remark: "Potential free contact" },
    { description: "Cooling Tower Temperature", DI: 0, DO: 0, AI: 1, AO: 0, remark: "4-20mA / 0-10V Input" },
    { description: "Basin Level", DI: 0, DO: 0, AI: 1, AO: 0, remark: "4-20mA / 0-10V Input" },
  ],
  Pump: [
    { description: "Pump ON/OFF Command", DI: 0, DO: 1, AI: 0, AO: 0, remark: "Relay Command" },
    { description: "Pump ON/OFF Status", DI: 1, DO: 0, AI: 0, AO: 0, remark: "Potential free contact" },
    { description: "Pump Trip Indication", DI: 1, DO: 0, AI: 0, AO: 0, remark: "Potential free contact" },
    { description: "Pump Auto/Manual Status", DI: 1, DO: 0, AI: 0, AO: 0, remark: "Potential free contact" },
    { description: "Pump Feedback Status", DI: 1, DO: 0, AI: 0, AO: 0, remark: "Potential free contact" },
  ],
  Chiller: [
    { description: "Chiller ON/OFF Command", DI: 0, DO: 1, AI: 0, AO: 0, remark: "Relay Command" },
    { description: "Chiller ON/OFF Status", DI: 1, DO: 0, AI: 0, AO: 0, remark: "Potential free contact" },
    { description: "Chiller Trip Status", DI: 1, DO: 0, AI: 0, AO: 0, remark: "Potential free contact" },
    { description: "Chiller Alarm Status", DI: 1, DO: 0, AI: 0, AO: 0, remark: "Potential free contact" },
    { description: "Chiller Fault Reset", DI: 0, DO: 1, AI: 0, AO: 0, remark: "Relay Command" },
    { description: "Leaving Water Temperature", DI: 0, DO: 0, AI: 1, AO: 0, remark: "4-20mA / 0-10V Input" },
    { description: "Entering Water Temperature", DI: 0, DO: 0, AI: 1, AO: 0, remark: "4-20mA / 0-10V Input" },
    { description: "Chilled Water Flow", DI: 0, DO: 0, AI: 1, AO: 0, remark: "4-20mA / 0-10V Input" },
    { description: "Modulating Valve Control", DI: 0, DO: 0, AI: 0, AO: 1, remark: "4-20mA / 0-10V Output" },
  ],
};

export const COMPONENT_TYPES = ["AHU", "Cooling Tower", "Pump", "Chiller"];
