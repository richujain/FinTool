import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Button } from '../ui/button';
import { TrendingUp, TrendingDown, X, Clock } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';

export function AssetDetailsModal({ isOpen, onClose, asset }) {
  const { assetHistory } = useFinance();

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const data = useMemo(() => {
    if (!asset) return null;
    const history = assetHistory.filter(h => h.assetId === asset.id);
    if (history.length === 0) return null;

    const initialValue = history[0].value;
    const currentValue = asset.currentValue || history[history.length - 1].value;
    const diff = currentValue - initialValue;
    const percent = initialValue > 0 ? ((diff / initialValue) * 100) : 0;
    const isPositive = diff >= 0;

    const chartData = history.map(h => ({
      date: new Date(h.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      value: h.value
    }));

    if (chartData.length > 0 && chartData[chartData.length - 1].value !== currentValue) {
      chartData.push({
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        value: currentValue
      });
    }

    return { initialValue, currentValue, diff, percent, isPositive, chartData };
  }, [asset, assetHistory]);

  if (!asset) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 dark:bg-slate-900/80 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", duration: 0.3, bounce: 0 }}
            className="relative w-full max-w-2xl overflow-hidden bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200/60 dark:border-slate-800/60 flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  {asset.name}
                  {asset.status === 'closed' && (
                    <span className="text-xs font-medium px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full dark:bg-slate-800 dark:text-slate-400">
                      Closed
                    </span>
                  )}
                </h2>
                <div className="text-sm font-medium text-slate-500 mt-1 flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded dark:bg-indigo-500/10 dark:text-indigo-400">{asset.category}</span>
                  {asset.ticker && <span>• {asset.ticker}</span>}
                </div>
              </div>
              <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto">
              {data ? (
                <div className="space-y-8">
                  {/* Stats Row */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Initial Inv.</p>
                      <p className="text-xl font-bold text-slate-900 dark:text-white">${data.initialValue.toLocaleString()}</p>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Current Val.</p>
                      <p className="text-xl font-bold text-slate-900 dark:text-white">${data.currentValue.toLocaleString()}</p>
                    </div>
                    <div className={`col-span-2 p-4 rounded-2xl border ${data.isPositive ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-100 dark:border-emerald-500/20' : 'bg-red-50 dark:bg-red-500/10 border-red-100 dark:border-red-500/20'} flex items-center justify-between`}>
                      <div>
                        <p className={`text-xs font-medium uppercase tracking-wider mb-1 ${data.isPositive ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>
                          Total Return
                        </p>
                        <p className={`text-2xl font-bold flex items-center ${data.isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                          {data.isPositive ? '+' : '-'}${Math.abs(data.diff).toLocaleString()}
                        </p>
                      </div>
                      <div className={`flex items-center text-lg font-bold ${data.isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                        {data.isPositive ? <TrendingUp className="w-6 h-6 mr-1" /> : <TrendingDown className="w-6 h-6 mr-1" />}
                        {Math.abs(data.percent).toFixed(2)}%
                      </div>
                    </div>
                  </div>

                  {/* Chart */}
                  <div className="h-[250px] w-full">
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center">
                      <Clock className="w-4 h-4 mr-2" /> Performance History
                    </h3>
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={data.chartData} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="modalColorGrowth" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="modalColorLoss" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.5} />
                        <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} dy={10} minTickGap={30} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} tickFormatter={(val) => `$${val}`} />
                        <Tooltip 
                          formatter={(value) => [`$${value.toLocaleString()}`, 'Value']}
                          labelStyle={{ color: '#64748b' }}
                          contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="value" 
                          stroke={data.isPositive ? '#10b981' : '#ef4444'} 
                          strokeWidth={3}
                          fill={data.isPositive ? 'url(#modalColorGrowth)' : 'url(#modalColorLoss)'} 
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center">
                  <p className="text-slate-500">No historical data available for this asset.</p>
                </div>
              )}
            </div>
            
            <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800 text-right">
              <Button variant="outline" onClick={onClose}>Close</Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
