const supabase = require('../../db/supabase');

// Session-lifetime cache of each transaction's starting meter reading (Wh), so
// stopTransaction.js can compute energy_kwh as a delta. Not persisted — the sessions
// table has no meter_start column, and this is Phase 1 in-memory transport state.
let nextTransactionId = Math.floor(Date.now() / 1000);
const meterStartCache = new Map();

module.exports = async function startTransaction(chargerId, payload) {
  const transactionId = nextTransactionId++;
  const startTime = payload.timestamp || new Date().toISOString();

  meterStartCache.set(transactionId, Number(payload.meterStart) || 0);

  await supabase.from('sessions').insert({
    charger_id: chargerId,
    transaction_id: transactionId,
    connector_id: payload.connectorId,
    id_tag: payload.idTag,
    start_time: startTime,
  });

  return {
    transactionId,
    idTagInfo: { status: 'Accepted' },
  };
};

module.exports.meterStartCache = meterStartCache;
