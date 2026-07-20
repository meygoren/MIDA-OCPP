import { Fragment, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { api } from '../lib/api';
import StatusBadge from '../components/StatusBadge';
import MeterChart from '../components/MeterChart';
import CommandPanel from '../components/CommandPanel';
import { useProfile } from '../contexts/ProfileContext';
import { formatDateTime, formatRelative, formatDuration } from '../lib/time';

const TABS = ['Overview', 'Sessions', 'Meter Data', 'Config', 'Logs', 'Firmware'];

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between py-2 border-b border-border last:border-b-0">
      <span className="text-text-muted text-sm">{label}</span>
      <span className="text-sm text-text-primary">{value ?? '—'}</span>
    </div>
  );
}

function OverviewTab({ charger, meterValues }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="bg-bg-secondary border border-border rounded-card p-4">
        <h2 className="text-sm font-semibold text-text-primary mb-2">Details</h2>
        <InfoRow label="Vendor" value={charger.vendor} />
        <InfoRow label="Serial number" value={charger.serial_number} />
        <InfoRow label="Location" value={charger.location_label} />
        <InfoRow label="Connectors" value={charger.connector_count} />
        <InfoRow label="Live connection" value={charger.connected ? 'Connected' : 'Not connected'} />
        <InfoRow label="Last heartbeat" value={formatRelative(charger.last_heartbeat)} />
        <InfoRow label="Last seen" value={formatDateTime(charger.last_seen)} />
      </div>

      <div className="bg-bg-secondary border border-border rounded-card p-4">
        <h2 className="text-sm font-semibold text-text-primary mb-2">Recent Energy Readings</h2>
        <MeterChart data={meterValues} unit={meterValues[0]?.unit} />
      </div>
    </div>
  );
}

