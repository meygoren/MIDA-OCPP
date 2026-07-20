const supabase = require('../../db/supabase');

// Simplified "latest wins" mapping from the connector-level OCPP status to the
// dashboard-level chargers.status enum (online | offline | charging | faulted).
function mapStatus(ocppStatus) {
  if (ocppStatus === 'Charging') return 'charging';
  if (ocppStatus === 'Faulted') return 'faulted';
  return 'online';
}

module.exports = async function statusNotification(chargerId, payload) {
  const now = new Date().toISOString();

  await supabase
    .from('chargers')
    .update({ status: mapStatus(payload.status), last_seen: now })
    .eq('charger_id', chargerId);

  return {};
};
