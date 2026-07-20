const express = require('express');
const supabase = require('../db/supabase');
const requireRole = require('../middleware/requireRole');

const router = express.Router();

router.get('/', requireRole(), async (req, res) => {
  const { data, error } = await supabase.from('rfid_tags').select('*').order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.post('/', requireRole(['admin', 'operator']), async (req, res) => {
  const { id_tag, label, status, customer_id, notes } = req.body;
  const { data, error } = await supabase
    .from('rfid_tags')
    .insert({ id_tag, label, status: status || 'active', customer_id, notes })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

router.put('/:id', requireRole(['admin', 'operator']), async (req, res) => {
  const { label, status, customer_id, notes } = req.body;
  const { data, error } = await supabase
    .from('rfid_tags')
    .update({ label, status, customer_id, notes })
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.delete('/:id', requireRole(['admin', 'operator']), async (req, res) => {
  const { error } = await supabase.from('rfid_tags').delete().eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.status(204).end();
});

module.exports = router;
