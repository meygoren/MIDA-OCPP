import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import { formatRelative } from '../lib/time';

export default function ChargerCard({ charger }) {
  return (
    <Link
      to={`/charger/${charger.charger_id}`}
      className="block bg-bg-secondary border border-border rounded-card p-4 hover:bg-bg-tertiary transition-colors"
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="font-semibold text-text-primary">{charger.charger_id}</div>
          <div className="text-sm text-text-muted">{charger.location_label || 'No location set'}</div>
        </div>
        <StatusBadge status={charger.status} />
      </div>
      <div className="flex items-center justify-between text-sm text-text-muted">
        <span>{charger.connector_count || 1} connector{(charger.connector_count || 1) > 1 ? 's' : ''}</span>
        <span>Last seen {formatRelative(charger.last_heartbeat || charger.last_seen)}</span>
      </div>
    </Link>
  );
}
