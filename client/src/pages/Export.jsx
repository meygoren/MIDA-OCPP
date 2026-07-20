import { useState } from 'react';
import { Download } from 'lucide-react';
import { api } from '../lib/api';

async function downloadCsv(path, filename) {
  const csv = await api.get(path);
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Export() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState('');

  const buildParams = () => {
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    return params.toString();
  };

  const handleExport = async (type) => {
    try {
      await downloadCsv(`/export/${type}.csv?${buildParams()}`, `${type}.csv`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <h1 className="text-xl font-semibold text-text-primary mb-6">Export Data</h1>

      <div className="bg-bg-secondary border border-border rounded-card p-4 max-w-lg">
        <div className="flex flex-wrap gap-3 mb-4">
          <div>
            <label className="block text-xs text-text-muted mb-1">From</label>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-text-muted mb-1">To</label>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm"
            />
          </div>
        </div>

        {error && <div className="text-sm text-status-faulted mb-3">{error}</div>}

        <div className="flex gap-3">
          <button
            onClick={() => handleExport('sessions')}
            className="inline-flex items-center gap-2 text-sm bg-accent text-white rounded-lg px-3 py-1.5"
          >
            <Download size={16} /> Sessions CSV
          </button>
          <button
            onClick={() => handleExport('logs')}
            className="inline-flex items-center gap-2 text-sm bg-bg-tertiary border border-border rounded-lg px-3 py-1.5"
          >
            <Download size={16} /> Logs CSV
          </button>
        </div>
      </div>
    </div>
  );
}
