import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, UserCheck, School, CalendarDays, Copy, CheckCircle2, Clock, ArrowRight, Sparkles, BookOpenCheck, Database, RefreshCw, FileText, Lock } from 'lucide-react';
import { api, todayISO, formatDateLong, seedDatabase, getActiveTotal, getClassDef, formatAbsentRolls, formatLeftRolls, buildWhatsAppReport } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { canMarkClass, canSeed, isAttendanceWindowOpen, sortClasses, sortRolls } from '../lib/authRules.js';

const SCHOOL = 'Suman High School - 22 (English Medium)';
const PRINCIPAL = 'Shivkumar Siddappa Biradar';

export default function Dashboard() {
  const { profile } = useAuth();
  const [classes, setClasses] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [rosters, setRosters] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [copying, setCopying] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [notice, setNotice] = useState('');
  const [now, setNow] = useState(new Date());
  const today = todayISO();

  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const windowOpen = isAttendanceWindowOpen(now);

  const load = async (mountedRef = { current: true }) => {
    setLoading(true);
    setError('');
    try {
      const [cls, att, studentRosters] = await Promise.all([api.getClasses(), api.getAttendance(today), api.getAllStudents()]);
      if (!mountedRef.current) return;
      setClasses(sortClasses(cls));
      setAttendance(sortClasses(att));
      setRosters(studentRosters);
    } catch (e) {
      if (!mountedRef.current) return;
      setError(e.message || 'Failed to load dashboard data.');
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    const mountedRef = { current: true };
    load(mountedRef);
    return () => { mountedRef.current = false; };
  }, [today]);

  const handleSeed = async () => {
    if (!canSeed(profile)) { setError('Only Principal/Computer Operator can seed data.'); return; }
    setSeeding(true);
    setNotice('');
    setError('');
    try {
      const res = await seedDatabase({ force: false, profile });
      setNotice(res.message || 'Seed completed.');
      await load({ current: true });
    } catch (e) {
      setError(e.message || 'Failed to seed database.');
    } finally {
      setSeeding(false);
    }
  };

  const totals = useMemo(() => {
    const t = { classes: classes.length, boys: 0, girls: 0, total: 0 };
    for (const c of classes) { t.boys += c.boys || 0; t.girls += c.girls || 0; t.total += getActiveTotal(c); }
    return t;
  }, [classes]);

  const attendanceByClass = useMemo(() => {
    const map = {};
    for (const a of attendance) map[a.className] = a;
    return map;
  }, [attendance]);

  const handleCopy = async () => {
    setError('');
    setNotice('');
    setCopied(false);
    if (loading) { setError('Please wait, attendance data is still loading.'); return; }
    const classList = classes.length ? classes : placeholderClasses;
    const text = buildWhatsAppReport({ date: today, classes: classList, attendanceByClass, rosters, school: SCHOOL, principal: PRINCIPAL, academicYear: '2026-27' });
    if (!text || !text.trim()) { setError('No report data available to copy.'); return; }
    setCopying(true);
    try {
      let copiedOk = false;
      if (navigator.clipboard?.writeText) {
        try { await navigator.clipboard.writeText(text); copiedOk = true; } catch { copiedOk = false; }
      }
      if (!copiedOk) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, text.length);
        copiedOk = document.execCommand('copy');
        document.body.removeChild(ta);
      }
      if (!copiedOk) throw new Error('copy-failed');
      setCopied(true);
      setNotice('Ordered report copied. You can paste/share it on WhatsApp.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      try {
        if (navigator.share) {
          await navigator.share({ title: `Attendance Report ${today}`, text });
          setNotice('Share dialog opened.');
          return;
        }
      } catch (shareErr) {
        if (shareErr?.name === 'AbortError') return;
      }
      window.prompt('Copy the report manually (Ctrl+C, Enter):', text);
      setError('Automatic copy was blocked. Manual copy dialog opened.');
    } finally {
      setCopying(false);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 fade-slide-up">
      <section className="glass-strong rounded-2xl p-4 sm:p-7 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-300 text-[10px] sm:text-[11px] font-semibold tracking-wider uppercase mb-3 max-w-full">
              <Sparkles size={12} className="flex-shrink-0" />
              <span className="truncate">Principal & Computer Sir Live Dashboard</span>
            </div>
            <h2 className="font-display text-[1.6rem] sm:text-4xl font-bold text-white leading-tight">Welcome to <span className="gold-text">Smart Attendance</span></h2>
            <p className="mt-2 text-slate-300 text-sm sm:text-base max-w-2xl leading-relaxed">{SCHOOL} &bull; Principal: <span className="text-slate-100 font-medium">{PRINCIPAL}</span></p>
            <div className="mt-4 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 text-sm">
              <span className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-slate-200 min-w-0">
                <CalendarDays size={15} className="text-cyan-300 flex-shrink-0" />
                <span className="text-slate-400 flex-shrink-0">Today:</span>
                <span className="font-medium truncate">{formatDateLong(today)}</span>
              </span>
              <span className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-slate-200">
                <BookOpenCheck size={15} className="text-amber-300 flex-shrink-0" />
                <span className="text-slate-400">Academic Year:</span>
                <span className="font-semibold text-amber-200">2026-27</span>
              </span>
              <span className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-slate-200 ${windowOpen ? 'bg-emerald-500/10 border-emerald-400/30' : 'bg-amber-500/10 border-amber-400/30'}`}>
                <Clock size={15} className={windowOpen ? 'text-emerald-300 flex-shrink-0' : 'text-amber-300 flex-shrink-0'} />
                <span className="font-medium">{windowOpen ? 'Attendance Open (12:15 PM+)' : 'Attendance Marking Opens at 12:15 PM'}</span>
              </span>
            </div>
          </div>
          <div className="flex-shrink-0 w-full lg:w-auto space-y-2">
            <button type="button" onClick={handleCopy} disabled={copying} className="group w-full lg:w-auto inline-flex items-center justify-center gap-2.5 px-5 py-3.5 min-h-[48px] rounded-xl font-semibold text-sm bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-900/30 hover:from-emerald-400 hover:to-teal-400 transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed">
              {copied ? <CheckCircle2 size={18} /> : <Copy size={18} />}
              {copying ? 'Preparing report...' : (copied ? 'Copied for WhatsApp!' : 'Copy / Share Ordered Report')}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={handleSeed} disabled={seeding || !canSeed(profile)} className="inline-flex items-center justify-center gap-2 px-3 py-2.5 min-h-[44px] rounded-xl bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10 text-xs font-medium disabled:opacity-60" title={canSeed(profile) ? 'Seed class/student data' : 'Only Principal/Operator can seed'}>
                <Database size={14} className="text-amber-300" />
                {seeding ? 'Seeding...' : 'Seed Data'}
              </button>
              <button onClick={() => load({ current: true })} disabled={loading} className="inline-flex items-center justify-center gap-2 px-3 py-2.5 min-h-[44px] rounded-xl bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10 text-xs font-medium disabled:opacity-60">
                <RefreshCw size={14} className={loading ? 'animate-spin text-cyan-300' : 'text-cyan-300'} />
                Refresh
              </button>
            </div>
            <div className="flex items-center justify-center lg:justify-end gap-2 text-[11px] text-slate-400">
              <Link to="/report" className="inline-flex items-center gap-1.5 text-cyan-300 hover:text-cyan-200"><FileText size={12}/>Open full ordered report</Link>
              <span>• Firebase connected</span>
            </div>
          </div>
        </div>
      </section>

      {error && <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-rose-200 text-sm"><span className="font-semibold">Could not load live data:</span> {error} <span className="text-rose-300/80">— Check Firebase Firestore rules/connection (internet required for first load).</span></div>}
      {notice && <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-emerald-200 text-sm">{notice}</div>}

      <section>
        <div className="flex items-center justify-between mb-4 gap-3">
          <h3 className="text-sm font-semibold tracking-wider uppercase text-slate-300">School Overview</h3>
          <span className="text-[11px] text-slate-500 text-right">Grand totals across 4 classes</span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <KpiCard icon={School} label="Total Classes" value={totals.classes || 4} accent="cyan" loading={loading} />
          <KpiCard icon={Users} label="Total Boys" value={totals.boys || 123} accent="blue" loading={loading} />
          <KpiCard icon={Users} label="Total Girls" value={totals.girls || 120} accent="purple" loading={loading} />
          <KpiCard icon={UserCheck} label="Total Students" value={totals.total || 244} accent="gold" loading={loading} />
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
          <div>
            <h3 className="text-sm font-semibold tracking-wider uppercase text-slate-300">Today's Class-wise Attendance</h3>
            <p className="text-xs text-slate-500 mt-0.5">Live status for {formatDateLong(today)}</p>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/report" className="text-xs text-emerald-300 hover:text-emerald-200 inline-flex items-center gap-1"><FileText size={13} /> Ordered Report</Link>
            <Link to="/history" className="text-xs text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1">View past records <ArrowRight size={13} /></Link>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(loading ? placeholderClasses : sortClasses(classes)).map((c) => {
            const rec = attendanceByClass[c.className];
            return <ClassStatusCard key={c.className} cls={c} record={rec} roster={rosters[c.className]} loading={loading} canMark={canMarkClass(profile, c.className, now)} windowOpen={windowOpen} profile={profile} />;
          })}
        </div>
      </section>

      <section className="glass rounded-2xl p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-white">Today's Grand Summary</h3>
            <p className="text-xs text-slate-400 mt-1">Auto-calculated from marked classes</p>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:gap-3 w-full sm:w-auto">
            <SummaryPill label="Marked" value={`${Object.keys(attendanceByClass).length}/4`} color="cyan" />
            <SummaryPill label="Present" value={attendance.reduce((s, a) => s + (a.presentCount || 0), 0)} color="emerald" />
            <SummaryPill label="Absent" value={attendance.reduce((s, a) => s + (a.absentCount || 0), 0)} color="rose" />
          </div>
        </div>
      </section>
    </div>
  );
}

const placeholderClasses = [
  { className: '9A', teacherName: "Jayshree Ma'am", boys: 32, girls: 33, total: 70 },
  { className: '9B', teacherName: "Sejal Ma'am", boys: 33, girls: 35, total: 70 },
  { className: '10A', teacherName: "Shailesh Sir", boys: 25, girls: 27, total: 53 },
  { className: '10B', teacherName: 'Praful Sir', boys: 33, girls: 25, total: 59 },
];

function KpiCard({ icon: Icon, label, value, accent, loading }) {
  const accentMap = {
    cyan: 'from-cyan-500/20 to-cyan-500/0 text-cyan-300 ring-cyan-400/30',
    blue: 'from-blue-500/20 to-blue-500/0 text-blue-300 ring-blue-400/30',
    purple: 'from-purple-500/20 to-purple-500/0 text-purple-300 ring-purple-400/30',
    gold: 'from-amber-500/20 to-amber-500/0 text-amber-300 ring-amber-400/30',
  };
  const a = accentMap[accent] || accentMap.cyan;
  return (
    <div className="glass rounded-2xl p-3.5 sm:p-5 relative overflow-hidden min-h-[104px]">
      <div className={`absolute inset-0 bg-gradient-to-br ${a.split(' ').slice(0, 2).join(' ')} pointer-events-none`} />
      <div className="relative flex items-start justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <p className="text-[11px] sm:text-sm text-slate-400 font-medium leading-snug">{label}</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-white font-display">{loading ? <span className="inline-block h-8 w-16 rounded skeleton" /> : value}</p>
        </div>
        <div className={`h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-white/5 ring-1 ${a.split(' ').slice(3).join(' ')} flex items-center justify-center flex-shrink-0 ${a.split(' ')[2]}`}><Icon size={18} /></div>
      </div>
    </div>
  );
}

function ClassStatusCard({ cls, record, roster, loading, canMark, windowOpen, profile }) {
  const marked = !!record;
  const activeTotal = getActiveTotal(cls);
  const absent = sortRolls(record?.absentRollNumbers || []);
  const blockedReason = !canMark
    ? (profile?.role === 'teacher' && profile?.assignedClass !== cls.className ? 'Assigned class only' : (!windowOpen && profile?.role !== 'principal' ? 'Opens 12:15 PM IST' : 'No access'))
    : '';
  return (
    <div className="glass rounded-2xl p-5 hover:border-amber-400/20 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-cyan-400/20 to-amber-400/20 border border-white/10 flex items-center justify-center">
            <span className="font-display font-bold text-lg gold-text">{cls.className}</span>
          </div>
          <div>
            <h4 className="font-semibold text-white">Class {cls.className}</h4>
            <p className="text-xs text-slate-400">{cls.teacherName}</p>
          </div>
        </div>
        <div>
          {marked ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 text-[11px] font-semibold"><CheckCircle2 size={12} /> Marked</span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-300 text-[11px] font-semibold"><Clock size={12} /> Pending</span>
          )}
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <div className="rounded-lg bg-white/5 py-2.5 px-2"><p className="text-[10px] uppercase tracking-wider text-slate-400">Total</p><p className="text-lg font-bold text-slate-100">{activeTotal}</p></div>
        <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/10 py-2.5 px-2"><p className="text-[10px] uppercase tracking-wider text-emerald-400/80">Present</p><p className="text-lg font-bold text-emerald-300">{marked ? record.presentCount : '—'}</p></div>
        <div className="rounded-lg bg-rose-500/10 border border-rose-500/10 py-2.5 px-2"><p className="text-[10px] uppercase tracking-wider text-rose-400/80">Absent</p><p className="text-lg font-bold text-rose-300">{marked ? record.absentCount : '—'}</p></div>
      </div>
      <div className="mt-4">
        <p className="text-[11px] text-slate-400 mb-1.5">Absent Roll No &amp; Name:</p>
        {loading ? <div className="h-5 w-32 rounded skeleton" /> : marked ? (
          absent.length > 0 ? <p className="text-sm text-rose-200 break-words font-mono">{formatAbsentRolls(cls.className, absent, roster)}</p> : <p className="text-sm text-emerald-300 font-medium">All Present ✓</p>
        ) : <p className="text-sm text-slate-500 italic">Attendance not marked yet</p>}
        {formatLeftRolls(getClassDef(cls.className)) && (
          <p className="mt-1.5 text-[11px] text-amber-200/80">Left (not counted): <span className="font-mono">{formatLeftRolls(getClassDef(cls.className))}</span></p>
        )}
      </div>
      <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between gap-3">
        <p className="text-[11px] text-slate-500">Boys: {cls.boys} &bull; Girls: {cls.girls}</p>
        <Link to={`/class/${cls.className}`} className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors min-h-[44px] px-1 ${canMark ? 'text-cyan-300 hover:text-cyan-200' : 'text-amber-300 hover:text-amber-200'}`}>
          {canMark ? (marked ? 'Edit Attendance' : 'Mark Attendance') : (<><Lock size={12} /> View ({blockedReason})</>)} <ArrowRight size={13} />
        </Link>
      </div>
    </div>
  );
}

function SummaryPill({ label, value, color }) {
  const colors = { cyan: 'bg-cyan-500/10 border-cyan-400/30 text-cyan-200', emerald: 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200', rose: 'bg-rose-500/10 border-rose-400/30 text-rose-200' };
  return (
    <div className={`px-2 sm:px-4 py-2.5 rounded-xl border ${colors[color]} text-center min-w-0 sm:min-w-[90px]`}>
      <p className="text-[9px] sm:text-[10px] uppercase tracking-wider opacity-80">{label}</p>
      <p className="text-lg sm:text-xl font-bold font-display">{value}</p>
    </div>
  );
}
