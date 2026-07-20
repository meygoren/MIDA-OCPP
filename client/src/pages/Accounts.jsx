import { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { api } from '../lib/api';
import { useProfile } from '../contexts/ProfileContext';
import { formatDateTime } from '../lib/time';

const ROLES = ['admin', 'operator', 'viewer'];

function ChargerAccessPanel({ user, onClose }) {
  const [chargers, setChargers] = useState([]);
  const [assigned, setAssigned] = useState([]);

  useEffect(() => {
    api.get('/chargers').then(setChargers).catch(() => setChargers([]));
    api.get(`/admin/users/${user.id}/chargers`).then(setAssigned).catch(() => setAssigned([]));
  }, [user.id]);

  const toggle = (chargerId) => {
    setAssigned((prev) => (prev.includes(chargerId) ? prev.filter((id) => id !== chargerId) : [...prev, chargerId]));
  };

  const save = async () => {
    await api.put(`/admin/users/${user.id}/chargers`, { charger_ids: assigned });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-40 flex justify-end">
      <div className="w-full max-w-sm bg-bg-secondary border-l border-border h-full p-4 overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-text-primary">Charger access — {user.email}</h2>
          <button onClick={onClose} className="text-text-muted">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-2">
          {chargers.map((c) => (
            <label key={c.charger_id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={assigned.includes(c.charger_id)} onChange={() => toggle(c.charger_id)} />
              {c.charger_id} <span className="text-text-muted">{c.location_label}</span>
            </label>
          ))}
        </div>
        <button onClick={save} className="mt-4 w-full bg-accent text-white rounded-lg py-1.5 text-sm">
          Save Access
        </button>
      </div>
    </div>
  );
}

export default function Accounts() {
  const { profile: currentProfile } = useProfile();
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ email: '', password: '', full_name: '', role: 'viewer' });
  const [panelUser, setPanelUser] = useState(null);

  const load = () => api.get('/admin/users').then(setUsers).catch((err) => setError(err.message));
  useEffect(load, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/users', form);
      setForm({ email: '', password: '', full_name: '', role: 'viewer' });
      setShowForm(false);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const changeRole = async (user, role) => {
    await api.put(`/admin/users/${user.id}`, { ...user, role });
    load();
  };

  const remove = async (user) => {
    await api.delete(`/admin/users/${user.id}`);
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-text-primary">Accounts</h1>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 text-sm bg-accent text-white rounded-lg px-3 py-1.5"
        >
          <Plus size={16} /> New User
        </button>
      </div>

      {error && <div className="text-sm text-status-faulted mb-4">{error}</div>}

      {showForm && (
        <form onSubmit={handleAdd} className="bg-bg-secondary border border-border rounded-card p-4 mb-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm" />
          <input required type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm" />
          <input placeholder="Full name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm" />
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm">
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <button type="submit" className="sm:col-span-4 bg-accent text-white rounded-lg py-1.5 text-sm">
            Create Account
          </button>
        </form>
      )}

      <div className="bg-bg-secondary border border-border rounded-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-text-muted border-b border-border">
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Email</th>
              <th className="px-4 py-2">Role</th>
              <th className="px-4 py-2">Created</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-border last:border-b-0 cursor-pointer hover:bg-bg-tertiary" onClick={() => setPanelUser(u)}>
                <td className="px-4 py-2">{u.full_name || '—'}</td>
                <td className="px-4 py-2">{u.email}</td>
                <td className="px-4 py-2" onClick={(e) => e.stopPropagation()}>
                  <select
                    value={u.role}
                    onChange={(e) => changeRole(u, e.target.value)}
                    className="bg-bg-tertiary border border-border rounded-lg px-2 py-1 text-xs"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-2 text-text-muted">{formatDateTime(u.created_at)}</td>
                <td className="px-4 py-2 text-right" onClick={(e) => e.stopPropagation()}>
                  {u.id !== currentProfile?.id && (
                    <button onClick={() => remove(u)} className="text-text-muted hover:text-status-faulted">
                      <Trash2 size={16} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {panelUser && <ChargerAccessPanel user={panelUser} onClose={() => setPanelUser(null)} />}
    </div>
  );
}
