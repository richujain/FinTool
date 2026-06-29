import React, { createContext, useContext, useState, useEffect } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from './AuthContext';
import { getUserPreferences, initializeDefaultsIfEmpty } from '../lib/db';
import { getBillingCycleRange } from '../lib/dateUtils';

const FinanceContext = createContext();

export function useFinance() {
  return useContext(FinanceContext);
}

export function FinanceProvider({ children }) {
  const { currentUser: user, activeUid } = useAuth();
  
  const [preferences, setPreferences] = useState(null);
  const [categories, setCategories] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [assets, setAssets] = useState([]);
  const [assetHistory, setAssetHistory] = useState([]);
  const [recurringBills, setRecurringBills] = useState([]);
  const [loading, setLoading] = useState(true);

  // Computed state for the current billing cycle
  const [cycleRange, setCycleRange] = useState(null);

  useEffect(() => {
    if (!user || !activeUid) {
      setPreferences(null);
      setCategories([]);
      setAccounts([]);
      setTransactions([]);
      setAssets([]);
      setAssetHistory([]);
      setCycleRange(null);
      setLoading(false);
      return;
    }

    let unsubCategories = () => {};
    let unsubAccounts = () => {};
    let unsubTransactions = () => {};
    let unsubAssets = () => {};
    let unsubAssetHistory = () => {};
    let unsubRecurringBills = () => {};

    const loadData = async () => {
      try {
        setLoading(true);

        // 1. Load preferences and initialize defaults
        const prefs = await getUserPreferences(activeUid);
        setPreferences(prefs);
        // Only initialize defaults for the actual logged-in user
        if (activeUid === user.uid) {
          await initializeDefaultsIfEmpty(user.uid);
        }

        // Set cycle range
        setCycleRange(getBillingCycleRange(prefs.billingCycleStartDay || 1));

        // 2. Setup Real-time Listeners
        
        // Categories
        const catQ = query(collection(db, 'categories'), where('uid', '==', activeUid));
        unsubCategories = onSnapshot(catQ, (snapshot) => {
          const catData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          
          // Deduplicate by name and type (mitigates React StrictMode double-initialization)
          const uniqueCats = [];
          const seenCats = new Set();
          for (const cat of catData) {
            const key = `${cat.name.toLowerCase().trim()}-${cat.type}`;
            if (!seenCats.has(key)) {
              seenCats.add(key);
              uniqueCats.push(cat);
            }
          }
          
          // Sort alphabetically
          uniqueCats.sort((a, b) => a.name.localeCompare(b.name));
          
          setCategories(uniqueCats);
        });

        // Accounts
        const accQ = query(collection(db, 'accounts'), where('uid', '==', activeUid));
        unsubAccounts = onSnapshot(accQ, (snapshot) => {
          const accData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setAccounts(accData);
        });

        // Transactions (we load all for now; later we can scope this by cycleRange if needed, but phase 2 calls for core CRUD)
        const txQ = query(collection(db, 'transactions'), where('uid', '==', activeUid));
        unsubTransactions = onSnapshot(txQ, (snapshot) => {
          const txData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          // Sort by date descending
          txData.sort((a, b) => new Date(b.date) - new Date(a.date));
          setTransactions(txData);
        });

        // Assets
        const astQ = query(collection(db, 'assets'), where('uid', '==', activeUid));
        unsubAssets = onSnapshot(astQ, (snapshot) => {
          const astData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setAssets(astData);
        });

        // Asset History
        const astHistQ = query(collection(db, 'asset_history'), where('uid', '==', activeUid));
        unsubAssetHistory = onSnapshot(astHistQ, (snapshot) => {
          const astHistData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          astHistData.sort((a, b) => {
            const dateDiff = new Date(a.date) - new Date(b.date);
            if (dateDiff !== 0) return dateDiff;
            // If dates are equal, sort by timestamp
            const timeA = a.timestamp ? (a.timestamp.toMillis ? a.timestamp.toMillis() : a.timestamp.seconds) : 0;
            const timeB = b.timestamp ? (b.timestamp.toMillis ? b.timestamp.toMillis() : b.timestamp.seconds) : 0;
            return timeA - timeB;
          });
          setAssetHistory(astHistData);
        });

        // Recurring Bills
        const billsQ = query(collection(db, 'recurring_bills'), where('uid', '==', activeUid));
        unsubRecurringBills = onSnapshot(billsQ, (snapshot) => {
          const billsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setRecurringBills(billsData);
        });

      } catch (error) {
        console.error("Error loading finance data:", error);
      } finally {
        setLoading(false);
      }
    };

    loadData();

    return () => {
      unsubCategories();
      unsubAccounts();
      unsubTransactions();
      unsubAssets();
      unsubAssetHistory();
      unsubRecurringBills();
    };
  }, [user, activeUid]);

  const value = {
    preferences,
    categories,
    accounts,
    transactions,
    assets,
    assetHistory,
    recurringBills,
    cycleRange,
    loading
  };

  return (
    <FinanceContext.Provider value={value}>
      {children}
    </FinanceContext.Provider>
  );
}
