import React, { createContext, useContext, useEffect, useState } from "react";
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile,
  updatePassword,
  deleteUser
} from "firebase/auth";
import { auth, db } from "../lib/firebase";
import { doc, setDoc, getDoc, collection, query, where, onSnapshot, addDoc, serverTimestamp } from "firebase/firestore";
import { derivePermissions } from "../lib/permissions";

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Impersonation state
  const [activeUid, setActiveUid] = useState(null);
  const [availableProfiles, setAvailableProfiles] = useState([]);

  // Initialize user settings in Firestore
  const initializeUserDoc = async (user) => {
    const userRef = doc(db, "users", user.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      await setDoc(userRef, {
        email: user.email,
        displayName: user.displayName || "",
        createdAt: new Date(),
        settings: {
          billingCycleStartDay: 1,
          theme: "system"
        }
      });
    }
  };

  async function register(email, password, displayName) {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    // Update profile theoretically could go here, but for now just pass to doc init
    if (displayName) {
      userCredential.user.displayName = displayName;
    }
    await initializeUserDoc(userCredential.user);
    return userCredential;
  }

  async function login(email, password) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  async function googleSignIn() {
    const provider = new GoogleAuthProvider();
    const userCredential = await signInWithPopup(auth, provider);
    await initializeUserDoc(userCredential.user);
    return userCredential;
  }

  function logout() {
    return signOut(auth);
  }

  function updateUserProfile(displayName) {
    return updateProfile(currentUser, { displayName });
  }

  function updateUserPassword(newPassword) {
    return updatePassword(currentUser, newPassword);
  }

  function deleteUserAccount() {
    return deleteUser(currentUser);
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (!user) {
        setActiveUid(null);
        setAvailableProfiles([]);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  // Fetch available profiles (accepted connection requests)
  useEffect(() => {
    if (!currentUser?.email) return;
    const q = query(
      collection(db, 'connectionRequests'),
      where('dependentEmail', '==', currentUser.email),
      where('status', '==', 'accepted')
    );
    const unsub = onSnapshot(q, (snapshot) => {
      setAvailableProfiles(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsub();
  }, [currentUser]);

  const switchProfile = async (uid) => {
    if (uid === currentUser?.uid) {
      setActiveUid(null);
      return;
    }
    setActiveUid(uid);
    // Log access
    try {
      await addDoc(collection(db, 'accessLogs'), {
        ownerUid: uid,
        dependentEmail: currentUser.email,
        timestamp: serverTimestamp()
      });
    } catch (error) {
      console.error("Failed to log access", error);
    }
  };

  const currentActiveUid = activeUid || currentUser?.uid;
  const isReadOnly = !!activeUid && activeUid !== currentUser?.uid;
  const activeConnection = isReadOnly ? availableProfiles.find(p => p.ownerId === activeUid) : null;
  const permissions = derivePermissions(activeConnection, isReadOnly);

  const value = {
    currentUser,
    login,
    register,
    googleSignIn,
    logout,
    updateUserProfile,
    updateUserPassword,
    deleteUserAccount,
    activeUid: currentActiveUid,
    isReadOnly,
    permissions,
    availableProfiles,
    switchProfile
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
