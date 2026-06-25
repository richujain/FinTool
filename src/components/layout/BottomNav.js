import React from 'react';
import { Home, PieChart, PlusCircle, Settings } from 'lucide-react';
import { cn } from '../../lib/utils';

const NAV_ITEMS = [
  { name: 'Home', icon: Home, href: '#' },
  { name: 'Analytics', icon: PieChart, href: '#' },
  { name: 'Add', icon: PlusCircle, href: '#', isPrimary: true },
  { name: 'Settings', icon: Settings, href: '#' },
];

export const BottomNav = ({ className, onAddClick }) => {
  return (
    <div className={cn("md:hidden fixed bottom-0 left-0 right-0 bg-secondary border-t border-border px-6 py-3 flex justify-between items-center z-50", className)}>
      {NAV_ITEMS.map((item, idx) => {
        const Icon = item.icon;
        
        if (item.isPrimary) {
          return (
            <button 
              key={idx} 
              onClick={onAddClick}
              className="bg-accent hover:bg-accent/90 text-white p-4 rounded-full shadow-lg transform -translate-y-4"
            >
              <Icon size={24} />
            </button>
          );
        }

        return (
          <a key={idx} href={item.href} className={cn(
            "flex flex-col items-center space-y-1 transition-colors",
            idx === 0 ? "text-accent" : "text-muted-foreground hover:text-foreground"
          )}>
            <Icon size={24} />
            <span className="text-[10px] font-semibold">{item.name}</span>
          </a>
        );
      })}
    </div>
  );
};
