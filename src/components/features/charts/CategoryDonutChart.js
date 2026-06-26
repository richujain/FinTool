import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { EmptyChartState } from './EmptyChartState';

export function CategoryDonutChart({ transactions, categories, onCategoryClick, activeCategory }) {
  const expenses = transactions.filter(tx => tx.type === 'expense');
  
  if (expenses.length === 0) {
    return (
      <div className="relative h-[300px] w-full rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 overflow-hidden">
        {/* Fake ghosted chart */}
        <div className="absolute inset-0 flex items-center justify-center opacity-30 blur-sm pointer-events-none">
           <svg width="200" height="200" viewBox="0 0 200 200"><circle cx="100" cy="100" r="80" fill="none" stroke="#cbd5e1" strokeWidth="40" strokeDasharray="100 400" /><circle cx="100" cy="100" r="80" fill="none" stroke="#94a3b8" strokeWidth="40" strokeDasharray="200 300" strokeDashoffset="-100" /></svg>
        </div>
        <EmptyChartState title="No spending data" subtitle="Log some expenses to see your breakdown." />
      </div>
    );
  }

  // Aggregate by category
  const categoryTotals = {};
  expenses.forEach(tx => {
    categoryTotals[tx.categoryId] = (categoryTotals[tx.categoryId] || 0) + tx.amount;
  });

  const data = Object.keys(categoryTotals).map(catId => {
    const cat = categories.find(c => c.id === catId);
    return {
      name: cat?.name || 'Uncategorized',
      value: categoryTotals[catId],
      color: cat?.color || '#94a3b8',
      id: catId
    };
  }).sort((a, b) => b.value - a.value);

  return (
    <div className="h-[300px] w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-4 shadow-sm">
      <h3 className="font-semibold text-slate-700 dark:text-slate-300 mb-4 ml-2">Spending by Category</h3>
      <ResponsiveContainer width="100%" height="85%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={80}
            paddingAngle={5}
            dataKey="value"
            onClick={(data, index) => {
               if (onCategoryClick) {
                 // Toggle behavior
                 onCategoryClick(activeCategory === data.id ? null : data.id);
               }
            }}
            cursor="pointer"
          >
            {data.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={entry.color} 
                opacity={activeCategory ? (activeCategory === entry.id ? 1 : 0.3) : 1}
                stroke="transparent"
                style={{ transition: 'opacity 0.3s ease', outline: 'none' }}
              />
            ))}
          </Pie>
          <Tooltip 
            formatter={(value) => `$${value.toFixed(2)}`}
            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
