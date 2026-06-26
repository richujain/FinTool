import { db, storage } from './firebase';
import { 
  collection, doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc, 
  query, where, getDocs, runTransaction, serverTimestamp 
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

// ----------------------
// User Preferences
// ----------------------

export async function getUserPreferences(uid) {
  const docRef = doc(db, 'users', uid);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return docSnap.data();
  }
  // If not exists, create with defaults
  const defaults = { billingCycleStartDay: 1, uid };
  await setDoc(docRef, defaults);
  return defaults;
}

export async function updateUserPreferences(uid, data) {
  const docRef = doc(db, 'users', uid);
  await updateDoc(docRef, data);
}

// ----------------------
// Initialization (Defaults)
// ----------------------

export async function initializeDefaultsIfEmpty(uid) {
  const categoriesRef = collection(db, 'categories');
  const q = query(categoriesRef, where('uid', '==', uid));
  const snapshot = await getDocs(q);

  if (snapshot.empty) {
    const defaultCategories = [
      { name: 'Salary', type: 'income', color: '#10b981', icon: 'Briefcase', uid },
      { name: 'Food', type: 'expense', color: '#f59e0b', icon: 'Utensils', uid },
      { name: 'Rent', type: 'expense', color: '#3b82f6', icon: 'Home', uid },
      { name: 'Utilities', type: 'expense', color: '#8b5cf6', icon: 'Zap', uid },
      { name: 'Transport', type: 'expense', color: '#ef4444', icon: 'Car', uid },
    ];
    
    // Create defaults sequentially to avoid rate limits on new accounts
    for (const cat of defaultCategories) {
      await addDoc(categoriesRef, cat);
    }
  }
}

// ----------------------
// Categories
// ----------------------

export async function addCategory(data) {
  const docRef = await addDoc(collection(db, 'categories'), data);
  return docRef.id;
}

export async function updateCategory(id, data) {
  await updateDoc(doc(db, 'categories', id), data);
}

export async function deleteCategory(id) {
  await deleteDoc(doc(db, 'categories', id));
}

// ----------------------
// Accounts
// ----------------------

export async function addAccount(data) {
  // data should include uid, name, type, currentBalance
  const docRef = await addDoc(collection(db, 'accounts'), data);
  return docRef.id;
}

export async function updateAccount(id, data) {
  await updateDoc(doc(db, 'accounts', id), data);
}

export async function deleteAccount(id) {
  await deleteDoc(doc(db, 'accounts', id));
}

/**
 * Manually update an account balance.
 * This automatically creates a "Balance Adjustment" transaction for the difference.
 */
export async function adjustAccountBalance(accountId, oldBalance, newBalance, uid) {
  if (oldBalance === newBalance) return;
  
  const difference = newBalance - oldBalance;
  const isIncome = difference > 0;

  // Use a Firestore transaction to ensure atomic updates
  await runTransaction(db, async (transaction) => {
    const accountRef = doc(db, 'accounts', accountId);
    
    // Update the account balance
    transaction.update(accountRef, { currentBalance: newBalance });

    // Create the adjustment transaction
    const newTxRef = doc(collection(db, 'transactions'));
    transaction.set(newTxRef, {
      uid,
      accountId,
      amount: Math.abs(difference),
      type: isIncome ? 'income' : 'expense',
      categoryId: 'adjustment', // Using a hardcoded ID for system adjustments
      description: 'Manual Balance Adjustment',
      date: new Date().toISOString(),
      timestamp: serverTimestamp()
    });
  });
}

// ----------------------
// Transactions
// ----------------------

export async function addTransaction(data) {
  // data includes uid, accountId, amount, type, etc.
  await runTransaction(db, async (transaction) => {
    // 1. Get the account
    const accountRef = doc(db, 'accounts', data.accountId);
    const accountDoc = await transaction.get(accountRef);
    if (!accountDoc.exists()) {
      throw new Error("Account does not exist!");
    }
    const currentBalance = accountDoc.data().currentBalance || 0;

    // 2. Calculate new balance
    // Expense reduces balance, Income increases balance
    const amount = Number(data.amount);
    const newBalance = data.type === 'expense' 
      ? currentBalance - amount 
      : currentBalance + amount;

    // 3. Update account
    transaction.update(accountRef, { currentBalance: newBalance });

    // 4. Add transaction
    const txRef = doc(collection(db, 'transactions'));
    transaction.set(txRef, {
      ...data,
      timestamp: serverTimestamp()
    });
  });
}

export async function deleteTransaction(txId, txData) {
  await runTransaction(db, async (transaction) => {
    const accountRef = doc(db, 'accounts', txData.accountId);
    const accountDoc = await transaction.get(accountRef);
    if (accountDoc.exists()) {
      const currentBalance = accountDoc.data().currentBalance || 0;
      const amount = Number(txData.amount);
      
      // Reverse the transaction's effect on the balance
      const newBalance = txData.type === 'expense'
        ? currentBalance + amount
        : currentBalance - amount;
        
      transaction.update(accountRef, { currentBalance: newBalance });
    }

    const txRef = doc(db, 'transactions', txId);
    transaction.delete(txRef);
  });
}

