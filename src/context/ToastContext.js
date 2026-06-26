import React, { createContext, useContext, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const ToastContext = createContext();

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback(({ message, actionLabel, onAction, duration = 5000 }) => {
    const id = Date.now();
    
    // Auto remove after duration
    const timer = setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration);

    const toastItem = {
      id,
      message,
      actionLabel,
      onAction: () => {
        clearTimeout(timer);
        if (onAction) onAction();
        setToasts(prev => prev.filter(t => t.id !== id));
      },
      close: () => {
        clearTimeout(timer);
        setToasts(prev => prev.filter(t => t.id !== id));
      }
    };

    setToasts(prev => [...prev, toastItem]);
    return id;
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast, removeToast }}>
      {children}
      <div className="fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 items-center w-full max-w-sm pointer-events-none px-4">
        <AnimatePresence>
          {toasts.map(toast => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full flex items-center justify-between p-4 rounded-2xl bg-slate-900/90 dark:bg-white/90 backdrop-blur-md shadow-2xl text-white dark:text-slate-900 pointer-events-auto"
            >
              <span className="text-sm font-medium">{toast.message}</span>
              {toast.actionLabel && (
                <button
                  onClick={toast.onAction}
                  className="text-sm font-bold text-blue-400 dark:text-blue-600 hover:text-blue-300 dark:hover:text-blue-700 transition-colors px-2 py-1"
                >
                  {toast.actionLabel}
                </button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
