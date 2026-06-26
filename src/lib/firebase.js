import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// TODO: Replace the following with your app's Firebase project configuration
const firebaseConfig = {
  apiKey: "AIzaSyCWVjAcx3c1br63ljNA37lcW113C8SnccU",
  authDomain: "personal-finance-tool-3f441.firebaseapp.com",
  projectId: "personal-finance-tool-3f441",
  storageBucket: "personal-finance-tool-3f441.firebasestorage.app",
  messagingSenderId: "14325436689",
  appId: "1:14325436689:web:48f6612717747da6eb7cb0",
  measurementId: "G-MQKMRN94ZE"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export instances
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
