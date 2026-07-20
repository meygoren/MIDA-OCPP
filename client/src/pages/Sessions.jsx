import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { api } from '../lib/api';
import { formatDateTime, formatDuration } from '../lib/time';

export default function Sessions() {
  const [sessions, setSessions] = useState([]);
  const [chargers, setChargers] = useState([]);
  const [chargerId, setChargerId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/chargers').then(setChargers).catch(() => setChargers([]));
  }, []);

  const load = () => {
    const params = new URLSearchParams();
    if (chargerId) params.set('charger_id', chargerId);
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    api
      .get(`/sessions?${params.toString()}`)
      .then(setSessions)
      .catch((err) => setError(err.message));
  };

  useEffect(load, [chargerId, from, to]);

  const handleExport = async () => {
    const params = new URLSearchParams();
    if (chargerId) params.set('charger_id', chargerId);
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const csv = await api.get(`/export/sessions.csv?${params.toString()}`);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sessions.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-text-primary">Sessions</h1>
        <button
          onClick={handleExport}
          className="inline-flex items-center gap-2 text-sm bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 hover:bg-bg-secondary"
        >
          <Download size={16} /> Export CSV
        </button>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <select
          value={chargerId}
          onChange={(e) => setChargerId(e.target.value)}
          className="bg-bg-secondary border border-border rounded-lg px-3 py-1.5 text-sm"
        >
          <option value="">All chargers</option>
          {chargers.map((c) => (
            <option key={c.charger_id} value={c.charger_id}>
              {c.charger_id}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="bg-bg-secondary border border-border rounded-lg px-3 py-1.5 text-sm"
        />
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="bg-bg-secondary border border-border rounded-lg px-3 py-1.5 text-sm"
        />
      </div>

      {error && <div className="text-sm text-status-faulted mb-4">{error}</div>}

      <div className="bg-bg-secondary border border-border rounded-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-text-muted border-b border-border">
              <th className="px-4 py-2">Charger</th>
              <th className="px-4 py-2">Transaction</th>
              <th className="px-4 py-2">Start</th>
              <th className="px-4 py-2">Stop</th>
              <th className="px-4 py-2">Duration</th>
              <th className="px-4 py-2">kWh</th>
              <th className="px-4 py-2">ID Tag</th>
              <th className="px-4 py-2">Stop Reason</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((s) => (
              <tr key={s.id} className="border-b border-border last:border-b-0">
                <td className="px-4 py-2">{s.charger_id}</td>
                <td className="px-4 py-2">{s.transaction_id}</td>
                <td className="px-4 py-2">{formatDateTime(s.start_time)}</td>
                <td className="px-4 py-2">{s.stop_time ? formatDateTime(s.stop_time) : 'In progress'}</td>
                <td className="px-4 py-2">{formatDuration(s.start_time, s.stop_time)}</td>
                <td className="px-4 py-2">{s.energy_kwh != null ? Number(s.energy_kwh).toFixed(2) : '—'}</td>
                <td className="px-4 py-2">{s.id_tag || '—'}</td>
                <td className="px-4 py-2">{s.stop_reason || '—'}</td>
              </tr>
            ))}
            {sessions.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-text-muted">
                  No sessions found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
