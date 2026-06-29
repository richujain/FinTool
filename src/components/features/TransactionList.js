import React from 'react';
import { useFinance } from '../../context/FinanceContext';
import { useAuth } from '../../context/AuthContext';
import { deleteTransaction } from '../../lib/db';
import { Trash2, Edit2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '../../context/ToastContext';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetClose } from '../ui/sheet';
import { ExternalLink, Calendar, CreditCard, Tag, Link } from 'lucide-react';
import TransactionFlyout from './TransactionFlyout';
import { ConfirmModal } from '../ui/confirm-modal';

export default function TransactionList({ transactionsOverride }) {
  const { transactions: contextTransactions, categories, accounts, loading } = useFinance();
  const { isReadOnly } = useAuth();
  const { addToast } = useToast();
  const transactions = transactionsOverride || contextTransactions;
  const [selectedTx, setSelectedTx] = React.useState(null);
  const [editingTx, setEditingTx] = React.useState(null);
  const [txToDelete, setTxToDelete] = React.useState(null);
  const [isDeleting, setIsDeleting] = React.useState(false);

  if (loading) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-bold mb-6 text-slate-900 dark:text-white">Recent Transactions</h2>
        <ul className="space-y-3">
          {[1, 2, 3].map((i) => (
            <li key={i} className="flex items-center justify-between p-5 bg-white/60 dark:bg-slate-900/60 backdrop-blur-md rounded-2xl shadow-sm border border-slate-200/50 dark:border-slate-800/50 animate-pulse">
              <div className="flex items-center space-x-4 w-full">
                <div className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-800"></div>
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/3"></div>
                  <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/4"></div>
                </div>
              </div>
              <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-16"></div>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground bg-white/40 dark:bg-slate-900/40 backdrop-blur-md rounded-2xl border border-slate-200/50 dark:border-slate-800/50 border-dashed">
        <div className="w-16 h-16 mb-4 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500">
          <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>
        </div>
        <p className="mb-1 text-lg font-medium text-slate-900 dark:text-slate-200">No transactions yet</p>
        <p className="text-sm">Click the Add button above to get started.</p>
      </div>
    );
  }

  // Sort by newest first
  const sortedTransactions = [...transactions]
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const handleDelete = async (tx) => {
    setIsDeleting(true);
    try {
      await deleteTransaction(tx.id, tx);
      addToast({ message: 'Transaction deleted successfully.', duration: 3000 });
      setTxToDelete(null);
    } catch (e) {
      console.error("Failed to delete transaction", e);
      addToast({ message: 'Failed to delete transaction.', duration: 4000 });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold mb-6 text-slate-900 dark:text-white">Recent Transactions</h2>
      <ul className="space-y-3">
        <AnimatePresence>
          {sortedTransactions.map((tx) => {
            const category = categories.find((c) => c.id === tx.categoryId);
            const isExpense = tx.type === 'expense';

            const IconComponent = category?.icon ? require('lucide-react')[category.icon] : require('lucide-react').Box;

            return (
              <motion.li
                key={tx.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                onClick={() => setSelectedTx(tx)}
                className="flex items-center justify-between p-5 bg-white/60 dark:bg-slate-900/60 backdrop-blur-md rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 border border-slate-200/50 dark:border-slate-800/50 cursor-pointer"
              >
                <div className="flex items-center space-x-4">
                  <div 
                    className="w-12 h-12 rounded-full flex items-center justify-center text-xl shadow-sm text-white"
                    style={{ backgroundColor: category?.color || '#cbd5e1' }}
                  >
                    {IconComponent && <IconComponent size={24} />}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{tx.description}</p>
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                      {category?.name || 'Uncategorized'} • {(() => {
                        const d = new Date(tx.date);
                        return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
                      })()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <p className={`font-semibold ${isExpense ? 'text-red-500 dark:text-red-400' : 'text-green-500 dark:text-green-400'}`}>
                    {isExpense ? '-' : '+'}${tx.amount.toFixed(2)}
                  </p>
                  <div className="flex items-center">
                    {!isReadOnly && (
                      <>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingTx(tx);
                          }}
                          className="text-muted-foreground hover:text-indigo-500 transition-colors p-2 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/50"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setTxToDelete(tx);
                          }}
                          className="text-muted-foreground hover:text-red-500 transition-colors p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/50"
                        >
                          <Trash2 size={18} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>

      <Sheet open={!!selectedTx} onOpenChange={(open) => !open && setSelectedTx(null)}>
        <SheetContent>
          <SheetClose onOpenChange={() => setSelectedTx(null)} />
          <SheetHeader>
            <SheetTitle>Transaction Details</SheetTitle>
            <SheetDescription>View complete information for this entry.</SheetDescription>
          </SheetHeader>
          
          {selectedTx && (
            <div className="mt-6 space-y-6 h-[calc(100vh-120px)] overflow-y-auto pr-2 pb-8">
              <div className="text-center p-6 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                <p className={`text-4xl font-bold ${selectedTx.type === 'expense' ? 'text-red-500' : 'text-green-500'}`}>
                  {selectedTx.type === 'expense' ? '-' : '+'}${selectedTx.amount.toFixed(2)}
                </p>
                <p className="text-slate-500 mt-2 font-medium">{selectedTx.description || 'No description'}</p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center space-x-3 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                  <div className="p-2 bg-indigo-50 dark:bg-indigo-900/30 rounded-lg text-indigo-500">
                    <Tag size={20} />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Category</p>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {categories.find(c => c.id === selectedTx.categoryId)?.name || 'Unknown'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                  <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg text-blue-500">
                    <CreditCard size={20} />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Account</p>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {accounts.find(a => a.id === selectedTx.accountId)?.name || 'Unknown'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                  <div className="p-2 bg-teal-50 dark:bg-teal-900/30 rounded-lg text-teal-500">
                    <Calendar size={20} />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Date</p>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {(() => {
                        const d = new Date(selectedTx.date);
                        return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
                      })()}
                    </p>
                  </div>
                </div>

                {selectedTx.receiptUrl && (
                  <div className="flex items-center space-x-3 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                    <div className="p-2 bg-purple-50 dark:bg-purple-900/30 rounded-lg text-purple-500">
                      <Link size={20} />
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="text-sm text-slate-500">Document URL</p>
                      <a 
                        href={selectedTx.receiptUrl} 
                        target="_blank" 
                        rel="noreferrer"
                        className="font-medium text-indigo-500 hover:text-indigo-600 truncate flex items-center mt-0.5"
                      >
                        <span className="truncate max-w-[200px] inline-block">{selectedTx.receiptUrl}</span>
                        <ExternalLink size={14} className="ml-1 flex-shrink-0" />
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Edit Transaction Flyout */}
      <TransactionFlyout 
        initialTx={editingTx} 
        open={!!editingTx} 
        onOpenChange={(open) => !open && setEditingTx(null)} 
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={!!txToDelete}
        onClose={() => setTxToDelete(null)}
        onConfirm={() => {
          if (txToDelete) handleDelete(txToDelete);
        }}
        title="Delete Transaction"
        message="Are you sure you want to permanently delete this transaction? This action cannot be undone."
        confirmText="Delete"
        isDestructive={true}
        isLoading={isDeleting}
      />
    </div>
  );
}
