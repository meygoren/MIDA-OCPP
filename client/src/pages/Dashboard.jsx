import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useCustomer } from '../contexts/CustomerContext';
import ChargerCard from '../components/ChargerCard';

function StatCard({ label, value, colorClass }) {
  return (
    <div className="bg-bg-secondary border border-border rounded-card p-4">
      <div className="text-sm text-text-muted mb-1">{label}</div>
      <div className={`text-3xl font-semibold ${colorClass || 'text-text-primary'}`}>{value}</div>
    </div>
  );
}

export default function Dashboard() {
  const { activeCustomer } = useCustomer();
  const [chargers, setChargers] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const load = () => {
      api
        .get(`/chargers?customer_id=${activeCustomer.id}`)
        .then((data) => {
          if (!cancelled) setChargers(data);
        })
        .catch((err) => {
          if (!cancelled) setError(err.message);
        });
    };

    load();
    const interval = setInterval(load, 10000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [activeCustomer.id]);

  const total = chargers.length;
  const online = chargers.filter((c) => c.status === 'online').length;
  const charging = chargers.filter((c) => c.status === 'charging').length;
  const faulted = chargers.filter((c) => c.status === 'faulted').length;

  return (
    <div>
      <h1 className="text-xl font-semibold text-text-primary mb-6">Dashboard</h1>

      {error && <div className="text-sm text-status-faulted mb-4">{error}</div>}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Chargers" value={total} />
        <StatCard label="Online" value={online} colorClass="text-status-online" />
        <StatCard label="Charging" value={charging} colorClass="text-status-charging" />
        <StatCard label="Faulted" value={faulted} colorClass="text-status-faulted" />
      </div>

      {chargers.length === 0 ? (
        <div className="text-text-muted text-sm">No chargers yet for {activeCustomer.label}.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {chargers.map((c) => (
            <ChargerCard key={c.charger_id} charger={c} />
          ))}
        </div>
      )}
    </div>
  );
}
