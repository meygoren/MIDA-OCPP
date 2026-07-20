import { useState } from 'react';
import { Power, Play, Square, Unlock, Settings2, UploadCloud, X } from 'lucide-react';
import { api } from '../lib/api';
import { useProfile } from '../contexts/ProfileContext';

const ACTIONS = {
  reset: {
    label: 'Reboot',
    icon: Power,
    confirmText: 'Reboot this charger?',
    fields: [{ name: 'type', label: 'Reset type', type: 'select', options: ['Soft', 'Hard'], default: 'Soft' }],
    endpoint: (id) => `/commands/${id}/reset`,
  },
  remoteStart: {
    label: 'Remote Start',
    icon: Play,
    confirmText: 'Start a charging session on this charger?',
    fields: [
      { name: 'connectorId', label: 'Connector ID', type: 'number', default: 1 },
      { name: 'idTag', label: 'ID Tag', type: 'text', default: '' },
    ],
    endpoint: (id) => `/commands/${id}/remote-start`,
  },
  remoteStop: {
    label: 'Remote Stop',
    icon: Square,
    confirmText: 'Stop the active charging session?',
    fields: [{ name: 'transactionId', label: 'Transaction ID', type: 'number', default: '' }],
    endpoint: (id) => `/commands/${id}/remote-stop`,
  },
  unlockConnector: {
    label: 'Unlock Connector',
    icon: Unlock,
    confirmText: 'Unlock the connector?',
    fields: [{ name: 'connectorId', label: 'Connector ID', type: 'number', default: 1 }],
    endpoint: (id) => `/commands/${id}/unlock-connector`,
  },
  getConfig: {
    label: 'Get Config',
    icon: Settings2,
    confirmText: 'Fetch the charger configuration?',
    fields: [],
    endpoint: (id) => `/commands/${id}/get-configuration`,
  },
  pushFirmware: {
    label: 'Push Firmware',
    icon: UploadCloud,
    confirmText: 'Push a firmware update to this charger?',
    fields: [{ name: 'location', label: 'Firmware URL', type: 'text', default: '' }],
    endpoint: (id) => `/commands/${id}/update-firmware`,
  },
};

function CommandModal({ actionKey, chargerId, onClose }) {
  const action = ACTIONS[actionKey];
  const [values, setValues] = useState(
    Object.fromEntries(action.fields.map((f) => [f.name, f.default]))
  );
  const [state, setState] = useState('confirm'); // confirm | pending | success | error
  const [result, setResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  const send = async () => {
    setState('pending');
    try {
      const body = { ...values };
      const data = await api.post(action.endpoint(chargerId), body);
      setResult(data);
      setState('success');
    } catch (err) {
      setErrorMessage(err.message);
      setState('error');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-bg-secondary border border-border rounded-card p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-text-primary">{action.label}</h3>
          <button onClick={onClose} className="text-text-muted">
            <X size={18} />
          </button>
        </div>

        {state === 'confirm' && (
          <>
            <p className="text-sm text-text-muted mb-3">{action.confirmText}</p>
            {action.fields.map((f) => (
              <div key={f.name} className="mb-3">
                <label className="block text-xs text-text-muted mb-1">{f.label}</label>
                {f.type === 'select' ? (
                  <select
                    value={values[f.name]}
                    onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
                    className="w-full bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm"
                  >
                    {f.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={f.type}
                    value={values[f.name]}
                    onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
                    className="w-full bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm"
                  />
                )}
              </div>
            ))}
            <div className="flex gap-2 justify-end mt-4">
              <button onClick={onClose} className="text-sm px-3 py-1.5 rounded-lg border border-border text-text-muted">
                Cancel
              </button>
              <button onClick={send} className="text-sm px-3 py-1.5 rounded-lg bg-accent text-white">
                Confirm
              </button>
            </div>
          </>
        )}

        {state === 'pending' && <div className="text-sm text-text-muted py-6 text-center">Sending…</div>}

        {state === 'success' && (
          <div>
            <div className="text-sm font-medium text-status-online mb-2">
              {result?.status ? result.status : 'Command acknowledged'}
            </div>
            {result && Object.keys(result).length > 0 && (
              <pre className="text-xs bg-bg-tertiary rounded-lg p-2 max-h-48 overflow-auto whitespace-pre-wrap break-all text-text-muted">
                {JSON.stringify(result, null, 2)}
              </pre>
            )}
            <button onClick={onClose} className="mt-3 w-full text-sm px-3 py-1.5 rounded-lg bg-bg-tertiary border border-border">
              Close
            </button>
          </div>
        )}

        {state === 'error' && (
          <div>
            <div className="text-sm font-medium text-status-faulted mb-2">
              {errorMessage.startsWith('Timed out') ? 'Timeout' : errorMessage}
            </div>
            <button onClick={onClose} className="mt-1 w-full text-sm px-3 py-1.5 rounded-lg bg-bg-tertiary border border-border">
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CommandPanel({ chargerId }) {
  const { profile } = useProfile();
  const [activeAction, setActiveAction] = useState(null);

  if (profile?.role === 'viewer') return null;

  return (
    <div className="bg-bg-secondary border border-border rounded-card p-4">
      <h2 className="text-sm font-semibold text-text-primary mb-3">Commands</h2>
      <div className="flex flex-wrap gap-2">
        {Object.entries(ACTIONS).map(([key, action]) => {
          const Icon = action.icon;
          return (
            <button
              key={key}
              onClick={() => setActiveAction(key)}
              className="inline-flex items-center gap-2 text-sm bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 hover:bg-bg-primary"
            >
              <Icon size={16} /> {action.label}
            </button>
          );
        })}
      </div>
      {activeAction && (
        <CommandModal actionKey={activeAction} chargerId={chargerId} onClose={() => setActiveAction(null)} />
      )}
    </div>
  );
}
