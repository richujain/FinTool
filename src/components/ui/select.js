import * as React from "react"
import { motion, AnimatePresence } from "framer-motion"
import { ChevronDown, Check } from "lucide-react"
import { cn } from "../../lib/utils"

const SelectContext = React.createContext({})

export function Select({ value, onValueChange, children }) {
  const [open, setOpen] = React.useState(false)

  return (
    <SelectContext.Provider value={{ value, onValueChange, open, setOpen }}>
      <div className="relative w-full">
        {children}
      </div>
    </SelectContext.Provider>
  )
}

export function SelectTrigger({ className, children }) {
  const { open, setOpen } = React.useContext(SelectContext)
  
  return (
    <button
      type="button"
      onClick={() => setOpen(!open)}
      className={cn(
        "flex h-12 w-full items-center justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800/50 px-4 py-2 text-sm text-slate-900 transition-colors focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-50",
        className
      )}
    >
      {children}
      <ChevronDown className="h-4 w-4 opacity-50" />
    </button>
  )
}

export function SelectValue({ placeholder, children }) {
  const { value } = React.useContext(SelectContext)
  return <span>{children || value || placeholder}</span>
}

export function SelectContent({ children, position = 'bottom' }) {
  const { open, setOpen } = React.useContext(SelectContext)

  const positionClasses = position === 'top' ? "bottom-full mb-2" : "mt-2";
  const initialY = position === 'top' ? 10 : -10;

  return (
    <AnimatePresence>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <motion.div
            initial={{ opacity: 0, y: initialY, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: initialY, scale: 0.95 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className={cn("absolute z-50 w-full overflow-hidden rounded-xl border border-slate-200/50 bg-white/80 p-1 shadow-lg backdrop-blur-xl dark:border-slate-800/50 dark:bg-slate-900/80", positionClasses)}
          >
            <div className="max-h-[300px] overflow-y-auto">
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

export function SelectItem({ value, children, className }) {
  const { value: selectedValue, onValueChange, setOpen } = React.useContext(SelectContext)
  const isSelected = selectedValue === value

  return (
    <div
      onClick={() => {
        onValueChange(value)
        setOpen(false)
      }}
      className={cn(
        "relative flex w-full cursor-pointer select-none items-center rounded-lg py-2.5 pl-3 pr-9 text-sm outline-none transition-colors hover:bg-slate-100 dark:hover:bg-slate-800",
        isSelected && "bg-slate-100 dark:bg-slate-800 font-medium",
        className
      )}
    >
      <span className="truncate">{children}</span>
      {isSelected && (
        <span className="absolute right-3 flex h-3.5 w-3.5 items-center justify-center">
          <Check className="h-4 w-4" />
        </span>
      )}
    </div>
  )
}