function SessionsTab({ chargerId }) {
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    api.get(`/sessions?charger_id=${chargerId}`).then(setSessions).catch(() => setSessions([]));
  }, [chargerId]);

  return (
    <div className="bg-bg-secondary border border-border rounded-card overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-text-muted border-b border-border">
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
              <td colSpan={7} className="px-4 py-6 text-center text-text-muted">
                No sessions found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

const MEASURANDS = ['Energy.Active.Import.Register', 'Power.Active.Import'];

function MeterDataTab({ chargerId }) {
  const [measurand, setMeasurand] = useState(MEASURANDS[0]);
  const [rows, setRows] = useState([]);

  useEffect(() => {
    api
      .get(`/chargers/${chargerId}/meter-values?measurand=${encodeURIComponent(measurand)}`)
      .then(setRows)
      .catch(() => setRows([]));
  }, [chargerId, measurand]);

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <label className="text-sm text-text-muted">Measurand</label>
        <select
          value={measurand}
          onChange={(e) => setMeasurand(e.target.value)}
          className="bg-bg-secondary border border-border rounded-lg px-3 py-1.5 text-sm"
        >
          {MEASURANDS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-bg-secondary border border-border rounded-card p-4 mb-4">
        <MeterChart data={rows} unit={rows[0]?.unit} />
      </div>

      <div className="bg-bg-secondary border border-border rounded-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-text-muted border-b border-border">
              <th className="px-4 py-2">Timestamp</th>
              <th className="px-4 py-2">Value</th>
              <th className="px-4 py-2">Unit</th>
              <th className="px-4 py-2">Context</th>
            </tr>
          </thead>
          <tbody>
            {[...rows].reverse().map((r) => (
              <tr key={r.id} className="border-b border-border last:border-b-0">
                <td className="px-4 py-2">{formatDateTime(r.timestamp)}</td>
                <td className="px-4 py-2">{r.value}</td>
                <td className="px-4 py-2">{r.unit || '—'}</td>
                <td className="px-4 py-2">{r.context || '—'}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-text-muted">
                  No readings for this measurand yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ConfigTab({ chargerId }) {
  const { profile } = useProfile();
  const canEdit = profile?.role === 'admin' || profile?.role === 'operator';
  const [keys, setKeys] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [edits, setEdits] = useState({});

  const fetchConfig = async () => {
    setLoading(true);
    setError('');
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

  if (!canEdit) {
    return <div className="text-sm text-text-muted">Only admins and operators can read or change configuration.</div>;
  }

  return (
    <div>
      <button onClick={fetchConfig} disabled={loading} className="bg-accent text-white rounded-lg px-3 py-1.5 text-sm mb-4">
        {loading ? 'Fetching…' : 'Get Configuration'}
      </button>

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
    </div>
  );
}

function LogsTab({ chargerId }) {
  const [logs, setLogs] = useState([]);
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    api.get(`/logs?charger_id=${chargerId}`).then(setLogs).catch(() => setLogs([]));
  }, [chargerId]);

  return (
    <div className="bg-bg-secondary border border-border rounded-card overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-text-muted border-b border-border">
            <th className="px-4 py-2">Timestamp</th>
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
                <td className="px-4 py-2 uppercase">{log.direction === 'incoming' ? 'IN' : 'OUT'}</td>
                <td className="px-4 py-2">{log.action || '—'}</td>
                <td className="px-4 py-2 text-text-muted">{log.message_id}</td>
              </tr>
              {expandedId === log.id && (
                <tr className="border-b border-border last:border-b-0">
                  <td colSpan={4} className="px-4 py-3 bg-bg-tertiary">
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
              <td colSpan={4} className="px-4 py-6 text-center text-text-muted">
                No log entries found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function FirmwareTab({ chargerId }) {
  const [updates, setUpdates] = useState([]);

  useEffect(() => {
    api.get(`/chargers/${chargerId}/firmware-updates`).then(setUpdates).catch(() => setUpdates([]));
  }, [chargerId]);

  return (
    <div className="bg-bg-secondary border border-border rounded-card overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-text-muted border-b border-border">
            <th className="px-4 py-2">Requested</th>
            <th className="px-4 py-2">Firmware URL</th>
            <th className="px-4 py-2">Status</th>
            <th className="px-4 py-2">Updated</th>
          </tr>
        </thead>
        <tbody>
          {updates.map((u) => (
            <tr key={u.id} className="border-b border-border last:border-b-0">
              <td className="px-4 py-2">{formatDateTime(u.requested_at)}</td>
              <td className="px-4 py-2 break-all">{u.firmware_url}</td>
              <td className="px-4 py-2 capitalize">{u.status}</td>
              <td className="px-4 py-2">{formatDateTime(u.status_updated)}</td>
            </tr>
          ))}
          {updates.length === 0 && (
            <tr>
              <td colSpan={4} className="px-4 py-6 text-center text-text-muted">
                No firmware updates pushed yet. Use "Push Firmware" above.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default function ChargerDetail() {
  const { chargerId } = useParams();
  const [charger, setCharger] = useState(null);
  const [meterValues, setMeterValues] = useState([]);
  const [activeTab, setActiveTab] = useState('Overview');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/chargers/${chargerId}`).then(setCharger).catch((err) => setError(err.message));
    api
      .get(`/chargers/${chargerId}/meter-values`)
      .then(setMeterValues)
      .catch(() => setMeterValues([]));
  }, [chargerId]);

  if (error) return <div className="text-status-faulted text-sm">{error}</div>;
  if (!charger) return <div className="text-text-muted text-sm">Loading…</div>;

  return (
    <div>
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-text-muted hover:text-text-primary mb-4">
        <ArrowLeft size={16} /> Back to dashboard
      </Link>

      <div className="flex items-start justify-between mb-4">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">{charger.charger_id}</h1>
          <div className="text-sm text-text-muted">
            {charger.model || 'Unknown model'} · Firmware {charger.firmware_version || '—'}
          </div>
        </div>
        <StatusBadge status={charger.status} />
      </div>

      <div className="mb-6">
        <CommandPanel chargerId={charger.charger_id} />
      </div>

      <div className="flex gap-2 border-b border-border mb-6 overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-2 text-sm whitespace-nowrap ${
              tab === activeTab
                ? 'text-text-primary border-b-2 border-accent font-medium'
                : 'text-text-muted hover:text-text-primary'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'Overview' && <OverviewTab charger={charger} meterValues={meterValues} />}
      {activeTab === 'Sessions' && <SessionsTab chargerId={charger.charger_id} />}
      {activeTab === 'Meter Data' && <MeterDataTab chargerId={charger.charger_id} />}
      {activeTab === 'Config' && <ConfigTab chargerId={charger.charger_id} />}
      {activeTab === 'Logs' && <LogsTab chargerId={charger.charger_id} />}
      {activeTab === 'Firmware' && <FirmwareTab chargerId={charger.charger_id} />}
    </div>
  );
}
