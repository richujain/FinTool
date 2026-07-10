import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { AnimatedCounter } from '../components/ui/animated-counter';
import { PortfolioTrendChart } from '../components/features/charts/PortfolioTrendChart';
import AddAssetFlyout from '../components/features/AddAssetFlyout';
import { UpdatePriceModal } from '../components/features/UpdatePriceModal';
import { Plus, TrendingUp, TrendingDown, Edit2, Archive, Info } from 'lucide-react';
import { markAssetClosed } from '../lib/db';
import { ConfirmModal } from '../components/ui/confirm-modal';
import { AssetDetailsModal } from '../components/features/AssetDetailsModal';
import { AreaChart, Area } from 'recharts';
import AccessRestricted from '../components/features/AccessRestricted';

export default function Portfolio() {
  const { assets, assetHistory } = useFinance();
  const { isReadOnly, permissions } = useAuth();
  const [selectedAssetForPrice, setSelectedAssetForPrice] = useState(null);
  const [selectedAssetForEdit, setSelectedAssetForEdit] = useState(null);
  const [assetToArchive, setAssetToArchive] = useState(null);
  const [selectedAssetForDetails, setSelectedAssetForDetails] = useState(null);

  const activeAssets = assets.filter(a => a.status === 'active');
  const closedAssets = assets.filter(a => a.status === 'closed');

  const totalValue = activeAssets.reduce((sum, asset) => sum + (asset.currentValue || 0), 0);

  const confirmArchive = async () => {
    if (assetToArchive) {
      await markAssetClosed(assetToArchive.id);
      setAssetToArchive(null);
    }
  };

  const getAssetStats = (asset) => {
    const history = assetHistory.filter(h => h.assetId === asset.id);
    if (history.length === 0) return { percent: null, isPositive: true, sparkline: [] };
    
    const initialValue = history[0].value;
    const current = asset.currentValue || history[history.length - 1].value;
    
    let percent = 0;
    if (initialValue > 0) {
      percent = ((current - initialValue) / initialValue) * 100;
    }
    
    // Create tiny sparkline data
    const sparkline = history.map((h, i) => ({ i, v: h.value }));
    // Add current value if the last history point isn't today's current value
    if (sparkline.length > 0 && sparkline[sparkline.length - 1].v !== current) {
      sparkline.push({ i: sparkline.length, v: current });
    }

    return {
      percent: Math.abs(percent).toFixed(1),
      isPositive: current >= initialValue,
      sparkline: sparkline.length > 1 ? sparkline : [ {i:0, v:initialValue}, {i:1, v:current} ]
    };
  };

  // Group assets by category
  const categories = ['Stocks', 'Bonds', 'Crypto', 'Real Estate', 'Recurring Deposits', 'Other'];
  const groupedAssets = categories.map(cat => ({
    name: cat,
    items: activeAssets.filter(a => a.category === cat)
  })).filter(g => g.items.length > 0);

  if (isReadOnly && !permissions.portfolio) {
    return (
      <div className="max-w-5xl mx-auto space-y-8 pb-20">
        <AccessRestricted message="The account owner hasn't shared Portfolio with you. Ask them to update your access in Family Access." />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-20">

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Portfolio</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Track your investments and overall net worth.</p>
        </div>
        <div className="self-end sm:self-auto">
          {!isReadOnly && <AddAssetFlyout />}
        </div>
      </div>

      {/* Hero Stat & Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-1 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl p-6 text-white shadow-lg shadow-indigo-500/20 flex flex-col justify-center min-h-[200px]"
        >
          <p className="text-indigo-100 font-medium text-lg mb-2 flex items-center">
            <TrendingUp className="w-5 h-5 mr-2 opacity-80" /> Total Portfolio Value
          </p>
          <div className="text-5xl font-bold tracking-tight">
            $<AnimatedCounter value={totalValue} />
          </div>
          <p className="mt-4 text-indigo-100 text-sm opacity-80">
            Across {activeAssets.length} active investments
          </p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-2"
        >
          <PortfolioTrendChart assets={activeAssets} assetHistory={assetHistory} />
        </motion.div>
      </div>

      {/* Asset List */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="space-y-6"
      >
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200">Active Assets</h2>
        
        {groupedAssets.length === 0 ? (
          <div className="text-center py-12 bg-slate-50 dark:bg-slate-900/50 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800">
            <p className="text-slate-500 mb-2">No active investments found.</p>
            <p className="text-sm text-slate-400">Click 'Add Asset' above to start tracking your portfolio.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {groupedAssets.map(group => {
              const isFullWidth = ['Stocks', 'Recurring Deposits', 'SIP'].includes(group.name);
              return (
              <div key={group.name} className={`bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 overflow-hidden shadow-sm ${isFullWidth ? 'md:col-span-2' : 'md:col-span-1'}`}>
                <div className="bg-slate-50 dark:bg-slate-800/50 px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                  <h3 className="font-semibold text-slate-700 dark:text-slate-300">{group.name}</h3>
                  <span className="text-sm font-medium text-slate-500">
                    ${group.items.reduce((sum, item) => sum + (item.currentValue || 0), 0).toLocaleString()}
                  </span>
                </div>
                <div className={isFullWidth ? "grid grid-cols-1 md:grid-cols-2 gap-4 p-4" : "divide-y divide-slate-100 dark:divide-slate-800/50"}>
                  {group.items.map(asset => {
                    const stats = getAssetStats(asset);
                    return (
                    <div 
                      key={asset.id} 
                      onClick={() => setSelectedAssetForDetails(asset)}
                      className={`flex items-center justify-between group hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors cursor-pointer ${isFullWidth ? 'p-4 border border-slate-100 dark:border-slate-800/60 rounded-2xl shadow-sm bg-white dark:bg-slate-900' : 'p-5'}`}
                    >
                      <div className="w-1/3">
                        <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">{asset.name}</p>
                        {asset.ticker && <p className="text-sm text-slate-500">{asset.ticker}</p>}
                      </div>
                      
                      <div className="w-1/4 flex flex-col items-center justify-center">
                        {stats.percent !== null && (
                          <div className="flex flex-col items-center">
                            <div className="h-[30px] w-[60px] opacity-70">
                              <AreaChart data={stats.sparkline} width={60} height={30}>
                                <Area 
                                  type="monotone" 
                                  dataKey="v" 
                                  stroke={stats.isPositive ? '#10b981' : '#ef4444'} 
                                  fill={stats.isPositive ? '#10b981' : '#ef4444'} 
                                  fillOpacity={0.2} 
                                  strokeWidth={1.5} 
                                />
                              </AreaChart>
                            </div>
                            <span className={`text-xs font-medium mt-1 flex items-center ${stats.isPositive ? 'text-emerald-500' : 'text-red-500'}`}>
                              {stats.isPositive ? <TrendingUp className="w-3 h-3 mr-0.5" /> : <TrendingDown className="w-3 h-3 mr-0.5" />}
                              {stats.isPositive ? '+' : '-'}{stats.percent}%
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="w-1/3 flex flex-col items-end">
                        <span className="font-bold text-slate-900 dark:text-white text-lg">
                          ${(asset.currentValue || 0).toLocaleString()}
                        </span>
                        {!isReadOnly && (
                          <div className="flex gap-2 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button 
                              onClick={(e) => { e.stopPropagation(); setSelectedAssetForPrice(asset); }}
                              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 bg-indigo-50 px-2 py-1 rounded"
                            >
                              Update
                            </button>
                            <button 
                              onClick={(e) => { e.stopPropagation(); setSelectedAssetForEdit(asset); }}
                              className="text-xs font-medium text-slate-600 hover:text-slate-700 bg-slate-100 px-2 py-1 rounded"
                            >
                              Edit
                            </button>
                            <button 
                              onClick={(e) => { e.stopPropagation(); setAssetToArchive(asset); }}
                              className="text-xs font-medium text-red-600 hover:text-red-700 bg-red-50 px-2 py-1 rounded"
                              title="Mark as Sold/Closed"
                            >
                              Sold
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )})}
                </div>
              </div>
            )})}
          </div>
        )}
      </motion.div>

      {/* Sold/Closed Assets List */}
      {closedAssets.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="space-y-6 pt-8 border-t border-slate-200/50 dark:border-slate-800/50"
        >
          <div className="flex items-center space-x-2 text-slate-500 dark:text-slate-400">
            <Archive className="w-5 h-5" />
            <h2 className="text-xl font-bold">Sold / Closed Assets</h2>
          </div>
          
          <div className="bg-slate-50 dark:bg-slate-900/30 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm opacity-80">
            <div className="divide-y divide-slate-200 dark:divide-slate-800/50">
              {closedAssets.map(asset => (
                <div 
                  key={asset.id} 
                  onClick={() => setSelectedAssetForDetails(asset)}
                  className="p-5 flex items-center justify-between group cursor-pointer hover:bg-slate-100/50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div>
                    <div className="flex items-center space-x-2">
                      <p className="font-semibold text-slate-700 dark:text-slate-300 line-through decoration-slate-400">{asset.name}</p>
                      <span className="px-2 py-0.5 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs rounded-full font-medium">
                        {asset.category}
                      </span>
                    </div>
                    {asset.ticker && <p className="text-sm text-slate-500 mt-1">{asset.ticker}</p>}
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="font-bold text-slate-500 dark:text-slate-400 text-lg">
                      ${(asset.currentValue || 0).toLocaleString()}
                    </span>
                    <span className="text-xs text-slate-400 mt-1 flex items-center">
                      <Info className="w-3 h-3 mr-1" /> View Returns
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* Modals */}
      <UpdatePriceModal 
        isOpen={!!selectedAssetForPrice} 
        onClose={() => setSelectedAssetForPrice(null)} 
        asset={selectedAssetForPrice} 
      />

      {/* Reusing AddAssetFlyout for editing */}
      <AddAssetFlyout 
        open={!!selectedAssetForEdit} 
        onOpenChange={(open) => !open && setSelectedAssetForEdit(null)} 
        initialAsset={selectedAssetForEdit}
      />

      <ConfirmModal
        isOpen={!!assetToArchive}
        onClose={() => setAssetToArchive(null)}
        onConfirm={confirmArchive}
        title="Mark as Sold?"
        message={`Are you sure you want to mark ${assetToArchive?.name} as sold/closed? It will appear under 'Sold Assets'.`}
        confirmText="Mark as Sold"
      />

      <AssetDetailsModal 
        isOpen={!!selectedAssetForDetails}
        onClose={() => setSelectedAssetForDetails(null)}
        asset={selectedAssetForDetails}
      />
      
    </div>
  );
}
