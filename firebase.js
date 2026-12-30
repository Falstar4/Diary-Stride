// Menggunakan Firebase JS SDK versi CDN ES Module agar berjalan di browser tanpa bundler
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// Konfigurasi Firebase untuk proyek Diary Stride
const firebaseConfig = {
  apiKey: "AIzaSyB9j11Cdu7y-HSF-2rzzOoIpoUM9ghcU94",
  authDomain: "fajlis-proyek.firebaseapp.com",
  projectId: "fajlis-proyek",
  storageBucket: "fajlis-proyek.firebasestorage.app",
  messagingSenderId: "861644429188",
  appId: "1:861644429188:web:48689a3262f2c5b5306fd1",
  measurementId: "G-YJG5EPP07F"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager()
  })
});

setPersistence(auth, browserLocalPersistence).catch(() => {});
