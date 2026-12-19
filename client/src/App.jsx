import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ClassAttendance from './pages/ClassAttendance.jsx';
import HistoryPage from './pages/HistoryPage.jsx';
import ReportPage from './pages/ReportPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import { useAuth } from './context/AuthContext.jsx';

function SessionLoader() {
  return (
    <div className="app-bg min-h-screen flex items-center justify-center text-slate-200">
      <div className="glass rounded-2xl px-6 py-5 text-center">
        <div className="h-10 w-10 rounded-full border-2 border-amber-400/40 border-t-amber-300 animate-spin mx-auto mb-3" />
        <p className="text-sm text-slate-300">Loading secure session...</p>
      </div>
    </div>
  );
}

function RequireAuth({ children }) {
  const { profile } = useAuth();
  const location = useLocation();
  if (!profile) return <Navigate to="/login" replace state={{ from: location }} />;
  return children;
}

export default function App() {
  const { profile, loading } = useAuth();

  if (loading) return <SessionLoader />;

  return (
    <Routes>
      <Route path="/login" element={profile ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route element={<RequireAuth><Layout><Outlet /></Layout></RequireAuth>}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/class/:className" element={<ClassAttendance />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/report" element={<ReportPage />} />
      </Route>
      <Route path="*" element={<Navigate to={profile ? '/' : '/login'} replace />} />
    </Routes>
  );
}
