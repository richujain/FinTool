import React, { useState, useMemo, useEffect, useRef } from 'react';
import { AppLayout } from '../components/layout/AppLayout';
import { collection, query, where, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import TransactionList from '../components/features/TransactionList';
import CategoryManager from '../components/features/CategoryManager';
import AccountManager from '../components/features/AccountManager';
import TransactionFlyout from '../components/features/TransactionFlyout';
import { Activity, TrendingUp, TrendingDown, DollarSign, Tag } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { AnimatedCounter } from '../components/ui/animated-counter';
import { CategoryDonutChart } from '../components/features/charts/CategoryDonutChart';
import { IncomeExpenseBarChart } from '../components/features/charts/IncomeExpenseBarChart';
import { SavingsLineChart } from '../components/features/charts/SavingsLineChart';
import { getPreviousBillingCycleRange, getYearRange, getAllTimeRange } from '../lib/dateUtils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Bell, Calendar, ChevronRight, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { parseISO, differenceInDays } from 'date-fns';
import LegacyCheckupBanner from '../components/features/LegacyCheckupBanner';
import AccessRestricted from '../components/features/AccessRestricted';

const TIMEFRAME_LABELS = {
  thisMonth: "This Month",
  lastMonth: "Last Month",
  thisYear: "This Year",
  allTime: "All Time"
};

export default function Dashboard() {
  const { currentUser, isReadOnly, permissions } = useAuth();
  const { transactions, categories, preferences, cycleRange, recurringBills } = useFinance();
  const [timeframe, setTimeframe] = useState('thisMonth');
  const [categoryFilter, setCategoryFilter] = useState(null);
  const [pendingInvites, setPendingInvites] = useState([]);
  const transactionListRef = useRef(null);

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

  const handleCategoryClick = (catId) => {
    setCategoryFilter(catId);
    if (catId) {
      setTimeout(() => {
        if (transactionListRef.current) {
          transactionListRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 50);
    }
  };

  useEffect(() => {
    if (!currentUser?.email) return;
    const q = query(
      collection(db, 'connectionRequests'), 
      where('dependentEmail', '==', currentUser.email), 
      where('status', '==', 'pending')
    );
    const unsub = onSnapshot(q, (snapshot) => {
      setPendingInvites(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsub();
  }, [currentUser]);

  const handleAcceptInvite = async (inviteId) => {
    await updateDoc(doc(db, 'connectionRequests', inviteId), { status: 'accepted' });
  };

  const isDeficit = totals.savings < 0;

  // Upcoming Bills Logic (due within 7 days)
  const upcomingBills = useMemo(() => {
    if (!recurringBills) return [];
    const now = new Date();
    
    return recurringBills.filter(bill => {
      if (bill.lastPaidDate) {
        const lastPaid = parseISO(bill.lastPaidDate);
        if (bill.frequency === 'monthly' && lastPaid.getMonth() === now.getMonth() && lastPaid.getFullYear() === now.getFullYear()) {
          return false; // Already paid this month
        }
        if (bill.frequency === 'annually' && lastPaid.getFullYear() === now.getFullYear()) {
          return false; // Already paid this year
        }
      }
      
      // Calculate next due date for this month
      let nextDue = new Date(now.getFullYear(), now.getMonth(), bill.dueDate);
      if (nextDue < now && nextDue.getDate() !== now.getDate()) {
        // If due date has passed this month, it's either overdue or next month. 
        // For simplicity, if it's not paid, we just show it if difference is <= 7.
        // Actually, if it's unpaid and past due, it should definitely show.
        return true; 
      }
      
      const daysUntil = differenceInDays(nextDue, now);
      return daysUntil >= 0 && daysUntil <= 7;
    }).sort((a, b) => a.dueDate - b.dueDate);
  }, [recurringBills]);

  // Handle Notifications on mount
  React.useEffect(() => {
    if (upcomingBills.length > 0 && "Notification" in window) {
      if (Notification.permission === "granted") {
        new Notification("FinanceFlow", {
          body: `You have ${upcomingBills.length} upcoming or overdue bills.`,
          icon: '/logo192.png'
        });
      } else if (Notification.permission !== "denied") {
        Notification.requestPermission().then(permission => {
          if (permission === "granted") {
            new Notification("FinanceFlow", {
              body: `You have ${upcomingBills.length} upcoming or overdue bills.`,
              icon: '/logo192.png'
            });
          }
        });
      }
    }
  }, [upcomingBills.length]); // Intentionally only re-run if length changes

  if (isReadOnly && !permissions.dashboard) {
    return (
      <AppLayout>
        <div className="py-2 sm:py-6">
          <AccessRestricted message="The account owner hasn't shared the Dashboard with you. Ask them to update your access in Family Access." />
        </div>
      </AppLayout>
    );
  }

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
            {!isReadOnly && (
              <>
                <CategoryManager />
                <AccountManager />
                <TransactionFlyout />
              </>
            )}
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

        {/* Pending Invites Banner */}
        {pendingInvites.map(invite => (
          <div key={invite.id} className="mb-6 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-500 rounded-full">
                <Users size={20} />
              </div>
              <div>
                <h3 className="font-semibold text-indigo-800 dark:text-indigo-500">Family Access Invitation</h3>
                <p className="text-sm text-indigo-700 dark:text-indigo-600/80">You have been invited to view a family member's Vault.</p>
              </div>
            </div>
            <button 
              onClick={() => handleAcceptInvite(invite.id)}
              className="flex items-center text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-lg transition-colors"
            >
              Accept Invite
            </button>
          </div>
        ))}

        <LegacyCheckupBanner />

        {/* Upcoming Reminders Widget */}
        {upcomingBills.length > 0 && (
          <div className="mb-6 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-yellow-100 dark:bg-yellow-900/50 text-yellow-600 dark:text-yellow-500 rounded-full">
                <Bell size={20} />
              </div>
              <div>
                <h3 className="font-semibold text-yellow-800 dark:text-yellow-500">Upcoming Bills</h3>
                <p className="text-sm text-yellow-700 dark:text-yellow-600/80">You have {upcomingBills.length} bill{upcomingBills.length > 1 ? 's' : ''} due soon or overdue.</p>
              </div>
            </div>
            <Link to="/bills" className="flex items-center text-sm font-medium text-yellow-700 dark:text-yellow-500 hover:text-yellow-800 dark:hover:text-yellow-400 bg-white/50 dark:bg-black/20 px-4 py-2 rounded-lg transition-colors">
              Manage Bills <ChevronRight size={16} className="ml-1" />
            </Link>
          </div>
        )}
        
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
            onCategoryClick={handleCategoryClick}
            activeCategory={categoryFilter}
          />
          <IncomeExpenseBarChart transactions={timeframeTransactions} />
          <div className="lg:col-span-2">
            <SavingsLineChart transactions={timeframeTransactions} />
          </div>
        </div>

        {/* Transaction List */}
        <div className="max-w-4xl space-y-6 pt-4" ref={transactionListRef}>
          {categoryFilter && (
            <div className="flex items-center justify-between bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-400 p-4 rounded-2xl border border-indigo-100 dark:border-indigo-800/50 shadow-sm animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-indigo-100 dark:bg-indigo-900/50 rounded-lg">
                  <Tag size={18} />
                </div>
                <span className="font-medium text-sm sm:text-base">
                  Showing filtered transactions for <span className="font-bold">{categories.find(c => c.id === categoryFilter)?.name || 'selected category'}</span>
                </span>
              </div>
              <button 
                onClick={() => setCategoryFilter(null)}
                className="text-sm font-semibold hover:text-indigo-900 dark:hover:text-indigo-200 bg-white/50 dark:bg-black/20 hover:bg-white dark:hover:bg-black/40 px-3 py-1.5 rounded-lg transition-colors"
              >
                Clear
              </button>
            </div>
          )}
          {(!isReadOnly || permissions.transactions) ? (
            <TransactionList transactionsOverride={listTransactions} />
          ) : (
            <AccessRestricted message="The account owner hasn't shared your Transactions view with you. Ask them to update your access in Family Access." />
          )}
        </div>
      </div>
    </AppLayout>
  );
}
