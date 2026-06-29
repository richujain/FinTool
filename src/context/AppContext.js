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

  const [preferences, setPreferences] = useState(() => 
    loadData(STORAGE_KEYS.PREFERENCES, { currency: 'USD', legacyReminder: false })
  );

  useEffect(() => {
    saveData(STORAGE_KEYS.TRANSACTIONS, transactions);
  }, [transactions]);

  useEffect(() => {
    saveData(STORAGE_KEYS.CATEGORIES, categories);
  }, [categories]);

  useEffect(() => {
    saveData(STORAGE_KEYS.PREFERENCES, preferences);
  }, [preferences]);

  const addTransaction = (transaction) => {
    setTransactions(prev => [transaction, ...prev]);
  };

  const deleteTransaction = (id) => {
    setTransactions(prev => prev.filter(t => t.id !== id));
  };

  const updatePreference = (key, value) => {
    setPreferences(prev => ({ ...prev, [key]: value }));
  };

  return (
    <AppContext.Provider value={{
      transactions,
      categories,
      preferences,
      addTransaction,
      deleteTransaction,
      updatePreference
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
