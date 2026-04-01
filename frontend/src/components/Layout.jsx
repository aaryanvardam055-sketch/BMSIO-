import { useState } from "react";
import { useTheme } from "@/hooks/useTheme";
import { Button } from "@/components/ui/button";
import { Sun, Moon, List, X, HardDrives, Cpu, House, Download, Package } from "@phosphor-icons/react";
import { InstallPWA } from "@/components/InstallPWA";

export default function Layout({ children, activeModule, onModuleChange }) {
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { id: "home", label: "Dashboard", icon: House },
    { id: "io-summary", label: "IO Summary", icon: HardDrives },
    { id: "controller", label: "Controller Selection", icon: Cpu },
    { id: "library", label: "Component Library", icon: Package },
  ];

  return (
    <div className="min-h-screen bg-background" data-testid="app-layout">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-50 border-b bg-card/95 backdrop-blur-sm" data-testid="top-navbar">
        <div className="flex h-14 items-center px-4 gap-4">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            data-testid="mobile-menu-btn"
          >
            {sidebarOpen ? <X size={20} /> : <List size={20} />}
          </Button>

          <div className="flex items-center gap-2">
            <Cpu size={24} weight="duotone" className="text-blue-600 dark:text-blue-400" />
            <h1 className="text-lg font-bold tracking-tight hidden sm:block">
              BMS IO Configure
            </h1>
            <h1 className="text-lg font-bold tracking-tight sm:hidden">
              BMS IO
            </h1>
          </div>

          <div className="hidden md:flex items-center gap-1 ml-8">
            {navItems.map((item) => (
              <Button
                key={item.id}
                variant={activeModule === item.id ? "default" : "ghost"}
                size="sm"
                onClick={() => onModuleChange(item.id)}
                className={`gap-2 rounded-sm ${activeModule === item.id ? "bg-blue-600 hover:bg-blue-700 text-white" : ""}`}
                data-testid={`nav-${item.id}`}
              >
                <item.icon size={16} weight={activeModule === item.id ? "fill" : "regular"} />
                {item.label}
              </Button>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-2">
            <InstallPWA />
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="rounded-sm"
              data-testid="theme-toggle-btn"
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </Button>
          </div>
        </div>
      </header>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden" onClick={() => setSidebarOpen(false)}>
          <div className="absolute inset-0 bg-black/50" />
          <nav
            className="absolute left-0 top-14 bottom-0 w-64 bg-card border-r p-4 animate-fade-in"
            onClick={(e) => e.stopPropagation()}
            data-testid="mobile-sidebar"
          >
            <div className="space-y-1">
              {navItems.map((item) => (
                <Button
                  key={item.id}
                  variant={activeModule === item.id ? "default" : "ghost"}
                  className={`w-full justify-start gap-3 rounded-sm ${activeModule === item.id ? "bg-blue-600 hover:bg-blue-700 text-white" : ""}`}
                  onClick={() => {
                    onModuleChange(item.id);
                    setSidebarOpen(false);
                  }}
                  data-testid={`mobile-nav-${item.id}`}
                >
                  <item.icon size={18} weight={activeModule === item.id ? "fill" : "regular"} />
                  {item.label}
                </Button>
              ))}
            </div>
          </nav>
        </div>
      )}

      {/* Main Content */}
      <main className="p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto">
        {children}
      </main>
    </div>
  );
}
