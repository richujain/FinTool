import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { useAuth } from '../../context/AuthContext';
import { addTransaction, updateTransaction } from '../../lib/db';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetClose } from '../ui/sheet';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { Plus, Paperclip, Loader2, AlertTriangle } from 'lucide-react';
import { parseISO } from 'date-fns';

export default function TransactionFlyout({ initialTx = null, open = undefined, onOpenChange = undefined }) {
  const { categories, accounts, recurringBills } = useFinance();
  const { currentUser: user } = useAuth();
  const [localIsOpen, setLocalIsOpen] = useState(false);
  
  const isOpen = open !== undefined ? open : localIsOpen;
  const setIsOpen = onOpenChange !== undefined ? onOpenChange : setLocalIsOpen;
  const [isInitialized, setIsInitialized] = useState(false);
  
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('expense');
  const [categoryId, setCategoryId] = useState('');
  const [accountId, setAccountId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Duplicate Warning State
  const [isWarningOpen, setIsWarningOpen] = useState(false);
  const [pendingTxData, setPendingTxData] = useState(null);
  const [matchedBillName, setMatchedBillName] = useState('');

  // Auto-select defaults when opened or load initial data
  React.useEffect(() => {
    if (!isOpen) {
      setIsInitialized(false);
      return;
    }

    if (isOpen && !isInitialized) {
      if (initialTx) {
        setAmount(initialTx.amount.toString());
        setType(initialTx.type);
        setCategoryId(initialTx.categoryId);
        setAccountId(initialTx.accountId);
        setDate(initialTx.date);
        setDescription(initialTx.description || '');
        setReceiptUrl(initialTx.receiptUrl || '');
      } else {
        if (categories.length > 0 && !categoryId) {
          const expenseCat = categories.find(c => c.type === type);
          setCategoryId(expenseCat ? expenseCat.id : categories[0].id);
        }
        if (accounts.length > 0 && !accountId) {
          setAccountId(accounts[0].id);
        }
        // Reset fields when opening fresh
        setAmount('');
        setDescription('');
        setReceiptUrl('');
      }
      setIsInitialized(true);
    }
  }, [isOpen, initialTx, isInitialized, categories, accounts, type, categoryId, accountId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || !categoryId || !accountId || !date) return;
    
    // Duplicate Check Logic
    if (!initialTx && recurringBills && description.trim()) {
      const descLower = description.toLowerCase();
      const now = new Date(date);
      
      const duplicateBill = recurringBills.find(bill => {
        // Substring match
        if (descLower.includes(bill.name.toLowerCase())) {
          // Check if paid this cycle
          if (bill.lastPaidDate) {
            const lastPaid = parseISO(bill.lastPaidDate);
            if (bill.frequency === 'monthly' && lastPaid.getMonth() === now.getMonth() && lastPaid.getFullYear() === now.getFullYear()) {
              return true;
            }
            if (bill.frequency === 'annually' && lastPaid.getFullYear() === now.getFullYear()) {
              return true;
            }
          }
        }
        return false;
      });
      
      if (duplicateBill) {
        setMatchedBillName(duplicateBill.name);
        setPendingTxData({
          uid: user.uid,
          amount: Number(amount),
          type,
          categoryId,
          accountId,
          date,
          description: description.trim(),
          receiptUrl: receiptUrl.trim() || null
        });
        setIsWarningOpen(true);
        return; // Halt save
      }
    }
    
    await executeSave({
      uid: user.uid,
      amount: Number(amount),
      type,
      categoryId,
      accountId,
      date,
      description: description.trim(),
      receiptUrl: receiptUrl.trim() || null
    });
  };

  const executeSave = async (newTxData) => {
    setLoading(true);
    setError(null);
    try {
      // We now just use the text-based URL provided by the user
      const finalReceiptUrl = receiptUrl.trim() || null;

      const newTxData = {
        uid: user.uid,
        amount: Number(amount),
        type,
        categoryId,
        accountId,
        date,
        description: description.trim(),
        receiptUrl: finalReceiptUrl
      };

      if (initialTx) {
        await updateTransaction(initialTx.id, initialTx, newTxData);
      } else {
        await addTransaction(newTxData);
      }
      
      // Reset and close
      setAmount('');
      setDescription('');
      setReceiptUrl('');
      setIsOpen(false);
    } catch (err) {
      console.error("Failed to add transaction", err);
      setError("Failed to add transaction: " + err.message);
    } finally {
      setLoading(false);
      setIsWarningOpen(false);
    }
  };

  return (
    <>
      {open === undefined && (
        <Button onClick={() => setIsOpen(true)} className="flex items-center">
          <Plus className="w-4 h-4 sm:mr-2" /> 
          <span className="hidden sm:inline">New Transaction</span>
        </Button>
      )}
      
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent>
          <SheetClose onOpenChange={setIsOpen} />
          <SheetHeader>
            <SheetTitle>{initialTx ? 'Edit Transaction' : 'Add Transaction'}</SheetTitle>
            <SheetDescription>{initialTx ? 'Update transaction details.' : 'Log a new income or expense.'}</SheetDescription>
          </SheetHeader>
          
          <div className="mt-6 h-[calc(100vh-120px)] overflow-y-auto pr-2 pb-8">
            {accounts.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-center p-6 bg-slate-50 dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800">
                <p className="text-slate-500 mb-4">Please add a Bank or Wallet Account first using the 'Manage Accounts' button.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                
                {error && (
                  <div className="p-3 text-sm text-red-600 bg-red-50 dark:bg-red-500/10 dark:text-red-400 rounded-lg">
                    {error}
                  </div>
                )}

                {/* Type Selection */}
                <div className="flex p-1 bg-slate-100 dark:bg-slate-900 rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setType('expense');
                      const firstExpense = categories.find(c => c.type === 'expense');
                      setCategoryId(firstExpense ? firstExpense.id : '');
                    }}
                    className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${
                      type === 'expense' ? 'bg-white dark:bg-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-300'
                    }`}
                  >
                    Expense
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setType('income');
                      const firstIncome = categories.find(c => c.type === 'income');
                      setCategoryId(firstIncome ? firstIncome.id : '');
                    }}
                    className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${
                      type === 'income' ? 'bg-white dark:bg-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-300'
                    }`}
                  >
                    Income
                  </button>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="amount">Amount</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-500 font-medium">$</span>
                    <Input 
                      id="amount" 
                      type="number"
                      step="0.01"
                      required
                      value={amount} 
                      onChange={e => setAmount(e.target.value)} 
                      className="pl-8 text-lg font-medium"
                      placeholder="0.00" 
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="account">Account</Label>
                    <Select value={accountId} onValueChange={setAccountId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select account">
                          {accountId && accounts.find(a => a.id === accountId) 
                            ? `${accounts.find(a => a.id === accountId).name} ($${accounts.find(a => a.id === accountId).currentBalance})` 
                            : null}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {accounts.map(acc => (
                          <SelectItem key={acc.id} value={acc.id}>
                            {acc.name} (${acc.currentBalance})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="category">Category</Label>
                    <Select value={categoryId} onValueChange={setCategoryId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select category">
                          {categoryId && categories.find(c => c.id === categoryId) 
                            ? categories.find(c => c.id === categoryId).name 
                            : null}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {categories.filter(c => c.type === type).map(cat => (
                          <SelectItem key={cat.id} value={cat.id}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="date">Date</Label>
                  <Input 
                    id="date" 
                    type="date"
                    required
                    value={date} 
                    onChange={e => setDate(e.target.value)} 
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description (Optional)</Label>
                  <Input 
                    id="description" 
                    type="text"
                    value={description} 
                    onChange={e => setDescription(e.target.value)} 
                    placeholder="e.g. Target run" 
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="receipt">Receipt / Document URL (Optional)</Label>
                  <div className="flex items-center space-x-2">
                    <Input 
                      id="receipt" 
                      type="url"
                      value={receiptUrl} 
                      onChange={e => setReceiptUrl(e.target.value)} 
                      placeholder="https://drive.google.com/..." 
                    />
                    {receiptUrl && <Paperclip className="w-5 h-5 text-slate-500 flex-shrink-0" />}
                  </div>
                </div>

                <Button type="submit" className="w-full mt-4" disabled={loading || !amount || !accountId}>
                  {loading ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</>
                  ) : (
                    <>{initialTx ? 'Update Transaction' : 'Save Transaction'}</>
                  )}
                </Button>
              </form>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={isWarningOpen} onOpenChange={setIsWarningOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center text-amber-600 dark:text-amber-500">
              <AlertTriangle className="w-5 h-5 mr-2" />
              Potential Duplicate
            </DialogTitle>
            <DialogDescription>
              It looks like your recurring bill for <strong>'{matchedBillName}'</strong> was already marked as paid this cycle.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <p className="text-slate-700 dark:text-slate-300">Are you sure you want to log another transaction for this?</p>
          </div>
          <DialogFooter className="flex space-x-2 justify-end">
            <Button variant="outline" onClick={() => setIsWarningOpen(false)}>Cancel</Button>
            <Button onClick={() => executeSave(pendingTxData)}>Yes, Proceed</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
