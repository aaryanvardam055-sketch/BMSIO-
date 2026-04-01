import { useState } from "react";
import { Info, X } from "@phosphor-icons/react";

export function InfoTip({ title, children }) {
  const [open, setOpen] = useState(false);

  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setOpen(!open); }}
        className="inline-flex items-center justify-center w-5 h-5 rounded-full text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors ml-1.5"
        data-testid={`info-tip-${(title || "").replace(/\s+/g, "-").toLowerCase()}`}
        aria-label={`Info: ${title}`}
      >
        <Info size={14} weight="fill" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute z-50 left-0 top-7 w-72 sm:w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-sm shadow-lg animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-3 border-b border-slate-200 dark:border-slate-700">
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">{title}</span>
              <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X size={14} />
              </button>
            </div>
            <div className="p-3 text-xs leading-relaxed text-muted-foreground space-y-1.5">
              {children}
            </div>
          </div>
        </>
      )}
    </span>
  );
}
