const express = require('express');
const supabase = require('../db/supabase');
const requireRole = require('../middleware/requireRole');
const { sendEmail } = require('../services/alertService');

const router = express.Router();

router.get('/', requireRole(), async (req, res) => {
  const { charger_id, status } = req.query;
  let query = supabase.from('issues').select('*').order('created_at', { ascending: false });
  if (charger_id) query = query.eq('charger_id', charger_id);
  if (status) query = query.eq('status', status);

  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.get('/settings', requireRole(['admin']), async (req, res) => {
  const { data, error } = await supabase.from('issue_settings').select('*').limit(1).maybeSingle();
  if (error) return res.status(500).json({ error: error.message });
  res.json(data || {});
});

router.put('/settings', requireRole(['admin']), async (req, res) => {
  const { low_enabled, medium_enabled, high_enabled, low_emails, medium_emails, high_emails } = req.body;
  const { data: existing } = await supabase.from('issue_settings').select('id').limit(1).maybeSingle();

  const payload = { low_enabled, medium_enabled, high_enabled, low_emails, medium_emails, high_emails };
  const { data, error } = existing
    ? await supabase.from('issue_settings').update(payload).eq('id', existing.id).select().single()
    : await supabase.from('issue_settings').insert(payload).select().single();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.post('/', requireRole(), async (req, res) => {
  const { charger_id, category, title, description, priority, reporter_name, photo_url } = req.body;
  const { data, error } = await supabase
    .from('issues')
    .insert({
      charger_id,
      category,
      title,
      description,
      priority: priority || 'medium',
      reporter_name: reporter_name || req.profile.full_name || req.profile.email,
      photo_url,
    })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });

  notifyIfConfigured(data).catch((err) => console.error('Issue alert email failed:', err.message));
  res.status(201).json(data);
});

router.put('/:id', requireRole(['admin', 'operator']), async (req, res) => {
  const { status, priority, description, title } = req.body;
  const { data, error } = await supabase
    .from('issues')
    .update({ status, priority, description, title, updated_at: new Date().toISOString() })
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

async function notifyIfConfigured(issue) {
  const { data: settings } = await supabase.from('issue_settings').select('*').limit(1).maybeSingle();
  if (!settings) return;

  const enabledKey = `${issue.priority}_enabled`;
  const emailsKey = `${issue.priority}_emails`;
  if (!settings[enabledKey] || !(settings[emailsKey] || []).length) return;

  await sendEmail({
    to: settings[emailsKey],
    subject: `[Mida Power] New ${issue.priority} priority issue: ${issue.title || 'Untitled'}`,
    text: `Charger: ${issue.charger_id || 'n/a'}\nCategory: ${issue.category || 'n/a'}\n\n${issue.description || ''}`,
  });
}

module.exports = router;
