// firebaseConfig.js
import { initializeApp } from "firebase/app";
import { ReCaptchaV3Provider, initializeAppCheck } from "firebase/app-check";
import { connectFirestoreEmulator, getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectStorageEmulator, getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// App Check: every request carries proof it comes from this site, so once
// it is enforced in the Firebase console a script cannot fill the forms or
// counters. Live site only, and only once a reCAPTCHA v3 key is set.
if (import.meta.env.PROD && import.meta.env.VITE_RECAPTCHA_SITE_KEY) {
  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(import.meta.env.VITE_RECAPTCHA_SITE_KEY),
    isTokenAutoRefreshEnabled: true,
  });
}
// Tadarus Anak keeps what it read on the phone (its surahs, progress), so it still opens on a
// weak or missing signal and a finished step is sent once back online (owner, 14 Dec 2026).
// The rest of the site reads live, as before.
const anakApp = typeof window !== "undefined" && window.location.pathname.startsWith("/anak");
let db;
try {
  db = anakApp ? initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }) : getFirestore(app);
} catch {
  db = getFirestore(app); // a browser with no IndexedDB (private mode): live only
}
const analytics = getAnalytics(app);
const auth = getAuth(app);
const storage = getStorage(app);

// `npm run dev -- --mode emulator` with VITE_USE_EMULATORS=true in
// .env.emulator.local talks to `firebase emulators:start` instead of the
// live project.
if (import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS === "true") {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8085);
  connectStorageEmulator(storage, "127.0.0.1", 9199);
}

export { app, db, analytics, auth, storage }; 
