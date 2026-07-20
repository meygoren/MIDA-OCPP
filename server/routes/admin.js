const express = require('express');
const supabase = require('../db/supabase');
const requireAdmin = require('../middleware/requireAdmin');

const router = express.Router();
router.use(requireAdmin);

router.get('/users', async (req, res) => {
  const { data, error } = await supabase.from('profiles').select('*').order('created_at');
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.post('/users', async (req, res) => {
  const { email, password, full_name, role } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password are required' });

  const { data: created, error: createError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (createError) return res.status(400).json({ error: createError.message });

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .insert({ id: created.user.id, email, full_name, role: role || 'viewer' })
    .select()
    .single();

  if (profileError) return res.status(500).json({ error: profileError.message });
  res.status(201).json(profile);
});

router.put('/users/:id', async (req, res) => {
  const { role, full_name } = req.body;
  const { data, error } = await supabase
    .from('profiles')
    .update({ role, full_name })
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.delete('/users/:id', async (req, res) => {
  if (req.params.id === req.user.id) {
    return res.status(400).json({ error: "You can't delete your own account" });
  }

  const { error } = await supabase.auth.admin.deleteUser(req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.status(204).end();
});

router.get('/users/:id/chargers', async (req, res) => {
  const { data, error } = await supabase
    .from('charger_assignments')
    .select('charger_id')
    .eq('user_id', req.params.id);

  if (error) return res.status(500).json({ error: error.message });
  res.json(data.map((row) => row.charger_id));
});

router.put('/users/:id/chargers', async (req, res) => {
  const { charger_ids } = req.body;
  const userId = req.params.id;

  const { error: deleteError } = await supabase.from('charger_assignments').delete().eq('user_id', userId);
  if (deleteError) return res.status(500).json({ error: deleteError.message });

  if (Array.isArray(charger_ids) && charger_ids.length > 0) {
    const rows = charger_ids.map((charger_id) => ({ user_id: userId, charger_id }));
    const { error: insertError } = await supabase.from('charger_assignments').insert(rows);
    if (insertError) return res.status(500).json({ error: insertError.message });
  }

  res.status(204).end();
});

module.exports = router;
