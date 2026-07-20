const supabase = require('../../db/supabase');

module.exports = async function heartbeat(chargerId) {
  const now = new Date().toISOString();

  await supabase
    .from('chargers')
    .update({ last_heartbeat: now, last_seen: now })
    .eq('charger_id', chargerId);

  return { currentTime: now };
};
