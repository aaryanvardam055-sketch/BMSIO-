import * as XLSX from "xlsx";

/**
 * Export IO Summary data to Excel
 */
export function exportIOSummaryToExcel(rows, projectName, totals, subLocationTotals) {
  const wsData = [
    ["IO Summary Report"],
    [`Project: ${projectName}`],
    [],
    ["Sub-location", "Component", "Instance", "Description", "DI", "DO", "AI", "AO", "Remarks"],
  ];

  rows.forEach((row) => {
    wsData.push([
      row.subLocation,
      row.component,
      row.instance,
      row.description,
      row.DI || "",
      row.DO || "",
      row.AI || "",
      row.AO || "",
      row.remark || "",
    ]);
  });

  wsData.push([]);
  wsData.push(["", "", "", "TOTALS", totals.DI, totals.DO, totals.AI, totals.AO, ""]);

  // Add sub-location wise totals
  if (subLocationTotals && subLocationTotals.length > 0) {
    wsData.push([]);
    wsData.push(["Sub-Location Wise IO Summary"]);
    wsData.push(["Sub-Location", "", "", "", "DI", "DO", "AI", "AO", "Total IO"]);
    subLocationTotals.forEach((sl) => {
      wsData.push([sl.name, "", "", "", sl.DI, sl.DO, sl.AI, sl.AO, sl.DI + sl.DO + sl.AI + sl.AO]);
    });
    wsData.push(["Grand Total", "", "", "", totals.DI, totals.DO, totals.AI, totals.AO, totals.DI + totals.DO + totals.AI + totals.AO]);
  }

  const ws = XLSX.utils.aoa_to_sheet(wsData);

  // Set column widths
  ws["!cols"] = [
    { wch: 18 }, { wch: 16 }, { wch: 12 }, { wch: 30 },
    { wch: 6 }, { wch: 6 }, { wch: 6 }, { wch: 6 }, { wch: 25 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "IO Summary");
  XLSX.writeFile(wb, `${projectName || "IO_Summary"}_Report.xlsx`);
}

/**
 * Export Controller Selection results to Excel
 */
export function exportControllerToExcel(result) {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Summary
  const summaryData = [
    ["Controller Selection Report"],
    [],
    ["Selected Controller", result.controller.model],
    ["Total Physical IO", result.totalPhysicalIO],
    ["SFT Points", result.SFT],
    ["Mode", result.mode === "engineering" ? "Engineering Mode" : "Cost Mode"],
    [],
    ["Onboard IO Allocation"],
    ["Type", "Allocated", "Spare"],
    ["DI", result.onboardAllocation.DI, result.onboardAllocation.spareDI],
    ["DO", result.onboardAllocation.DO, result.onboardAllocation.spareDO],
    ["AI (UIO)", result.onboardAllocation.AI, ""],
    ["AO (UIO)", result.onboardAllocation.AO, ""],
    ["Spare UIO", "", result.onboardAllocation.spareUIO],
    [],
    ["TXM Modules"],
    ["Module", "Qty", "DI Used", "DO Used", "Spare DI", "Spare DO", "Spare UIO", "Power (mA)"],
  ];

  result.txmModules.forEach((m) => {
    summaryData.push([
      m.model, m.quantity, m.diUsed || 0, m.doUsed || 0,
      m.spareDI || 0, m.spareDO || 0, m.spareUIO || 0, m.power * m.quantity,
    ]);
  });

  summaryData.push([]);
  summaryData.push(["Rail Configuration"]);
  summaryData.push(["Rail", "Modules", "Power (mA)", "Remaining (mA)"]);

  result.railConfiguration.rails.forEach((rail) => {
    summaryData.push([
      `Rail ${rail.id}`,
      rail.modules.map((m) => m.model).join(", "),
      rail.totalPower,
      280 - rail.totalPower,
    ]);
  });

  summaryData.push([]);
  summaryData.push(["Address Key", result.addressKey]);
  summaryData.push(["Total Module Count", result.totalModuleCount]);
  summaryData.push(["Total Rails", result.railConfiguration.totalRails]);

  const ws = XLSX.utils.aoa_to_sheet(summaryData);
  ws["!cols"] = [
    { wch: 20 }, { wch: 12 }, { wch: 10 }, { wch: 10 },
    { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 12 },
  ];

  XLSX.utils.book_append_sheet(wb, ws, "Controller Selection");
  XLSX.writeFile(wb, "Controller_Selection_Report.xlsx");
}

/**
 * Import IO Summary from Excel file
 */
export function importIOSummaryFromExcel(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        // Find the header row
        let headerIdx = -1;
        for (let i = 0; i < jsonData.length; i++) {
          const row = jsonData[i];
          if (row && row[0] && String(row[0]).toLowerCase().includes("sub-location")) {
            headerIdx = i;
            break;
          }
        }

        if (headerIdx === -1) {
          // Try alternate: look for "Description" header
          for (let i = 0; i < jsonData.length; i++) {
            const row = jsonData[i];
            if (row && row.some((cell) => String(cell || "").toLowerCase() === "description")) {
              headerIdx = i;
              break;
            }
          }
        }

        if (headerIdx === -1) {
          reject(new Error("Could not find header row in Excel file. Expected columns: Sub-location, Component, Instance, Description, DI, DO, AI, AO"));
          return;
        }

        const rows = [];
        for (let i = headerIdx + 1; i < jsonData.length; i++) {
          const row = jsonData[i];
          if (!row || !row[0] || String(row[3] || "").toUpperCase() === "TOTALS") break;

          rows.push({
            subLocation: String(row[0] || ""),
            component: String(row[1] || ""),
            instance: String(row[2] || ""),
            description: String(row[3] || ""),
            DI: parseInt(row[4]) || 0,
            DO: parseInt(row[5]) || 0,
            AI: parseInt(row[6]) || 0,
            AO: parseInt(row[7]) || 0,
            remark: String(row[8] || ""),
          });
        }

        resolve(rows);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsArrayBuffer(file);
  });
}
