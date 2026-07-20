const express = require('express');
const supabase = require('../db/supabase');
const requireRole = require('../middleware/requireRole');

const remoteStartTransaction = require('../ocpp/commands/remoteStartTransaction');
const remoteStopTransaction = require('../ocpp/commands/remoteStopTransaction');
const reset = require('../ocpp/commands/reset');
const updateFirmware = require('../ocpp/commands/updateFirmware');
const getConfiguration = require('../ocpp/commands/getConfiguration');
const changeConfiguration = require('../ocpp/commands/changeConfiguration');
const getDiagnostics = require('../ocpp/commands/getDiagnostics');
const unlockConnector = require('../ocpp/commands/unlockConnector');
const clearCache = require('../ocpp/commands/clearCache');

const router = express.Router();

// Commands are an operator/admin action — viewers are view-only per the role spec.
router.use(requireRole(['admin', 'operator']));

// Operators are further scoped to chargers they've been assigned; admins can command any charger.
async function assertChargerAccess(req, res, next) {
  if (req.profile.role === 'admin') return next();

  const { data } = await supabase
    .from('charger_assignments')
    .select('charger_id')
    .eq('user_id', req.user.id)
    .eq('charger_id', req.params.chargerId);

  if (!data || data.length === 0) {
    return res.status(403).json({ error: 'No access to this charger' });
  }
  next();
}
router.use('/:chargerId', assertChargerAccess);

// Maps a sendCommand failure to a meaningful HTTP response instead of a bare 500 —
// the dashboard needs to tell "not connected" apart from "timed out" apart from "rejected".
function respondToCommandError(res, err) {
  const message = err.message || 'Command failed';
  if (message.includes('is not currently connected')) return res.status(409).json({ error: message });
  if (message.startsWith('Timed out')) return res.status(504).json({ error: message });
  return res.status(502).json({ error: message });
}

router.post('/:chargerId/reset', async (req, res) => {
  try {
    const result = await reset(req.params.chargerId, req.body);
    res.json(result);
  } catch (err) {
    respondToCommandError(res, err);
  }
});

router.post('/:chargerId/remote-start', async (req, res) => {
  try {
    const result = await remoteStartTransaction(req.params.chargerId, req.body);
    res.json(result);
  } catch (err) {
    respondToCommandError(res, err);
  }
});

router.post('/:chargerId/remote-stop', async (req, res) => {
  try {
    const result = await remoteStopTransaction(req.params.chargerId, req.body);
    res.json(result);
  } catch (err) {
    respondToCommandError(res, err);
  }
});

router.post('/:chargerId/unlock-connector', async (req, res) => {
  try {
    const result = await unlockConnector(req.params.chargerId, req.body);
    res.json(result);
  } catch (err) {
    respondToCommandError(res, err);
  }
});

router.post('/:chargerId/clear-cache', async (req, res) => {
  try {
    const result = await clearCache(req.params.chargerId);
    res.json(result);
  } catch (err) {
    respondToCommandError(res, err);
  }
});

router.post('/:chargerId/get-configuration', async (req, res) => {
  try {
    const result = await getConfiguration(req.params.chargerId, req.body);
    res.json(result);
  } catch (err) {
    respondToCommandError(res, err);
  }
});

router.post('/:chargerId/change-configuration', async (req, res) => {
  try {
    const result = await changeConfiguration(req.params.chargerId, req.body);
    res.json(result);
  } catch (err) {
    respondToCommandError(res, err);
  }
});

router.post('/:chargerId/get-diagnostics', async (req, res) => {
  try {
    const result = await getDiagnostics(req.params.chargerId, req.body);
    res.json(result);
  } catch (err) {
    respondToCommandError(res, err);
  }
});

router.post('/:chargerId/update-firmware', async (req, res) => {
  try {
    const result = await updateFirmware(req.params.chargerId, req.body);
    res.json(result);
  } catch (err) {
    respondToCommandError(res, err);
  }
});

module.exports = router;
