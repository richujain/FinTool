import React from 'react';
import { Home, PlusCircle, PieChart, Settings } from 'lucide-react';
import { cn } from '../../lib/utils';

const NAV_ITEMS = [
  { name: 'Dashboard', icon: Home, href: '#' },
  { name: 'Analytics', icon: PieChart, href: '#' },
  { name: 'Settings', icon: Settings, href: '#' },
];

export const Sidebar = ({ className, onAddClick }) => {
  return (
    <div className={cn("hidden md:flex flex-col w-64 bg-secondary min-h-screen border-r border-border p-4", className)}>
      <div className="mb-8 px-4">
        <h1 className="text-2xl font-semibold text-primary">Tracker</h1>
      </div>
      
      <nav className="flex-1 space-y-2">
        {NAV_ITEMS.map((item, idx) => {
          const Icon = item.icon;
          return (
            <a key={idx} href={item.href} className={cn(
              "flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors",
              idx === 0 ? "bg-accent/10 text-accent font-semibold" : "text-muted-foreground hover:bg-secondary-foreground/10 hover:text-foreground"
            )}>
              <Icon size={20} />
              <span>{item.name}</span>
            </a>
          );
        })}
      </nav>

      <div className="mt-auto">
        <button 
          onClick={onAddClick}
          className="w-full flex items-center justify-center space-x-2 bg-accent hover:bg-accent/90 text-white p-3 rounded-lg transition-colors shadow-lg font-semibold"
        >
          <PlusCircle size={20} />
          <span>Add Transaction</span>
        </button>
      </div>
    </div>
  );
};
