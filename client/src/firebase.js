import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, setPersistence, browserLocalPersistence } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBTvkMN8T1s4I2YxJoq7vnsTM1y-JqUPjA",
  authDomain: "suman-attendance-22.firebaseapp.com",
  projectId: "suman-attendance-22",
  storageBucket: "suman-attendance-22.firebasestorage.app",
  messagingSenderId: "370243676862",
  appId: "1:370243676862:web:d303f8543f004d1d5bccef",
  measurementId: "G-RX46EWBDCF"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.error("Failed to set auth persistence:", err);
});

export default app;
