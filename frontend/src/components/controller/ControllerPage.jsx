import { useState, useEffect, useMemo } from "react";
import { selectController } from "@/lib/controllerLogic";
import { exportControllerToExcel } from "@/lib/excelUtils";
import { PXC_CONTROLLERS, TXM_MODULES, TXS_MODULES } from "@/data/controllers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Cpu, Lightning, FileXls, Gauge, TreeStructure,
  ArrowClockwise, PlugsConnected, Warning, CheckCircle
} from "@phosphor-icons/react";

export default function ControllerPage({ initialValues }) {
  const [inputs, setInputs] = useState({
    DI: 0, DO: 0, AI: 0, AO: 0, SFT: 0, mode: "engineering",
  });
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (initialValues) {
      setInputs((prev) => ({
        ...prev,
        DI: initialValues.DI || 0,
        DO: initialValues.DO || 0,
        AI: initialValues.AI || 0,
        AO: initialValues.AO || 0,
      }));
    }
  }, [initialValues]);

  const handleInputChange = (field, value) => {
    setInputs((prev) => ({ ...prev, [field]: Math.max(0, parseInt(value) || 0) }));
  };

  const handleCalculate = () => {
    const res = selectController(inputs);
    setResult(res);
  };

  const handleReset = () => {
    setInputs({ DI: 0, DO: 0, AI: 0, AO: 0, SFT: 0, mode: "engineering" });
    setResult(null);
  };

  const totalIO = inputs.DI + inputs.DO + inputs.AI + inputs.AO;

  return (
    <div className="space-y-6 animate-fade-in" data-testid="controller-page">
      {/* Input Section */}
      <Card className="rounded-sm border-slate-200 dark:border-slate-800" data-testid="controller-input-card">
        <CardHeader className="p-4 pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Cpu size={20} weight="duotone" className="text-blue-600 dark:text-blue-400" />
            Controller Selection Inputs
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { key: "DI", label: "DI", color: "focus:ring-emerald-500" },
              { key: "DO", label: "DO", color: "focus:ring-amber-500" },
              { key: "AI", label: "AI", color: "focus:ring-purple-500" },
              { key: "AO", label: "AO", color: "focus:ring-red-500" },
              { key: "SFT", label: "SFT", color: "focus:ring-blue-500" },
            ].map((item) => (
              <div key={item.key}>
                <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
                  {item.label}
                </label>
                <input
                  type="number"
                  min="0"
                  value={inputs[item.key]}
                  onChange={(e) => handleInputChange(item.key, e.target.value)}
                  className={`w-full bg-background border border-input rounded-sm px-3 py-2 text-sm tabular-nums ${item.color} focus:ring-2 focus:border-transparent outline-none`}
                  data-testid={`input-${item.key}`}
                />
              </div>
            ))}

            {/* Mode Selection */}
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">Mode</label>
              <div className="flex rounded-sm border border-input overflow-hidden h-[38px]">
                <button
                  className={`flex-1 text-xs font-medium transition-colors ${
                    inputs.mode === "engineering"
                      ? "bg-blue-600 text-white"
                      : "bg-background hover:bg-accent"
                  }`}
                  onClick={() => setInputs((p) => ({ ...p, mode: "engineering" }))}
                  data-testid="mode-engineering"
                >
                  Engineering
                </button>
                <button
                  className={`flex-1 text-xs font-medium transition-colors ${
                    inputs.mode === "cost"
                      ? "bg-blue-600 text-white"
                      : "bg-background hover:bg-accent"
                  }`}
                  onClick={() => setInputs((p) => ({ ...p, mode: "cost" }))}
                  data-testid="mode-cost"
                >
                  Cost
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="text-sm text-muted-foreground">
              Total Physical IO: <span className="font-semibold text-foreground tabular-nums">{totalIO}</span>
              {inputs.SFT > 0 && (
                <span className="ml-3">SFT: <span className="font-semibold text-foreground tabular-nums">{inputs.SFT}</span></span>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleReset}
                className="gap-1 rounded-sm"
                data-testid="reset-btn"
              >
                <ArrowClockwise size={14} />
                Reset
              </Button>
              <Button
                size="sm"
                onClick={handleCalculate}
                disabled={totalIO === 0 && inputs.SFT === 0}
                className="gap-1 rounded-sm bg-blue-600 hover:bg-blue-700 text-white"
                data-testid="calculate-btn"
              >
                <Lightning size={14} weight="fill" />
                Calculate
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {result && !result.error && (
        <ControllerResults result={result} />
      )}

      {result?.error && (
        <Card className="rounded-sm border-red-300 dark:border-red-800" data-testid="error-card">
          <CardContent className="p-6 flex items-center gap-3">
            <Warning size={24} className="text-red-500" />
            <p className="text-sm text-red-600 dark:text-red-400">{result.error}</p>
          </CardContent>
        </Card>
      )}

      {/* Reference Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="rounded-sm border-slate-200 dark:border-slate-800" data-testid="pxc-reference-card">
          <CardHeader className="p-4 pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Cpu size={16} className="text-muted-foreground" />
              PXC Controller Reference
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50 dark:bg-slate-800/50">
                    <TableHead className="text-xs py-2 px-3">Controller</TableHead>
                    <TableHead className="text-xs py-2 px-3 text-right">Onboard</TableHead>
                    <TableHead className="text-xs py-2 px-3 text-right">DI</TableHead>
                    <TableHead className="text-xs py-2 px-3 text-right">DO</TableHead>
                    <TableHead className="text-xs py-2 px-3 text-right">UIO</TableHead>
                    <TableHead className="text-xs py-2 px-3 text-right">Extend</TableHead>
                    <TableHead className="text-xs py-2 px-3 text-right">SFT</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {PXC_CONTROLLERS.map((c) => (
                    <TableRow key={c.model} className={result?.controller?.model === c.model ? "bg-blue-50 dark:bg-blue-950/30" : ""}>
                      <TableCell className="py-2 px-3 text-xs font-mono font-medium">{c.model}</TableCell>
                      <TableCell className="py-2 px-3 text-xs text-right tabular-nums">{c.onboardIO}</TableCell>
                      <TableCell className="py-2 px-3 text-xs text-right tabular-nums">{c.DI}</TableCell>
                      <TableCell className="py-2 px-3 text-xs text-right tabular-nums">{c.DO}</TableCell>
                      <TableCell className="py-2 px-3 text-xs text-right tabular-nums">{c.UIO}</TableCell>
                      <TableCell className="py-2 px-3 text-xs text-right tabular-nums">{c.extendableIO}</TableCell>
                      <TableCell className="py-2 px-3 text-xs text-right tabular-nums">{c.softIntegration || "-"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-sm border-slate-200 dark:border-slate-800" data-testid="txm-reference-card">
          <CardHeader className="p-4 pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <PlugsConnected size={16} className="text-muted-foreground" />
              TXM Module Reference
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50 dark:bg-slate-800/50">
                    <TableHead className="text-xs py-2 px-3">Module</TableHead>
                    <TableHead className="text-xs py-2 px-3 text-right">DI</TableHead>
                    <TableHead className="text-xs py-2 px-3 text-right">DO</TableHead>
                    <TableHead className="text-xs py-2 px-3 text-right">UIO</TableHead>
                    <TableHead className="text-xs py-2 px-3 text-right">XIO</TableHead>
                    <TableHead className="text-xs py-2 px-3 text-right">mA</TableHead>
                    <TableHead className="text-xs py-2 px-3 text-right">Cost</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {TXM_MODULES.map((m) => (
                    <TableRow key={m.model}>
                      <TableCell className="py-2 px-3 text-xs font-mono font-medium">{m.model}</TableCell>
                      <TableCell className="py-2 px-3 text-xs text-right tabular-nums">{m.DI || "-"}</TableCell>
                      <TableCell className="py-2 px-3 text-xs text-right tabular-nums">{m.DO || "-"}</TableCell>
                      <TableCell className="py-2 px-3 text-xs text-right tabular-nums">{m.UIO || "-"}</TableCell>
                      <TableCell className="py-2 px-3 text-xs text-right tabular-nums">{m.XIO || "-"}</TableCell>
                      <TableCell className="py-2 px-3 text-xs text-right tabular-nums">{m.power}</TableCell>
                      <TableCell className="py-2 px-3 text-xs text-right tabular-nums">{m.costRank}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Controller Results Component
function ControllerResults({ result }) {
  const totalModulePower = result.txmModules.reduce((s, m) => s + m.power * m.quantity, 0);

  return (
    <div className="space-y-4 animate-fade-in" data-testid="controller-results">
      {/* Controller + Mode Header */}
      <div className="flex flex-wrap items-center gap-3">
        <Badge className="rounded-sm bg-blue-600 text-white text-sm px-3 py-1">
          {result.controller.model}
        </Badge>
        <Badge variant="outline" className="rounded-sm">
          {result.mode === "engineering" ? "Engineering Mode" : "Cost Mode"}
        </Badge>
        <Badge variant="secondary" className="rounded-sm tabular-nums">
          {result.totalPhysicalIO} Physical IO
        </Badge>
        {result.SFT > 0 && (
          <Badge variant="secondary" className="rounded-sm tabular-nums">
            {result.SFT} SFT Points
          </Badge>
        )}
        <Button
          size="sm"
          variant="outline"
          className="gap-2 rounded-sm ml-auto"
          onClick={() => exportControllerToExcel(result)}
          data-testid="export-controller-btn"
        >
          <FileXls size={14} weight="duotone" />
          Export Excel
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Onboard IO Allocation */}
        <Card className="rounded-sm border-slate-200 dark:border-slate-800" data-testid="onboard-allocation-card">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <CheckCircle size={16} weight="fill" className="text-emerald-500" />
              Onboard IO Allocation
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="space-y-3">
              {[
                { label: "DI", alloc: result.onboardAllocation.DI, spare: result.onboardAllocation.spareDI, max: result.controller.DI, color: "bg-emerald-500" },
                { label: "DO", alloc: result.onboardAllocation.DO, spare: result.onboardAllocation.spareDO, max: result.controller.DO, color: "bg-amber-500" },
                { label: "AI (UIO)", alloc: result.onboardAllocation.AI, spare: 0, max: result.controller.UIO, color: "bg-purple-500" },
                { label: "AO (UIO)", alloc: result.onboardAllocation.AO, spare: result.onboardAllocation.spareUIO, max: result.controller.UIO - result.onboardAllocation.AI, color: "bg-red-500" },
              ].map((item) => (
                <div key={item.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">{item.label}</span>
                    <span className="tabular-nums font-medium">{item.alloc} / {item.max > 0 ? item.max : "N/A"}</span>
                  </div>
                  {item.max > 0 && (
                    <div className="h-2 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${item.color} rounded-full transition-all`}
                        style={{ width: `${Math.min(100, (item.alloc / item.max) * 100)}%` }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* TXM Modules */}
        <Card className="rounded-sm border-slate-200 dark:border-slate-800" data-testid="txm-modules-card">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <TreeStructure size={16} weight="duotone" className="text-blue-500" />
              TXM Modules
              <Badge variant="secondary" className="rounded-sm text-xs">{result.totalModuleCount} modules</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {result.txmModules.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50 dark:bg-slate-800/50">
                    <TableHead className="text-xs py-2 px-3">Module</TableHead>
                    <TableHead className="text-xs py-2 px-3 text-right">Qty</TableHead>
                    <TableHead className="text-xs py-2 px-3 text-right">DI Used</TableHead>
                    <TableHead className="text-xs py-2 px-3 text-right">DO Used</TableHead>
                    <TableHead className="text-xs py-2 px-3 text-right">Spare</TableHead>
                    <TableHead className="text-xs py-2 px-3 text-right">mA</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.txmModules.map((m, i) => (
                    <TableRow key={i}>
                      <TableCell className="py-2 px-3 text-xs font-mono font-medium">{m.model}</TableCell>
                      <TableCell className="py-2 px-3 text-xs text-right tabular-nums">{m.quantity}</TableCell>
                      <TableCell className="py-2 px-3 text-xs text-right tabular-nums">{m.diUsed || 0}</TableCell>
                      <TableCell className="py-2 px-3 text-xs text-right tabular-nums">{m.doUsed || 0}</TableCell>
                      <TableCell className="py-2 px-3 text-xs text-right tabular-nums">
                        {(m.spareDI || 0) + (m.spareDO || 0) + (m.spareUIO || 0)}
                      </TableCell>
                      <TableCell className="py-2 px-3 text-xs text-right tabular-nums">{m.power * m.quantity}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="p-4 text-center text-sm text-muted-foreground">
                All IO handled by onboard controller
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Rail Configuration */}
      {result.railConfiguration.rails.length > 0 && (
        <Card className="rounded-sm border-slate-200 dark:border-slate-800" data-testid="rail-config-card">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Gauge size={16} weight="duotone" className="text-blue-500" />
              Rail Configuration
              <Badge variant="secondary" className="rounded-sm text-xs">{result.railConfiguration.totalRails} rails</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {result.railConfiguration.rails.map((rail) => {
                const railMax = rail.maxPower || 280;
                const pct = (rail.totalPower / railMax) * 100;
                const barColor = pct > 90 ? "bg-red-500" : pct > 70 ? "bg-amber-500" : "bg-emerald-500";
                return (
                  <div
                    key={rail.id}
                    className="border border-slate-200 dark:border-slate-700 rounded-sm p-3 space-y-2"
                    data-testid={`rail-${rail.id}`}
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-semibold">Rail {rail.id}</span>
                      <span className="text-xs tabular-nums text-muted-foreground">{rail.totalPower} / {railMax} mA</span>
                    </div>
                    <div className="h-2.5 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${barColor} rounded-full transition-all`}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {rail.modules.map((m, i) => (
                        <Badge key={i} variant="outline" className="rounded-sm text-xs font-mono">
                          {m.model}
                        </Badge>
                      ))}
                    </div>
                    {rail.id === 1 && (
                      <p className="text-xs text-muted-foreground">Powered by PXC (max 280 mA)</p>
                    )}
                    {rail.id > 1 && (
                      <p className="text-xs text-muted-foreground">Powered by TXS1.12F10 (max 1000 mA)</p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Additional modules for extra rails */}
            {result.railConfiguration.additionalModules.length > 0 && (
              <div className="mt-3 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-sm">
                <p className="text-xs font-medium text-amber-700 dark:text-amber-400 mb-1">Additional Modules Required</p>
                {result.railConfiguration.additionalModules.map((am, i) => (
                  <p key={i} className="text-xs text-amber-600 dark:text-amber-500">
                    Rail {am.railId}: {am.powerSupply} (Power Supply) + {am.communication} (Communication)
                  </p>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Address Key & Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="rounded-sm border-slate-200 dark:border-slate-800 p-4" data-testid="address-key-card">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">Address Key</div>
          <div className="text-xl font-bold font-mono text-blue-600 dark:text-blue-400">{result.addressKey}</div>
        </Card>
        <Card className="rounded-sm border-slate-200 dark:border-slate-800 p-4" data-testid="total-modules-card">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">Total Modules</div>
          <div className="text-xl font-bold tabular-nums">{result.totalModuleCount}</div>
        </Card>
        <Card className="rounded-sm border-slate-200 dark:border-slate-800 p-4" data-testid="total-power-card">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">Total Power</div>
          <div className="text-xl font-bold tabular-nums">{totalModulePower} mA</div>
        </Card>
      </div>
    </div>
  );
}
