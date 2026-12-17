import { NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, History, GraduationCap } from 'lucide-react';
import { useState } from 'react';

const SCHOOL = 'Suman High School - 22 (English Medium)';
const PRINCIPAL = 'Shivkumar Siddappa Biradar';
const YEAR = '2026–27';

const navItems = [
  { to: '/', label: 'All', sub: 'Dashboard', icon: LayoutDashboard },
  { to: '/class/9A', label: '9A', sub: "Shraddha Ma'am", icon: GraduationCap },
  { to: '/class/9B', label: '9B', sub: "Sejal Ma'am", icon: GraduationCap },
  { to: '/class/10A', label: '10A', sub: "Jayshree Ma'am", icon: GraduationCap },
  { to: '/class/10B', label: '10B', sub: 'Praful Sir', icon: GraduationCap },
  { to: '/history', label: 'History', sub: 'Records', icon: History },
];

export default function Layout({ children }) {
  const [logoOk, setLogoOk] = useState(true);
  const location = useLocation();

  return (
    <div className="app-bg min-h-screen text-slate-100 flex flex-col overflow-x-hidden">
      <header className="no-print relative border-b border-white/10">
        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/5 via-transparent to-amber-500/5 pointer-events-none" />
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3.5 sm:py-5">
          <div className="flex items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 sm:gap-5 min-w-0 flex-1">
              <div className="relative flex-shrink-0">
                <div className="absolute -inset-1 rounded-full bg-gradient-to-br from-cyan-400/40 via-purple-400/30 to-amber-400/40 blur-sm" />
                <div className="relative h-12 w-12 sm:h-20 sm:w-20 rounded-full bg-white/95 p-1 sm:p-1.5 ring-2 ring-amber-400/60 shadow-glow overflow-hidden flex items-center justify-center">
                  {logoOk ? (
                    <img
                      src="/smc-logo.png"
                      alt="Surat Mahanagarpalika Emblem"
                      className="h-full w-full object-contain"
                      loading="eager"
                      decoding="async"
                      onError={() => setLogoOk(false)}
                    />
                  ) : (
                    <span className="text-[10px] sm:text-xs font-bold text-[#0a2a5a] leading-tight text-center">SMC</span>
                  )}
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[9px] sm:text-xs tracking-[0.18em] sm:tracking-[0.25em] uppercase text-cyan-300/80 font-medium mb-1 leading-snug">
                  Surat Mahanagarpalika &bull; SMC Education
                </p>
                <h1 className="font-display text-[1.05rem] leading-snug sm:text-3xl lg:text-4xl font-bold sm:leading-tight break-words">
                  <span className="gold-text">{SCHOOL}</span>
                </h1>
                <div className="mt-1.5 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-4 gap-y-0.5 text-[11px] sm:text-sm text-slate-300">
                  <span className="flex items-start sm:items-center gap-1.5 min-w-0">
                    <span className="text-amber-400/80 flex-shrink-0">Principal:</span>
                    <span className="text-slate-100 font-medium leading-snug">{PRINCIPAL}</span>
                  </span>
                  <span className="hidden sm:inline text-slate-600">|</span>
                  <span className="flex items-center gap-1.5">
                    <span className="text-amber-400/80">Academic Year:</span>
                    <span className="text-cyan-200 font-semibold">{YEAR}</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="hidden md:flex flex-col items-end gap-1 flex-shrink-0">
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 text-xs font-medium">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                Smart Attendance System
              </span>
              <span className="text-[11px] text-slate-400 tracking-wide">Luxury Dark &bull; Live &bull; Secure</span>
            </div>
          </div>

          <div className="md:hidden mt-3 flex">
            <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 text-[10px] font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Smart Attendance System
            </span>
          </div>
        </div>
        <div className="accent-line" />
      </header>

      <nav className="no-print sticky top-0 z-40 border-b border-white/5 bg-[#0a1128]/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8">
          <div className="flex items-center gap-1.5 sm:gap-2 py-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `nav-link group relative flex items-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-sm font-medium flex-shrink-0 min-h-[44px] ${
                      isActive
                        ? 'bg-gradient-to-r from-cyan-500/15 via-purple-500/10 to-amber-500/10 text-white border border-amber-400/30 shadow-glow'
                        : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent bg-white/[0.02]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon size={16} className={isActive ? 'text-amber-400' : 'text-slate-400 group-hover:text-cyan-300'} />
                      <span className="flex flex-col leading-none">
                        <span className="font-semibold tracking-wide whitespace-nowrap">{item.label}</span>
                        <span className={`text-[10px] mt-0.5 whitespace-nowrap ${isActive ? 'text-cyan-200/80' : 'text-slate-500'}`}>{item.sub}</span>
                      </span>
                      {isActive && (
                        <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-gradient-to-r from-cyan-400 via-purple-400 to-amber-400" />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
            <div className="ml-auto pl-3 text-[11px] text-slate-500 hidden lg:block flex-shrink-0">
              <span className="text-slate-400">Today:</span>{' '}
              <span className="text-slate-200">{new Date().toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</span>
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 overflow-x-hidden">
        {children}
      </main>

      <footer className="no-print border-t border-white/10 mt-auto">
        <div className="accent-line opacity-60" />
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-5 flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3 text-xs sm:text-sm">
          <p className="text-slate-300 text-center sm:text-left leading-relaxed">
            <span className="text-slate-500">Created by </span>
            <span className="font-semibold gold-text">Harshal Rajput</span>
            <span className="text-slate-400"> | Full-Stack Development in Progress</span>
          </p>
          <p className="text-[10px] sm:text-[11px] text-slate-500 tracking-wide text-center">
            &copy; {YEAR} {SCHOOL}
          </p>
        </div>
      </footer>
    </div>
  );
}
