import { useState } from 'react';
import { useProfile } from '../contexts/ProfileContext';
import { api } from '../lib/api';

export default function Settings() {
  const { profile, refreshProfile } = useProfile();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [saved, setSaved] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    await api.put('/me', { full_name: fullName });
    await refreshProfile();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div>
      <h1 className="text-xl font-semibold text-text-primary mb-6">Settings</h1>

      <form onSubmit={handleSave} className="bg-bg-secondary border border-border rounded-card p-4 max-w-md space-y-4">
        <h2 className="text-sm font-semibold text-text-primary">Your Profile</h2>
        <div>
          <label className="block text-xs text-text-muted mb-1">Full name</label>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full bg-bg-tertiary border border-border rounded-lg px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-text-muted mb-1">Email</label>
          <div className="text-sm text-text-muted">{profile?.email}</div>
        </div>
        <div>
          <label className="block text-xs text-text-muted mb-1">Role</label>
          <div className="text-sm text-text-muted capitalize">{profile?.role}</div>
        </div>
        <button type="submit" className="bg-accent text-white rounded-lg px-3 py-1.5 text-sm">
          Save
        </button>
        {saved && <span className="ml-3 text-sm text-status-online">Saved.</span>}
      </form>
    </div>
  );
}
