import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { useProfile } from '../contexts/ProfileContext';

export default function RfidTags() {
  const { profile } = useProfile();
  const canEdit = profile?.role === 'admin' || profile?.role === 'operator';
  const [tags, setTags] = useState([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ id_tag: '', label: '', notes: '' });
  const [showForm, setShowForm] = useState(false);

  const load = () => api.get('/rfid').then(setTags).catch((err) => setError(err.message));
  useEffect(load, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await api.post('/rfid', form);
      setForm({ id_tag: '', label: '', notes: '' });
      setShowForm(false);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleStatus = async (tag) => {
    await api.put(`/rfid/${tag.id}`, { ...tag, status: tag.status === 'active' ? 'blocked' : 'active' });
    load();
  };

  const remove = async (tag) => {
    await api.delete(`/rfid/${tag.id}`);
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-text-primary">RFID Tags</h1>
        {canEdit && (
          <button
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 text-sm bg-accent text-white rounded-lg px-3 py-1.5"
          >
            <Plus size={16} /> New Tag
          </button>
        )}
      </div>

      {error && <div className="text-sm text-status-faulted mb-4">{error}</div>}

      {showForm && (
        <form onSubmit={handleAdd} className="bg-bg-secondary border border-border rounded-card p-4 mb-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            required
            placeholder="Tag ID"
            value={form.id_tag}
            onChange={(e) => setForm({ ...form, id_tag: e.target.value })}
            className="bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm"
          />
          <input
            placeholder="Label"
            value={form.label}
            onChange={(e) => setForm({ ...form, label: e.target.value })}
            className="bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm"
          />
          <input
            placeholder="Notes"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm"
          />
          <button type="submit" className="sm:col-span-3 bg-accent text-white rounded-lg py-1.5 text-sm">
            Save
          </button>
        </form>
      )}

      <div className="bg-bg-secondary border border-border rounded-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-text-muted border-b border-border">
              <th className="px-4 py-2">Tag ID</th>
              <th className="px-4 py-2">Label</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Notes</th>
              {canEdit && <th className="px-4 py-2" />}
            </tr>
          </thead>
          <tbody>
            {tags.map((tag) => (
              <tr key={tag.id} className="border-b border-border last:border-b-0">
                <td className="px-4 py-2 font-mono">{tag.id_tag}</td>
                <td className="px-4 py-2">{tag.label || '—'}</td>
                <td className="px-4 py-2">
                  {canEdit ? (
                    <button
                      onClick={() => toggleStatus(tag)}
                      className={tag.status === 'active' ? 'text-status-online' : 'text-status-faulted'}
                    >
                      {tag.status}
                    </button>
                  ) : (
                    tag.status
                  )}
                </td>
                <td className="px-4 py-2 text-text-muted">{tag.notes || '—'}</td>
                {canEdit && (
                  <td className="px-4 py-2 text-right">
                    <button onClick={() => remove(tag)} className="text-text-muted hover:text-status-faulted">
                      <Trash2 size={16} />
                    </button>
                  </td>
                )}
              </tr>
            ))}
            {tags.length === 0 && (
              <tr>
                <td colSpan={canEdit ? 5 : 4} className="px-4 py-6 text-center text-text-muted">
                  No RFID tags recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
