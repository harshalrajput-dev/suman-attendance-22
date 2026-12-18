import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profile, setProfile] = useState(null); // {uid,email,role,assignedClass,name}
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setLoading(true);
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setLoading(false);
        return;
      }
      try {
        const snap = await getDoc(doc(db, 'users', user.uid));
        if (!snap.exists()) {
          setProfile(null);
          setError('No role profile found for this account. Please contact the Principal/Admin to create your users/{uid} document.');
          await signOut(auth);
          setFirebaseUser(null);
        } else {
          setError('');
          const data = snap.data() || {};
          setProfile({
            uid: user.uid,
            email: user.email || data.email || '',
            role: data.role || '',
            assignedClass: data.assignedClass || null,
            name: data.name || '',
          });
        }
      } catch (e) {
        console.error(e);
        setProfile(null);
        setError(e.message || 'Failed to load user profile.');
        await signOut(auth);
        setFirebaseUser(null);
      } finally {
        setLoading(false);
      }
    });
    return () => unsub();
  }, []);

  const login = async (email, password) => {
    setError('');
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return cred.user;
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(null);
    setFirebaseUser(null);
    setError('');
  };

  const value = useMemo(() => ({ firebaseUser, profile, loading, error, setError, login, logout }), [firebaseUser, profile, loading, error]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
