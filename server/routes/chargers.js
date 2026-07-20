const express = require('express');
const supabase = require('../db/supabase');
const requireRole = require('../middleware/requireRole');
const connections = require('../state/connections');

const router = express.Router();

// Non-admins only see chargers they've been explicitly assigned.
async function allowedChargerIds(profile, userId) {
  if (profile.role === 'admin') return null; // null = no restriction
  const { data } = await supabase.from('charger_assignments').select('charger_id').eq('user_id', userId);
  return (data || []).map((row) => row.charger_id);
}

router.get('/', requireRole(), async (req, res) => {
  const allowed = await allowedChargerIds(req.profile, req.user.id);
  let query = supabase.from('chargers').select('*').order('charger_id');
  if (req.query.customer_id) query = query.eq('customer_id', req.query.customer_id);
  if (allowed) query = query.in('charger_id', allowed.length ? allowed : ['__none__']);

  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });

  const withLiveState = data.map((c) => ({ ...c, connected: connections.isConnected(c.charger_id) }));
  res.json(withLiveState);
});

router.get('/:chargerId', requireRole(), async (req, res) => {
  const allowed = await allowedChargerIds(req.profile, req.user.id);
  if (allowed && !allowed.includes(req.params.chargerId)) {
    return res.status(403).json({ error: 'No access to this charger' });
  }

  const { data, error } = await supabase
    .from('chargers')
    .select('*')
    .eq('charger_id', req.params.chargerId)
    .single();

  if (error) return res.status(404).json({ error: 'Charger not found' });
  res.json({ ...data, connected: connections.isConnected(data.charger_id) });
});

// Recent meter readings for the Overview tab's chart — defaults to Energy.Active.Import.Register.
router.get('/:chargerId/meter-values', requireRole(), async (req, res) => {
  const allowed = await allowedChargerIds(req.profile, req.user.id);
  if (allowed && !allowed.includes(req.params.chargerId)) {
    return res.status(403).json({ error: 'No access to this charger' });
  }

  const measurand = req.query.measurand || 'Energy.Active.Import.Register';
  const { data, error } = await supabase
    .from('meter_values')
    .select('*')
    .eq('charger_id', req.params.chargerId)
    .eq('measurand', measurand)
    .order('timestamp', { ascending: false })
    .limit(50);

  if (error) return res.status(500).json({ error: error.message });
  res.json((data || []).reverse());
});

// Firmware update history for the Charger Detail Firmware tab.
router.get('/:chargerId/firmware-updates', requireRole(), async (req, res) => {
  const allowed = await allowedChargerIds(req.profile, req.user.id);
  if (allowed && !allowed.includes(req.params.chargerId)) {
    return res.status(403).json({ error: 'No access to this charger' });
  }

  const { data, error } = await supabase
    .from('firmware_updates')
    .select('*')
    .eq('charger_id', req.params.chargerId)
    .order('requested_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.put('/:chargerId', requireRole(['admin', 'operator']), async (req, res) => {
  const { location_label, notes, customer_id, connector_count } = req.body;
  const { data, error } = await supabase
    .from('chargers')
    .update({ location_label, notes, customer_id, connector_count })
    .eq('charger_id', req.params.chargerId)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

module.exports = router;
