import { useState, useCallback } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useComponentLibrary } from "@/hooks/useComponentLibrary";
import { exportIOSummaryToExcel, importIOSummaryFromExcel } from "@/lib/excelUtils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import {
  Plus, Trash, FloppyDisk, PencilSimple, FileXls, Upload,
  CaretDown, CaretRight, ArrowRight, Check, MapPin, Buildings
} from "@phosphor-icons/react";

export default function IOSummaryPage({ onSendToController }) {
  const { allDescriptions, allComponentTypes } = useComponentLibrary();
  const [project, setProject] = useLocalStorage("bms-project", {
    name: "",
    location: "",
    subLocations: [],
  });
  const [activeSubLoc, setActiveSubLoc] = useState(null);
  const [editingInstance, setEditingInstance] = useState(null);
  const [showSummary, setShowSummary] = useState(false);
  const [newSubLocName, setNewSubLocName] = useState("");
  const [expandedSubLocs, setExpandedSubLocs] = useState({});

  // Project Setup handlers
  const updateProject = useCallback((field, value) => {
    setProject((prev) => ({ ...prev, [field]: value }));
  }, [setProject]);

  const addSubLocation = useCallback(() => {
    if (!newSubLocName.trim()) return;
    const exists = project.subLocations.some(
      (s) => s.name.toLowerCase() === newSubLocName.trim().toLowerCase()
    );
    if (exists) return;
    setProject((prev) => ({
      ...prev,
      subLocations: [
        ...prev.subLocations,
        { id: Date.now().toString(), name: newSubLocName.trim(), components: [], instances: [] },
      ],
    }));
    setNewSubLocName("");
  }, [newSubLocName, project.subLocations, setProject]);

  const removeSubLocation = useCallback((id) => {
    setProject((prev) => ({
      ...prev,
      subLocations: prev.subLocations.filter((s) => s.id !== id),
    }));
  }, [setProject]);

  const toggleComponent = useCallback((subLocId, componentType) => {
    setProject((prev) => ({
      ...prev,
      subLocations: prev.subLocations.map((sl) => {
        if (sl.id !== subLocId) return sl;
        const exists = sl.components.find((c) => c.type === componentType);
        let newComps;
        if (exists) {
          newComps = sl.components.filter((c) => c.type !== componentType);
          // Also remove related instances
          const newInstances = sl.instances.filter((i) => i.component !== componentType);
          return { ...sl, components: newComps, instances: newInstances };
        } else {
          newComps = [...sl.components, { type: componentType, quantity: 1 }];
          // Generate 1 instance by default
          const newInstances = [...sl.instances, {
            id: `${subLocId}-${componentType}-1`,
            component: componentType,
            name: `${componentType}-1`,
            descriptions: [],
          }];
          return { ...sl, components: newComps, instances: newInstances };
        }
      }),
    }));
  }, [setProject]);

  const updateComponentQty = useCallback((subLocId, componentType, qty) => {
    const numQty = Math.max(1, Math.min(50, parseInt(qty) || 1));
    setProject((prev) => ({
      ...prev,
      subLocations: prev.subLocations.map((sl) => {
        if (sl.id !== subLocId) return sl;
        const newComps = sl.components.map((c) =>
          c.type === componentType ? { ...c, quantity: numQty } : c
        );
        // Regenerate instances
        const otherInstances = sl.instances.filter((i) => i.component !== componentType);
        const newInstances = [];
        for (let i = 1; i <= numQty; i++) {
          const existingInst = sl.instances.find(
            (inst) => inst.component === componentType && inst.name === `${componentType}-${i}`
          );
          newInstances.push(
            existingInst || {
              id: `${subLocId}-${componentType}-${i}`,
              component: componentType,
              name: `${componentType}-${i}`,
              descriptions: [],
            }
          );
        }
        return { ...sl, components: newComps, instances: [...otherInstances, ...newInstances] };
      }),
    }));
  }, [setProject]);

  const toggleDescription = useCallback((subLocId, instanceId, desc) => {
    setProject((prev) => ({
      ...prev,
      subLocations: prev.subLocations.map((sl) => {
        if (sl.id !== subLocId) return sl;
        return {
          ...sl,
          instances: sl.instances.map((inst) => {
            if (inst.id !== instanceId) return inst;
            const exists = inst.descriptions.find((d) => d.description === desc.description);
            if (exists) {
              return { ...inst, descriptions: inst.descriptions.filter((d) => d.description !== desc.description) };
            }
            return { ...inst, descriptions: [...inst.descriptions, desc] };
          }),
        };
      }),
    }));
  }, [setProject]);

  const selectAllDescriptions = useCallback((subLocId, instanceId, componentType) => {
    const allDescs = allDescriptions[componentType] || [];
    setProject((prev) => ({
      ...prev,
      subLocations: prev.subLocations.map((sl) => {
        if (sl.id !== subLocId) return sl;
        return {
          ...sl,
          instances: sl.instances.map((inst) => {
            if (inst.id !== instanceId) return inst;
            return { ...inst, descriptions: [...allDescs] };
          }),
        };
      }),
    }));
  }, [setProject, allDescriptions]);

  // Build summary rows
  const summaryRows = [];
  project.subLocations.forEach((sl) => {
    sl.instances.forEach((inst) => {
      inst.descriptions.forEach((desc) => {
        summaryRows.push({
          subLocation: sl.name,
          component: inst.component,
          instance: inst.name,
          description: desc.description,
          DI: desc.DI,
          DO: desc.DO,
          AI: desc.AI,
          AO: desc.AO,
          remark: desc.remark,
        });
      });
    });
  });

  const totals = summaryRows.reduce(
    (acc, row) => ({
      DI: acc.DI + (row.DI || 0),
      DO: acc.DO + (row.DO || 0),
      AI: acc.AI + (row.AI || 0),
      AO: acc.AO + (row.AO || 0),
    }),
    { DI: 0, DO: 0, AI: 0, AO: 0 }
  );

  const handleExport = () => {
    exportIOSummaryToExcel(summaryRows, project.name, totals, subLocationTotals);
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rows = await importIOSummaryFromExcel(file);
      // Group by sub-location
      const subLocMap = {};
      rows.forEach((row) => {
        if (!subLocMap[row.subLocation]) {
          subLocMap[row.subLocation] = {
            id: Date.now().toString() + Math.random().toString(36).slice(2),
            name: row.subLocation,
            components: [],
            instances: [],
          };
        }
        const sl = subLocMap[row.subLocation];
        // Add component if not exists
        if (!sl.components.find((c) => c.type === row.component)) {
          sl.components.push({ type: row.component, quantity: 0 });
        }
        // Add instance if not exists
        let inst = sl.instances.find((i) => i.name === row.instance);
        if (!inst) {
          inst = {
            id: `${sl.id}-${row.instance}`,
            component: row.component,
            name: row.instance,
            descriptions: [],
          };
          sl.instances.push(inst);
        }
        inst.descriptions.push({
          description: row.description,
          DI: row.DI,
          DO: row.DO,
          AI: row.AI,
          AO: row.AO,
          remark: row.remark,
        });
      });
      // Update component quantities
      Object.values(subLocMap).forEach((sl) => {
        sl.components.forEach((comp) => {
          comp.quantity = sl.instances.filter((i) => i.component === comp.type).length;
        });
      });
      setProject((prev) => ({
        ...prev,
        subLocations: [...prev.subLocations, ...Object.values(subLocMap)],
      }));
    } catch (err) {
      alert("Import Error: " + err.message);
    }
    e.target.value = "";
  };

  const toggleExpand = (id) => {
    setExpandedSubLocs((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const totalIO = totals.DI + totals.DO + totals.AI + totals.AO;

  // Build sub-location wise IO totals
  const subLocationTotals = project.subLocations.map((sl) => {
    const slRows = summaryRows.filter((r) => r.subLocation === sl.name);
    return {
      name: sl.name,
      DI: slRows.reduce((s, r) => s + (r.DI || 0), 0),
      DO: slRows.reduce((s, r) => s + (r.DO || 0), 0),
      AI: slRows.reduce((s, r) => s + (r.AI || 0), 0),
      AO: slRows.reduce((s, r) => s + (r.AO || 0), 0),
      total: slRows.length,
    };
  }).filter((s) => s.total > 0);

  return (
    <div className="space-y-6 animate-fade-in" data-testid="io-summary-page">
      {/* Project Setup */}
      <Card className="rounded-sm border-slate-200 dark:border-slate-800" data-testid="project-setup-card">
        <CardHeader className="p-4 pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Buildings size={20} weight="duotone" className="text-blue-600 dark:text-blue-400" />
            Project Setup
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-1">Project Name</label>
              <input
                type="text"
                value={project.name}
                onChange={(e) => updateProject("name", e.target.value)}
                placeholder="Enter project name..."
                className="w-full bg-background border border-input rounded-sm px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                data-testid="project-name-input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-1">Location</label>
              <input
                type="text"
                value={project.location}
                onChange={(e) => updateProject("location", e.target.value)}
                placeholder="Enter location..."
                className="w-full bg-background border border-input rounded-sm px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                data-testid="project-location-input"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Sub-Locations */}
      <Card className="rounded-sm border-slate-200 dark:border-slate-800" data-testid="sub-locations-card">
        <CardHeader className="p-4 pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <MapPin size={20} weight="duotone" className="text-blue-600 dark:text-blue-400" />
              Sub-Locations
              {project.subLocations.length > 0 && (
                <Badge variant="secondary" className="ml-2 rounded-sm">{project.subLocations.length}</Badge>
              )}
            </CardTitle>
            <div className="flex gap-2">
              <label className="cursor-pointer" data-testid="import-excel-label">
                <input type="file" accept=".xlsx,.xls" className="hidden" onChange={handleImport} />
                <div className="inline-flex items-center gap-2 h-8 px-3 text-xs rounded-sm border border-input hover:bg-accent transition-colors cursor-pointer">
                  <Upload size={14} />
                  Import
                </div>
              </label>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-0 space-y-4">
          {/* Add Sub-Location */}
          <div className="flex gap-2">
            <input
              type="text"
              value={newSubLocName}
              onChange={(e) => setNewSubLocName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addSubLocation()}
              placeholder="e.g., Basement, Ground Floor, Plant Room..."
              className="flex-1 bg-background border border-input rounded-sm px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              data-testid="sublocation-name-input"
            />
            <Button
              onClick={addSubLocation}
              size="sm"
              className="gap-1 rounded-sm bg-blue-600 hover:bg-blue-700 text-white"
              data-testid="add-sublocation-btn"
            >
              <Plus size={16} weight="bold" />
              Add
            </Button>
          </div>

          {/* Sub-Location Cards */}
          {project.subLocations.map((sl) => (
            <SubLocationCard
              key={sl.id}
              subLocation={sl}
              expanded={expandedSubLocs[sl.id]}
              onToggleExpand={() => toggleExpand(sl.id)}
              onRemove={() => removeSubLocation(sl.id)}
              onToggleComponent={(type) => toggleComponent(sl.id, type)}
              onUpdateQty={(type, qty) => updateComponentQty(sl.id, type, qty)}
              onToggleDescription={(instId, desc) => toggleDescription(sl.id, instId, desc)}
              onSelectAll={(instId, compType) => selectAllDescriptions(sl.id, instId, compType)}
              editingInstance={editingInstance}
              onEditInstance={setEditingInstance}
              allComponentTypes={allComponentTypes}
              allDescriptions={allDescriptions}
            />
          ))}

          {project.subLocations.length === 0 && (
            <div className="text-center py-12 text-muted-foreground" data-testid="empty-sublocations">
              <MapPin size={40} className="mx-auto mb-3 opacity-40" />
              <p className="text-sm">No sub-locations added yet.</p>
              <p className="text-xs mt-1">Add a sub-location above to start configuring IO points.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* IO Summary Table */}
      {summaryRows.length > 0 && (
        <Card className="rounded-sm border-slate-200 dark:border-slate-800" data-testid="io-summary-table-card">
          <CardHeader className="p-4 pb-3">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <CardTitle className="text-lg flex items-center gap-2">
                IO Summary
                <Badge className="ml-2 rounded-sm bg-blue-600 text-white">{summaryRows.length} points</Badge>
              </CardTitle>
              <div className="flex gap-2 flex-wrap">
                <Button
                  onClick={handleExport}
                  size="sm"
                  variant="outline"
                  className="gap-2 rounded-sm"
                  data-testid="io-summary-export"
                >
                  <FileXls size={16} weight="duotone" />
                  Export Excel
                </Button>
                <Button
                  onClick={() => onSendToController(totals)}
                  size="sm"
                  className="gap-2 rounded-sm bg-blue-600 hover:bg-blue-700 text-white"
                  data-testid="send-to-controller-btn"
                >
                  <ArrowRight size={16} weight="bold" />
                  Send to Controller
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            {/* Totals Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
              {[
                { label: "Total IO", value: totalIO, color: "bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300" },
                { label: "DI", value: totals.DI, color: "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300" },
                { label: "DO", value: totals.DO, color: "bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300" },
                { label: "AI", value: totals.AI, color: "bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300" },
                { label: "AO", value: totals.AO, color: "bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300" },
              ].map((item) => (
                <div key={item.label} className={`rounded-sm p-3 ${item.color}`}>
                  <div className="text-xs font-medium opacity-80">{item.label}</div>
                  <div className="text-2xl font-bold tabular-nums">{item.value}</div>
                </div>
              ))}
            </div>

            {/* Sub-Location Wise IO Totals */}
            {subLocationTotals.length > 1 && (
              <div className="mb-4" data-testid="sublocation-io-totals">
                <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">Sub-Location Wise IO Breakdown</h4>
                <div className="border border-slate-200 dark:border-slate-800 rounded-sm overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50 dark:bg-slate-800/50">
                        <TableHead className="text-xs font-medium uppercase tracking-wider text-muted-foreground py-2.5 px-4">Sub-Location</TableHead>
                        <TableHead className="text-xs font-medium uppercase tracking-wider text-muted-foreground py-2.5 px-4 text-center">DI</TableHead>
                        <TableHead className="text-xs font-medium uppercase tracking-wider text-muted-foreground py-2.5 px-4 text-center">DO</TableHead>
                        <TableHead className="text-xs font-medium uppercase tracking-wider text-muted-foreground py-2.5 px-4 text-center">AI</TableHead>
                        <TableHead className="text-xs font-medium uppercase tracking-wider text-muted-foreground py-2.5 px-4 text-center">AO</TableHead>
                        <TableHead className="text-xs font-medium uppercase tracking-wider text-muted-foreground py-2.5 px-4 text-center">Total IO</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {subLocationTotals.map((sl) => (
                        <TableRow key={sl.name} className="border-t border-slate-200 dark:border-slate-800">
                          <TableCell className="py-2.5 px-4 text-sm font-medium">{sl.name}</TableCell>
                          <TableCell className="py-2.5 px-4 text-sm text-center tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold">{sl.DI}</TableCell>
                          <TableCell className="py-2.5 px-4 text-sm text-center tabular-nums text-amber-700 dark:text-amber-400 font-semibold">{sl.DO}</TableCell>
                          <TableCell className="py-2.5 px-4 text-sm text-center tabular-nums text-purple-700 dark:text-purple-400 font-semibold">{sl.AI}</TableCell>
                          <TableCell className="py-2.5 px-4 text-sm text-center tabular-nums text-red-700 dark:text-red-400 font-semibold">{sl.AO}</TableCell>
                          <TableCell className="py-2.5 px-4 text-sm text-center tabular-nums font-bold">{sl.DI + sl.DO + sl.AI + sl.AO}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                    <TableFooter>
                      <TableRow className="bg-slate-100 dark:bg-slate-800 font-semibold">
                        <TableCell className="py-2.5 px-4 text-sm font-bold">Grand Total</TableCell>
                        <TableCell className="py-2.5 px-4 text-sm text-center tabular-nums font-bold">{totals.DI}</TableCell>
                        <TableCell className="py-2.5 px-4 text-sm text-center tabular-nums font-bold">{totals.DO}</TableCell>
                        <TableCell className="py-2.5 px-4 text-sm text-center tabular-nums font-bold">{totals.AI}</TableCell>
                        <TableCell className="py-2.5 px-4 text-sm text-center tabular-nums font-bold">{totals.AO}</TableCell>
                        <TableCell className="py-2.5 px-4 text-sm text-center tabular-nums font-bold">{totalIO}</TableCell>
                      </TableRow>
                    </TableFooter>
                  </Table>
                </div>
              </div>
            )}

            {/* Table */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-sm overflow-hidden">
              <div className="overflow-x-auto">
                <Table data-testid="io-summary-table">
                  <TableHeader>
                    <TableRow className="bg-slate-50 dark:bg-slate-800/50">
                      <TableHead className="text-xs font-medium uppercase tracking-wider text-muted-foreground py-3 px-4">Sub-location</TableHead>
                      <TableHead className="text-xs font-medium uppercase tracking-wider text-muted-foreground py-3 px-4">Component</TableHead>
                      <TableHead className="text-xs font-medium uppercase tracking-wider text-muted-foreground py-3 px-4">Instance</TableHead>
                      <TableHead className="text-xs font-medium uppercase tracking-wider text-muted-foreground py-3 px-4">Description</TableHead>
                      <TableHead className="text-xs font-medium uppercase tracking-wider text-muted-foreground py-3 px-4 text-center w-12">DI</TableHead>
                      <TableHead className="text-xs font-medium uppercase tracking-wider text-muted-foreground py-3 px-4 text-center w-12">DO</TableHead>
                      <TableHead className="text-xs font-medium uppercase tracking-wider text-muted-foreground py-3 px-4 text-center w-12">AI</TableHead>
                      <TableHead className="text-xs font-medium uppercase tracking-wider text-muted-foreground py-3 px-4 text-center w-12">AO</TableHead>
                      <TableHead className="text-xs font-medium uppercase tracking-wider text-muted-foreground py-3 px-4">Remarks</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {summaryRows.map((row, idx) => (
                      <TableRow key={idx} className="border-t border-slate-200 dark:border-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <TableCell className="py-2.5 px-4 text-sm">{row.subLocation}</TableCell>
                        <TableCell className="py-2.5 px-4 text-sm">{row.component}</TableCell>
                        <TableCell className="py-2.5 px-4 text-sm font-medium">{row.instance}</TableCell>
                        <TableCell className="py-2.5 px-4 text-sm">{row.description}</TableCell>
                        <TableCell className="py-2.5 px-4 text-center">
                          {row.DI ? <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-900/50"><Check size={14} weight="bold" className="text-emerald-700 dark:text-emerald-300" /></span> : <span className="text-muted-foreground/30">-</span>}
                        </TableCell>
                        <TableCell className="py-2.5 px-4 text-center">
                          {row.DO ? <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 dark:bg-amber-900/50"><Check size={14} weight="bold" className="text-amber-700 dark:text-amber-300" /></span> : <span className="text-muted-foreground/30">-</span>}
                        </TableCell>
                        <TableCell className="py-2.5 px-4 text-center">
                          {row.AI ? <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-purple-100 dark:bg-purple-900/50"><Check size={14} weight="bold" className="text-purple-700 dark:text-purple-300" /></span> : <span className="text-muted-foreground/30">-</span>}
                        </TableCell>
                        <TableCell className="py-2.5 px-4 text-center">
                          {row.AO ? <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-100 dark:bg-red-900/50"><Check size={14} weight="bold" className="text-red-700 dark:text-red-300" /></span> : <span className="text-muted-foreground/30">-</span>}
                        </TableCell>
                        <TableCell className="py-2.5 px-4 text-sm text-muted-foreground">{row.remark}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                  <TableFooter>
                    <TableRow className="bg-slate-100 dark:bg-slate-800 font-semibold">
                      <TableCell colSpan={4} className="py-3 px-4 text-sm text-right">TOTALS</TableCell>
                      <TableCell className="py-3 px-4 text-center tabular-nums text-sm">{totals.DI}</TableCell>
                      <TableCell className="py-3 px-4 text-center tabular-nums text-sm">{totals.DO}</TableCell>
                      <TableCell className="py-3 px-4 text-center tabular-nums text-sm">{totals.AI}</TableCell>
                      <TableCell className="py-3 px-4 text-center tabular-nums text-sm">{totals.AO}</TableCell>
                      <TableCell className="py-3 px-4 text-sm"></TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Sub-Location Card Component
function SubLocationCard({
  subLocation, expanded, onToggleExpand, onRemove, onToggleComponent,
  onUpdateQty, onToggleDescription, onSelectAll, editingInstance, onEditInstance,
  allComponentTypes, allDescriptions,
}) {
  const sl = subLocation;
  const totalPoints = sl.instances.reduce((sum, inst) => sum + inst.descriptions.length, 0);

  return (
    <div
      className="border border-slate-200 dark:border-slate-800 rounded-sm overflow-hidden"
      data-testid={`sublocation-card-${sl.id}`}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        onClick={onToggleExpand}
      >
        <div className="flex items-center gap-2">
          {expanded ? <CaretDown size={16} /> : <CaretRight size={16} />}
          <span className="font-semibold text-sm">{sl.name}</span>
          {sl.components.length > 0 && (
            <Badge variant="secondary" className="rounded-sm text-xs">
              {sl.components.length} components
            </Badge>
          )}
          {totalPoints > 0 && (
            <Badge className="rounded-sm text-xs bg-blue-600 text-white">
              {totalPoints} IO pts
            </Badge>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-muted-foreground hover:text-red-500"
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          data-testid={`remove-sublocation-${sl.id}`}
        >
          <Trash size={14} />
        </Button>
      </div>

      {/* Expanded Content */}
      {expanded && (
        <div className="p-4 space-y-4 animate-fade-in">
          {/* Component Selection */}
          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2 block">
              Select Components
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
              {allComponentTypes.map((type) => {
                const isSelected = sl.components.some((c) => c.type === type);
                const comp = sl.components.find((c) => c.type === type);
                return (
                  <div key={type} className="space-y-1">
                    <div
                      className={`flex items-center gap-2 p-2.5 rounded-sm border cursor-pointer transition-all ${
                        isSelected
                          ? "border-blue-500 bg-blue-50 dark:bg-blue-950/50"
                          : "border-slate-200 dark:border-slate-700 hover:border-slate-300"
                      }`}
                      onClick={() => onToggleComponent(type)}
                      data-testid={`component-toggle-${type}`}
                    >
                      <Checkbox
                        checked={isSelected}
                        className="pointer-events-none"
                      />
                      <span className="text-sm font-medium">{type}</span>
                    </div>
                    {isSelected && (
                      <div className="flex items-center gap-1 px-1">
                        <label className="text-xs text-muted-foreground">Qty:</label>
                        <input
                          type="number"
                          min="1"
                          max="50"
                          value={comp?.quantity || 1}
                          onChange={(e) => onUpdateQty(type, e.target.value)}
                          className="w-16 bg-background border border-input rounded-sm px-2 py-1 text-xs text-center focus:ring-1 focus:ring-blue-500 outline-none"
                          data-testid={`component-qty-${type}`}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Instances */}
          {sl.instances.length > 0 && (
            <div>
              <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2 block">
                Instances & IO Descriptions
              </label>
              <div className="space-y-2">
                {sl.instances.map((inst) => {
                  const isEditing = editingInstance === inst.id;
                  const availableDescs = allDescriptions[inst.component] || [];
                  return (
                    <div
                      key={inst.id}
                      className="border border-slate-200 dark:border-slate-700 rounded-sm"
                      data-testid={`instance-card-${inst.id}`}
                    >
                      <div
                        className="flex items-center justify-between p-2.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
                        onClick={() => onEditInstance(isEditing ? null : inst.id)}
                      >
                        <div className="flex items-center gap-2">
                          {isEditing ? <CaretDown size={14} /> : <CaretRight size={14} />}
                          <span className="text-sm font-medium">{inst.name}</span>
                          <Badge variant="outline" className="rounded-sm text-xs">
                            {inst.descriptions.length}/{availableDescs.length}
                          </Badge>
                        </div>
                        <PencilSimple size={14} className="text-muted-foreground" />
                      </div>
                      {isEditing && (
                        <div className="p-3 pt-0 border-t border-slate-100 dark:border-slate-800 animate-fade-in">
                          <div className="flex justify-end mb-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-xs h-7"
                              onClick={() => onSelectAll(inst.id, inst.component)}
                              data-testid={`select-all-${inst.id}`}
                            >
                              Select All
                            </Button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {availableDescs.map((desc) => {
                              const isChecked = inst.descriptions.some(
                                (d) => d.description === desc.description
                              );
                              const ioType = desc.DI ? "DI" : desc.DO ? "DO" : desc.AI ? "AI" : "AO";
                              const ioColor = {
                                DI: "text-emerald-600 dark:text-emerald-400",
                                DO: "text-amber-600 dark:text-amber-400",
                                AI: "text-purple-600 dark:text-purple-400",
                                AO: "text-red-600 dark:text-red-400",
                              }[ioType];
                              return (
                                <div
                                  key={desc.description}
                                  className={`flex items-center gap-2 p-2 rounded-sm cursor-pointer transition-all text-sm ${
                                    isChecked
                                      ? "bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800"
                                      : "hover:bg-slate-50 dark:hover:bg-slate-800/30 border border-transparent"
                                  }`}
                                  onClick={() => onToggleDescription(inst.id, desc)}
                                  data-testid={`desc-${inst.id}-${desc.description.replace(/\s+/g, "-")}`}
                                >
                                  <Checkbox checked={isChecked} className="pointer-events-none" />
                                  <span className="flex-1 text-sm">{desc.description}</span>
                                  <Badge variant="outline" className={`rounded-sm text-xs ${ioColor} border-current`}>
                                    {ioType}
                                  </Badge>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
