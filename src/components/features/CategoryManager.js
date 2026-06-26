import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { useAuth } from '../../context/AuthContext';
import { addCategory, deleteCategory } from '../../lib/db';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetClose } from '../ui/sheet';
import { Trash2, Plus, Tags } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

export default function CategoryManager() {
  const { categories } = useFinance();
  const { currentUser: user } = useAuth();
  const { addToast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [pendingDeletes, setPendingDeletes] = useState(new Set());
  
  const [newCatName, setNewCatName] = useState('');
  const [newCatType, setNewCatType] = useState('expense');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    
    setLoading(true);
    setError(null);
    try {
      await addCategory({
        uid: user.uid,
        name: newCatName.trim(),
        type: newCatType,
        color: newCatType === 'expense' ? '#ef4444' : '#10b981',
        icon: 'Tag'
      });
      setNewCatName('');
      setIsOpen(false);
    } catch (err) {
      console.error("Failed to add category", err);
      setError("Failed to add category: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id) => {
    // Optimistic delete
    setPendingDeletes(prev => new Set(prev).add(id));
    
    const timer = setTimeout(async () => {
      try {
        await deleteCategory(id);
        setPendingDeletes(prev => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      } catch (e) {
        console.error("Failed to delete category", e);
        // Rollback on failure
        setPendingDeletes(prev => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }
    }, 5000);

    addToast({
      message: 'Category deleted.',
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

  return (
    <>
      <Button variant="outline" onClick={() => setIsOpen(true)} className="flex items-center">
        <Tags className="w-4 h-4 sm:hidden" />
        <span className="hidden sm:inline">Manage Categories</span>
      </Button>
      
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent>
          <SheetClose onOpenChange={setIsOpen} />
          <SheetHeader>
            <SheetTitle>Categories</SheetTitle>
            <SheetDescription>Manage your income and expense categories.</SheetDescription>
          </SheetHeader>
          
          <div className="mt-6 flex flex-col h-[calc(100vh-140px)]">
            <div className="flex-1 overflow-y-auto space-y-4 pr-2">
              {categories.filter(cat => !pendingDeletes.has(cat.id)).map(cat => (
                <div key={cat.id} className="flex items-center justify-between p-3 border rounded-xl border-slate-200 dark:border-slate-800">
                  <div className="flex items-center space-x-3">
                    <div 
                      className="w-4 h-4 rounded-full" 
                      style={{ backgroundColor: cat.color }} 
                    />
                    <div>
                      <p className="font-medium">{cat.name}</p>
                      <p className="text-xs text-slate-500 capitalize">{cat.type}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => handleDelete(cat.id)}
                    className="text-slate-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {categories.filter(cat => !pendingDeletes.has(cat.id)).length === 0 && (
                <div className="flex flex-col items-center justify-center py-10 mt-4 text-slate-500 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                  <div className="w-12 h-12 mb-3 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/></svg>
                  </div>
                  <p className="font-medium text-slate-700 dark:text-slate-300">No categories found</p>
                  <p className="text-xs mt-1">Create one below.</p>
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
                  <Label htmlFor="catName">New Category</Label>
                  <Input 
                    id="catName" 
                    value={newCatName} 
                    onChange={e => setNewCatName(e.target.value)} 
                    placeholder="e.g. Groceries" 
                  />
                </div>
                <div className="flex space-x-4">
                  <label className="flex items-center space-x-2 text-sm">
                    <input 
                      type="radio" 
                      name="type" 
                      value="expense" 
                      checked={newCatType === 'expense'} 
                      onChange={() => setNewCatType('expense')} 
                    />
                    <span>Expense</span>
                  </label>
                  <label className="flex items-center space-x-2 text-sm">
                    <input 
                      type="radio" 
                      name="type" 
                      value="income" 
                      checked={newCatType === 'income'} 
                      onChange={() => setNewCatType('income')} 
                    />
                    <span>Income</span>
                  </label>
                </div>
                <Button type="submit" className="w-full" disabled={loading || !newCatName.trim()}>
                  <Plus className="w-4 h-4 mr-2" /> Add Category
                </Button>
              </form>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
