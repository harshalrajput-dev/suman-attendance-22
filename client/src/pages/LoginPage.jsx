import { useState } from 'react';
import { LogIn, Shield, Clock, Mail, Lock, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLE_PRESETS, SCHOOL, PRINCIPAL } from '../lib/authRules.js';

export default function LoginPage() {
  const { login, error, setError } = useAuth();
  const [email, setEmail] = useState(ROLE_PRESETS[0].email);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState('');

  const onSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    setError('');
    if (!email.trim() || !password) {
      setLocalError('Enter email and password.');
      return;
    }
    setBusy(true);
    try {
      await login(email, password);
    } catch (err) {
      const msg = err?.code === 'auth/invalid-credential' || err?.code === 'auth/wrong-password' || err?.code === 'auth/user-not-found'
        ? 'Invalid email or password.'
        : (err?.message || 'Login failed.');
      setLocalError(msg);
    } finally {
      setBusy(false);
    }
  };

  const shownError = localError || error;

  return (
    <div className="app-bg min-h-screen flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-5xl grid lg:grid-cols-2 gap-6 items-stretch">
        <div className="glass-strong rounded-2xl p-6 sm:p-8 relative overflow-hidden">
          <div className="absolute -top-20 -right-16 h-56 w-56 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-16 -left-10 h-48 w-48 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
          <div className="relative">
            <div className="flex items-center gap-4 mb-5">
              <div className="h-16 w-16 rounded-full bg-white/95 p-1.5 ring-2 ring-amber-400/60 shadow-glow flex items-center justify-center">
                <img src="/smc-logo.png" alt="SMC" className="h-full w-full object-contain" onError={(e) => { e.currentTarget.style.display='none'; }} />
              </div>
              <div>
                <p className="text-[10px] tracking-[0.2em] uppercase text-cyan-300/80">Surat Mahanagarpalika • SMC Education</p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold gold-text leading-tight">{SCHOOL}</h1>
              </div>
            </div>
            <p className="text-slate-300 text-sm">Principal: <span className="text-slate-100 font-medium">{PRINCIPAL}</span></p>
            <div className="mt-6 space-y-3">
              <div className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                <Shield size={18} className="text-amber-300 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-white">6 Separate Secure Login Accounts</p>
                  <p className="text-xs text-slate-400 mt-0.5">Principal, Computer Operator, and 4 class teachers each sign in with their own account. Access is controlled by the <span className="font-mono text-slate-300">users/{'{uid}'}</span> role document.</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                <Clock size={18} className="text-cyan-300 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-white">Attendance Window (IST)</p>
                  <p className="text-xs text-slate-400 mt-0.5">Teachers/Operator can mark attendance from <span className="text-cyan-200 font-medium">12:15 PM</span> (stays open after 12:40 PM for the day). Principal can mark/edit anytime. Daily display is always visible.</p>
                </div>
              </div>
            </div>
            <div className="mt-6">
              <p className="text-[11px] uppercase tracking-wider text-slate-400 mb-2">Quick email presets (select, then enter password)</p>
              <div className="flex flex-wrap gap-2">
                {ROLE_PRESETS.map((p) => (
                  <button key={p.email} type="button" onClick={() => { setEmail(p.email); setLocalError(''); setError(''); }}
                    className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors min-h-[40px] ${email === p.email ? 'bg-amber-500/15 border-amber-400/40 text-amber-200' : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'}`}>
                    <span className="block leading-tight">{p.label}</span>
                    <span className="block text-[10px] opacity-70 leading-tight">{p.assignedClass || (p.role === 'principal' ? 'All access' : 'All classes')}</span>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-slate-500">Passwords are not hardcoded. Use the password set in Firebase Auth for each account.</p>
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl p-6 sm:p-8 flex flex-col justify-center">
          <div className="mb-6">
            <p className="text-[11px] uppercase tracking-[0.2em] text-cyan-300/80 mb-1">Secure Sign In</p>
            <h2 className="font-display text-2xl font-bold text-white">Login to Attendance Dashboard</h2>
            <p className="text-sm text-slate-400 mt-1">Only authorized school accounts can view or modify attendance.</p>
          </div>

          {shownError && (
            <div className="mb-4 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-rose-200 text-sm flex items-start gap-2">
              <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
              <span>{shownError}</span>
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-4">
            <label className="block">
              <span className="block text-xs font-medium text-slate-300 mb-1.5">Email</span>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username"
                  className="w-full min-h-[48px] bg-[#0a1128] border border-white/15 rounded-xl pl-10 pr-3 py-2.5 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/40"
                  placeholder="name.suman22@gmail.com" />
              </div>
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-300 mb-1.5">Password</span>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password"
                  className="w-full min-h-[48px] bg-[#0a1128] border border-white/15 rounded-xl pl-10 pr-3 py-2.5 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/40"
                  placeholder="Enter your password" />
              </div>
            </label>
            <button type="submit" disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] rounded-xl font-semibold text-sm bg-gradient-to-r from-amber-500 to-yellow-500 text-[#1a1405] hover:from-amber-400 hover:to-yellow-400 shadow-lg shadow-amber-900/20 transition-all disabled:opacity-60">
              <LogIn size={18} /> {busy ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-5 text-[11px] text-slate-500 leading-relaxed">
            Setup note: create these 6 users in Firebase Auth (Email/Password) and add a matching <span className="font-mono">users/{'{uid}'}</span> document with <span className="font-mono">role</span> and (for teachers) <span className="font-mono">assignedClass</span>.
          </p>
        </div>
      </div>
    </div>
  );
}
