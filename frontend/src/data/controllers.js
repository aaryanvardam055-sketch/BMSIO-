// PXC Controllers, TXM Modules, TXS Modules, and Address Key data

export const PXC_CONTROLLERS = [
  {
    model: "PXC4.E16S-2I",
    onboardIO: 16,
    DI: 0,
    DO: 4,
    UIO: 12,
    extendableIO: 50,
    softIntegration: 0,
    powerSupplyMax: 300,
  },
  {
    model: "PXC4.E16-2I/M16",
    onboardIO: 16,
    DI: 0,
    DO: 4,
    UIO: 12,
    extendableIO: 50,
    softIntegration: 40,
    powerSupplyMax: 300,
  },
  {
    model: "PXC5.E24/E24-N",
    onboardIO: 24,
    DI: 2,
    DO: 6,
    UIO: 16,
    extendableIO: 80,
    softIntegration: 120,
    powerSupplyMax: 300,
  },
  {
    model: "PXC7.E400S",
    onboardIO: 0,
    DI: 0,
    DO: 0,
    UIO: 0,
    extendableIO: 100,
    softIntegration: 100,
    powerSupplyMax: 300,
  },
  {
    model: "PXC7.E400M",
    onboardIO: 0,
    DI: 0,
    DO: 0,
    UIO: 0,
    extendableIO: 200,
    softIntegration: 250,
    powerSupplyMax: 300,
  },
  {
    model: "PXC7.E400L",
    onboardIO: 0,
    DI: 0,
    DO: 0,
    UIO: 0,
    extendableIO: 400,
    softIntegration: 600,
    powerSupplyMax: 300,
  },
  {
    model: "PXC5.E003",
    onboardIO: 0,
    DI: 0,
    DO: 0,
    UIO: 0,
    extendableIO: 0,
    softIntegration: 2000,
    powerSupplyMax: 300,
  },
];

export const TXM_MODULES = [
  { model: "TXM1.8D", DI: 8, AI: 0, AO: 0, UIO: 0, XIO: 0, DO: 0, power: 53, costRank: 2 },
  { model: "TXM1.16D", DI: 16, AI: 0, AO: 0, UIO: 0, XIO: 0, DO: 0, power: 65, costRank: 3 },
  { model: "TXM1.8U", DI: 0, AI: 0, AO: 0, UIO: 8, XIO: 0, DO: 0, power: 59, costRank: 5 },
  { model: "TXM1.8X", DI: 0, AI: 0, AO: 0, UIO: 0, XIO: 8, DO: 0, power: 230, costRank: 6 },
  { model: "TXM1.6R", DI: 0, AI: 0, AO: 0, UIO: 0, XIO: 0, DO: 6, power: 68, costRank: 4 },
  { model: "TXM1.4D3R", DI: 4, AI: 0, AO: 0, UIO: 0, XIO: 0, DO: 3, power: 42, costRank: 1 },
];

export const TXS_MODULES = [
  { model: "TXS1.12F10", type: "Power Supply Module", currentRating: "1.2 A" },
  { model: "TXS1.EF10", type: "Bus Communication Module", currentRating: "0" },
];

export const ADDRESS_KEYS = [
  { key: "TXA1.K12", range: "1 - 12", maxModules: 12, description: "+ reset key" },
  { key: "TXA1.K24", range: "1 - 24", maxModules: 24, description: "+ 2 reset keys" },
  { key: "TXA1.K48", range: "25 - 48", maxModules: 48, description: "+ 2 reset keys" },
  { key: "TXA1.K72", range: "49 - 72", maxModules: 72, description: "+ 2 reset keys" },
  { key: "TXA1.K96", range: "73 - 96", maxModules: 96, description: "+ 2 reset keys" },
  { key: "TXA1.K120", range: "97 - 120", maxModules: 120, description: "+ 2 reset keys" },
  { key: "TXA1.5K120", range: "5, 10, 15 ... 120", maxModules: 120, description: "+ 2 reset keys (multiples of 5)" },
];

// Get address key based on total TXM module count
export function getAddressKey(moduleCount) {
  // Special case: if moduleCount is a multiple of 5
  if (moduleCount > 0 && moduleCount % 5 === 0 && moduleCount <= 120) {
    return "TXA1.5K120";
  }
  if (moduleCount <= 12) return "TXA1.K12";
  if (moduleCount <= 24) return "TXA1.K24";
  if (moduleCount <= 48) return "TXA1.K48";
  if (moduleCount <= 72) return "TXA1.K72";
  if (moduleCount <= 96) return "TXA1.K96";
  if (moduleCount <= 120) return "TXA1.K120";
  return "Exceeds max 120 modules";
}
