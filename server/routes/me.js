const express = require('express');
const supabase = require('../db/supabase');
const requireRole = require('../middleware/requireRole');

const router = express.Router();

router.get('/', requireRole(), (req, res) => {
  res.json(req.profile);
});

router.put('/', requireRole(), async (req, res) => {
  const { full_name } = req.body;
  const { data, error } = await supabase
    .from('profiles')
    .update({ full_name })
    .eq('id', req.user.id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

module.exports = router;
