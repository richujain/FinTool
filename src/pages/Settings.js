import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useAppContext } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Settings as SettingsIcon, History, AlertCircle, Moon, Sun, Monitor, Bell, Download, LogOut, ShieldAlert } from 'lucide-react';
import { format } from 'date-fns';
import { ConfirmModal } from '../components/ui/confirm-modal';
import { useNavigate } from 'react-router-dom';

export default function Settings() {
  const { currentUser, logout, isReadOnly } = useAuth();
  const { preferences, updatePreference } = useAppContext();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  
  const [accessLogs, setAccessLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  useEffect(() => {
    if (!currentUser?.uid || isReadOnly) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'accessLogs'),
      where('ownerUid', '==', currentUser.uid)
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const logs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      logs.sort((a, b) => {
        const timeA = a.timestamp ? (a.timestamp.toMillis ? a.timestamp.toMillis() : a.timestamp.seconds) : 0;
        const timeB = b.timestamp ? (b.timestamp.toMillis ? b.timestamp.toMillis() : b.timestamp.seconds) : 0;
        return timeB - timeA;
      });
      setAccessLogs(logs);
      setLoading(false);
    });

    return () => unsub();
  }, [currentUser, isReadOnly]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Failed to log out', error);
    }
  };

  const handleExportData = () => {
    alert("Data export functionality will be implemented in a future update.");
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10">
      <header className="mb-8">
        <div className="flex items-center space-x-3 text-slate-800 dark:text-white mb-2">
          <SettingsIcon size={28} className="text-indigo-500" />
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        </div>
        <p className="text-slate-500 dark:text-slate-400">Manage your account preferences and security.</p>
      </header>

      {/* Preferences Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Monitor className="text-indigo-500" size={20} />
            Preferences
          </CardTitle>
          <CardDescription>Customize your app experience.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">Theme</div>
              <div className="text-sm text-slate-500">Switch between light and dark mode.</div>
            </div>
            <Button variant="outline" onClick={toggleTheme} className="w-32 justify-between">
              {theme === 'dark' ? <><Moon size={16} className="mr-2"/> Dark</> : <><Sun size={16} className="mr-2"/> Light</>}
            </Button>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">Currency</div>
              <div className="text-sm text-slate-500">Default currency for all amounts.</div>
            </div>
            <select
              className="flex h-10 w-32 rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-50 dark:focus:ring-slate-400 dark:focus:ring-offset-slate-900"
              value={preferences?.currency || 'USD'}
              onChange={(e) => updatePreference('currency', e.target.value)}
            >
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Notifications Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="text-indigo-500" size={20} />
            Notifications
          </CardTitle>
          <CardDescription>Manage alerts and reminders.</CardDescription>
        </CardHeader>
        <CardContent>
          <label className="flex items-center justify-between cursor-pointer">
            <div>
              <div className="font-medium">Legacy Checkup Reminder</div>
              <div className="text-sm text-slate-500">Receive a yearly prompt to review your Vault policies and notes.</div>
            </div>
            <div className="relative">
              <input 
                type="checkbox" 
                className="sr-only" 
                checked={preferences?.legacyReminder || false}
                onChange={(e) => updatePreference('legacyReminder', e.target.checked)}
              />
              <div className={`block w-10 h-6 rounded-full transition-colors ${preferences?.legacyReminder ? 'bg-indigo-500' : 'bg-slate-300 dark:bg-slate-700'}`}></div>
              <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${preferences?.legacyReminder ? 'transform translate-x-4' : ''}`}></div>
            </div>
          </label>
        </CardContent>
      </Card>

      {/* Access Logs Section */}
      {!isReadOnly && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="text-indigo-500" size={20} />
              Access Logs
            </CardTitle>
            <CardDescription>Track when your delegated family members accessed your account.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-slate-400">Loading logs...</p>
            ) : accessLogs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-slate-500 border border-dashed rounded-lg bg-slate-50/50 dark:bg-slate-800/50">
                <AlertCircle size={24} className="mb-2 text-slate-400" />
                <p className="text-sm font-medium">No access logs found.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
                {accessLogs.map(log => (
                  <div key={log.id} className="flex justify-between items-center p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                    <div className="font-medium text-sm">{log.dependentEmail}</div>
                    <div className="text-xs text-slate-500">
                      {log.timestamp 
                        ? format(log.timestamp.toDate ? log.timestamp.toDate() : new Date(log.timestamp), 'MMM d, yyyy h:mm a')
                        : 'Just now'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Danger Zone Section */}
      <Card className="border-red-100 dark:border-red-900/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
            <ShieldAlert size={20} />
            Account Actions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">Export Data</div>
              <div className="text-sm text-slate-500">Download a CSV of all your transactions and policies.</div>
            </div>
            <Button variant="outline" onClick={handleExportData} className="gap-2">
              <Download size={16} /> Export
            </Button>
          </div>
          
          <div className="pt-4 border-t dark:border-slate-800 flex items-center justify-between">
            <div>
              <div className="font-medium">Sign Out</div>
              <div className="text-sm text-slate-500">Log out of this device.</div>
            </div>
            <Button variant="destructive" onClick={() => setIsLogoutModalOpen(true)} className="gap-2">
              <LogOut size={16} /> Sign Out
            </Button>
          </div>
        </CardContent>
      </Card>

      <ConfirmModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleLogout}
        title="Sign Out"
        message="Are you sure you want to sign out of your account?"
        confirmText="Sign Out"
      />
    </div>
  );
}
