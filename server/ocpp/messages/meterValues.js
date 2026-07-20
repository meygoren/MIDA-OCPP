const supabase = require('../../db/supabase');

module.exports = async function meterValues(chargerId, payload) {
  const rows = [];

  for (const entry of payload.meterValue || []) {
    const timestamp = entry.timestamp || new Date().toISOString();
    for (const sample of entry.sampledValue || []) {
      rows.push({
        charger_id: chargerId,
        transaction_id: payload.transactionId ?? null,
        timestamp,
        measurand: sample.measurand || 'Energy.Active.Import.Register',
        value: Number(sample.value),
        unit: sample.unit || null,
        context: sample.context || null,
      });
    }
  }

  if (rows.length > 0) {
    await supabase.from('meter_values').insert(rows);
  }

  return {};
};
