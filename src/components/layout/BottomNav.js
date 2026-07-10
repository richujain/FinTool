import React from 'react';
import { Home, PieChart, Briefcase, FileText, Settings, Moon, Sun, Calendar, Shield } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../lib/utils';

const NAV_ITEMS = [
  { name: 'Dashboard', icon: Home, href: '/dashboard', permissionKey: 'dashboard' },
  { name: 'Portfolio', icon: Briefcase, href: '/portfolio', permissionKey: 'portfolio' },
  { name: 'Reports', icon: FileText, href: '/reports' },
  { name: 'Bills', icon: Calendar, href: '/bills', permissionKey: 'bills' },
  { name: 'Vault', icon: Shield, href: '/vault' },
];

export const BottomNav = ({ className, onAddClick }) => {
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { isReadOnly, permissions } = useAuth();
  const visibleNavItems = NAV_ITEMS.filter(item => !isReadOnly || !item.permissionKey || permissions[item.permissionKey]);

  return (
    <div className={cn("md:hidden fixed bottom-0 left-0 right-0 bg-secondary border-t border-border px-8 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] flex justify-between items-center z-50", className)}>
      {visibleNavItems.map((item, idx) => {
        const Icon = item.icon;
        const isActive = location.pathname === item.href || (item.href !== '#' && location.pathname.startsWith(item.href));
        
        return (
          <Link key={idx} to={item.href} className={cn(
            "flex flex-col items-center space-y-1 transition-colors",
            isActive ? "text-accent" : "text-muted-foreground hover:text-foreground"
          )}>
            <Icon size={24} />
            <span className="text-[10px] font-semibold">{item.name}</span>
          </Link>
        );
      })}
      
      <button 
        onClick={toggleTheme}
        className="flex flex-col items-center space-y-1 transition-colors text-muted-foreground hover:text-foreground"
      >
        {theme === 'light' ? <Moon size={24} /> : <Sun size={24} />}
        <span className="text-[10px] font-semibold">{theme === 'light' ? 'Dark' : 'Light'}</span>
      </button>
    </div>
  );
};
