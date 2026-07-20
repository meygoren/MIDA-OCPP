import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../lib/api';
import { useProfile } from '../contexts/ProfileContext';

export default function Customers() {
  const { profile } = useProfile();
  const canEdit = profile?.role === 'admin' || profile?.role === 'operator';
  const [customers, setCustomers] = useState([]);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ customer_id: '', name: '', contact_name: '', email: '', phone: '', address: '', notes: '' });

  const load = () => api.get('/customers').then(setCustomers).catch((err) => setError(err.message));
  useEffect(load, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await api.post('/customers', form);
      setForm({ customer_id: '', name: '', contact_name: '', email: '', phone: '', address: '', notes: '' });
      setShowForm(false);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-text-primary">Customers</h1>
        {canEdit && (
          <button
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 text-sm bg-accent text-white rounded-lg px-3 py-1.5"
          >
            <Plus size={16} /> New Customer
          </button>
        )}
      </div>

      {error && <div className="text-sm text-status-faulted mb-4">{error}</div>}

      {showForm && (
        <form onSubmit={handleAdd} className="bg-bg-secondary border border-border rounded-card p-4 mb-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input required placeholder="Customer ID (slug)" value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })} className="bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm" />
          <input required placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm" />
          <input placeholder="Contact name" value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} className="bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm" />
          <input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm" />
          <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm" />
          <input placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm" />
          <textarea placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="sm:col-span-2 bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm" rows={2} />
          <button type="submit" className="sm:col-span-2 bg-accent text-white rounded-lg py-1.5 text-sm">
            Save
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {customers.map((c) => (
          <div key={c.customer_id} className="bg-bg-secondary border border-border rounded-card p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="font-medium text-text-primary">{c.name}</div>
              <span className="text-xs uppercase text-text-muted">{c.status}</span>
            </div>
            <div className="text-sm text-text-muted space-y-0.5">
              {c.contact_name && <div>{c.contact_name}</div>}
              {c.email && <div>{c.email}</div>}
              {c.phone && <div>{c.phone}</div>}
              {c.address && <div>{c.address}</div>}
              {c.notes && <div className="mt-1 italic">{c.notes}</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
