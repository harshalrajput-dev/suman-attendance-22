import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Printer, RefreshCw, CheckCircle2, Clock, Search, FileDown, Copy } from 'lucide-react';
import { api, todayISO, formatDateLong, formatDateShort, getActiveTotal, getClassDef, formatAbsentRolls, formatLeftRolls, buildWhatsAppReport, isLeftStudent } from '../lib/api.js';
import { sortClasses, sortRolls } from '../lib/authRules.js';

const SCHOOL = 'Suman High School - 22 (English Medium)';
const PRINCIPAL = 'Shivkumar Siddappa Biradar';

export default function HistoryPage() {
  const [date, setDate] = useState(todayISO());
  const [classes, setClasses] = useState([]);
  const [records, setRecords] = useState([]);
  const [rosters, setRosters] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const load = async (d) => {
    setLoading(true);
    setError('');
    try {
      const [cls, recs, studentRosters] = await Promise.all([api.getClasses(), api.getAttendance(d), api.getAllStudents()]);
      setClasses(cls);
      setRecords(recs);
      setRosters(studentRosters);
    } catch (e) {
      setError(e.message || 'Failed to load attendance history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(date); }, [date]);

  const byClass = useMemo(() => {
    const m = {};
    for (const r of records) m[r.className] = r;
    return m;
  }, [records]);

  const totals = useMemo(() => {
    let present = 0, absent = 0, total = 0, marked = 0;
    for (const c of classes) {
      const r = byClass[c.className];
      if (r) { present += r.presentCount; absent += r.absentCount; total += r.totalStudents; marked++; }
      else { total += getActiveTotal(c); }
    }
    return { present, absent, total, marked };
  }, [classes, byClass]);

  const handlePrint = () => window.print();

  const handleCopy = async () => {
    const text = buildWhatsAppReport({ date, classes: classes.length ? classes : defaultClasses, attendanceByClass: byClass, rosters, school: SCHOOL, principal: PRINCIPAL, academicYear: '2026-27' });
    try { await navigator.clipboard.writeText(text); }
    catch {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
    }
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 fade-slide-up">
      <section className="glass-strong rounded-2xl p-5 sm:p-6 no-print">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-cyan-300/80 mb-1">Principal & Computer Sir View</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">Attendance <span className="gold-text">History & Records</span></h2>
            <p className="text-slate-300 mt-2 text-sm">View any day's attendance stored in Firebase Firestore. Print an A4-friendly summary for records.</p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 w-full lg:w-auto">
            <label className="block w-full sm:w-auto">
              <span className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1.5">
                <CalendarDays size={12} className="inline mr-1 -mt-0.5" />Select Date
              </span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full sm:w-auto min-h-[44px] bg-[#0a1128] border border-white/15 rounded-xl px-4 py-2.5 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400/40"
              />
            </label>
            <div className="grid grid-cols-2 sm:flex gap-3">
              <button onClick={() => load(date)} className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10 text-sm">
                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh
              </button>
              <button onClick={handleCopy} className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold text-sm hover:from-emerald-400 hover:to-teal-400">
                {copied ? <CheckCircle2 size={16} /> : <Copy size={16} />} {copied ? 'Copied!' : 'Copy WhatsApp'}
              </button>
              <button onClick={handlePrint} className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-[#1a1405] font-semibold text-sm hover:from-amber-400 hover:to-yellow-400">
                <Printer size={16} /> <span className="hidden min-[390px]:inline">Print / Export</span><span className="min-[390px]:hidden">Print</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Print-only header */}
      <div className="print-only mb-4">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', borderBottom: '2px solid #333', paddingBottom: '12px', marginBottom: '12px' }}>
          <img src="/smc-logo.png" alt="SMC" style={{ width: '70px', height: '70px', objectFit: 'contain' }} />
          <div>
            <div style={{ fontSize: '12px', color: '#555', textTransform: 'uppercase', letterSpacing: '2px' }}>Surat Mahanagarpalika - SMC Education</div>
            <h1 style={{ fontSize: '24px', margin: '2px 0', color: '#7a5a00', fontFamily: 'Georgia, serif' }}>{SCHOOL}</h1>
            <div style={{ fontSize: '13px', color: '#333' }}>Principal: {PRINCIPAL} &nbsp;|&nbsp; Academic Year: 2026–27</div>
          </div>
        </div>
        <h2 style={{ fontSize: '18px', margin: '0 0 4px 0', color: '#111' }}>Daily Attendance Report</h2>
        <p style={{ margin: 0, fontSize: '13px', color: '#333' }}>Date: {formatDateLong(date)}</p>
      </div>

      {error && (
        <div className="no-print rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-rose-200 text-sm">
          {error}
        </div>
      )}

      {/* Summary pills */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 no-print">
        <SummaryCard label="Classes Marked" value={`${totals.marked}/4`} tone="cyan" />
        <SummaryCard label="Total Present" value={totals.present} tone="emerald" />
        <SummaryCard label="Total Absent" value={totals.absent} tone="rose" />
        <SummaryCard label="Total Students" value={totals.total || 244} tone="amber" />
      </section>

      {/* Records table/cards */}
      <section className="glass rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-display text-xl font-semibold text-white">Attendance for {formatDateShort(date)}</h3>
            <p className="text-xs text-slate-400 mt-1 no-print">{formatDateLong(date)}</p>
          </div>
          <span className="no-print text-[11px] text-slate-500">Source: Firebase Firestore</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="text-left text-slate-300 border-b border-white/10">
                <th className="py-3 pr-4 font-semibold">Class</th>
                <th className="py-3 pr-4 font-semibold">Class Teacher</th>
                <th className="py-3 pr-4 font-semibold">Status</th>
                <th className="py-3 pr-4 font-semibold text-center">Total</th>
                <th className="py-3 pr-4 font-semibold text-center">Present</th>
                <th className="py-3 pr-4 font-semibold text-center">Absent</th>
                <th className="py-3 pr-2 font-semibold">Absent Roll No &amp; Name</th>
              </tr>
            </thead>
            <tbody>
              {(sortClasses(classes.length ? classes : defaultClasses)).map((c) => {
                const r = byClass[c.className];
                return (
                  <tr key={c.className} className="border-b border-white/5 align-top">
                    <td className="py-3 pr-4">
                      <span className="inline-flex items-center justify-center h-9 w-9 rounded-lg bg-gradient-to-br from-cyan-400/15 to-amber-400/15 border border-white/10 font-display font-bold gold-text">
                        {c.className}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-slate-200">{c.teacherName}</td>
                    <td className="py-3 pr-4">
                      {r ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium">
                          <CheckCircle2 size={14} className="no-print" /> Marked
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-amber-300 font-medium">
                          <Clock size={14} className="no-print" /> Pending
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-center font-semibold text-slate-100">{getActiveTotal(c)}</td>
                    <td className="py-3 pr-4 text-center font-semibold text-emerald-300">{r ? r.presentCount : '-'}</td>
                    <td className="py-3 pr-4 text-center font-semibold text-rose-300">{r ? r.absentCount : '-'}</td>
                    <td className="py-3 pr-2 text-slate-200">
                      {r ? (
                        r.absentRollNumbers.length > 0 ? (
                          <span className="font-mono text-rose-200">{formatAbsentRolls(c.className, r.absentRollNumbers, rosters[c.className])}</span>
                        ) : (
                          <span className="text-emerald-300">All Present</span>
                        )
                      ) : (
                        <span className="text-slate-500 italic">Not marked</span>
                      )}
                      {formatLeftRolls(getClassDef(c.className)) && (
                        <div className="mt-1 text-[11px] text-amber-200/80">Left (not counted): <span className="font-mono">{formatLeftRolls(getClassDef(c.className))}</span></div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-amber-400/20 bg-amber-500/5">
                <td className="py-3 pr-4 font-bold text-amber-200" colSpan={3}>GRAND TOTAL</td>
                <td className="py-3 pr-4 text-center font-bold text-white">{totals.total || 244}</td>
                <td className="py-3 pr-4 text-center font-bold text-emerald-300">{totals.present}</td>
                <td className="py-3 pr-4 text-center font-bold text-rose-300">{totals.absent}</td>
                <td className="py-3 pr-2 text-slate-300 text-xs">
                  {totals.marked === 4 ? 'All classes marked' : `${totals.marked}/4 classes marked`}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* Per-class detail cards (useful on mobile / print) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(classes.length ? classes : defaultClasses).map((c) => {
          const r = byClass[c.className];
          const absent = sortRolls(r?.absentRollNumbers || []);
          return (
            <div key={c.className} className="glass rounded-xl p-4">
              <div className="flex items-center justify-between gap-3 mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold gold-text text-lg">{c.className}</span>
                  <span className="text-slate-400 text-sm">{c.teacherName}</span>
                </div>
                {r ? <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-emerald-300">Marked</span>
                   : <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-300">Pending</span>}
              </div>
              <div className="text-sm text-slate-300">
                <span className="text-slate-400">Present:</span> <span className="text-emerald-300 font-semibold">{r ? r.presentCount : '-'}</span>
                <span className="text-slate-600 mx-2">|</span>
                <span className="text-slate-400">Absent:</span> <span className="text-rose-300 font-semibold">{r ? r.absentCount : '-'}</span>
                <span className="text-slate-600 mx-2">|</span>
                <span className="text-slate-400">Total:</span> <span className="text-slate-100 font-semibold">{getActiveTotal(c)}</span>
              </div>
              <div className="mt-2 text-sm">
                <span className="text-slate-400">Absent Roll No &amp; Name: </span>
                {r ? (absent.length ? <span className="font-mono text-rose-200">{formatAbsentRolls(c.className, absent, rosters[c.className])}</span> : <span className="text-emerald-300">None (All Present)</span>) : <span className="text-slate-500 italic">Not marked</span>}
              </div>
              {formatLeftRolls(getClassDef(c.className)) && (
                <div className="mt-1 text-[11px] text-amber-200/80">Left (not counted): <span className="font-mono">{formatLeftRolls(getClassDef(c.className))}</span></div>
              )}
            </div>
          );
        })}
      </section>

      <section className="glass rounded-2xl p-5 sm:p-6 no-print">
        <h3 className="font-display text-lg font-semibold text-white mb-1">Roll No &rarr; Student Name</h3>
        <p className="text-xs text-slate-400 mb-4">Principal / Computer Operator reference roster with LEFT rolls marked.</p>
        <div className="space-y-5">
          {sortClasses(classes.length ? classes : defaultClasses).map((c) => (
            <div key={c.className}>
              <p className="text-sm font-semibold gold-text mb-2">Class {c.className}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                {(rosters[c.className] || []).map((s) => {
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
            </div>
          ))}
        </div>
      </section>

      {/* Print footer note */}
      <div className="print-only" style={{ marginTop: '24px', paddingTop: '10px', borderTop: '1px solid #999', fontSize: '11px', color: '#444', display: 'flex', justifyContent: 'space-between' }}>
        <span>Generated from Smart Attendance System</span>
        <span>Created by Harshal Rajput | Full-Stack Development in Progress</span>
      </div>
    </div>
  );
}

const defaultClasses = [
  { className: '9A', teacherName: "Jayshree Ma'am", total: 70 },
  { className: '9B', teacherName: "Sejal Ma'am", total: 70 },
  { className: '10A', teacherName: "Shailesh Sir", total: 53 },
  { className: '10B', teacherName: 'Praful Sir', total: 59 },
];

function SummaryCard({ label, value, tone }) {
  const tones = {
    cyan: 'text-cyan-300 border-cyan-400/20 from-cyan-500/10',
    emerald: 'text-emerald-300 border-emerald-400/20 from-emerald-500/10',
    rose: 'text-rose-300 border-rose-400/20 from-rose-500/10',
    amber: 'text-amber-300 border-amber-400/20 from-amber-500/10',
  };
  const t = tones[tone] || tones.cyan;
  return (
    <div className={`glass rounded-xl p-4 border ${t.split(' ')[1]} bg-gradient-to-br ${t.split(' ')[2]} to-transparent`}>
      <p className="text-[11px] uppercase tracking-wider text-slate-400">{label}</p>
      <p className={`mt-1 text-2xl font-bold font-display ${t.split(' ')[0]}`}>{value}</p>
    </div>
  );
}
