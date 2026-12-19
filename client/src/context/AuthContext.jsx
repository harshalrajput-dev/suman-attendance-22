import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase.js';

const AuthContext = createContext(null);
const ALLOWED_ROLES = new Set(['principal', 'operator', 'teacher']);

async function fetchUserProfile(user) {
  const snap = await getDoc(doc(db, 'users', user.uid));
  if (!snap.exists()) return null;
  const data = snap.data() || {};
  const role = data.role || '';
  if (!ALLOWED_ROLES.has(role)) return null;
  return {
    uid: user.uid,
    email: user.email || data.email || '',
    role,
    assignedClass: data.assignedClass || null,
    name: data.name || '',
  };
}

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profile, setProfile] = useState(null); // {uid,email,role,assignedClass,name}
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setLoading(true);
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setLoading(false);
        return;
      }
      try {
        // Ensure a fresh ID token is available before Firestore reads/writes.
        await user.getIdToken();
        const nextProfile = await fetchUserProfile(user);
        if (!active) return;
        if (!nextProfile) {
          setProfile(null);
          setError('No authorized role profile found for this account. Please contact the Principal/Admin.');
          await signOut(auth);
          if (!active) return;
          setFirebaseUser(null);
        } else {
          setError('');
          setProfile(nextProfile);
        }
      } catch (e) {
        console.error(e);
        if (!active) return;
        setProfile(null);
        // Keep Firebase session for transient/network errors so reload can recover.
        const code = e?.code || '';
        const transient = code.includes('unavailable') || code.includes('network') || code.includes('offline');
        if (transient) {
          setError('Unable to load your profile due to network/Firebase connectivity. Please retry.');
        } else {
          setError(e.message || 'Failed to load user profile.');
          try { await signOut(auth); } catch {}
          if (!active) return;
          setFirebaseUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    });
    return () => { active = false; unsub(); };
  }, []);

  const login = async (email, password) => {
    setError('');
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    await cred.user.getIdToken();
    return cred.user;
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(null);
    setFirebaseUser(null);
    setError('');
  };

  const refreshProfile = async () => {
    const user = auth.currentUser;
    if (!user) {
      setProfile(null);
      return null;
    }
    await user.getIdToken(true);
    const nextProfile = await fetchUserProfile(user);
    setProfile(nextProfile);
    return nextProfile;
  };

  const value = useMemo(() => ({ firebaseUser, profile, loading, error, setError, login, logout, refreshProfile, auth }), [firebaseUser, profile, loading, error]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
