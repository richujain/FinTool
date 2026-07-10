import React, { useState, useEffect } from 'react';
import { useFinance } from '../context/FinanceContext';
import { useAuth } from '../context/AuthContext';
import { addRecurringBill, deleteRecurringBill, updateRecurringBill, addBillPayment, addTransaction, adjustAccountBalance } from '../lib/db';
import { format, isAfter, isBefore, addDays, parseISO, differenceInDays } from 'date-fns';
import { Plus, Trash2, Edit2, CheckCircle2, Calendar, CreditCard, BellRing, Info, Loader2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Switch } from '../components/ui/switch';
import { useToast } from '../context/ToastContext';
import { motion, AnimatePresence } from 'framer-motion';
import AccessRestricted from '../components/features/AccessRestricted';

export default function Bills() {
  const { recurringBills, setRecurringBills, accounts, categories } = useFinance();
  const { currentUser, isReadOnly, permissions } = useAuth();
  const { addToast } = useToast();
  const showToast = (message, type) => addToast({ message });
  
  const [activeTab, setActiveTab] = useState('upcoming');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isPayOpen, setIsPayOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  
  const [selectedBill, setSelectedBill] = useState(null);
  
  // Add/Edit Form State
  const [formData, setFormData] = useState({
    name: '',
    amount: '',
    frequency: 'monthly',
    dueDate: 1,
    autoLogTransaction: true,
    categoryId: ''
  });
  
  const [payData, setPayData] = useState({
    amount: '',
    method: 'log',
    accountId: '',
    categoryId: '',
    date: format(new Date(), 'yyyy-MM-dd')
  });

  const upcomingBills = recurringBills?.filter(bill => {
    // Basic upcoming logic: If it hasn't been paid this cycle, it's upcoming
    // A robust app would calculate exactly when the next due date is. 
    // For MVP, if lastPaidDate is empty, or lastPaidDate is in a previous month, it's due.
    if (!bill.lastPaidDate) return true;
    
    const lastPaid = parseISO(bill.lastPaidDate);
    const now = new Date();
    
    if (bill.frequency === 'monthly') {
      return lastPaid.getMonth() !== now.getMonth() || lastPaid.getFullYear() !== now.getFullYear();
    }
    if (bill.frequency === 'annually') {
      return lastPaid.getFullYear() !== now.getFullYear();
    }
    return true;
  }).sort((a, b) => a.dueDate - b.dueDate) || [];

  const handleSaveBill = async (e) => {
    if (e) e.preventDefault();
    if (!formData.name || !formData.amount) {
      showToast('Name and amount are required', 'error');
      return;
    }
    
    setIsSaving(true);
    try {
      if (selectedBill) {
        await updateRecurringBill(selectedBill.id, {
          ...formData,
          amount: Number(formData.amount),
          dueDate: Number(formData.dueDate)
        });
        showToast('Bill updated');
      } else {
        await addRecurringBill({
          uid: currentUser.uid,
          ...formData,
          amount: Number(formData.amount),
          dueDate: Number(formData.dueDate)
        });
        showToast('Bill added');
      }
      setIsAddOpen(false);
    } catch (err) {
      showToast('Error saving bill', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteRecurringBill(id);
      showToast('Bill removed');
    } catch (err) {
      showToast('Error removing bill', 'error');
    }
  };

  const handleOpenPay = (bill) => {
    const defaultCat = categories.find(c => c.type === 'expense' && (c.name.toLowerCase().includes('bill') || c.name.toLowerCase().includes('util'))) 
      || categories.find(c => c.type === 'expense');

    setSelectedBill(bill);
    setPayData({
      amount: bill.amount.toString(),
      method: bill.autoLogTransaction ? 'log' : 'ignore',
      accountId: accounts?.[0]?.id || '',
      categoryId: bill.categoryId || (defaultCat ? defaultCat.id : ''),
      date: format(new Date(), 'yyyy-MM-dd')
    });
    setIsPayOpen(true);
  };

  const handlePay = async (e) => {
    if (e) e.preventDefault();
    setIsPaying(true);
    try {
      // 1. Mark as paid
      await addBillPayment(selectedBill.id, currentUser.uid, payData.amount, payData.date);
      
      // 2. Log transaction if requested
      if (payData.method === 'log') {
        if (!payData.accountId) {
          showToast('Please select an account', 'error');
          return;
        }
        if (!payData.categoryId) {
          showToast('Please select a category', 'error');
          return;
        }
        
        await addTransaction({
          uid: currentUser.uid,
          accountId: payData.accountId,
          categoryId: payData.categoryId,
          amount: Number(payData.amount),
          type: 'expense',
          description: selectedBill.name,
          date: payData.date,
        });
      }
      
      showToast('Bill marked as paid!');
      setIsPayOpen(false);
    } catch (err) {
      showToast('Error processing payment', 'error');
    } finally {
      setIsPaying(false);
    }
  };

  if (isReadOnly && !permissions.bills) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <AccessRestricted message="The account owner hasn't shared Bills with you. Ask them to update your access in Family Access." />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Bills & Subscriptions</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Manage your recurring payments and reminders.</p>
        </div>
        {!isReadOnly && (
          <Button onClick={() => {
            setSelectedBill(null);
            setFormData({ name: '', amount: '', frequency: 'monthly', dueDate: 1, autoLogTransaction: true, categoryId: '' });
            setIsAddOpen(true);
          }}>
            <Plus size={18} className="mr-2" />
            Add Bill
          </Button>
        )}
      </div>

      <div className="flex space-x-1 p-1 bg-slate-100/50 dark:bg-slate-800/50 rounded-xl w-fit">
        <button
          onClick={() => setActiveTab('upcoming')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'upcoming' 
              ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm' 
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Upcoming ({upcomingBills.length})
        </button>
        <button
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'all' 
              ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm' 
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          All Subscriptions
        </button>
      </div>

      {activeTab === 'upcoming' && (
        <div className="grid gap-4">
          {upcomingBills.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-12 h-12 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center mb-4">
                  <CheckCircle2 className="text-indigo-600 dark:text-indigo-400" size={24} />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">All Caught Up!</h3>
                <p className="text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
                  You have no upcoming bills due this cycle. Relax and enjoy your hard-earned money.
                </p>
              </CardContent>
            </Card>
          ) : (
            upcomingBills.map(bill => (
              <motion.div key={bill.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <Card className="hover:border-indigo-200 dark:hover:border-indigo-800 transition-colors">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-900/30 flex items-center justify-center text-rose-600 dark:text-rose-400">
                        <BellRing size={20} />
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-900 dark:text-white">{bill.name}</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Due around the {bill.dueDate}{bill.dueDate === 1 ? 'st' : bill.dueDate === 2 ? 'nd' : bill.dueDate === 3 ? 'rd' : 'th'}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <p className="font-bold text-lg text-slate-900 dark:text-white">${bill.amount.toFixed(2)}</p>
                        <p className="text-xs text-slate-500 uppercase">{bill.frequency}</p>
                      </div>
                      {!isReadOnly && (
                        <Button onClick={() => handleOpenPay(bill)} variant="default" size="sm">
                          Mark Paid
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))
          )}
        </div>
      )}

      {activeTab === 'all' && (
        <div className="grid gap-4 md:grid-cols-2">
          {recurringBills?.map(bill => (
            <motion.div key={bill.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Card>
                <CardContent className="p-5">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 rounded bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400">
                        <Calendar size={16} />
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-900 dark:text-white">{bill.name}</h3>
                        <p className="text-xs text-slate-500 capitalize">{bill.frequency}</p>
                      </div>
                    </div>
                    {!isReadOnly && (
                      <div className="flex space-x-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-indigo-600" onClick={() => {
                          setSelectedBill(bill);
                          setFormData({
                            name: bill.name, amount: bill.amount.toString(), frequency: bill.frequency, dueDate: bill.dueDate, autoLogTransaction: bill.autoLogTransaction, categoryId: bill.categoryId || ''
                          });
                          setIsAddOpen(true);
                        }}>
                          <Edit2 size={14} />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-rose-600" onClick={() => handleDelete(bill.id)}>
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex justify-between items-end">
                    <div>
                      <p className="text-sm text-slate-500 mb-1">Expected Amount</p>
                      <p className="text-xl font-bold">${bill.amount.toFixed(2)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-slate-500 mb-1">Due Date</p>
                      <p className="font-medium text-slate-900 dark:text-slate-300">Day {bill.dueDate}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
          
          {(!recurringBills || recurringBills.length === 0) && (
            <div className="col-span-full py-12 text-center text-slate-500">
              No subscriptions added yet.
            </div>
          )}
        </div>
      )}

      {/* ADD/EDIT MODAL */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleSaveBill}>
            <DialogHeader>
              <DialogTitle>{selectedBill ? 'Edit Bill' : 'Add Recurring Bill'}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label>Name</Label>
                <Input 
                  placeholder="e.g. Netflix, Rent, Electricity" 
                  value={formData.name} 
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                />
              </div>
              <div className="grid gap-2">
                <Label>Expected Amount</Label>
                <Input 
                  type="number" 
                  placeholder="0.00" 
                  value={formData.amount} 
                  onChange={(e) => setFormData({...formData, amount: e.target.value})}
                />
              </div>
              <div className="grid gap-2">
                <Label>Category</Label>
                <Select value={formData.categoryId} onValueChange={(val) => setFormData({...formData, categoryId: val})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category">
                      {formData.categoryId && categories?.find(c => c.id === formData.categoryId)
                        ? categories.find(c => c.id === formData.categoryId).name
                        : null}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.filter(c => c.type === 'expense').map(cat => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Frequency</Label>
                  <Select value={formData.frequency} onValueChange={(val) => setFormData({...formData, frequency: val})}>
                    <SelectTrigger>
                      <SelectValue>
                        {formData.frequency === 'monthly' ? 'Monthly' : 
                         formData.frequency === 'bimonthly' ? 'Bi-Monthly' :
                         formData.frequency === 'annually' ? 'Annually' : ''}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="bimonthly">Bi-Monthly</SelectItem>
                      <SelectItem value="annually">Annually</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Due Day</Label>
                  <Input 
                    type="number" 
                    min="1" max="31"
                    value={formData.dueDate} 
                    onChange={(e) => setFormData({...formData, dueDate: e.target.value})}
                  />
                </div>
              </div>
              <div className="flex items-center space-x-2 mt-2 bg-slate-50 dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                <Switch 
                  id="auto-log" 
                  checked={formData.autoLogTransaction}
                  onCheckedChange={(val) => setFormData({...formData, autoLogTransaction: val})}
                />
                <div className="grid gap-1.5 leading-none">
                  <Label htmlFor="auto-log" className="text-sm font-medium">Log as transaction by default</Label>
                  <p className="text-xs text-slate-500">When paying, default to deducting from your bank.</p>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {selectedBill ? 'Update' : 'Add Bill'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MARK AS PAID MODAL */}
      <Dialog open={isPayOpen} onOpenChange={setIsPayOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handlePay}>
            <DialogHeader>
              <DialogTitle>Mark '{selectedBill?.name}' as Paid</DialogTitle>
              <DialogDescription>
                Confirm the amount and how you want to track this payment.
              </DialogDescription>
            </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Amount Paid</Label>
              <Input 
                type="number" 
                value={payData.amount} 
                onChange={(e) => setPayData({...payData, amount: e.target.value})}
              />
            </div>
            
            <div className="grid gap-2">
              <Label>Payment Date</Label>
              <Input 
                type="date" 
                value={payData.date} 
                onChange={(e) => setPayData({...payData, date: e.target.value})}
              />
            </div>

            <div className="grid gap-2 pt-2">
              <Label>How was this paid?</Label>
              <Select value={payData.method} onValueChange={(val) => setPayData({...payData, method: val})}>
                <SelectTrigger>
                  <SelectValue>
                    {payData.method === 'log' ? 'I paid this (Log as Transaction)' :
                     payData.method === 'ignore' ? "Someone else paid (Don't log)" : ''}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="log">I paid this (Log as Transaction)</SelectItem>
                  <SelectItem value="ignore">Someone else paid (Don't log)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {payData.method === 'log' && (
              <div className="grid gap-4 p-3 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg border border-indigo-100 dark:border-indigo-800">
                <div className="grid gap-2">
                  <Label className="text-indigo-900 dark:text-indigo-300">Select Account</Label>
                  <Select value={payData.accountId} onValueChange={(val) => setPayData({...payData, accountId: val})}>
                    <SelectTrigger className="bg-white dark:bg-slate-900">
                      <SelectValue placeholder="Choose account to deduct from...">
                        {payData.accountId && accounts?.find(a => a.id === payData.accountId)
                          ? `${accounts.find(a => a.id === payData.accountId).name} ($${accounts.find(a => a.id === payData.accountId).currentBalance})`
                          : null}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {accounts?.map(acc => (
                        <SelectItem key={acc.id} value={acc.id}>{acc.name} (${acc.currentBalance})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label className="text-indigo-900 dark:text-indigo-300">Category</Label>
                  <Select value={payData.categoryId} onValueChange={(val) => setPayData({...payData, categoryId: val})}>
                    <SelectTrigger className="bg-white dark:bg-slate-900">
                      <SelectValue placeholder="Select a category">
                        {payData.categoryId && categories?.find(c => c.id === payData.categoryId)
                          ? categories.find(c => c.id === payData.categoryId).name
                          : null}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {categories?.filter(c => c.type === 'expense').map(cat => (
                        <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
            
            {payData.method === 'ignore' && (
              <div className="p-3 bg-slate-50 dark:bg-slate-900 text-sm text-slate-500 dark:text-slate-400 rounded-lg flex space-x-2">
                <Info size={16} className="shrink-0 mt-0.5 text-blue-500" />
                <p>This will clear the reminder for this cycle, but no money will be deducted from your accounts.</p>
              </div>
            )}
          </div>
          
          <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsPayOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isPaying}>
                {isPaying && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Confirm Payment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
