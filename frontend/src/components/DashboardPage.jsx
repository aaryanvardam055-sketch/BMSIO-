import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useComponentLibrary } from "@/hooks/useComponentLibrary";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HardDrives, Cpu, ArrowRight, Database, CloudArrowDown, Package } from "@phosphor-icons/react";

export default function DashboardPage({ onNavigate }) {
  const [project] = useLocalStorage("bms-project", { name: "", location: "", subLocations: [] });
  const { allComponentTypes } = useComponentLibrary();

  const totalPoints = project.subLocations.reduce(
    (sum, sl) => sum + sl.instances.reduce((s, i) => s + i.descriptions.length, 0),
    0
  );

  return (
    <div className="space-y-8 animate-fade-in" data-testid="dashboard-page">
      {/* Hero */}
      <div className="space-y-2">
        <h1 className="text-4xl sm:text-5xl font-black tracking-tighter leading-none">
          BMS IO Configure
        </h1>
        <p className="text-base text-muted-foreground max-w-lg">
          Engineering-grade IO summary generation and controller selection tool for Building Management Systems.
        </p>
      </div>

      {/* Module Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card
          className="rounded-sm border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 transition-colors cursor-pointer group"
          onClick={() => onNavigate("io-summary")}
          data-testid="dashboard-io-summary-card"
        >
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-sm bg-blue-100 dark:bg-blue-950">
                <HardDrives size={24} weight="duotone" className="text-blue-600 dark:text-blue-400" />
              </div>
              <ArrowRight size={20} className="text-muted-foreground group-hover:text-blue-500 transition-colors" />
            </div>
            <div>
              <h3 className="text-xl font-semibold tracking-tight">IO Summary Generator</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Create projects, configure sub-locations, select HVAC components, and generate IO summary tables with automatic DI/DO/AI/AO mapping.
              </p>
            </div>
            {totalPoints > 0 && (
              <div className="flex gap-2">
                <Badge variant="secondary" className="rounded-sm">
                  {project.subLocations.length} sub-locations
                </Badge>
                <Badge className="rounded-sm bg-blue-600 text-white">
                  {totalPoints} IO points
                </Badge>
              </div>
            )}
          </CardContent>
        </Card>

        <Card
          className="rounded-sm border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 transition-colors cursor-pointer group"
          onClick={() => onNavigate("controller")}
          data-testid="dashboard-controller-card"
        >
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-sm bg-blue-100 dark:bg-blue-950">
                <Cpu size={24} weight="duotone" className="text-blue-600 dark:text-blue-400" />
              </div>
              <ArrowRight size={20} className="text-muted-foreground group-hover:text-blue-500 transition-colors" />
            </div>
            <div>
              <h3 className="text-xl font-semibold tracking-tight">Controller Selection</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Input IO requirements and automatically select PXC controllers, TXM modules, power rails, and address keys using Siemens BMS logic.
              </p>
            </div>
            <div className="flex gap-2">
              <Badge variant="secondary" className="rounded-sm">Engineering Mode</Badge>
              <Badge variant="secondary" className="rounded-sm">Cost Mode</Badge>
            </div>
          </CardContent>
        </Card>

        <Card
          className="rounded-sm border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 transition-colors cursor-pointer group md:col-span-2"
          onClick={() => onNavigate("library")}
          data-testid="dashboard-library-card"
        >
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-sm bg-blue-100 dark:bg-blue-950">
                <Package size={24} weight="duotone" className="text-blue-600 dark:text-blue-400" />
              </div>
              <ArrowRight size={20} className="text-muted-foreground group-hover:text-blue-500 transition-colors" />
            </div>
            <div>
              <h3 className="text-xl font-semibold tracking-tight">Component Library</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Add new HVAC component types, import IO descriptions from Excel, and manage your custom library. Components added here appear in IO Summary.
              </p>
            </div>
            <div className="flex gap-2">
              <Badge variant="secondary" className="rounded-sm">{allComponentTypes.length} components</Badge>
              <Badge variant="secondary" className="rounded-sm">Excel Import/Export</Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Stats */}
      {project.name && (
        <Card className="rounded-sm border-slate-200 dark:border-slate-800" data-testid="current-project-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Database size={18} className="text-muted-foreground" />
              <div>
                <span className="text-sm font-medium">Current Project: </span>
                <span className="text-sm text-blue-600 dark:text-blue-400 font-semibold">{project.name}</span>
                {project.location && (
                  <span className="text-sm text-muted-foreground"> - {project.location}</span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Features */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { icon: CloudArrowDown, label: "Works Offline", desc: "Install as PWA for offline access" },
          { icon: Database, label: "Local Storage", desc: "All data saved in your browser" },
          { icon: HardDrives, label: "Excel Export/Import", desc: "Full Excel compatibility" },
        ].map((feat, i) => (
          <div key={i} className="flex items-center gap-3 p-3 rounded-sm border border-slate-200 dark:border-slate-800">
            <feat.icon size={20} className="text-blue-600 dark:text-blue-400 shrink-0" />
            <div>
              <div className="text-sm font-medium">{feat.label}</div>
              <div className="text-xs text-muted-foreground">{feat.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
