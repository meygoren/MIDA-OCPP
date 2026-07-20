import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export default function MeterChart({ data, unit }) {
  if (!data || data.length === 0) {
    return <div className="text-sm text-text-muted py-8 text-center">No meter data yet.</div>;
  }

  const points = data.map((row) => ({
    time: new Date(row.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    value: row.value,
  }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={points} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="#2e3347" strokeDasharray="3 3" />
        <XAxis dataKey="time" stroke="#8892a4" fontSize={12} tickLine={false} />
        <YAxis stroke="#8892a4" fontSize={12} tickLine={false} unit={unit ? ` ${unit}` : ''} />
        <Tooltip
          contentStyle={{ background: '#1a1d27', border: '1px solid #2e3347', borderRadius: 8 }}
          labelStyle={{ color: '#8892a4' }}
        />
        <Line type="monotone" dataKey="value" stroke="#1B75BB" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
