import { Routes, Route, Navigate } from 'react-router-dom';
import { useProfile } from './contexts/ProfileContext';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ChargerDetail from './pages/ChargerDetail';
import Sessions from './pages/Sessions';
import Logs from './pages/Logs';
import RfidTags from './pages/RfidTags';
import Issues from './pages/Issues';
import OcppConfig from './pages/OcppConfig';
import ExportPage from './pages/Export';
import Customers from './pages/Customers';
import Accounts from './pages/Accounts';
import Settings from './pages/Settings';

function Layout({ children }) {
  return (
    <div className="flex h-full min-h-screen bg-bg-primary">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-[1280px] mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}

function Protected({ children, adminOnly = false }) {
  const { session, profile, loading } = useProfile();

  if (loading) return <div className="p-6 text-text-muted">Loading…</div>;
  if (!session) return <Navigate to="/login" replace />;
  if (adminOnly && profile && profile.role !== 'admin') return <Navigate to="/" replace />;

  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Protected><Dashboard /></Protected>} />
      <Route path="/charger/:chargerId" element={<Protected><ChargerDetail /></Protected>} />
      <Route path="/sessions" element={<Protected><Sessions /></Protected>} />
      <Route path="/logs" element={<Protected><Logs /></Protected>} />
      <Route path="/rfid" element={<Protected><RfidTags /></Protected>} />
      <Route path="/issues" element={<Protected><Issues /></Protected>} />
      <Route path="/ocpp-config" element={<Protected><OcppConfig /></Protected>} />
      <Route path="/export" element={<Protected><ExportPage /></Protected>} />
      <Route path="/customers" element={<Protected><Customers /></Protected>} />
      <Route path="/settings" element={<Protected><Settings /></Protected>} />
      <Route path="/accounts" element={<Protected adminOnly><Accounts /></Protected>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
