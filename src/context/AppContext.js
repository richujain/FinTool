import React, { createContext, useContext, useState, useEffect } from 'react';
import { STORAGE_KEYS, loadData, saveData } from '../utils/storage';
import { DEFAULT_CATEGORIES } from '../constants/categories';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [transactions, setTransactions] = useState(() => 
    loadData(STORAGE_KEYS.TRANSACTIONS, [])
  );
  
  const [categories, setCategories] = useState(() => 
    loadData(STORAGE_KEYS.CATEGORIES, DEFAULT_CATEGORIES)
  );

  useEffect(() => {
    saveData(STORAGE_KEYS.TRANSACTIONS, transactions);
  }, [transactions]);

  useEffect(() => {
    saveData(STORAGE_KEYS.CATEGORIES, categories);
  }, [categories]);

  const addTransaction = (transaction) => {
    setTransactions(prev => [transaction, ...prev]);
  };

  const deleteTransaction = (id) => {
    setTransactions(prev => prev.filter(t => t.id !== id));
  };

  return (
    <AppContext.Provider value={{
      transactions,
      categories,
      addTransaction,
      deleteTransaction
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
