const STATUS_STYLES = {
  online: { label: 'Online', dot: 'bg-status-online', text: 'text-status-online' },
  available: { label: 'Available', dot: 'bg-status-online', text: 'text-status-online' },
  charging: { label: 'Charging', dot: 'bg-status-charging', text: 'text-status-charging' },
  faulted: { label: 'Faulted', dot: 'bg-status-faulted', text: 'text-status-faulted' },
  offline: { label: 'Offline', dot: 'bg-status-offline', text: 'text-status-offline' },
  preparing: { label: 'Preparing', dot: 'bg-warning', text: 'text-warning' },
  finishing: { label: 'Finishing', dot: 'bg-warning', text: 'text-warning' },
  open: { label: 'Open', dot: 'bg-status-charging', text: 'text-status-charging' },
  in_progress: { label: 'In Progress', dot: 'bg-warning', text: 'text-warning' },
  resolved: { label: 'Resolved', dot: 'bg-status-online', text: 'text-status-online' },
  closed: { label: 'Closed', dot: 'bg-status-offline', text: 'text-status-offline' },
};

export default function StatusBadge({ status }) {
  const key = (status || '').toLowerCase();
  const style = STATUS_STYLES[key] || { label: status || 'Unknown', dot: 'bg-status-offline', text: 'text-status-offline' };

  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${style.text}`}>
      <span className={`h-2 w-2 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}
