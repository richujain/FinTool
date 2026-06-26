import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { EmptyChartState } from './EmptyChartState';

export function SavingsLineChart({ transactions }) {
  if (transactions.length === 0) {
    return (
      <div className="relative h-[300px] w-full rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center opacity-30 blur-sm pointer-events-none">
           <svg width="250" height="150" viewBox="0 0 250 150"><path d="M10,120 Q50,50 100,80 T240,30" fill="none" stroke="#8b5cf6" strokeWidth="6" strokeLinecap="round" /></svg>
        </div>
        <EmptyChartState title="No savings trend" subtitle="Your net savings will be tracked here." />
      </div>
    );
  }

  // Calculate cumulative savings over time
  // 1. Sort ascending by date
  const sorted = [...transactions].sort((a, b) => new Date(a.date) - new Date(b.date));
  
  // 2. Group by date string (YYYY-MM-DD)
  const dailyNet = {};
  sorted.forEach(tx => {
    const d = new Date(tx.date).toISOString().split('T')[0];
    const amount = tx.type === 'income' ? tx.amount : -tx.amount;
    dailyNet[d] = (dailyNet[d] || 0) + amount;
  });

  // 3. Create cumulative data points
  let runningTotal = 0;
  const data = Object.keys(dailyNet).sort().map(dateStr => {
    runningTotal += dailyNet[dateStr];
    
    // Format date for display
    const dateObj = new Date(dateStr);
    const displayDate = `${dateObj.getMonth() + 1}/${dateObj.getDate()}`;
    
    return {
      date: displayDate,
      fullDate: dateStr,
      savings: runningTotal
    };
  });

  // Determine if ending in a deficit
  const isDeficit = runningTotal < 0;
  const lineColor = isDeficit ? '#ef4444' : '#8b5cf6'; // Red if deficit, Purple otherwise

  return (
    <div className="h-[300px] w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-4 shadow-sm">
      <h3 className="font-semibold text-slate-700 dark:text-slate-300 mb-4 ml-2">Net Savings Trend</h3>
      <ResponsiveContainer width="100%" height="85%">
        <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} minTickGap={20} />
          <YAxis tickFormatter={(value) => value} width={60} tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip 
            formatter={(value) => [`$${value.toFixed(2)}`, 'Net Savings']}
            labelFormatter={(label, payload) => payload?.[0]?.payload?.fullDate || label}
            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
          />
          {/* Show a zero baseline to clearly indicate deficits */}
          <ReferenceLine y={0} stroke="#cbd5e1" strokeDasharray="3 3" />
          <Line 
            type="monotone" 
            dataKey="savings" 
            stroke={lineColor} 
            strokeWidth={3}
            dot={false}
            activeDot={{ r: 6, fill: lineColor, stroke: '#fff', strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
