import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, ChevronRight, X } from 'lucide-react';
import { differenceInMonths } from 'date-fns';
import { useAuth } from '../../context/AuthContext';
import { useVault } from '../../context/VaultContext';

export function getLatestVaultUpdate(policies, legacyNotes) {
  const all = [...policies, ...legacyNotes];
  return all.reduce((latest, item) => {
    const ts = item.updatedAt?.toDate ? item.updatedAt.toDate() : null;
    if (!ts) return latest;
    return !latest || ts > latest ? ts : latest;
  }, null);
}

export default function LegacyCheckupBanner() {
  const [dismissed, setDismissed] = useState(false);
  const { isReadOnly } = useAuth();
  const { policies, legacyNotes } = useVault();

  const latestUpdate = getLatestVaultUpdate(policies, legacyNotes);
  const showLegacyCheckup = !isReadOnly && !dismissed && !!latestUpdate && differenceInMonths(new Date(), latestUpdate) >= 12;

  if (!showLegacyCheckup) return null;

  return (
    <div className="relative mb-6 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
      <button
        aria-label="Dismiss Legacy Checkup banner"
        onClick={() => setDismissed(true)}
        className="absolute top-3 right-3 text-yellow-600/60 hover:text-yellow-800"
      >
        <X size={14} />
      </button>
      <div className="flex items-center space-x-3">
        <div className="p-2 bg-yellow-100 dark:bg-yellow-900/50 text-yellow-600 dark:text-yellow-500 rounded-full">
          <CalendarClock size={20} />
        </div>
        <div>
          <h3 className="font-semibold text-yellow-800 dark:text-yellow-500">Time for a Legacy Checkup</h3>
          <p className="text-sm text-yellow-700 dark:text-yellow-600/80">Your Vault hasn't been updated in over a year. Review your policies and notes to keep them accurate.</p>
        </div>
      </div>
      <Link to="/vault" className="flex items-center text-sm font-medium text-yellow-700 dark:text-yellow-500 hover:text-yellow-800 dark:hover:text-yellow-400 bg-white/50 dark:bg-black/20 px-4 py-2 rounded-lg transition-colors">
        Review Vault <ChevronRight size={16} className="ml-1" />
      </Link>
    </div>
  );
}
