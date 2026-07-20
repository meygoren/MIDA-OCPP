const supabase = require('../../db/supabase');
const { meterStartCache } = require('./startTransaction');

module.exports = async function stopTransaction(chargerId, payload) {
  const stopTime = payload.timestamp || new Date().toISOString();
  const meterStop = Number(payload.meterStop) || 0;
  const meterStart = meterStartCache.get(payload.transactionId);
  meterStartCache.delete(payload.transactionId);

  // Fall back to treating meterStop as the total if we never saw the matching
  // StartTransaction (e.g. server restarted mid-session).
  const energyWh = meterStart !== undefined ? meterStop - meterStart : meterStop;

  await supabase
    .from('sessions')
    .update({
      stop_time: stopTime,
      energy_kwh: energyWh / 1000,
      stop_reason: payload.reason || null,
    })
    .eq('charger_id', chargerId)
    .eq('transaction_id', payload.transactionId);

  return { idTagInfo: { status: 'Accepted' } };
};
