import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Copy, CheckCircle2, RefreshCw, Printer, FileText } from 'lucide-react';
import { api, todayISO, formatDateLong, getActiveTotal, getClassDef, formatAbsentRolls, formatLeftRolls, formatLeftRollNumbers, formatStudentLabel, buildWhatsAppReport, isLeftStudent } from '../lib/api.js';
import { sortClasses, sortRolls } from '../lib/authRules.js';

const SCHOOL = 'Suman High School - 22 (English Medium)';
const PRINCIPAL = 'Shivkumar Siddappa Biradar';

const defaultClasses = [
  { className: '9A', teacherName: "Jayshree Ma'am", total: 70 },
  { className: '9B', teacherName: "Sejal Ma'am", total: 70 },
  { className: '10A', teacherName: "Shailesh Sir", total: 53 },
  { className: '10B', teacherName: 'Praful Sir', total: 59 },
];

export default function ReportPage() {
  const [date, setDate] = useState(todayISO());
  const [classes, setClasses] = useState([]);
  const [records, setRecords] = useState([]);
  const [rosters, setRosters] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [copied, setCopied] = useState(false);
  const [copying, setCopying] = useState(false);

  const load = async (d) => {
    setLoading(true);
    setError('');
    try {
      const [cls, recs, studentRosters] = await Promise.all([api.getClasses(), api.getAttendance(d), api.getAllStudents()]);
      setClasses(sortClasses(cls));
      setRecords(sortClasses(recs));
      setRosters(studentRosters);
    } catch (e) {
      setError(e.message || 'Failed to load report data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(date); }, [date]);

  const byClass = useMemo(() => {
    const m = {};
    for (const r of records) m[r.className] = { ...r, absentRollNumbers: sortRolls(r.absentRollNumbers || []) };
    return m;
  }, [records]);

  const reportText = useMemo(() => buildWhatsAppReport({
    date,
    classes: classes.length ? classes : defaultClasses,
    attendanceByClass: byClass,
    rosters,
    school: SCHOOL,
    principal: PRINCIPAL,
    academicYear: '2026-27',
  }), [classes, byClass, date, rosters]);

  const copy = async () => {
    setError('');
    setNotice('');
    setCopied(false);
    if (loading) { setError('Please wait, report data is still loading.'); return; }
    const text = reportText?.trim();
    if (!text) { setError('No report data available to copy.'); return; }
    setCopying(true);
    try {
      let copiedOk = false;
      if (navigator.clipboard?.writeText) {
        try { await navigator.clipboard.writeText(reportText); copiedOk = true; } catch { copiedOk = false; }
      }
      if (!copiedOk) {
        const ta = document.createElement('textarea');
        ta.value = reportText;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, reportText.length);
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
          await navigator.share({ title: `Attendance Report ${date}`, text: reportText });
          setNotice('Share dialog opened.');
          return;
        }
      } catch (shareErr) {
        if (shareErr?.name === 'AbortError') return;
      }
      window.prompt('Copy the report manually (Ctrl+C, Enter):', reportText);
      setError('Automatic copy was blocked. Manual copy dialog opened.');
    } finally {
      setCopying(false);
    }
  };

  const displayClasses = sortClasses(classes.length ? classes : defaultClasses);

  return (
    <div className="space-y-6 fade-slide-up">
      <section className="glass-strong rounded-2xl p-5 sm:p-6 no-print">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-cyan-300/80 mb-1">Computer Operator / Principal</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">Ordered Attendance <span className="gold-text">Copy / Share Report</span></h2>
            <p className="text-slate-300 mt-2 text-sm">Class-wise report in strict order (9A, 9B, 10A, 10B) with ascending roll numbers. Ready to copy or share on WhatsApp.</p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 w-full lg:w-auto">
            <label className="block w-full sm:w-auto">
              <span className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1.5"><CalendarDays size={12} className="inline mr-1 -mt-0.5" />Select Date</span>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full sm:w-auto min-h-[44px] bg-[#0a1128] border border-white/15 rounded-xl px-4 py-2.5 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400/40" />
            </label>
            <div className="grid grid-cols-2 sm:flex gap-3">
              <button onClick={() => load(date)} className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10 text-sm"><RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh</button>
              <button onClick={() => window.print()} className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10 text-sm"><Printer size={16} /> Print</button>
            </div>
          </div>
        </div>
      </section>

      {error && <div className="no-print rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-rose-200 text-sm">{error}</div>}
      {notice && <div className="no-print rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-emerald-200 text-sm">{notice}</div>}

      <section className="glass-strong rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-amber-300" />
            <div>
              <h3 className="font-display text-xl font-semibold text-white">WhatsApp / Copy-Ready Report</h3>
              <p className="text-xs text-slate-400">Strict class order: 9A → 9B → 10A → 10B • Roll numbers ascending</p>
            </div>
          </div>
          <button type="button" onClick={copy} disabled={copying} className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl font-semibold text-sm bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-900/30 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-60 disabled:cursor-not-allowed">
            {copied ? <CheckCircle2 size={18} /> : <Copy size={18} />} {copying ? 'Preparing report...' : (copied ? 'Copied!' : 'Copy / Share Ordered Report')}
          </button>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#071022] p-4 overflow-auto">
          <pre className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-100 font-mono">{reportText}</pre>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {displayClasses.map((c) => {
          const r = byClass[c.className];
          const abs = sortRolls(r?.absentRollNumbers || []);
          return (
            <div key={c.className} className="glass rounded-xl p-4">
              <div className="flex items-center justify-between gap-3 mb-2">
                <div><span className="font-display font-bold gold-text text-lg">{c.className}</span> <span className="text-slate-400 text-sm">{c.teacherName}</span></div>
                {r ? <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-emerald-300">Marked</span> : <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-300">Pending</span>}
              </div>
              <div className="text-sm text-slate-300 mb-2"><span className="text-slate-400">Present:</span> <span className="text-emerald-300 font-semibold">{r ? r.presentCount : '-'}</span> <span className="text-slate-600 mx-2">|</span> <span className="text-slate-400">Absent:</span> <span className="text-rose-300 font-semibold">{r ? r.absentCount : '-'}</span> <span className="text-slate-600 mx-2">|</span> <span className="text-slate-400">Total:</span> <span className="text-slate-100 font-semibold">{getActiveTotal(c)}</span></div>
              <p className="text-[11px] text-slate-400 mb-1">Absent Roll No &amp; Name (ascending):</p>
              <p className="text-sm font-mono text-rose-200 break-words">{r ? formatAbsentRolls(c.className, abs, rosters[c.className]) : 'Not marked'}</p>
              {formatLeftRolls(getClassDef(c.className)) && (
                <p className="mt-1 text-[11px] text-amber-200/80">Left (not counted): <span className="font-mono">{formatLeftRolls(getClassDef(c.className))}</span></p>
              )}
            </div>
          );
        })}
      </section>

      <section className="glass rounded-2xl p-5 sm:p-6">
        <h3 className="font-display text-lg font-semibold text-white mb-1">Roll No &rarr; Student Name</h3>
        <p className="text-xs text-slate-400 mb-4">Principal / Computer Operator reference roster with LEFT rolls marked.</p>
        <div className="space-y-5">
          {displayClasses.map((c) => (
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
    </div>
  );
}
