import React, { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { EmptyChartState } from './EmptyChartState';

export function PortfolioTrendChart({ assets, assetHistory }) {
  const chartData = useMemo(() => {
    if (!assetHistory || assetHistory.length === 0) return [];

    // Extract all unique dates from history and sort chronologically
    const allDates = [...new Set(assetHistory.map(h => h.date))];
    
    // Always ensure 'today' is in the array so the chart ends at the true current value
    const todayStr = new Date().toISOString().split('T')[0];
    if (!allDates.includes(todayStr)) {
      allDates.push(todayStr);
    }
    allDates.sort();

    // To calculate the total portfolio value on a specific date, we need the 
    // most recent price of every asset on or before that date.
    const dataPoints = allDates.map(date => {
      let totalValue = 0;
      
      // Look at all assets to see what their price was on this date
      assets.forEach(asset => {
        // Find all history for this asset up to the current date in the loop
        const historyUpToDate = assetHistory.filter(h => h.assetId === asset.id && h.date <= date);
        
        let isActiveOnDate = true;
        if (asset.status === 'closed' && asset.closedAt) {
          const closedAtMillis = asset.closedAt.toMillis ? asset.closedAt.toMillis() : (asset.closedAt.seconds * 1000);
          if (closedAtMillis) {
            const closedDateStr = new Date(closedAtMillis).toISOString().split('T')[0];
            // If the current chart date is on or after the close date, its value is 0
            if (date >= closedDateStr) {
              isActiveOnDate = false;
            }
          }
        }

        if (isActiveOnDate) {
          // If the chart is calculating 'today', and the asset has a current value, use it.
          // This ensures the chart matches the current active portfolio summary perfectly,
          // even if the history entry for today was missed or delayed.
          if (date === todayStr && asset.currentValue !== undefined) {
            totalValue += asset.currentValue;
          } else if (historyUpToDate.length > 0) {
            // Otherwise fallback to the most recent historical entry on or before this date
            const latestEntry = historyUpToDate[historyUpToDate.length - 1];
            totalValue += latestEntry.value;
          }
        }
      });
      
      return {
        date,
        // Short format like 'Jun 15'
        displayDate: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        value: totalValue
      };
    });

    return dataPoints;
  }, [assets, assetHistory]);

  if (chartData.length === 0) {
    return (
      <div className="relative h-[300px] w-full rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center opacity-30 blur-sm pointer-events-none">
          <svg width="200" height="100" viewBox="0 0 200 100">
            <path d="M0 100 Q 50 20 100 80 T 200 10" fill="none" stroke="#cbd5e1" strokeWidth="8" />
          </svg>
        </div>
        <EmptyChartState title="No trend data yet" subtitle="Log some asset prices to see your portfolio growth over time." />
      </div>
    );
  }

  // Calculate percentage change between first and last data point for UI flavor
  const firstValue = chartData[0].value;
  const lastValue = chartData[chartData.length - 1].value;
  const isPositive = lastValue >= firstValue;
  const strokeColor = isPositive ? '#10b981' : '#ef4444'; // Emerald for growth, Red for loss
  const fillColor = isPositive ? 'url(#colorGrowth)' : 'url(#colorLoss)';

  return (
    <div className="h-[350px] w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm">
      <h3 className="font-semibold text-slate-700 dark:text-slate-300 mb-6">Portfolio Trend</h3>
      <ResponsiveContainer width="100%" height="85%">
        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="colorGrowth" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
              <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
            </linearGradient>
            <linearGradient id="colorLoss" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
              <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.5} />
          <XAxis 
            dataKey="displayDate" 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: '#94a3b8', fontSize: 12 }} 
            dy={10}
            minTickGap={30}
          />
          <YAxis 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: '#94a3b8', fontSize: 12 }} 
            dx={-10}
            width={60}
            tickFormatter={(value) => `$${value.toLocaleString()}`}
          />
          <Tooltip 
            formatter={(value) => [`$${value.toLocaleString()}`, 'Total Value']}
            labelStyle={{ color: '#64748b', fontWeight: 500, marginBottom: '4px' }}
            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
          />
          <Area 
            type="monotone" 
            dataKey="value" 
            stroke={strokeColor} 
            strokeWidth={3}
            fillOpacity={1} 
            fill={fillColor} 
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
