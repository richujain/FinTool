import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useFinance } from '../context/FinanceContext';
import { getBillingCycleRange, getPreviousBillingCycleRange } from '../lib/dateUtils';
import { CategoryDonutChart } from '../components/features/charts/CategoryDonutChart';
import { IncomeExpenseBarChart } from '../components/features/charts/IncomeExpenseBarChart';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../components/ui/select';
import { Button } from '../components/ui/button';
import { generateCSV } from '../lib/exportUtils';
import { Download, FileText, ArrowUpRight, ArrowDownRight, Printer } from 'lucide-react';

export default function Reports() {
  const { transactions, categories, accounts, preferences } = useFinance();
  const startDay = preferences?.billingCycleStartDay || 1;
  
  // Generate the last 12 months for the selector
  const monthOptions = useMemo(() => {
    const options = [];
    const today = new Date();
    for (let i = 0; i < 12; i++) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      options.push({
        label: d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        dateValue: d.toISOString()
      });
    }
    return options;
  }, []);

  const [selectedMonthStr, setSelectedMonthStr] = useState(monthOptions[0].dateValue);
  const selectedDate = new Date(selectedMonthStr);

  // 1. Calculate Ranges
  const currentCycle = getBillingCycleRange(startDay, selectedDate);
  const prevCycle = getPreviousBillingCycleRange(startDay, selectedDate);

  // 2. Filter Transactions
  const currentTxs = transactions.filter(tx => {
    const d = new Date(tx.date);
    return d >= currentCycle.startDate && d <= currentCycle.endDate;
  });

  const prevTxs = transactions.filter(tx => {
    const d = new Date(tx.date);
    return d >= prevCycle.startDate && d <= prevCycle.endDate;
  });

  // 3. Calculate Metrics
  const calcTotal = (txs, type) => txs.filter(t => t.type === type).reduce((sum, t) => sum + t.amount, 0);
  
  const currentIncome = calcTotal(currentTxs, 'income');
  const currentExpense = calcTotal(currentTxs, 'expense');
  const currentSavings = currentIncome - currentExpense;

  const prevIncome = calcTotal(prevTxs, 'income');
  const prevExpense = calcTotal(prevTxs, 'expense');
  const prevSavings = prevIncome - prevExpense;

  const calcMoM = (curr, prev) => {
    if (prev === 0) return curr > 0 ? 100 : 0;
    return ((curr - prev) / Math.abs(prev)) * 100;
  };

  const incomeMoM = calcMoM(currentIncome, prevIncome);
  const expenseMoM = calcMoM(currentExpense, prevExpense);
  const savingsMoM = calcMoM(currentSavings, prevSavings);

  // Top 3 Expenses
  const topExpenses = currentTxs
    .filter(tx => tx.type === 'expense')
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 3);

  // Handlers
  const handleExportCSV = () => {
    const monthLabel = monthOptions.find(o => o.dateValue === selectedMonthStr).label.replace(' ', '_');
    generateCSV(currentTxs, categories, accounts, `finance_report_${monthLabel}.csv`);
  };

  const handlePrintPDF = () => {
    window.print();
  };

  // Helper component for Metric Cards
  const MetricCard = ({ title, value, mom, isPositiveGood = true }) => {
    const isIncrease = mom > 0;
    const isGood = isPositiveGood ? isIncrease : !isIncrease;
    const colorClass = isGood ? 'text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10' : 'text-red-500 bg-red-50 dark:bg-red-500/10';
    const Icon = isIncrease ? ArrowUpRight : ArrowDownRight;

    return (
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm print:shadow-none print:border-2">
        <h3 className="text-sm font-medium text-slate-500 mb-1">{title}</h3>
        <div className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
          ${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
        <div className="flex items-center space-x-2">
          <span className={`flex items-center text-xs font-semibold px-2 py-1 rounded-full ${colorClass}`}>
            <Icon className="w-3 h-3 mr-1" />
            {Math.abs(mom).toFixed(1)}%
          </span>
          <span className="text-xs text-slate-400">vs last cycle</span>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-20 print:p-0 print:m-0">
      
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Monthly Reports</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Deep dive into your monthly performance.</p>
        </div>
        
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Select value={selectedMonthStr} onValueChange={setSelectedMonthStr}>
            <SelectTrigger className="w-[140px] sm:w-[180px]">
              <SelectValue>
                {monthOptions.find(o => o.dateValue === selectedMonthStr)?.label || 'Select Month'}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {monthOptions.map(opt => (
                <SelectItem key={opt.dateValue} value={opt.dateValue}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Button variant="outline" onClick={handleExportCSV} className="px-3 sm:px-4">
            <Download className="w-4 h-4 sm:mr-2" /> <span className="hidden sm:inline">CSV</span>
          </Button>
          <Button variant="outline" onClick={handlePrintPDF} className="px-3 sm:px-4">
            <Printer className="w-4 h-4 sm:mr-2" /> <span className="hidden sm:inline">Print PDF</span>
          </Button>
        </div>
      </div>

      {/* Print-only Header */}
      <div className="hidden print:block mb-8">
        <h1 className="text-4xl font-bold text-slate-900">Finance Report</h1>
        <p className="text-xl text-slate-600 mt-2">
          Cycle: {currentCycle.startDate.toLocaleDateString()} - {currentCycle.endDate.toLocaleDateString()}
        </p>
      </div>

      {/* MoM Metrics */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-6 print:hidden"
      >
        <MetricCard title="Total Income" value={currentIncome} mom={incomeMoM} isPositiveGood={true} />
        <MetricCard title="Total Expenses" value={currentExpense} mom={expenseMoM} isPositiveGood={false} />
        <MetricCard title="Net Savings" value={currentSavings} mom={savingsMoM} isPositiveGood={true} />
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 print:hidden">
        {/* Charts */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-2 space-y-6"
        >
          <IncomeExpenseBarChart transactions={currentTxs} />
          <div className="print:break-before-page">
            <CategoryDonutChart transactions={currentTxs} categories={categories} />
          </div>
        </motion.div>

        {/* Top Expenses */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-1"
        >
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm">
            <h3 className="font-semibold text-slate-700 dark:text-slate-300 mb-6 flex items-center">
              <FileText className="w-5 h-5 mr-2 text-indigo-500" /> Top Expenses
            </h3>
            
            {topExpenses.length === 0 ? (
              <p className="text-slate-500 text-center py-4">No expenses this cycle.</p>
            ) : (
              <div className="space-y-4">
                {topExpenses.map((tx, idx) => {
                  const category = categories.find(c => c.id === tx.categoryId);
                  return (
                    <div key={tx.id} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white shadow-sm" style={{ backgroundColor: category?.color || '#94a3b8' }}>
                          {idx + 1}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
                            {tx.description || category?.name || 'Unknown'}
                          </p>
                          <p className="text-xs text-slate-500">{new Date(tx.date).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <span className="font-bold text-slate-900 dark:text-white">
                        ${tx.amount.toLocaleString()}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Transactions List (Visible in UI and Print) */}
      <div className="mt-8 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm print:block print:shadow-none print:border-none print:p-0">
        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6">Transactions</h3>
        {currentTxs.length === 0 ? (
          <p className="text-slate-500 text-center py-4">No transactions this cycle.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700">
                  <th className="pb-3 font-semibold text-slate-500">Date</th>
                  <th className="pb-3 font-semibold text-slate-500">Description</th>
                  <th className="pb-3 font-semibold text-slate-500">Category</th>
                  <th className="pb-3 font-semibold text-slate-500 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {currentTxs.sort((a,b) => new Date(b.date) - new Date(a.date)).map(tx => {
                  const category = categories.find(c => c.id === tx.categoryId);
                  return (
                    <tr key={tx.id}>
                      <td className="py-3 text-slate-700 dark:text-slate-300">{new Date(tx.date).toLocaleDateString()}</td>
                      <td className="py-3 font-medium text-slate-900 dark:text-white">{tx.description}</td>
                      <td className="py-3 text-slate-600 dark:text-slate-400">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium" style={{ backgroundColor: `${category?.color || '#94a3b8'}20`, color: category?.color || '#94a3b8' }}>
                          {category?.name || 'Unknown'}
                        </span>
                      </td>
                      <td className={`py-3 text-right font-bold ${tx.type === 'income' ? 'text-emerald-600' : 'text-slate-900 dark:text-white'}`}>
                        {tx.type === 'income' ? '+' : '-'}${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
