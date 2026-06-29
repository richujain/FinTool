import React from 'react';
import { useFinance } from '../../../context/FinanceContext';
import { useVault } from '../../../context/VaultContext';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Briefcase, Landmark, Shield } from 'lucide-react';

export default function AssetDirectory() {
  const { accounts, assets } = useFinance();
  const { policies } = useVault();

  // Calculate totals
  const totalAccounts = accounts.reduce((sum, acc) => sum + Number(acc.balance || 0), 0);
  const totalAssets = assets.reduce((sum, asset) => sum + Number(asset.value || 0), 0);
  const totalInsurance = policies.reduce((sum, policy) => sum + Number(policy.coverageAmount || 0), 0);
  const totalEstateValue = totalAccounts + totalAssets + totalInsurance;

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white border-0 shadow-lg">
        <CardContent className="p-6">
          <p className="text-white/80 text-sm font-medium mb-1">Total Estate Value (including coverage)</p>
          <h2 className="text-3xl font-bold">${totalEstateValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h2>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-500 flex items-center gap-2">
              <Landmark size={16} /> Liquid Accounts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalAccounts.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <div className="mt-4 space-y-2">
              {accounts.map(acc => (
                <div key={acc.id} className="flex justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">{acc.name}</span>
                  <span className="font-medium">${Number(acc.balance).toLocaleString()}</span>
                </div>
              ))}
              {accounts.length === 0 && <p className="text-xs text-slate-400">No accounts tracked.</p>}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-500 flex items-center gap-2">
              <Briefcase size={16} /> Physical & Investment Assets
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalAssets.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <div className="mt-4 space-y-2">
              {assets.map(asset => (
                <div key={asset.id} className="flex justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">{asset.name}</span>
                  <span className="font-medium">${Number(asset.value).toLocaleString()}</span>
                </div>
              ))}
              {assets.length === 0 && <p className="text-xs text-slate-400">No assets tracked.</p>}
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-500 flex items-center gap-2">
              <Shield size={16} /> Life Insurance Coverage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalInsurance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <div className="mt-4 space-y-2">
              {policies.map(policy => (
                <div key={policy.id} className="flex justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">{policy.provider} ({policy.type})</span>
                  <span className="font-medium">${Number(policy.coverageAmount).toLocaleString()}</span>
                </div>
              ))}
              {policies.length === 0 && <p className="text-xs text-slate-400">No policies tracked.</p>}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
