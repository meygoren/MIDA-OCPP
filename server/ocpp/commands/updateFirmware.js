const supabase = require('../../db/supabase');
const sendCommand = require('./sendCommand');

module.exports = async function updateFirmware(chargerId, { location, retrieveDate }) {
  const requestedAt = new Date().toISOString();

  // UpdateFirmware.conf carries no fields — progress arrives later via
  // FirmwareStatusNotification, which updates this row's status.
  await supabase.from('firmware_updates').insert({
    charger_id: chargerId,
    firmware_url: location,
    requested_at: requestedAt,
    status: 'pending',
    status_updated: requestedAt,
  });

  return sendCommand(chargerId, 'UpdateFirmware', { location, retrieveDate: retrieveDate || requestedAt });
};
