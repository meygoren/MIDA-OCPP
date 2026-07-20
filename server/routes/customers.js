const express = require('express');
const supabase = require('../db/supabase');
const requireRole = require('../middleware/requireRole');

const router = express.Router();

router.get('/', requireRole(), async (req, res) => {
  const { data, error } = await supabase.from('customers').select('*').order('name');
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.post('/', requireRole(['admin', 'operator']), async (req, res) => {
  const { customer_id, name, contact_name, email, phone, address, status, notes } = req.body;
  const { data, error } = await supabase
    .from('customers')
    .insert({ customer_id, name, contact_name, email, phone, address, status: status || 'active', notes })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

router.put('/:customerId', requireRole(['admin', 'operator']), async (req, res) => {
  const { name, contact_name, email, phone, address, status, notes } = req.body;
  const { data, error } = await supabase
    .from('customers')
    .update({ name, contact_name, email, phone, address, status, notes })
    .eq('customer_id', req.params.customerId)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

module.exports = router;
