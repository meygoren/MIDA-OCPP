const supabase = require('../../db/supabase');

const STATUS_MAP = {
  Downloaded: 'downloaded',
  Downloading: 'downloading',
  DownloadFailed: 'failed',
  Installed: 'installed',
  InstallationFailed: 'failed',
  Installing: 'downloaded',
};

module.exports = async function firmwareStatusNotification(chargerId, payload) {
  const mapped = STATUS_MAP[payload.status];
  if (mapped) {
    const { data: latest } = await supabase
      .from('firmware_updates')
      .select('id')
      .eq('charger_id', chargerId)
      .order('requested_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (latest) {
      await supabase
        .from('firmware_updates')
        .update({ status: mapped, status_updated: new Date().toISOString() })
        .eq('id', latest.id);
    }
  }

  return {};
};
