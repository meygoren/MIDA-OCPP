const express = require('express');
const supabase = require('../db/supabase');
const requireRole = require('../middleware/requireRole');

const router = express.Router();

function toCsv(rows) {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const escape = (val) => {
    if (val === null || val === undefined) return '';
    const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const lines = [headers.join(',')];
  for (const row of rows) lines.push(headers.map((h) => escape(row[h])).join(','));
  return lines.join('\n');
}

router.get('/sessions.csv', requireRole(), async (req, res) => {
  const { charger_id, from, to } = req.query;
  let query = supabase.from('sessions').select('*').order('start_time', { ascending: false });
  if (charger_id) query = query.eq('charger_id', charger_id);
  if (from) query = query.gte('start_time', from);
  if (to) query = query.lte('start_time', to);

  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });

  res.set('Content-Type', 'text/csv');
  res.set('Content-Disposition', 'attachment; filename="sessions.csv"');
  res.send(toCsv(data));
});

router.get('/logs.csv', requireRole(), async (req, res) => {
  const { charger_id, from, to } = req.query;
  let query = supabase.from('ocpp_logs').select('*').order('created_at', { ascending: false });
  if (charger_id) query = query.eq('charger_id', charger_id);
  if (from) query = query.gte('created_at', from);
  if (to) query = query.lte('created_at', to);

  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });

  res.set('Content-Type', 'text/csv');
  res.set('Content-Disposition', 'attachment; filename="logs.csv"');
  res.send(toCsv(data));
});

module.exports = router;
