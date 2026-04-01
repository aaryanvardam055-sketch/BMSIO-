import { PXC_CONTROLLERS, TXM_MODULES, getAddressKey } from "@/data/controllers";

/**
 * Main controller selection algorithm
 * @param {Object} inputs - { DI, DO, AI, AO, SFT, mode: 'engineering'|'cost' }
 * @returns {Object} Complete selection result
 */
export function selectController(inputs) {
  const { DI = 0, DO = 0, AI = 0, AO = 0, SFT = 0, mode = "engineering" } = inputs;

  // Step 1: Pre-processing - Physical IO excludes SFT
  const totalPhysicalIO = DI + DO + AI + AO;

  // Step 2: Select PXC controller
  // Find smallest controller where totalPhysicalIO <= onboardIO + extendableIO
  // AND SFT <= softIntegration capacity
  const eligibleControllers = PXC_CONTROLLERS.filter((c) => {
    const totalCapacity = c.onboardIO + c.extendableIO;
    const sftOk = SFT === 0 || c.softIntegration >= SFT;
    return totalPhysicalIO <= totalCapacity && sftOk;
  });

  if (eligibleControllers.length === 0) {
    return { error: "No suitable controller found for the given IO requirements." };
  }

  // Pick the smallest suitable controller
  const controller = eligibleControllers[0];

  // Step 3: Onboard IO allocation
  // Allocate DI first, then DO, then AI using UIO, then AO using UIO
  let remainDI = DI;
  let remainDO = DO;
  let remainAI = AI;
  let remainAO = AO;

  // Onboard DI allocation
  const onboardDI = Math.min(remainDI, controller.DI);
  remainDI -= onboardDI;

  // Onboard DO allocation
  const onboardDO = Math.min(remainDO, controller.DO);
  remainDO -= onboardDO;

  // Remaining UIO for AI and AO
  let availableUIO = controller.UIO;

  // Allocate AI from UIO
  const onboardAI = Math.min(remainAI, availableUIO);
  remainAI -= onboardAI;
  availableUIO -= onboardAI;

  // Allocate AO from UIO
  const onboardAO = Math.min(remainAO, availableUIO);
  remainAO -= onboardAO;
  availableUIO -= onboardAO;

  const onboardAllocation = {
    DI: onboardDI,
    DO: onboardDO,
    AI: onboardAI,
    AO: onboardAO,
    spareUIO: availableUIO,
    spareDI: controller.DI - onboardDI,
    spareDO: controller.DO - onboardDO,
  };

  // Step 4: TXM Module allocation for remaining IO
  const txmResult = allocateTXMModules(remainDI, remainDO, remainAI, remainAO, mode);

  // Step 5: Power rail configuration
  const railConfig = configurePowerRails(txmResult.modules, controller.powerSupplyMax);

  // Step 6: Address key
  const totalModuleCount = txmResult.modules.reduce((sum, m) => sum + m.quantity, 0);
  const addressKey = getAddressKey(totalModuleCount);

  return {
    controller: controller,
    totalPhysicalIO,
    SFT,
    onboardAllocation,
    txmModules: txmResult.modules,
    txmSummary: txmResult.summary,
    railConfiguration: railConfig,
    addressKey,
    totalModuleCount,
    mode,
  };
}

/**
 * Allocate remaining IO to TXM modules
 */
