import React from 'react';
import { useAppContext } from '../../context/AppContext';
import { Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function TransactionList() {
  const { transactions, categories, deleteTransaction } = useAppContext();

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <p className="mb-2">No transactions yet.</p>
        <p className="text-sm">Click the Add button to get started.</p>
      </div>
    );
  }

  // Sort by newest first
  const sortedTransactions = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold mb-4">Recent Transactions</h2>
      <ul className="space-y-3">
        <AnimatePresence>
          {sortedTransactions.map((tx) => {
            const category = categories.find((c) => c.id === tx.categoryId);
            const isExpense = category?.type === 'expense';

            const IconComponent = category?.icon ? require('lucide-react')[category.icon] : require('lucide-react').Box;

            return (
              <motion.li
                key={tx.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="flex items-center justify-between p-4 bg-card rounded-xl shadow-sm border border-border"
              >
                <div className="flex items-center space-x-4">
                  <div 
                    className="w-12 h-12 rounded-full flex items-center justify-center text-xl shadow-inner text-white"
                    style={{ backgroundColor: category?.color || '#cbd5e1' }}
                  >
                    {IconComponent && <IconComponent size={24} />}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{tx.description}</p>
                    <p className="text-sm text-muted-foreground">
                      {category?.name || 'Uncategorized'} • {new Date(tx.date).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <p className={`font-semibold ${isExpense ? 'text-red-500 dark:text-red-400' : 'text-green-500 dark:text-green-400'}`}>
                    {isExpense ? '-' : '+'}${tx.amount.toFixed(2)}
                  </p>
                  <button
                    onClick={() => deleteTransaction(tx.id)}
                    className="text-muted-foreground hover:text-red-500 transition-colors p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </div>
  );
}
