import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../lib/api';
import { useProfile } from '../contexts/ProfileContext';
import { formatDateTime } from '../lib/time';

const PRIORITIES = ['low', 'medium', 'high'];
const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];

function IssueSettings() {
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    api.get('/issues/settings').then(setSettings).catch(() => setSettings({}));
  }, []);

  if (!settings) return null;

  const update = (field, value) => setSettings({ ...settings, [field]: value });

  const save = async () => {
    await api.put('/issues/settings', settings);
  };

  return (
    <div className="bg-bg-secondary border border-border rounded-card p-4 mb-6">
      <h2 className="text-sm font-semibold text-text-primary mb-3">Email Alert Settings</h2>
      <div className="space-y-2">
        {PRIORITIES.map((p) => (
          <div key={p} className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={!!settings[`${p}_enabled`]}
              onChange={(e) => update(`${p}_enabled`, e.target.checked)}
            />
            <span className="capitalize text-sm w-16 text-text-primary">{p}</span>
            <input
              placeholder="comma-separated emails"
              value={(settings[`${p}_emails`] || []).join(', ')}
              onChange={(e) =>
                update(
                  `${p}_emails`,
                  e.target.value.split(',').map((v) => v.trim()).filter(Boolean)
                )
              }
              className="flex-1 bg-bg-tertiary border border-border rounded-lg px-3 py-1 text-sm"
            />
          </div>
        ))}
      </div>
      <button onClick={save} className="mt-3 bg-accent text-white rounded-lg px-3 py-1.5 text-sm">
        Save Settings
      </button>
    </div>
  );
}

export default function Issues() {
  const { profile } = useProfile();
  const canEdit = profile?.role === 'admin' || profile?.role === 'operator';
  const [issues, setIssues] = useState([]);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ category: 'charger', title: '', description: '', priority: 'medium' });

  const load = () => api.get('/issues').then(setIssues).catch((err) => setError(err.message));
  useEffect(load, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await api.post('/issues', form);
      setForm({ category: 'charger', title: '', description: '', priority: 'medium' });
      setShowForm(false);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const updateStatus = async (issue, status) => {
    await api.put(`/issues/${issue.id}`, { ...issue, status });
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-text-primary">Issues</h1>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 text-sm bg-accent text-white rounded-lg px-3 py-1.5"
        >
          <Plus size={16} /> New Issue
        </button>
      </div>

      {profile?.role === 'admin' && <IssueSettings />}

      {error && <div className="text-sm text-status-faulted mb-4">{error}</div>}

      {showForm && (
        <form onSubmit={handleAdd} className="bg-bg-secondary border border-border rounded-card p-4 mb-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm"
            >
              <option value="charger">Charger</option>
              <option value="operations">Operations</option>
              <option value="other">Other</option>
            </select>
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              className="bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm"
            />
          </div>
          <textarea
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm"
            rows={3}
          />
          <button type="submit" className="bg-accent text-white rounded-lg px-3 py-1.5 text-sm">
            Submit
          </button>
        </form>
      )}

      <div className="space-y-3">
        {issues.map((issue) => (
          <div key={issue.id} className="bg-bg-secondary border border-border rounded-card p-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-medium text-text-primary">{issue.title}</div>
                <div className="text-xs text-text-muted uppercase mt-0.5">
                  {issue.category} · priority: {issue.priority}
                </div>
              </div>
              {canEdit ? (
                <select
                  value={issue.status}
                  onChange={(e) => updateStatus(issue, e.target.value)}
                  className="bg-bg-tertiary border border-border rounded-lg px-2 py-1 text-xs"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-xs text-text-muted">{issue.status}</span>
              )}
            </div>
            {issue.description && <p className="text-sm text-text-muted mt-2">{issue.description}</p>}
            <div className="text-xs text-text-muted mt-2">
              {issue.reporter_name} · {formatDateTime(issue.created_at)}
            </div>
          </div>
        ))}
        {issues.length === 0 && <div className="text-sm text-text-muted">No issues reported.</div>}
      </div>
    </div>
  );
}
