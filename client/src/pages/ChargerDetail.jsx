import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { api } from '../lib/api';
import StatusBadge from '../components/StatusBadge';
import MeterChart from '../components/MeterChart';
import { formatDateTime, formatRelative } from '../lib/time';

const TABS = ['Overview', 'Sessions', 'Meter Data', 'Config', 'Logs', 'Firmware'];

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between py-2 border-b border-border last:border-b-0">
      <span className="text-text-muted text-sm">{label}</span>
      <span className="text-sm text-text-primary">{value ?? '—'}</span>
    </div>
  );
}

export default function ChargerDetail() {
  const { chargerId } = useParams();
  const [charger, setCharger] = useState(null);
  const [meterValues, setMeterValues] = useState([]);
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

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">{charger.charger_id}</h1>
          <div className="text-sm text-text-muted">
            {charger.model || 'Unknown model'} · Firmware {charger.firmware_version || '—'}
          </div>
        </div>
        <StatusBadge status={charger.status} />
      </div>

      <div className="flex gap-2 border-b border-border mb-6">
        {TABS.map((tab) => (
          <div
            key={tab}
            className={`px-3 py-2 text-sm ${
              tab === 'Overview'
                ? 'text-text-primary border-b-2 border-accent font-medium'
                : 'text-text-muted cursor-not-allowed'
            }`}
            title={tab === 'Overview' ? undefined : 'Coming in Phase 2'}
          >
            {tab}
          </div>
        ))}
      </div>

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
    </div>
  );
}
