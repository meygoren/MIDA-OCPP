import { Fragment, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/time';

export default function Logs() {
  const [logs, setLogs] = useState([]);
  const [chargers, setChargers] = useState([]);
  const [chargerId, setChargerId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/chargers').then(setChargers).catch(() => setChargers([]));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (chargerId) params.set('charger_id', chargerId);
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    api
      .get(`/logs?${params.toString()}`)
      .then(setLogs)
      .catch((err) => setError(err.message));
  }, [chargerId, from, to]);

  return (
    <div>
      <h1 className="text-xl font-semibold text-text-primary mb-6">Logs</h1>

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
              <th className="px-4 py-2">Timestamp</th>
              <th className="px-4 py-2">Charger</th>
              <th className="px-4 py-2">Direction</th>
              <th className="px-4 py-2">Action</th>
              <th className="px-4 py-2">Message ID</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <Fragment key={log.id}>
                <tr
                  className="border-b border-border last:border-b-0 cursor-pointer hover:bg-bg-tertiary"
                  onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}
                >
                  <td className="px-4 py-2">{formatDateTime(log.created_at)}</td>
                  <td className="px-4 py-2">{log.charger_id}</td>
                  <td className="px-4 py-2 uppercase">{log.direction === 'incoming' ? 'IN' : 'OUT'}</td>
                  <td className="px-4 py-2">{log.action || '—'}</td>
                  <td className="px-4 py-2 text-text-muted">{log.message_id}</td>
                </tr>
                {expandedId === log.id && (
                  <tr className="border-b border-border last:border-b-0">
                    <td colSpan={5} className="px-4 py-3 bg-bg-tertiary">
                      <pre className="text-xs whitespace-pre-wrap break-all text-text-muted">
                        {JSON.stringify(log.payload, null, 2)}
                      </pre>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-text-muted">
                  No log entries found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