function allocateTXMModules(remainDI, remainDO, remainAI, remainAO, mode) {
  const modules = [];
  let rDI = remainDI;
  let rDO = remainDO;
  let rAI = remainAI;
  let rAO = remainAO;

  // Sort modules by preference based on mode
  const sortedModules = [...TXM_MODULES].sort((a, b) => {
    if (mode === "cost") return a.costRank - b.costRank;
    // Engineering mode: prefer larger modules (lower cost rank means smaller/cheaper)
    return b.costRank - a.costRank;
  });

  // Phase 1: Handle hybrid modules (TXM1.4D3R) if both DI and DO remain
  if (rDI > 0 && rDO > 0) {
    const hybrid = TXM_MODULES.find((m) => m.model === "TXM1.4D3R");
    if (hybrid) {
      if (mode === "cost") {
        // Cost mode: prefer hybrid modules
        while (rDI > 0 && rDO > 0) {
          const diUsed = Math.min(rDI, hybrid.DI);
          const doUsed = Math.min(rDO, hybrid.DO);
          rDI -= diUsed;
          rDO -= doUsed;
          modules.push({
            model: hybrid.model,
            quantity: 1,
            power: hybrid.power,
            diUsed,
            doUsed,
            spareDI: hybrid.DI - diUsed,
            spareDO: hybrid.DO - doUsed,
            spareUIO: 0,
          });
        }
      } else {
        // Engineering mode: use hybrid only if it's efficient
        // Use hybrid when remaining DI <= 4 and remaining DO <= 3
        if (rDI <= 4 && rDO <= 3) {
          const diUsed = Math.min(rDI, hybrid.DI);
          const doUsed = Math.min(rDO, hybrid.DO);
          rDI -= diUsed;
          rDO -= doUsed;
          modules.push({
            model: hybrid.model,
            quantity: 1,
            power: hybrid.power,
            diUsed,
            doUsed,
            spareDI: hybrid.DI - diUsed,
            spareDO: hybrid.DO - doUsed,
            spareUIO: 0,
          });
        }
      }
    }
  }

  // Phase 2: Allocate remaining DI
  if (rDI > 0) {
    if (mode === "engineering") {
      // Prefer TXM1.16D (larger)
      while (rDI > 0) {
        if (rDI > 8) {
          const mod = TXM_MODULES.find((m) => m.model === "TXM1.16D");
          const used = Math.min(rDI, 16);
          rDI -= used;
          modules.push({
            model: mod.model, quantity: 1, power: mod.power,
            diUsed: used, doUsed: 0, spareDI: 16 - used, spareDO: 0, spareUIO: 0,
          });
        } else {
          const mod = TXM_MODULES.find((m) => m.model === "TXM1.8D");
          const used = Math.min(rDI, 8);
          rDI -= used;
          modules.push({
            model: mod.model, quantity: 1, power: mod.power,
            diUsed: used, doUsed: 0, spareDI: 8 - used, spareDO: 0, spareUIO: 0,
          });
        }
      }
    } else {
      // Cost mode: prefer TXM1.8D (smaller/cheaper)
      while (rDI > 0) {
        if (rDI <= 8) {
          const mod = TXM_MODULES.find((m) => m.model === "TXM1.8D");
          const used = Math.min(rDI, 8);
          rDI -= used;
          modules.push({
            model: mod.model, quantity: 1, power: mod.power,
            diUsed: used, doUsed: 0, spareDI: 8 - used, spareDO: 0, spareUIO: 0,
          });
        } else {
          const mod = TXM_MODULES.find((m) => m.model === "TXM1.16D");
          const used = Math.min(rDI, 16);
          rDI -= used;
          modules.push({
            model: mod.model, quantity: 1, power: mod.power,
            diUsed: used, doUsed: 0, spareDI: 16 - used, spareDO: 0, spareUIO: 0,
          });
        }
      }
    }
  }

  // Phase 3: Allocate remaining DO
  if (rDO > 0) {
    const doMod = TXM_MODULES.find((m) => m.model === "TXM1.6R");
    while (rDO > 0) {
      const used = Math.min(rDO, 6);
      rDO -= used;
      modules.push({
        model: doMod.model, quantity: 1, power: doMod.power,
        diUsed: 0, doUsed: used, spareDI: 0, spareDO: 6 - used, spareUIO: 0,
      });
    }
  }

  // Phase 4: Allocate remaining AI and AO using UIO modules (TXM1.8U)
  const totalAnalog = rAI + rAO;
  if (totalAnalog > 0) {
    const uioMod = TXM_MODULES.find((m) => m.model === "TXM1.8U");
    let rAnalog = totalAnalog;
    while (rAnalog > 0) {
      const used = Math.min(rAnalog, 8);
      rAnalog -= used;
      modules.push({
        model: uioMod.model, quantity: 1, power: uioMod.power,
        diUsed: 0, doUsed: 0, spareDI: 0, spareDO: 0,
        spareUIO: 8 - used,
        aiUsed: Math.min(rAI, used),
        aoUsed: Math.min(rAO, Math.max(0, used - rAI)),
      });
      const aiAllocated = Math.min(rAI, used);
      rAI -= aiAllocated;
      rAO -= (used - aiAllocated);
    }
  }

  // Consolidate duplicate modules
  const consolidated = [];
  modules.forEach((mod) => {
    const existing = consolidated.find((c) => c.model === mod.model && !c._locked);
    if (existing) {
      existing.quantity += mod.quantity;
      existing.diUsed += mod.diUsed;
      existing.doUsed += mod.doUsed;
      existing.spareDI = (existing.spareDI || 0) + (mod.spareDI || 0);
      existing.spareDO = (existing.spareDO || 0) + (mod.spareDO || 0);
      existing.spareUIO = (existing.spareUIO || 0) + (mod.spareUIO || 0);
    } else {
      consolidated.push({ ...mod, _locked: false });
    }
  });

  // Clean up _locked flag
  consolidated.forEach((m) => delete m._locked);

  const summary = {
    totalDI: modules.reduce((s, m) => s + (m.diUsed || 0), 0),
    totalDO: modules.reduce((s, m) => s + (m.doUsed || 0), 0),
    totalAI: modules.reduce((s, m) => s + (m.aiUsed || 0), 0),
    totalAO: modules.reduce((s, m) => s + (m.aoUsed || 0), 0),
    totalPower: modules.reduce((s, m) => s + m.power * m.quantity, 0),
  };

  return { modules: consolidated, summary };
}

/**
 * Configure power rails
 * Rail 1: max 280mA (powered by PXC's 300mA supply)
 * Subsequent rails: max 1000mA (powered by TXS1.12F10 @ 1.2A, 1000mA usable)
 */
function configurePowerRails(modules, maxPower) {
  const rails = [];
  const RAIL_1_MAX = 280;
  const ADDITIONAL_RAIL_MAX = 1000; // TXS1.12F10 provides 1.2A, 1000mA usable for TXM modules
  let currentRail = { id: 1, modules: [], totalPower: 0, maxPower: RAIL_1_MAX };

  // Flatten modules by quantity
  const flatModules = [];
  modules.forEach((mod) => {
    for (let i = 0; i < mod.quantity; i++) {
      flatModules.push({ ...mod, quantity: 1 });
    }
  });

  flatModules.forEach((mod) => {
    const currentMax = currentRail.maxPower;
    if (currentRail.totalPower + mod.power > currentMax) {
      rails.push(currentRail);
      currentRail = {
        id: rails.length + 2,
        modules: [],
        totalPower: 0,
        maxPower: ADDITIONAL_RAIL_MAX,
      };
    }
    currentRail.modules.push(mod);
    currentRail.totalPower += mod.power;
  });

  if (currentRail.modules.length > 0) {
    rails.push(currentRail);
  }

  // Add power supply and communication modules for additional rails
  const additionalModules = [];
  if (rails.length > 1) {
    for (let i = 1; i < rails.length; i++) {
      additionalModules.push({
        railId: rails[i].id,
        powerSupply: "TXS1.12F10",
        communication: "TXS1.EF10",
      });
    }
  }

  return { rails, additionalModules, totalRails: rails.length };
}
