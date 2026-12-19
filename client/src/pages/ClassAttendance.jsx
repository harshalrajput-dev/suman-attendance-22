import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CalendarDays, Save, Search, RotateCcw, CheckCircle2, XCircle, UserPlus, X, ArrowLeft, Users, AlertCircle, Lock, Clock } from 'lucide-react';
import { api, todayISO, formatDateLong, getActiveTotal, getLeftRolls, isLeftRoll, isLeftStudent, formatStudentLabel } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { canMarkClass, isAttendanceWindowOpen, sortRolls } from '../lib/authRules.js';

export default function ClassAttendance() {
  const { className } = useParams();
  const { profile, loading: authLoading, refreshProfile } = useAuth();
  const [classInfo, setClassInfo] = useState(null);
  const [students, setStudents] = useState([]);
  const [date, setDate] = useState(todayISO());
  const [absentSet, setAbsentSet] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const [search, setSearch] = useState('');
  const [showNamesModal, setShowNamesModal] = useState(false);
  const [nameEdits, setNameEdits] = useState({});
  const [savingNames, setSavingNames] = useState(false);
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const windowOpen = isAttendanceWindowOpen(now);
  const canMark = canMarkClass(profile, className, now);
  const isAssignedTeacherMismatch = profile?.role === 'teacher' && profile.assignedClass !== className;

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };

  // Load class students
  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await api.getStudents(className);
        if (!mounted) return;
        setClassInfo(data.classInfo);
        setStudents(data.students);
        // init name edits
        const edits = {};
        for (const s of data.students) edits[s._id] = { name: s.name || '', gender: s.gender || '' };
        setNameEdits(edits);
      } catch (e) {
        if (!mounted) return;
        setError(e.message || 'Failed to load class data.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [className]);

  // Load attendance for selected date
  useEffect(() => {
    let mounted = true;
    async function loadAttendance() {
      if (!className || !date) return;
      try {
        const records = await api.getAttendance(date, className);
        if (!mounted) return;
        const rec = records.find((r) => r.className === className);
        if (rec) {
          setAbsentSet(new Set((rec.absentRollNumbers || []).filter((r) => !isLeftRoll(className, r))));
        } else {
          setAbsentSet(new Set());
        }
      } catch (e) {
        // Don't block the page, just show as unmarked
        if (mounted) console.error(e);
      }
    }
    loadAttendance();
    return () => { mounted = false; };
  }, [className, date]);

  const activeStudents = useMemo(() => students.filter((s) => !isLeftStudent(s)), [students]);
  const studentByRoll = useMemo(() => new Map(students.map((s) => [Number(s.rollNumber), s])), [students]);
  const total = getActiveTotal(classInfo) || activeStudents.length || 0;
  const absentRolls = useMemo(
    () => Array.from(absentSet).filter((roll) => !isLeftRoll(className, roll)).sort((a, b) => a - b),
    [absentSet, className]
  );
  const absentCount = absentRolls.length;
  const presentCount = Math.max(total - absentCount, 0);

  const toggleRoll = (roll) => {
    if (isLeftRoll(className, roll)) return;
    setAbsentSet((prev) => {
      const next = new Set(prev);
      if (next.has(roll)) next.delete(roll);
      else next.add(roll);
      return next;
    });
  };

  const markAllPresent = () => { if (!canMark) return; setAbsentSet(new Set()); };
  const markAllAbsent = () => {
    if (!canMark) return;
    setAbsentSet(new Set(activeStudents.map((s) => Number(s.rollNumber))));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const activeProfile = profile || await refreshProfile();
      if (authLoading) throw new Error('Authentication is still loading. Please try again.');
      if (!activeProfile) throw new Error('Not authenticated. Please log in again.');
      const payload = {
        date,
        className,
        absentRollNumbers: absentRolls,
      };
      await api.saveAttendance(payload, activeProfile);
      showToast('success', `Attendance saved for ${className} on ${formatDateLong(date)}.`);
    } catch (e) {
      showToast('error', e.message || 'Failed to save attendance.');
    } finally {
      setSaving(false);
    }
  };

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) => {
      const rollMatch = String(s.rollNumber).includes(q);
      const nameMatch = (s.name || '').toLowerCase().includes(q);
      return rollMatch || nameMatch;
    });
  }, [students, search]);

  const handleNameChange = (id, field, value) => {
    if (!canMark) return;
    setNameEdits((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }));
  };

  const saveNames = async () => {
    if (!canMark) { showToast('error', 'You do not have permission to edit student names for this class.'); return; }
    setSavingNames(true);
    try {
      const activeProfile = profile || await refreshProfile();
      if (authLoading) throw new Error('Authentication is still loading. Please try again.');
      if (!activeProfile) throw new Error('Not authenticated. Please log in again.');
      const updates = students.filter((s) => {
        if (isLeftStudent(s)) return false;
        const e = nameEdits[s._id];
        if (!e) return false;
        return (e.name || '') !== (s.name || '') || (e.gender || '') !== (s.gender || '');
      });
      for (const s of updates) {
        const e = nameEdits[s._id];
        await api.updateStudent(s._id, { name: e.name, gender: e.gender }, activeProfile);
      }
      // refresh
      const data = await api.getStudents(className);
      setClassInfo(data.classInfo);
      setStudents(data.students);
      const edits = {};
      for (const s of data.students) edits[s._id] = { name: s.name || '', gender: s.gender || '' };
      setNameEdits(edits);
      showToast('success', `Student details updated for Class ${className}.`);
      setShowNamesModal(false);
    } catch (e) {
      showToast('error', e.message || 'Failed to update student names.');
    } finally {
      setSavingNames(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-28 rounded-2xl skeleton" />
        <div className="h-96 rounded-2xl skeleton" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass rounded-2xl p-8 text-center">
        <AlertCircle className="mx-auto text-rose-400 mb-3" size={36} />
        <h2 className="text-xl font-semibold text-white mb-2">Unable to load class</h2>
        <p className="text-slate-400 mb-4">{error}</p>
        <p className="text-sm text-slate-500 mb-6">Make sure your internet/Firebase connection is active. Use Seed Data on Dashboard if this is first setup.</p>
        <Link to="/" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm">
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-slide-up">
      {/* Header */}
      <section className="glass-strong rounded-2xl p-5 sm:p-6 relative overflow-hidden">
        <div className="absolute -top-16 -right-16 h-48 w-48 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-cyan-400/25 to-amber-400/25 border border-amber-400/30 flex items-center justify-center flex-shrink-0">
              <span className="font-display font-bold text-2xl gold-text">{className}</span>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-cyan-300/80 mb-1">Class Attendance</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">Class {className}</h2>
              <p className="text-slate-300 mt-1">
                Class Teacher: <span className="text-amber-200 font-semibold">{classInfo?.teacherName}</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                <span>Boys: <span className="text-slate-200 font-medium">{classInfo?.boys}</span></span>
                <span>Girls: <span className="text-slate-200 font-medium">{classInfo?.girls}</span></span>
                <span>Total: <span className="text-slate-200 font-medium">{total}</span> active{classInfo && getLeftRolls(classInfo).length > 0 ? ` (${classInfo.total} rolls · ${getLeftRolls(classInfo).length} LEFT)` : ''}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 w-full lg:w-auto">
            <label className="block w-full sm:w-auto">
              <span className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1.5">
                <CalendarDays size={12} className="inline mr-1 -mt-0.5" />Attendance Date
              </span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full sm:w-auto min-h-[44px] bg-[#0a1128] border border-white/15 rounded-xl px-4 py-2.5 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400/40 focus:border-cyan-400/40"
              />
            </label>
            <button
              onClick={() => setShowNamesModal(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10 text-sm font-medium transition-colors"
            >
              <UserPlus size={16} className="text-purple-300" />
              {canMark ? 'Edit Student Names' : 'View Student Names'}
            </button>
          </div>
        </div>
      </section>

      {/* Counters & Actions */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="glass rounded-xl p-3.5 sm:p-4 min-h-[92px]">
          <p className="text-[10px] sm:text-[11px] uppercase tracking-wider text-slate-400">Total Students</p>
          <p className="mt-1 text-2xl font-bold font-display text-white flex items-center gap-2"><Users size={20} className="text-cyan-300" /> {total}</p>
        </div>
        <div className="glass rounded-xl p-3.5 sm:p-4 min-h-[92px] border-emerald-400/20">
          <p className="text-[10px] sm:text-[11px] uppercase tracking-wider text-emerald-400/80">Present</p>
          <p className="mt-1 text-2xl font-bold font-display text-emerald-300 flex items-center gap-2"><CheckCircle2 size={20} /> {presentCount}</p>
        </div>
        <div className="glass rounded-xl p-3.5 sm:p-4 min-h-[92px] border-rose-400/20">
          <p className="text-[10px] sm:text-[11px] uppercase tracking-wider text-rose-400/80">Absent</p>
          <p className="mt-1 text-2xl font-bold font-display text-rose-300 flex items-center gap-2"><XCircle size={20} /> {absentCount}</p>
        </div>
        <div className="glass rounded-xl p-3.5 sm:p-4 flex flex-col justify-center gap-2 min-h-[92px]">
          <button onClick={markAllPresent} disabled={!canMark} className="text-xs px-3 py-2.5 min-h-[40px] rounded-lg bg-emerald-500/10 border border-emerald-400/30 text-emerald-200 hover:bg-emerald-500/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            Mark All Present
          </button>
          <button onClick={markAllAbsent} disabled={!canMark} className="text-xs px-3 py-2.5 min-h-[40px] rounded-lg bg-rose-500/10 border border-rose-400/30 text-rose-200 hover:bg-rose-500/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            Mark All Absent
          </button>
        </div>
      </section>

      {/* Roll Grid */}
      <section className="glass rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
          <div>
            <h3 className="font-display text-xl font-semibold text-white">Mark Attendance</h3>
            <p className="text-xs text-slate-400 mt-1">
              Tap a roll number to toggle. <span className="text-emerald-300">Green = Present</span>, <span className="text-rose-300">Red = Absent</span>.
            </p>
            <div className="mt-2">
              {!canMark && (
                <span className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-400/30 text-amber-200 text-[11px] font-medium">
                  <Lock size={12} />
                  {isAssignedTeacherMismatch ? 'View only: this is not your assigned class.' : (!windowOpen && profile?.role !== 'principal' ? 'View only until 12:15 PM IST. Marking opens at 12:15 PM.' : 'View only for this account.')}
                </span>
              )}
              {canMark && profile?.role !== 'principal' && (
                <span className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-400/30 text-emerald-200 text-[11px] font-medium">
                  <Clock size={12} /> Attendance Open (12:15 PM+)
                </span>
              )}
              {canMark && profile?.role === 'principal' && (
                <span className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-400/30 text-cyan-200 text-[11px] font-medium">
                  <CheckCircle2 size={12} /> Principal access: can mark/edit anytime
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-none">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search roll or name..."
                className="w-full sm:w-64 min-h-[44px] bg-[#0a1128]/80 border border-white/10 rounded-xl pl-9 pr-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/30"
              />
            </div>
            {search && (
              <button onClick={() => setSearch('')} className="p-2.5 min-h-[44px] min-w-[44px] rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 flex items-center justify-center" aria-label="Clear search">
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-5 min-[390px]:grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-2 sm:gap-2.5">
          {filteredStudents.map((s) => {
            const left = isLeftStudent(s);
            const isAbsent = !left && absentSet.has(s.rollNumber);
            const hasName = Boolean(s.name && s.name.trim());
            return (
              <button
                key={s._id || s.rollNumber}
                onClick={() => toggleRoll(s.rollNumber)}
                title={left ? `Roll ${s.rollNumber} - LEFT (not counted)` : hasName ? `${s.rollNumber}. ${s.name}${isAbsent ? ' (Absent)' : ' (Present)'}` : `Roll ${s.rollNumber}${isAbsent ? ' (Absent)' : ' (Present)'}`}
                disabled={!canMark || left}
                className={`roll-pill relative min-h-[48px] sm:min-h-[52px] w-full rounded-xl border text-sm sm:text-base font-semibold flex items-center justify-center select-none touch-manipulation ${(!canMark || left) ? 'opacity-70 cursor-not-allowed' : ''} ${
                  left
                    ? 'bg-amber-500/10 border-amber-400/40 text-amber-200'
                    : isAbsent
                      ? 'bg-rose-500/20 border-rose-400/60 text-rose-100 shadow-[0_0_0_1px_rgba(251,113,133,0.2)]'
                      : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-100 hover:bg-emerald-500/25'
                }`}
              >
                {left && <span className="absolute top-0.5 text-[8px] font-bold tracking-wider text-amber-300">LEFT</span>}
                <span className={left ? 'mt-2' : ''}>{s.rollNumber}</span>
                {!left && hasName && (
                  <span className={`absolute bottom-1 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full ${isAbsent ? 'bg-rose-300' : 'bg-emerald-300'}`} />
                )}
              </button>
            );
          })}
        </div>

        {filteredStudents.length === 0 && (
          <p className="text-slate-400 text-sm py-8 text-center">No roll numbers match "{search}".</p>
        )}

        {search.trim() === '' && students.length > 0 && (
          <p className="mt-4 text-[11px] text-slate-500">
            Tip: A small dot under a roll number means a student name is saved for it. LEFT rolls are shown in amber and cannot be selected.
          </p>
        )}
      </section>

      {/* Roll No + Name roster */}
      <section className="glass rounded-2xl p-5 sm:p-6">
        <div className="mb-4">
          <h3 className="font-display text-xl font-semibold text-white">Roll No &rarr; Student Name</h3>
          <p className="text-xs text-slate-400 mt-1">Full class roster for Principal / Computer Operator reference.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
          {students.map((s) => {
            const left = isLeftStudent(s);
            return (
              <div key={s._id || s.rollNumber} className={`flex items-start gap-3 rounded-lg px-3 py-2 border ${left ? 'bg-amber-500/5 border-amber-400/20' : 'bg-white/[0.03] border-white/5'}`}>
                <span className={`font-mono font-semibold text-sm flex-shrink-0 ${left ? 'text-amber-200' : 'text-cyan-200'}`}>{s.rollNumber}</span>
                <span className={`text-xs sm:text-sm leading-snug break-words ${left ? 'font-semibold text-amber-200' : 'text-slate-100'}`}>
                  {left ? 'LEFT' : s.name || 'Name not set'}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Absent summary & Save */}
      <section className="glass-strong rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
          <div className="flex-1">
            <h3 className="font-semibold text-white mb-2">Absent Roll No &amp; Name ({absentCount})</h3>
            {absentCount > 0 ? (
              <div className="flex flex-wrap gap-2">
                {absentRolls.map((r) => (
                  <span key={r} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-400/30 text-rose-200 text-sm font-mono">
                    {formatStudentLabel(className, r, studentByRoll.get(r)?.name)}
                    <button onClick={() => toggleRoll(r)} className="ml-0.5 text-rose-300 hover:text-white" aria-label={`Remove ${r}`}>
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-emerald-300 text-sm">All students are marked present. 🎉</p>
            )}
            <p className="mt-4 text-xs text-slate-400">
              Date: <span className="text-slate-200">{formatDateLong(date)}</span> &bull; Will be saved to Firebase Firestore for Class {className}.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 lg:flex-col lg:w-56">
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] rounded-xl font-semibold text-sm bg-gradient-to-r from-amber-500 to-yellow-500 text-[#1a1405] hover:from-amber-400 hover:to-yellow-400 shadow-lg shadow-amber-900/20 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Save size={18} />
              {saving ? 'Saving...' : 'Save Attendance'}
            </button>
            <button
              onClick={() => {
                setAbsentSet(new Set());
                showToast('success', 'Cleared selections (not saved yet).');
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] rounded-xl font-medium text-sm bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10 transition-colors"
            >
              <RotateCcw size={16} /> Reset (All Present)
            </button>
          </div>
        </div>
      </section>

      {/* Names Modal */}
      {showNamesModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowNamesModal(false)} />
          <div className="relative w-full sm:max-w-3xl max-h-[90vh] sm:max-h-[85vh] overflow-hidden rounded-t-2xl sm:rounded-2xl glass-strong border border-amber-400/20">
            <div className="flex items-center justify-between gap-4 px-4 sm:px-5 py-4 border-b border-white/10">
              <div className="min-w-0">
                <h3 className="font-display text-lg sm:text-xl font-semibold text-white">Edit Student Names</h3>
                <p className="text-xs text-slate-400 mt-0.5">Class {className} &bull; Add/update names and gender (saved in Firestore).</p>
              </div>
              <button onClick={() => setShowNamesModal(false)} className="h-10 w-10 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-300 flex-shrink-0">
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto max-h-[calc(90vh-150px)] sm:max-h-[calc(85vh-140px)] p-4 sm:p-5">
              <div className="space-y-2">
                {students.map((s) => {
                  const e = nameEdits[s._id] || { name: '', gender: '' };
                  const left = isLeftStudent(s);
                  return (
                    <div key={s._id} className={`grid grid-cols-[52px_1fr] sm:grid-cols-[70px_1fr_160px] gap-2 sm:gap-3 items-center rounded-lg px-3 py-2.5 border ${left ? 'bg-amber-500/5 border-amber-400/20' : 'bg-white/[0.03] border-white/5'}`}>
                      <div className={`text-sm font-mono font-semibold ${left ? 'text-amber-200' : 'text-cyan-200'}`}>#{s.rollNumber}</div>
                      {left ? (
                        <div className="col-span-2 sm:col-span-2 flex items-center gap-2 text-sm font-semibold text-amber-200">
                          LEFT <span className="text-[11px] font-normal text-amber-200/60">(not selectable or editable)</span>
                        </div>
                      ) : (
                        <>
                          <input
                            type="text"
                            value={e.name}
                            onChange={(ev) => handleNameChange(s._id, 'name', ev.target.value)}
                            placeholder="Student name (optional)"
                            className="w-full min-h-[44px] bg-[#0a1128] border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-cyan-400/40"
                          />
                          <select
                            value={e.gender}
                            onChange={(ev) => handleNameChange(s._id, 'gender', ev.target.value)}
                            className="col-span-2 sm:col-span-1 w-full min-h-[44px] bg-[#0a1128] border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-cyan-400/40"
                          >
                            <option value="">Gender</option>
                            <option value="Boy">Boy</option>
                            <option value="Girl">Girl</option>
                          </select>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-5 py-4 border-t border-white/10 bg-[#0a1128]/70">
              <p className="text-[11px] text-slate-500">Tip: You can fill names gradually; roll numbers work without names.</p>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button onClick={() => setShowNamesModal(false)} className="flex-1 sm:flex-none px-4 py-2.5 min-h-[44px] rounded-lg text-sm text-slate-300 hover:bg-white/5 border border-white/10 sm:border-transparent">Cancel</button>
                <button
                  onClick={saveNames}
                  disabled={savingNames}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-gradient-to-r from-cyan-500 to-purple-500 text-white text-sm font-semibold hover:from-cyan-400 hover:to-purple-400 disabled:opacity-60"
                >
                  <Save size={15} /> {savingNames ? 'Saving...' : 'Save Names'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 fade-slide-up">
          <div className={`px-4 py-3 rounded-xl shadow-2xl border text-sm font-medium flex items-center gap-2 ${
            toast.type === 'success'
              ? 'bg-emerald-900/90 border-emerald-400/40 text-emerald-100'
              : 'bg-rose-900/90 border-rose-400/40 text-rose-100'
          }`}>
            {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}
