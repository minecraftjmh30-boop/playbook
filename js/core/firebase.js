/**
 * Initialize the shared Firebase clients used by the application.
 * Auth and Firestore connect to local emulators only in development mode.
 */

import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';

/** Firebase web app configuration for the Playbook project. */
const firebaseConfig = {
    apiKey: 'AIzaSyD1NnXiqy-z51c8XKIl_HVaWvl3e_faqnE',
    authDomain: 'js2-final-project.firebaseapp.com',
    projectId: 'js2-final-project',
    storageBucket: 'js2-final-project.firebasestorage.app',
    messagingSenderId: '435321900966',
    appId: '1:435321900966:web:45ac369923f684d1194967'
};

// Initialize Firebase
/** @type {import('firebase/app').FirebaseApp} */
const app = initializeApp(firebaseConfig);
/** @type {import('firebase/auth').Auth} */
const auth = getAuth(app);
/** @type {import('firebase/firestore').Firestore} */
const db = getFirestore(app);

// Connect to emulators in development mode
if (import.meta.env.DEV) {
    connectAuthEmulator(auth, 'http://localhost:9099');
    connectFirestoreEmulator(db, 'localhost', 8080);
}

export { app, auth, db };
