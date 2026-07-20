import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Clock,
  FileText,
  CreditCard,
  AlertTriangle,
  Sliders,
  Download,
  Building2,
  Settings as SettingsIcon,
  Users,
  ChevronDown,
  Menu,
  X,
} from 'lucide-react';
import { useProfile } from '../contexts/ProfileContext';
import { useCustomer } from '../contexts/CustomerContext';
import { api } from '../lib/api';
import MidaLogo from '../assets/MidaLogo';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/sessions', label: 'Sessions', icon: Clock },
  { to: '/logs', label: 'Logs', icon: FileText },
  { to: '/rfid', label: 'RFID Tags', icon: CreditCard },
  { to: '/issues', label: 'Issues', icon: AlertTriangle, badgeKey: 'issues' },
  { to: '/ocpp-config', label: 'OCPP Config', icon: Sliders },
  { to: '/export', label: 'Export Data', icon: Download },
  { to: '/customers', label: 'Customers', icon: Building2 },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
];

function CustomerSwitcher() {
  const { customers, activeCustomer, setActiveCustomer } = useCustomer();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative px-3 pt-4 pb-2">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-2 bg-bg-tertiary border border-border rounded-full px-3 py-2 text-sm font-medium text-text-primary"
      >
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: activeCustomer.color }} />
        <span className="flex-1 text-left truncate">{activeCustomer.label}</span>
        <ChevronDown size={16} className="text-text-muted" />
      </button>
      {open && (
        <div className="absolute left-3 right-3 mt-1 bg-bg-tertiary border border-border rounded-lg shadow-lg z-20 overflow-hidden">
          {customers.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                setActiveCustomer(c);
                setOpen(false);
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-bg-secondary text-left"
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color }} />
              {c.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Sidebar() {
  const { profile } = useProfile();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openIssueCount, setOpenIssueCount] = useState(0);

  useEffect(() => {
    api
      .get('/issues?status=open')
      .then((rows) => setOpenIssueCount(rows.length))
      .catch(() => setOpenIssueCount(0));
  }, []);

  const items = [...NAV_ITEMS];
  if (profile?.role === 'admin') {
    items.push({ to: '/accounts', label: 'Accounts', icon: Users });
  }

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive ? 'bg-bg-tertiary text-accent-secondary' : 'text-text-muted hover:bg-bg-tertiary hover:text-text-primary'
    }`;

  return (
    <>
      <button
        className="md:hidden fixed top-3 left-3 z-30 p-2 bg-bg-secondary border border-border rounded-lg"
        onClick={() => setMobileOpen(true)}
      >
        <Menu size={20} />
      </button>

      {mobileOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 md:hidden" onClick={() => setMobileOpen(false)} />
      )}

      <aside
        className={`w-64 shrink-0 bg-bg-secondary border-r border-border flex flex-col fixed md:static inset-y-0 left-0 z-40 transform transition-transform md:transform-none ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="flex items-center justify-between px-4 pt-4">
          <MidaLogo className="h-7" />
          <button className="md:hidden text-text-muted" onClick={() => setMobileOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <CustomerSwitcher />

        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {items.map(({ to, label, icon: Icon, end, badgeKey }) => (
            <NavLink key={to} to={to} end={end} className={linkClass} onClick={() => setMobileOpen(false)}>
              <Icon size={18} />
              <span className="flex-1">{label}</span>
              {badgeKey === 'issues' && openIssueCount > 0 && (
                <span className="text-xs font-semibold bg-warning text-bg-primary rounded-full px-1.5 py-0.5">
                  {openIssueCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
