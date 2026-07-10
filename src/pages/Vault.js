import React, { useState } from 'react';
import { Shield, FileText, Landmark, Users } from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import LifeInsuranceList from '../components/features/Vault/LifeInsuranceList';
import LegacyNotesList from '../components/features/Vault/LegacyNotesList';
import AssetDirectory from '../components/features/Vault/AssetDirectory';
import FamilyAccessList from '../components/features/Vault/FamilyAccessList';
import LegacyCheckupBanner from '../components/features/LegacyCheckupBanner';

export default function Vault() {
  const { isReadOnly } = useAuth();
  const [activeTab, setActiveTab] = useState('insurance');

  const tabs = [
    { id: 'insurance', label: 'Life Insurance', icon: Shield },
    { id: 'notes', label: 'Legacy Notes', icon: FileText },
    { id: 'assets', label: 'Asset Directory', icon: Landmark },
  ];

  // Only show Family Access to the account owner
  if (!isReadOnly) {
    tabs.push({ id: 'family', label: 'Family Access', icon: Users });
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            The Vault
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Securely manage your legacy, life insurance, and important family instructions.
          </p>
        </div>
      </div>

      <LegacyCheckupBanner />

      <div className="flex space-x-1 p-1 bg-slate-200/50 dark:bg-slate-800/50 rounded-xl overflow-x-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center space-x-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap flex-1 justify-center",
                isActive 
                  ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm" 
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700/50"
              )}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        {activeTab === 'insurance' && <LifeInsuranceList />}
        {activeTab === 'notes' && <LegacyNotesList />}
        {activeTab === 'assets' && <AssetDirectory />}
        {activeTab === 'family' && <FamilyAccessList />}
      </div>
    </div>
  );
}
