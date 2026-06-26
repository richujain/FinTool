import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { EmptyChartState } from './EmptyChartState';

export function IncomeExpenseBarChart({ transactions }) {
  if (transactions.length === 0) {
    return (
      <div className="relative h-[300px] w-full rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 overflow-hidden">
        <div className="absolute inset-0 flex items-end justify-around px-8 pb-8 opacity-30 blur-sm pointer-events-none">
           <div className="w-12 h-24 bg-green-400 rounded-t-md"></div>
           <div className="w-12 h-32 bg-red-400 rounded-t-md"></div>
        </div>
        <EmptyChartState title="No cash flow" subtitle="Transactions will appear here to compare." />
      </div>
    );
  }

  // Aggregate by day or just show a single total bar for the period? 
  // For MVP, comparing total Income vs Total Expense as a single set of bars is clearest, 
  // but showing it over time (e.g., grouped by week or day) is better. Let's do a simple total comparison first.
  let totalIncome = 0;
  let totalExpense = 0;
  
  transactions.forEach(tx => {
    if (tx.type === 'income') totalIncome += tx.amount;
    else totalExpense += tx.amount;
  });

  const data = [
    {
      name: 'Cash Flow',
      Income: totalIncome,
      Expenses: totalExpense,
    }
  ];

  return (
    <div className="h-[300px] w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-4 shadow-sm">
      <h3 className="font-semibold text-slate-700 dark:text-slate-300 mb-4 ml-2">Income vs Expenses</h3>
      <ResponsiveContainer width="100%" height="85%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="name" tick={{ fill: '#94a3b8' }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={(value) => value} width={60} tick={{ fill: '#94a3b8' }} axisLine={false} tickLine={false} />
          <Tooltip 
            formatter={(value) => `$${value.toFixed(2)}`}
            cursor={{ fill: 'transparent' }}
            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
          />
          <Legend iconType="circle" />
          <Bar dataKey="Income" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={60} />
          <Bar dataKey="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={60} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
