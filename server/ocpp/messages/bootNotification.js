const supabase = require('../../db/supabase');

module.exports = async function bootNotification(chargerId, payload) {
  const now = new Date().toISOString();

  await supabase.from('chargers').upsert(
    {
      charger_id: chargerId,
      vendor: payload.chargePointVendor || null,
      model: payload.chargePointModel || null,
      serial_number: payload.chargePointSerialNumber || null,
      firmware_version: payload.firmwareVersion || null,
      status: 'online',
      last_seen: now,
    },
    { onConflict: 'charger_id' }
  );

  return {
    status: 'Accepted',
    currentTime: now,
    interval: 300,
  };
};