export async function updateTransaction(txId, oldTxData, newTxData) {
  await runTransaction(db, async (transaction) => {
    const oldAccountRef = doc(db, 'accounts', oldTxData.accountId);
    const newAccountRef = doc(db, 'accounts', newTxData.accountId);
    const txRef = doc(db, 'transactions', txId);

    // Read both accounts (or just one if they are the same)
    let oldAccountDoc, newAccountDoc;
    if (oldTxData.accountId === newTxData.accountId) {
      oldAccountDoc = await transaction.get(oldAccountRef);
      newAccountDoc = oldAccountDoc;
    } else {
      oldAccountDoc = await transaction.get(oldAccountRef);
      newAccountDoc = await transaction.get(newAccountRef);
    }

    // Revert old & apply new
    if (oldTxData.accountId === newTxData.accountId) {
      if (oldAccountDoc.exists()) {
        let balance = oldAccountDoc.data().currentBalance || 0;
        balance = oldTxData.type === 'expense' ? balance + Number(oldTxData.amount) : balance - Number(oldTxData.amount);
        balance = newTxData.type === 'expense' ? balance - Number(newTxData.amount) : balance + Number(newTxData.amount);
        transaction.update(oldAccountRef, { currentBalance: balance });
      }
    } else {
      if (oldAccountDoc.exists()) {
        let balance = oldAccountDoc.data().currentBalance || 0;
        balance = oldTxData.type === 'expense' ? balance + Number(oldTxData.amount) : balance - Number(oldTxData.amount);
        transaction.update(oldAccountRef, { currentBalance: balance });
      }
      if (newAccountDoc.exists()) {
        let balance = newAccountDoc.data().currentBalance || 0;
        balance = newTxData.type === 'expense' ? balance - Number(newTxData.amount) : balance + Number(newTxData.amount);
        transaction.update(newAccountRef, { currentBalance: balance });
      }
    }

    // Update transaction doc
    transaction.update(txRef, {
      ...newTxData,
      updatedAt: serverTimestamp()
    });
  });
}

// ----------------------
// Storage (Receipts)
// ----------------------

export async function uploadReceipt(uid, file) {
  if (!file) return null;
  const fileName = `${Date.now()}_${file.name}`;
  const fileRef = ref(storage, `receipts/${uid}/${fileName}`);
  
  await uploadBytes(fileRef, file);
  const downloadUrl = await getDownloadURL(fileRef);
  
  return downloadUrl;
}

// ----------------------
// Assets (Portfolio)
// ----------------------

export async function addAsset(data) {
  // data includes: uid, name, ticker, category (e.g. 'Stocks'), currentValue, status ('active' | 'closed')
  const docRef = await addDoc(collection(db, 'assets'), {
    ...data,
    status: data.status || 'active',
    createdAt: serverTimestamp()
  });
  return docRef.id;
}

export async function updateAsset(id, data) {
  await updateDoc(doc(db, 'assets', id), {
    ...data,
    updatedAt: serverTimestamp()
  });
}

export async function deleteAsset(id) {
  await deleteDoc(doc(db, 'assets', id));
}

export async function markAssetClosed(id) {
  await updateDoc(doc(db, 'assets', id), {
    status: 'closed',
    closedAt: serverTimestamp()
  });
}

// ----------------------
// Asset Price History
// ----------------------

export async function addAssetPriceHistory(assetId, value, date, uid) {
  const historyRef = doc(collection(db, 'asset_history'));
  await setDoc(historyRef, {
    assetId,
    uid,
    value: Number(value),
    date, // YYYY-MM-DD string
    timestamp: serverTimestamp()
  });
  return historyRef.id;
}

export async function updateAssetHistory(id, data) {
  await updateDoc(doc(db, 'asset_history', id), data);
}

// ----------------------
// Recurring Bills
// ----------------------

export async function addRecurringBill(data) {
  const docRef = await addDoc(collection(db, 'recurring_bills'), {
    ...data,
    createdAt: serverTimestamp()
  });
  return docRef.id;
}

export async function updateRecurringBill(id, data) {
  await updateDoc(doc(db, 'recurring_bills', id), {
    ...data,
    updatedAt: serverTimestamp()
  });
}

export async function deleteRecurringBill(id) {
  await deleteDoc(doc(db, 'recurring_bills', id));
}

export async function addBillPayment(billId, uid, amount, date) {
  // Log the payment in history
  const historyRef = doc(collection(db, 'bill_payments'));
  await setDoc(historyRef, {
    billId,
    uid,
    amount: Number(amount),
    date,
    timestamp: serverTimestamp()
  });
  
  // Update the bill's lastPaidDate
  await updateRecurringBill(billId, {
    lastPaidDate: new Date(date).toISOString() // Or serverTimestamp depending on if it's backdated
  });
  
  return historyRef.id;
}
