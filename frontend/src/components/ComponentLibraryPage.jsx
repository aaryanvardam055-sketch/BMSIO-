import { useState, useRef } from "react";
import { useComponentLibrary } from "@/hooks/useComponentLibrary";
import * as XLSX from "xlsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Plus, Trash, Upload, DownloadSimple, ArrowCounterClockwise,
  CaretDown, CaretRight, Package, ListPlus, FileXls, Warning
} from "@phosphor-icons/react";

export default function ComponentLibraryPage() {
  const lib = useComponentLibrary();
  const [expandedComp, setExpandedComp] = useState(null);
  const [newCompName, setNewCompName] = useState("");
  const [addingDesc, setAddingDesc] = useState(null); // component name being edited
  const [newDesc, setNewDesc] = useState({ description: "", ioType: "DI", remark: "" });
  const fileInputRef = useRef(null);
  const [importTarget, setImportTarget] = useState(null);

  const handleAddComponent = () => {
    if (!newCompName.trim()) return;
    const ok = lib.addComponentType(newCompName.trim());
    if (ok) {
      setNewCompName("");
      setExpandedComp(newCompName.trim());
    }
  };

  const handleAddDescription = (compName) => {
    if (!newDesc.description.trim()) return;
    const desc = {
      description: newDesc.description.trim(),
      DI: newDesc.ioType === "DI" ? 1 : 0,
      DO: newDesc.ioType === "DO" ? 1 : 0,
      AI: newDesc.ioType === "AI" ? 1 : 0,
      AO: newDesc.ioType === "AO" ? 1 : 0,
      remark: newDesc.remark.trim() || getDefaultRemark(newDesc.ioType),
    };
    lib.addSingleDescription(compName, desc);
    setNewDesc({ description: "", ioType: "DI", remark: "" });
  };

  const getDefaultRemark = (ioType) => {
    switch (ioType) {
      case "DI": return "Potential free contact";
      case "DO": return "Relay Command";
      case "AI": return "4-20mA / 0-10V Input";
      case "AO": return "4-20mA / 0-10V Output";
      default: return "";
    }
  };

  // Import descriptions from Excel for a specific component
  const handleImportDescriptions = (e, componentName) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const data = new Uint8Array(ev.target.result);
        const workbook = XLSX.read(data, { type: "array" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });

        // Find header row
        let headerIdx = -1;
        for (let i = 0; i < rows.length; i++) {
          const row = (rows[i] || []).map((c) => String(c || "").toLowerCase());
          if (row.includes("description")) {
            headerIdx = i;
            break;
          }
        }

        const descriptions = [];
        const startIdx = headerIdx >= 0 ? headerIdx + 1 : 0;

        // Detect column positions
        let descCol = 0, diCol = -1, doCol = -1, aiCol = -1, aoCol = -1, remarkCol = -1;
        if (headerIdx >= 0) {
          const hdr = (rows[headerIdx] || []).map((c) => String(c || "").toLowerCase().trim());
          descCol = hdr.findIndex((h) => h.includes("description"));
          diCol = hdr.findIndex((h) => h === "di");
          doCol = hdr.findIndex((h) => h === "do");
          aiCol = hdr.findIndex((h) => h === "ai");
          aoCol = hdr.findIndex((h) => h === "ao");
          remarkCol = hdr.findIndex((h) => h.includes("remark"));
          if (descCol < 0) descCol = 0;
        }

        for (let i = startIdx; i < rows.length; i++) {
          const row = rows[i];
          if (!row || !row[descCol]) continue;
          const descText = String(row[descCol]).trim();
          if (!descText) continue;

          // Determine IO type from columns
          let di = 0, doo = 0, ai = 0, ao = 0;
          if (diCol >= 0 || doCol >= 0 || aiCol >= 0 || aoCol >= 0) {
            di = parseIOVal(row[diCol]);
            doo = parseIOVal(row[doCol]);
            ai = parseIOVal(row[aiCol]);
            ao = parseIOVal(row[aoCol]);
          } else {
            // If no IO columns, try to guess from description
            di = 1; // default to DI
          }

          const remark = remarkCol >= 0 ? String(row[remarkCol] || "").trim() : "";
          descriptions.push({
            description: descText,
            DI: di, DO: doo, AI: ai, AO: ao,
            remark: remark || (di ? "Potential free contact" : doo ? "Relay Command" : ai ? "4-20mA / 0-10V Input" : ao ? "4-20mA / 0-10V Output" : ""),
          });
        }

        if (descriptions.length > 0) {
          // If importing to a component that doesn't exist yet, create it
          if (!lib.allComponentTypes.includes(componentName)) {
            lib.addComponentType(componentName);
          }
          lib.addDescriptions(componentName, descriptions);
          setExpandedComp(componentName);
        }
      };
      reader.readAsArrayBuffer(file);
    } catch (err) {
      console.error("Import error:", err);
    }
    e.target.value = "";
    setImportTarget(null);
  };

  // Import full component library from Excel (multiple sheets = multiple components)
  const handleImportFullLibrary = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const data = new Uint8Array(ev.target.result);
      const workbook = XLSX.read(data, { type: "array" });

      workbook.SheetNames.forEach((sheetName) => {
        const sheet = workbook.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });

        let headerIdx = -1;
        for (let i = 0; i < rows.length; i++) {
          const row = (rows[i] || []).map((c) => String(c || "").toLowerCase());
          if (row.includes("description")) { headerIdx = i; break; }
        }

        const descriptions = [];
        const startIdx = headerIdx >= 0 ? headerIdx + 1 : 0;
        let descCol = 0, diCol = -1, doCol = -1, aiCol = -1, aoCol = -1, remarkCol = -1;
        if (headerIdx >= 0) {
          const hdr = (rows[headerIdx] || []).map((c) => String(c || "").toLowerCase().trim());
          descCol = Math.max(0, hdr.findIndex((h) => h.includes("description")));
          diCol = hdr.findIndex((h) => h === "di");
          doCol = hdr.findIndex((h) => h === "do");
          aiCol = hdr.findIndex((h) => h === "ai");
          aoCol = hdr.findIndex((h) => h === "ao");
          remarkCol = hdr.findIndex((h) => h.includes("remark"));
        }

        for (let i = startIdx; i < rows.length; i++) {
          const row = rows[i];
          if (!row || !row[descCol]) continue;
          const descText = String(row[descCol]).trim();
          if (!descText) continue;
          let di = parseIOVal(row[diCol]);
          let doo = parseIOVal(row[doCol]);
          let ai = parseIOVal(row[aiCol]);
          let ao = parseIOVal(row[aoCol]);
          if (!di && !doo && !ai && !ao) di = 1;
          const remark = remarkCol >= 0 ? String(row[remarkCol] || "").trim() : "";
          descriptions.push({
            description: descText, DI: di, DO: doo, AI: ai, AO: ao,
            remark: remark || (di ? "Potential free contact" : doo ? "Relay Command" : ai ? "4-20mA / 0-10V Input" : "4-20mA / 0-10V Output"),
          });
        }

        if (descriptions.length > 0) {
          const compName = sheetName.trim();
          if (!lib.allComponentTypes.includes(compName)) {
            lib.addComponentType(compName);
          }
          lib.addDescriptions(compName, descriptions);
        }
      });
    };
    reader.readAsArrayBuffer(file);
    e.target.value = "";
  };

  // Download template Excel
  const handleDownloadTemplate = () => {
    const wb = XLSX.utils.book_new();
    const templateData = [
      ["Description", "DI", "DO", "AI", "AO", "Remark"],
      ["Example ON/OFF Command", "", "1", "", "", "Relay Command"],
      ["Example Status", "1", "", "", "", "Potential free contact"],
      ["Example Temperature", "", "", "1", "", "4-20mA / 0-10V Input"],
      ["Example Valve Control", "", "", "", "1", "4-20mA / 0-10V Output"],
    ];
    const ws = XLSX.utils.aoa_to_sheet(templateData);
    ws["!cols"] = [{ wch: 30 }, { wch: 6 }, { wch: 6 }, { wch: 6 }, { wch: 6 }, { wch: 25 }];
    XLSX.utils.book_append_sheet(wb, ws, "ComponentName");
    XLSX.writeFile(wb, "IO_Description_Template.xlsx");
  };

  // Export entire library to Excel
  const handleExportLibrary = () => {
    const wb = XLSX.utils.book_new();
    lib.allComponentTypes.forEach((comp) => {
      const descs = lib.allDescriptions[comp] || [];
      const data = [["Description", "DI", "DO", "AI", "AO", "Remark"]];
      descs.forEach((d) => {
        data.push([d.description, d.DI || "", d.DO || "", d.AI || "", d.AO || "", d.remark || ""]);
      });
      const ws = XLSX.utils.aoa_to_sheet(data);
      ws["!cols"] = [{ wch: 30 }, { wch: 6 }, { wch: 6 }, { wch: 6 }, { wch: 6 }, { wch: 25 }];
      // Sheet names max 31 chars
      XLSX.utils.book_append_sheet(wb, ws, comp.substring(0, 31));
    });
    XLSX.writeFile(wb, "Component_Library.xlsx");
  };

  return (
    <div className="space-y-6 animate-fade-in" data-testid="component-library-page">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Component Library</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Manage component types and their IO descriptions. Add new components or import from Excel.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" className="gap-2 rounded-sm" onClick={handleDownloadTemplate} data-testid="download-template-btn">
            <DownloadSimple size={14} />
            Template
          </Button>
          <Button variant="outline" size="sm" className="gap-2 rounded-sm" onClick={handleExportLibrary} data-testid="export-library-btn">
            <FileXls size={14} weight="duotone" />
            Export All
          </Button>
          <label className="cursor-pointer">
            <input type="file" accept=".xlsx,.xls" className="hidden" onChange={handleImportFullLibrary} />
            <div className="inline-flex items-center gap-2 h-8 px-3 text-xs font-medium rounded-sm bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer" data-testid="import-library-btn">
              <Upload size={14} />
              Import Library
            </div>
          </label>
        </div>
      </div>

      {/* Add New Component */}
      <Card className="rounded-sm border-slate-200 dark:border-slate-800" data-testid="add-component-card">
        <CardContent className="p-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={newCompName}
              onChange={(e) => setNewCompName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddComponent()}
              placeholder="New component name (e.g., FCU, VRF, PAC, FAF, ERV...)"
              className="flex-1 bg-background border border-input rounded-sm px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              data-testid="new-component-name-input"
            />
            <Button onClick={handleAddComponent} size="sm" className="gap-1 rounded-sm bg-blue-600 hover:bg-blue-700 text-white" data-testid="add-component-btn">
              <Plus size={16} weight="bold" />
              Add Component
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Deleted defaults restore */}
      {lib.deletedDefaults.length > 0 && (
        <div className="flex items-center gap-2 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-sm">
          <Warning size={16} className="text-amber-600 shrink-0" />
          <span className="text-xs text-amber-700 dark:text-amber-400">Removed default components:</span>
          {lib.deletedDefaults.map((name) => (
            <Button key={name} variant="outline" size="sm" className="h-6 text-xs gap-1 rounded-sm" onClick={() => lib.restoreComponentType(name)}>
              <ArrowCounterClockwise size={12} /> {name}
            </Button>
          ))}
        </div>
      )}

      {/* Component List */}
      <div className="space-y-3">
        {lib.allComponentTypes.map((comp) => {
          const descs = lib.allDescriptions[comp] || [];
          const isExpanded = expandedComp === comp;
          const isCustom = lib.isCustomComponent(comp);

          return (
            <Card key={comp} className="rounded-sm border-slate-200 dark:border-slate-800 overflow-hidden" data-testid={`comp-card-${comp}`}>
              {/* Component Header */}
              <div
                className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                onClick={() => setExpandedComp(isExpanded ? null : comp)}
              >
                <div className="flex items-center gap-2">
                  {isExpanded ? <CaretDown size={16} /> : <CaretRight size={16} />}
                  <Package size={16} weight="duotone" className="text-blue-600 dark:text-blue-400" />
                  <span className="font-semibold text-sm">{comp}</span>
                  <Badge variant="secondary" className="rounded-sm text-xs">{descs.length} descriptions</Badge>
                  {isCustom && <Badge className="rounded-sm text-xs bg-emerald-600 text-white">Custom</Badge>}
                </div>
                <div className="flex items-center gap-1">
                  <label className="cursor-pointer" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="file"
                      accept=".xlsx,.xls"
                      className="hidden"
                      onChange={(e) => handleImportDescriptions(e, comp)}
                    />
                    <div className="inline-flex items-center gap-1 h-7 px-2 text-xs rounded-sm border border-input hover:bg-accent transition-colors cursor-pointer" data-testid={`import-desc-${comp}`}>
                      <Upload size={12} />
                      Import
                    </div>
                  </label>
                  {isCustom && (
                    <Button
                      variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-red-500"
                      onClick={(e) => { e.stopPropagation(); lib.removeComponentType(comp); }}
                      data-testid={`remove-comp-${comp}`}
                    >
                      <Trash size={14} />
                    </Button>
                  )}
                </div>
              </div>

              {/* Expanded: Description List */}
              {isExpanded && (
                <div className="p-4 space-y-3 animate-fade-in">
                  {/* Add Description Form */}
                  <div className="flex flex-wrap gap-2 items-end p-3 bg-slate-50 dark:bg-slate-800/30 rounded-sm border border-slate-200 dark:border-slate-700">
                    <div className="flex-1 min-w-[200px]">
                      <label className="block text-xs font-medium text-muted-foreground mb-1">Description</label>
                      <input
                        type="text"
                        value={newDesc.description}
                        onChange={(e) => setNewDesc((p) => ({ ...p, description: e.target.value }))}
                        onKeyDown={(e) => e.key === "Enter" && handleAddDescription(comp)}
                        placeholder="e.g., Fan ON/OFF Command"
                        className="w-full bg-background border border-input rounded-sm px-2.5 py-1.5 text-sm focus:ring-1 focus:ring-blue-500 outline-none"
                        data-testid={`new-desc-input-${comp}`}
                      />
                    </div>
                    <div className="w-24">
                      <label className="block text-xs font-medium text-muted-foreground mb-1">IO Type</label>
                      <select
                        value={newDesc.ioType}
                        onChange={(e) => setNewDesc((p) => ({ ...p, ioType: e.target.value }))}
                        className="w-full bg-background border border-input rounded-sm px-2 py-1.5 text-sm focus:ring-1 focus:ring-blue-500 outline-none"
                        data-testid={`new-desc-iotype-${comp}`}
                      >
                        <option value="DI">DI</option>
                        <option value="DO">DO</option>
                        <option value="AI">AI</option>
                        <option value="AO">AO</option>
                      </select>
                    </div>
                    <div className="flex-1 min-w-[150px]">
                      <label className="block text-xs font-medium text-muted-foreground mb-1">Remark (optional)</label>
                      <input
                        type="text"
                        value={newDesc.remark}
                        onChange={(e) => setNewDesc((p) => ({ ...p, remark: e.target.value }))}
                        placeholder="Auto-filled if empty"
                        className="w-full bg-background border border-input rounded-sm px-2.5 py-1.5 text-sm focus:ring-1 focus:ring-blue-500 outline-none"
                        data-testid={`new-desc-remark-${comp}`}
                      />
                    </div>
                    <Button size="sm" className="gap-1 rounded-sm bg-blue-600 hover:bg-blue-700 text-white h-8" onClick={() => handleAddDescription(comp)} data-testid={`add-desc-btn-${comp}`}>
                      <ListPlus size={14} />
                      Add
                    </Button>
                  </div>

                  {/* Description Table */}
                  {descs.length > 0 ? (
                    <div className="border border-slate-200 dark:border-slate-800 rounded-sm overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-slate-50 dark:bg-slate-800/50">
                            <TableHead className="text-xs py-2 px-3 w-8">#</TableHead>
                            <TableHead className="text-xs py-2 px-3">Description</TableHead>
                            <TableHead className="text-xs py-2 px-3 text-center w-12">DI</TableHead>
                            <TableHead className="text-xs py-2 px-3 text-center w-12">DO</TableHead>
                            <TableHead className="text-xs py-2 px-3 text-center w-12">AI</TableHead>
                            <TableHead className="text-xs py-2 px-3 text-center w-12">AO</TableHead>
                            <TableHead className="text-xs py-2 px-3">Remark</TableHead>
                            <TableHead className="text-xs py-2 px-3 w-10"></TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {descs.map((desc, idx) => {
                            const isCustomDesc = lib.isCustomDescription(comp, desc.description);
                            return (
                              <TableRow key={idx} className="border-t border-slate-200 dark:border-slate-800">
                                <TableCell className="py-2 px-3 text-xs text-muted-foreground tabular-nums">{idx + 1}</TableCell>
                                <TableCell className="py-2 px-3 text-sm">
                                  {desc.description}
                                  {isCustomDesc && <Badge variant="outline" className="ml-2 rounded-sm text-[10px] py-0">custom</Badge>}
                                </TableCell>
                                <TableCell className="py-2 px-3 text-center text-xs">{desc.DI ? <span className="text-emerald-600 font-bold">1</span> : "-"}</TableCell>
                                <TableCell className="py-2 px-3 text-center text-xs">{desc.DO ? <span className="text-amber-600 font-bold">1</span> : "-"}</TableCell>
                                <TableCell className="py-2 px-3 text-center text-xs">{desc.AI ? <span className="text-purple-600 font-bold">1</span> : "-"}</TableCell>
                                <TableCell className="py-2 px-3 text-center text-xs">{desc.AO ? <span className="text-red-600 font-bold">1</span> : "-"}</TableCell>
                                <TableCell className="py-2 px-3 text-xs text-muted-foreground">{desc.remark}</TableCell>
                                <TableCell className="py-2 px-3 text-center">
                                  {isCustomDesc && (
                                    <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-red-500"
                                      onClick={() => lib.removeDescription(comp, desc.description)}
                                      data-testid={`remove-desc-${comp}-${idx}`}
                                    >
                                      <Trash size={12} />
                                    </Button>
                                  )}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <Package size={32} className="mx-auto mb-2 opacity-40" />
                      <p className="text-sm">No descriptions yet. Add manually or import from Excel.</p>
                    </div>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {lib.allComponentTypes.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <Package size={48} className="mx-auto mb-3 opacity-30" />
          <p className="text-base">No components in library.</p>
          <p className="text-sm mt-1">Add a component above or import from Excel.</p>
        </div>
      )}
    </div>
  );
}

function parseIOVal(val) {
  if (val === undefined || val === null || val === "") return 0;
  const s = String(val).trim().toLowerCase();
  if (s === "1" || s === "yes" || s === "true" || s === "x" || s === "\u2713" || s === "\u2714") return 1;
  return parseInt(s) ? 1 : 0;
}
