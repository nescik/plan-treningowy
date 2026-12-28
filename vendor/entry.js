// Części Firebase używane przez apkę. Sposób budowania vendor/firebase.js opisuje README.
export { initializeApp } from 'firebase/app';
export { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, connectAuthEmulator, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, deleteUser, signOut, EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth';
export { getFirestore, connectFirestoreEmulator, doc, collection, getDoc, getDocs, setDoc, updateDoc, writeBatch } from 'firebase/firestore/lite';
