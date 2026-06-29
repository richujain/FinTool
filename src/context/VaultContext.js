import React, { createContext, useContext, useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from './AuthContext';

const VaultContext = createContext();

export function useVault() {
  return useContext(VaultContext);
}

export function VaultProvider({ children }) {
  const { currentUser: user } = useAuth();
  
  const [policies, setPolicies] = useState([]);
  const [legacyNotes, setLegacyNotes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setPolicies([]);
      setLegacyNotes([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const policiesQ = query(collection(db, 'policies'), where('uid', '==', user.uid));
    const unsubPolicies = onSnapshot(policiesQ, (snapshot) => {
      const polData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPolicies(polData);
    });

    const notesQ = query(collection(db, 'legacyNotes'), where('uid', '==', user.uid));
    const unsubNotes = onSnapshot(notesQ, (snapshot) => {
      const notesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setLegacyNotes(notesData);
      setLoading(false); // Can be improved if we wait for both
    });

    return () => {
      unsubPolicies();
      unsubNotes();
    };
  }, [user]);

  // Policy Actions
  const addPolicy = async (policyData) => {
    return await addDoc(collection(db, 'policies'), {
      ...policyData,
      uid: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  };

  const updatePolicy = async (id, policyData) => {
    const policyRef = doc(db, 'policies', id);
    return await updateDoc(policyRef, {
      ...policyData,
      updatedAt: serverTimestamp()
    });
  };

  const deletePolicy = async (id) => {
    return await deleteDoc(doc(db, 'policies', id));
  };

  // Legacy Notes Actions
  const addLegacyNote = async (noteData) => {
    return await addDoc(collection(db, 'legacyNotes'), {
      ...noteData,
      uid: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  };

  const updateLegacyNote = async (id, noteData) => {
    const noteRef = doc(db, 'legacyNotes', id);
    return await updateDoc(noteRef, {
      ...noteData,
      updatedAt: serverTimestamp()
    });
  };

  const deleteLegacyNote = async (id) => {
    return await deleteDoc(doc(db, 'legacyNotes', id));
  };

  const value = {
    policies,
    legacyNotes,
    loading,
    addPolicy,
    updatePolicy,
    deletePolicy,
    addLegacyNote,
    updateLegacyNote,
    deleteLegacyNote
  };

  return (
    <VaultContext.Provider value={value}>
      {children}
    </VaultContext.Provider>
  );
}
