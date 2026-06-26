import * as React from "react"
import { cn } from "../../lib/utils"
import { X } from "lucide-react"

export const Dialog = ({ open, onOpenChange, children }) => {
  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity" 
        onClick={() => onOpenChange(false)} 
      />
      <div className="relative z-50">{children}</div>
    </div>
  );
};

export const DialogContent = ({ className, children, ...props }) => (
  <div className={cn("bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-lg p-6 animate-in fade-in zoom-in-95", className)} {...props}>
    {children}
  </div>
);

export const DialogHeader = ({ className, children }) => (
  <div className={cn("flex flex-col space-y-1.5 text-center sm:text-left mb-4", className)}>
    {children}
  </div>
);

export const DialogTitle = ({ className, children }) => (
  <h2 className={cn("text-lg font-semibold leading-none tracking-tight text-slate-900 dark:text-white", className)}>
    {children}
  </h2>
);

export const DialogDescription = ({ className, children }) => (
  <p className={cn("text-sm text-slate-500 dark:text-slate-400 mt-1", className)}>
    {children}
  </p>
);

export const DialogFooter = ({ className, children }) => (
  <div className={cn("flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 mt-6", className)}>
    {children}
  </div>
);
