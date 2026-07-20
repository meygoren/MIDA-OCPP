import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useProfile } from '../contexts/ProfileContext';

export default function OcppConfig() {
  const { profile } = useProfile();
  const canEdit = profile?.role === 'admin' || profile?.role === 'operator';
  const [chargers, setChargers] = useState([]);
  const [chargerId, setChargerId] = useState('');
  const [keys, setKeys] = useState(null);
  const [edits, setEdits] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/chargers').then((data) => {
      setChargers(data);
      if (data.length > 0) setChargerId(data[0].charger_id);
    });
  }, []);

  const fetchConfig = async () => {
    if (!chargerId) return;
    setLoading(true);
    setError('');
    setKeys(null);
    try {
      const result = await api.post(`/commands/${chargerId}/get-configuration`, {});
      setKeys(result.configurationKey || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const saveKey = async (key) => {
    try {
      await api.post(`/commands/${chargerId}/change-configuration`, { key, value: edits[key] });
      fetchConfig();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <h1 className="text-xl font-semibold text-text-primary mb-6">OCPP Config</h1>

      {!canEdit ? (
        <div className="text-sm text-text-muted">Only admins and operators can read or change charger configuration.</div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <select
              value={chargerId}
              onChange={(e) => {
                setChargerId(e.target.value);
                setKeys(null);
              }}
              className="bg-bg-secondary border border-border rounded-lg px-3 py-1.5 text-sm"
            >
              {chargers.map((c) => (
                <option key={c.charger_id} value={c.charger_id}>
                  {c.charger_id}
                </option>
              ))}
            </select>
            <button onClick={fetchConfig} disabled={loading || !chargerId} className="bg-accent text-white rounded-lg px-3 py-1.5 text-sm">
              {loading ? 'Fetching…' : 'Get Configuration'}
            </button>
          </div>

          {error && <div className="text-sm text-status-faulted mb-4">{error}</div>}

          {keys && (
            <div className="bg-bg-secondary border border-border rounded-card overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-text-muted border-b border-border">
                    <th className="px-4 py-2">Key</th>
                    <th className="px-4 py-2">Value</th>
                    <th className="px-4 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {keys.map((k) => (
                    <tr key={k.key} className="border-b border-border last:border-b-0">
                      <td className="px-4 py-2 font-mono">{k.key}</td>
                      <td className="px-4 py-2">
                        <input
                          disabled={k.readonly}
                          defaultValue={k.value}
                          onChange={(e) => setEdits({ ...edits, [k.key]: e.target.value })}
                          className="bg-bg-tertiary border border-border rounded-lg px-2 py-1 text-sm w-full disabled:opacity-50"
                        />
                      </td>
                      <td className="px-4 py-2 text-right">
                        {!k.readonly && (
                          <button onClick={() => saveKey(k.key)} className="text-xs bg-accent text-white rounded-lg px-2 py-1">
                            Save
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {keys.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-4 py-6 text-center text-text-muted">
                        Charger returned no configuration keys.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
