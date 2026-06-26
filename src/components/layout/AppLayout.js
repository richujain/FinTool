import React from 'react';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';

export const AppLayout = ({ children }) => {

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50 overflow-hidden font-sans selection:bg-primary/30 print:h-auto print:bg-white print:text-black print:overflow-visible">
      {/* Minimal Decorative background gradients */}
      <div className="fixed inset-0 pointer-events-none z-0 print:hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-blue-400/20 dark:bg-blue-600/10 blur-3xl" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-indigo-400/20 dark:bg-indigo-600/10 blur-3xl" />
      </div>

      <div className="print:hidden">
        <Sidebar className="z-10" />
      </div>
      
      <main className="flex-1 overflow-y-auto pb-20 md:pb-0 z-10 print:overflow-visible print:pb-0">
        <div className="container mx-auto p-4 sm:p-8 max-w-5xl h-full print:p-0 print:max-w-none print:h-auto">
          {children}
        </div>
      </main>

      {/* Remove Add button from BottomNav as it uses Dashboard Flyout now */}
      <div className="print:hidden">
        <BottomNav onAddClick={() => {}} />
      </div>
    </div>
  );
};
