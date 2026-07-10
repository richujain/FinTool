import { Home, PieChart, Briefcase, FileText, Settings, Moon, Sun, LogOut, Calendar, Shield } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

const NAV_ITEMS = [
  { name: 'Dashboard', icon: Home, href: '/dashboard', permissionKey: 'dashboard' },
  { name: 'Portfolio', icon: Briefcase, href: '/portfolio', permissionKey: 'portfolio' },
  { name: 'Reports', icon: FileText, href: '/reports' },
  { name: 'Bills', icon: Calendar, href: '/bills', permissionKey: 'bills' },
  { name: 'Vault', icon: Shield, href: '/vault' },
  { name: 'Settings', icon: Settings, href: '/settings' },
];

export const Sidebar = ({ className }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { logout, currentUser, activeUid, switchProfile, availableProfiles, isReadOnly, permissions } = useAuth();
  const visibleNavItems = NAV_ITEMS.filter(item => !isReadOnly || !item.permissionKey || permissions[item.permissionKey]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Failed to log out', error);
    }
  };

  return (
    <div className={cn("hidden md:flex flex-col w-64 bg-white/60 dark:bg-slate-900/60 backdrop-blur-xl min-h-screen border-r border-slate-200/50 dark:border-slate-800/50 p-4 shadow-[4px_0_24px_rgba(0,0,0,0.02)]", className)}>
      <div className="mb-8 px-4 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-blue-600 shadow-lg" />
          <h1 className="text-2xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-slate-300">FinanceFlow</h1>
        </div>
      </div>
      
      <nav className="flex-1 space-y-2">
        {visibleNavItems.map((item, idx) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.href || (item.href !== '#' && location.pathname.startsWith(item.href));
          return (
            <Link key={idx} to={item.href} className={cn(
              "flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium",
              isActive 
                ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200/50 dark:border-slate-700/50" 
                : "text-slate-500 dark:text-slate-400 hover:bg-slate-100/50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-100"
            )}>
              <Icon size={20} />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>
      
      <div className="mt-auto px-4 pb-4">
        {availableProfiles && availableProfiles.length > 0 && (
          <div className="mb-4">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 ml-1">Viewing As</p>
            <Select value={activeUid || currentUser?.uid} onValueChange={switchProfile}>
              <SelectTrigger className="w-full bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700">
                <SelectValue placeholder="Select profile">
                  {activeUid 
                    ? availableProfiles.find(p => p.ownerId === activeUid)?.ownerEmail || 'Family Member'
                    : 'My Account'}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={currentUser?.uid}>My Account</SelectItem>
                {availableProfiles.map(p => (
                  <SelectItem key={p.ownerId} value={p.ownerId}>
                    {p.ownerEmail || 'Family Member'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <button 
          onClick={toggleTheme}
          className="flex items-center space-x-3 w-full px-4 py-3 rounded-xl transition-all duration-200 font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100/50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-100"
        >
          {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
          <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
        </button>
        
        <button 
          onClick={handleLogout}
          className="flex items-center space-x-3 w-full px-4 py-3 mt-2 rounded-xl transition-all duration-200 font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
        >
          <LogOut size={20} />
          <span>Log Out</span>
        </button>
      </div>
    </div>
  );
};
