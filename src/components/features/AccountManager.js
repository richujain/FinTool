import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { useAuth } from '../../context/AuthContext';
import { addAccount, adjustAccountBalance, deleteAccount } from '../../lib/db';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetClose } from '../ui/sheet';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../ui/select';
import { Trash2, Plus, Edit2, Check, X, Wallet } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

export default function AccountManager() {
  const { accounts } = useFinance();
  const { currentUser: user } = useAuth();
  const { addToast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [pendingDeletes, setPendingDeletes] = useState(new Set());
  
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('checking');
  const [newBalance, setNewBalance] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Edit balance state
  const [editingId, setEditingId] = useState(null);
  const [editBalance, setEditBalance] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newName.trim() || !newBalance) return;
    
    setLoading(true);
    setError(null);
    try {
      await addAccount({
        uid: user.uid,
        name: newName.trim(),
        type: newType,
        currentBalance: Number(newBalance)
      });
      setNewName('');
      setNewBalance('');
      setIsOpen(false);
    } catch (err) {
      console.error("Failed to add account", err);
      setError("Failed to add account: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id) => {
    // Optimistic delete: hide immediately
    setPendingDeletes(prev => new Set(prev).add(id));
    
    // Start timeout for actual deletion
    const timer = setTimeout(async () => {
      try {
        await deleteAccount(id);
        setPendingDeletes(prev => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      } catch (e) {
        console.error("Failed to delete account", e);
        // If deletion fails, put it back
        setPendingDeletes(prev => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }
    }, 5000);

    addToast({
      message: 'Account deleted.',
      actionLabel: 'UNDO',
      duration: 5000,
      onAction: () => {
        clearTimeout(timer);
        setPendingDeletes(prev => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }
    });
  };

  const startEdit = (acc) => {
    setEditingId(acc.id);
    setEditBalance(acc.currentBalance.toString());
  };

  const saveEdit = async (acc) => {
    if (!editBalance || isNaN(Number(editBalance))) {
      setEditingId(null);
      return;
    }
    const newBal = Number(editBalance);
    if (newBal !== acc.currentBalance) {
      try {
        await adjustAccountBalance(acc.id, acc.currentBalance, newBal, user.uid);
      } catch (e) {
        console.error("Failed to adjust balance", e);
      }
    }
    setEditingId(null);
  };

  return (
    <>
      <Button variant="outline" onClick={() => setIsOpen(true)} className="flex items-center">
        <Wallet className="w-4 h-4 sm:hidden" />
        <span className="hidden sm:inline">Manage Accounts</span>
      </Button>
      
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent>
          <SheetClose onOpenChange={setIsOpen} />
          <SheetHeader>
            <SheetTitle>Accounts</SheetTitle>
            <SheetDescription>Manage your bank accounts and balances.</SheetDescription>
          </SheetHeader>
          
          <div className="mt-6 flex flex-col h-[calc(100vh-140px)]">
            <div className="flex-1 overflow-y-auto space-y-4 pr-2">
              {accounts.filter(acc => !pendingDeletes.has(acc.id)).map(acc => (
                <div key={acc.id} className="flex flex-col p-3 border rounded-xl border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{acc.name}</p>
                      <p className="text-xs text-slate-500 capitalize">{acc.type}</p>
                    </div>
                    <button 
                      onClick={() => handleDelete(acc.id)}
                      className="text-slate-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  
                  {editingId === acc.id ? (
                    <div className="flex items-center space-x-2">
                      <Input 
                        type="number" 
                        value={editBalance} 
                        onChange={e => setEditBalance(e.target.value)}
                        className="h-8"
                      />
                      <Button size="icon" variant="ghost" onClick={() => saveEdit(acc)} className="h-8 w-8 text-green-500">
                        <Check className="w-4 h-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => setEditingId(null)} className="h-8 w-8 text-red-500">
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-900 p-2 rounded-lg">
                      <span className="font-mono font-semibold">${acc.currentBalance.toFixed(2)}</span>
                      <button 
                        onClick={() => startEdit(acc)}
                        className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                        title="Adjust Balance"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
              {accounts.filter(acc => !pendingDeletes.has(acc.id)).length === 0 && (
                <div className="flex flex-col items-center justify-center py-10 mt-4 text-slate-500 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                  <div className="w-12 h-12 mb-3 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/></svg>
                  </div>
                  <p className="font-medium text-slate-700 dark:text-slate-300">No accounts found</p>
                  <p className="text-xs mt-1">Add one below.</p>
                </div>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800">
              <form onSubmit={handleAdd} className="space-y-4">
                {error && (
                  <div className="p-3 text-sm text-red-600 bg-red-50 dark:bg-red-500/10 dark:text-red-400 rounded-lg">
                    {error}
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="accName">Account Name</Label>
                  <Input 
                    id="accName" 
                    value={newName} 
                    onChange={e => setNewName(e.target.value)} 
                    placeholder="e.g. Chase Checking" 
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="accType">Type</Label>
                    <Select value={newType} onValueChange={setNewType}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type">
                          {newType ? newType.charAt(0).toUpperCase() + newType.slice(1) : null}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent position="top">
                        <SelectItem value="checking">Checking</SelectItem>
                        <SelectItem value="savings">Savings</SelectItem>
                        <SelectItem value="credit">Credit Card</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="accBalance">Starting Balance</Label>
                    <Input 
                      id="accBalance" 
                      type="number"
                      step="0.01"
                      value={newBalance} 
                      onChange={e => setNewBalance(e.target.value)} 
                      placeholder="0.00" 
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={loading || !newName.trim() || !newBalance}>
                  <Plus className="w-4 h-4 mr-2" /> Add Account
                </Button>
              </form>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
