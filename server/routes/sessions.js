const express = require('express');
const supabase = require('../db/supabase');
const requireRole = require('../middleware/requireRole');

const router = express.Router();

router.get('/', requireRole(), async (req, res) => {
  const { charger_id, from, to, limit = 100, offset = 0 } = req.query;

  let query = supabase
    .from('sessions')
    .select('*')
    .order('start_time', { ascending: false })
    .range(Number(offset), Number(offset) + Number(limit) - 1);

  if (charger_id) query = query.eq('charger_id', charger_id);
  if (from) query = query.gte('start_time', from);
  if (to) query = query.lte('start_time', to);

  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

module.exports = router;
