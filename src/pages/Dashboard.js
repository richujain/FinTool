import React, { useState, useMemo } from 'react';
import { AppLayout } from '../components/layout/AppLayout';
import TransactionList from '../components/features/TransactionList';
import CategoryManager from '../components/features/CategoryManager';
import AccountManager from '../components/features/AccountManager';
import TransactionFlyout from '../components/features/TransactionFlyout';
import { Activity, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { AnimatedCounter } from '../components/ui/animated-counter';
import { CategoryDonutChart } from '../components/features/charts/CategoryDonutChart';
import { IncomeExpenseBarChart } from '../components/features/charts/IncomeExpenseBarChart';
import { SavingsLineChart } from '../components/features/charts/SavingsLineChart';
import { getPreviousBillingCycleRange, getYearRange, getAllTimeRange } from '../lib/dateUtils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';

const TIMEFRAME_LABELS = {
  thisMonth: "This Month",
  lastMonth: "Last Month",
  thisYear: "This Year",
  allTime: "All Time"
};

export default function Dashboard() {
  const { transactions, categories, preferences, cycleRange } = useFinance();
  const [timeframe, setTimeframe] = useState('thisMonth');
  const [categoryFilter, setCategoryFilter] = useState(null);

  // Compute the current active date range
  const activeRange = useMemo(() => {
    const startDay = preferences?.billingCycleStartDay || 1;
    switch (timeframe) {
      case 'thisMonth':
        return cycleRange;
      case 'lastMonth':
        return getPreviousBillingCycleRange(startDay);
      case 'thisYear':
        return getYearRange();
      case 'allTime':
      default:
        return getAllTimeRange();
    }
  }, [timeframe, cycleRange, preferences?.billingCycleStartDay]);

  // Filter transactions by timeframe
  const timeframeTransactions = useMemo(() => {
    if (!activeRange) return [];
    return transactions.filter(tx => {
      const txDate = new Date(tx.date);
      return txDate >= activeRange.startDate && txDate <= activeRange.endDate;
    });
  }, [transactions, activeRange]);

  // Compute totals
  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    timeframeTransactions.forEach(tx => {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    });
    return { income, expense, savings: income - expense };
  }, [timeframeTransactions]);

  // Apply chart category filter for the list
  const listTransactions = useMemo(() => {
    if (categoryFilter) {
      return timeframeTransactions.filter(tx => tx.categoryId === categoryFilter);
    }
    return timeframeTransactions;
  }, [timeframeTransactions, categoryFilter]);

  // Handle timeframe change
  const handleTimeframeChange = (val) => {
    setTimeframe(val);
    setCategoryFilter(null); // Clear filter to avoid ghost towns
  };

  const isDeficit = totals.savings < 0;

  return (
    <AppLayout>
      <div className="py-2 sm:py-6">
        {/* Header section */}
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-slate-200/50 dark:border-slate-800/50">
          <div>
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-xl shadow-lg shadow-indigo-500/20">
                <Activity className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400">
                Overview
              </h1>
            </div>
            <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium">Your financial summary at a glance.</p>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-3 self-end md:self-auto">
            <CategoryManager />
            <AccountManager />
            <TransactionFlyout />
          </div>
        </div>

        {/* Dashboard Controls */}
        <div className="flex items-center justify-between mb-6">
          <div className="w-[180px]">
            <Select value={timeframe} onValueChange={handleTimeframeChange}>
              <SelectTrigger className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800/50">
                <SelectValue placeholder="Select timeframe">
                  {TIMEFRAME_LABELS[timeframe]}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="thisMonth">This Month</SelectItem>
                <SelectItem value="lastMonth">Last Month</SelectItem>
                <SelectItem value="thisYear">This Year</SelectItem>
                <SelectItem value="allTime">All Time</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {categoryFilter && (
            <button 
              onClick={() => setCategoryFilter(null)}
              className="text-sm font-medium text-indigo-500 hover:text-indigo-600 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20 px-3 py-1.5 rounded-full transition-colors"
            >
              Clear Category Filter
            </button>
          )}
        </div>
        
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white/60 dark:bg-slate-900/60 backdrop-blur-md rounded-2xl p-6 border border-slate-200/50 dark:border-slate-800/50 shadow-sm flex items-center space-x-4">
            <div className="p-3 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-xl">
              <TrendingUp size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Income</p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                <AnimatedCounter value={totals.income} prefix="$" decimals={2} />
              </h3>
            </div>
          </div>

          <div className="bg-white/60 dark:bg-slate-900/60 backdrop-blur-md rounded-2xl p-6 border border-slate-200/50 dark:border-slate-800/50 shadow-sm flex items-center space-x-4">
            <div className="p-3 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-xl">
              <TrendingDown size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Expenses</p>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                <AnimatedCounter value={totals.expense} prefix="$" decimals={2} />
              </h3>
            </div>
          </div>

          <div className={`bg-white/60 dark:bg-slate-900/60 backdrop-blur-md rounded-2xl p-6 border border-slate-200/50 dark:border-slate-800/50 shadow-sm flex items-center space-x-4 transition-colors ${isDeficit ? 'border-red-200 dark:border-red-900/50' : ''}`}>
            <div className={`p-3 rounded-xl ${isDeficit ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400' : 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400'}`}>
              <DollarSign size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Net Savings</p>
              <h3 className={`text-2xl font-bold ${isDeficit ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-white'}`}>
                <AnimatedCounter value={totals.savings} prefix={isDeficit ? "-$" : "$"} decimals={2} />
              </h3>
            </div>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <CategoryDonutChart 
            transactions={timeframeTransactions} 
            categories={categories} 
            onCategoryClick={setCategoryFilter}
            activeCategory={categoryFilter}
          />
          <IncomeExpenseBarChart transactions={timeframeTransactions} />
          <div className="lg:col-span-2">
            <SavingsLineChart transactions={timeframeTransactions} />
          </div>
        </div>

        {/* Transaction List */}
        <div className="max-w-4xl space-y-6">
          <TransactionList transactionsOverride={listTransactions} />
        </div>
      </div>
    </AppLayout>
  );
}
