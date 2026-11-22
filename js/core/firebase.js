import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD1NnXiqy-z51c8XKIl_HVaWvl3e_faqnE",
  authDomain: "js2-final-project.firebaseapp.com",
  projectId: "js2-final-project",
  storageBucket: "js2-final-project.firebasestorage.app",
  messagingSenderId: "435321900966",
  appId: "1:435321900966:web:45ac369923f684d1194967"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Connect to emulators in development mode
if (import.meta.env.DEV) {
  connectAuthEmulator(auth, "http://localhost:9099");
  connectFirestoreEmulator(db, "localhost", 8080);
}

export { app, auth, db };
