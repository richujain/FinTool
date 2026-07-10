import React, { createContext, useContext, useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from './AuthContext';
import { DEFAULT_PERMISSIONS } from '../lib/permissions';

const VaultContext = createContext();

export function useVault() {
  return useContext(VaultContext);
}

export function VaultProvider({ children }) {
  const { currentUser: user, activeUid } = useAuth();
  
  const [policies, setPolicies] = useState([]);
  const [legacyNotes, setLegacyNotes] = useState([]);
  const [familyMembers, setFamilyMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !activeUid) {
      setPolicies([]);
      setLegacyNotes([]);
      setFamilyMembers([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const policiesQ = query(collection(db, 'policies'), where('uid', '==', activeUid));
    const unsubPolicies = onSnapshot(policiesQ, (snapshot) => {
      const polData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPolicies(polData);
    });

    const notesQ = query(collection(db, 'legacyNotes'), where('uid', '==', activeUid));
    const unsubNotes = onSnapshot(notesQ, (snapshot) => {
      const notesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setLegacyNotes(notesData);
    });

    const connectionsQ = query(collection(db, 'connectionRequests'), where('ownerId', '==', user.uid));
    const unsubConnections = onSnapshot(connectionsQ, (snapshot) => {
      const connData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setFamilyMembers(connData);
      setLoading(false); 
    });

    return () => {
      unsubPolicies();
      unsubNotes();
      unsubConnections();
    };
  }, [user, activeUid]);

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

  // Family Access Actions
  const inviteDependent = async (email, permissions) => {
    const inviteId = `${user.uid}_${email}`;
    return await setDoc(doc(db, 'connectionRequests', inviteId), {
      ownerId: user.uid,
      ownerEmail: user.email,
      dependentEmail: email,
      status: 'pending',
      permissions: permissions || DEFAULT_PERMISSIONS,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  };

  const removeDependent = async (email) => {
    const inviteId = `${user.uid}_${email}`;
    return await deleteDoc(doc(db, 'connectionRequests', inviteId));
  };

  const updatePermissions = async (connectionId, permsPatch) => {
    const connRef = doc(db, 'connectionRequests', connectionId);
    return await updateDoc(connRef, {
      permissions: permsPatch,
      updatedAt: serverTimestamp()
    });
  };

  const value = {
    policies,
    legacyNotes,
    familyMembers,
    loading,
    addPolicy,
    updatePolicy,
    deletePolicy,
    addLegacyNote,
    updateLegacyNote,
    deleteLegacyNote,
    inviteDependent,
    removeDependent,
    updatePermissions,
  };

  return (
    <VaultContext.Provider value={value}>
      {children}
    </VaultContext.Provider>
  );
}
