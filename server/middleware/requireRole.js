const supabase = require('../db/supabase');

// Verifies the Supabase session JWT sent as `Authorization: Bearer <token>`, loads the matching
// `profiles` row, and attaches `req.user` / `req.profile`. Optionally restricts to a set of roles.
// Call with no roles (or an empty array) to just require a logged-in user of any role.
function requireRole(allowedRoles = []) {
  return async function (req, res, next) {
    try {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
      if (!token) {
        return res.status(401).json({ error: 'Missing bearer token' });
      }

      const { data: userData, error: userError } = await supabase.auth.getUser(token);
      if (userError || !userData?.user) {
        return res.status(401).json({ error: 'Invalid or expired session' });
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userData.user.id)
        .single();

      if (profileError || !profile) {
        return res.status(403).json({ error: 'No profile found for this account' });
      }

      if (allowedRoles.length > 0 && !allowedRoles.includes(profile.role)) {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      req.user = userData.user;
      req.profile = profile;
      next();
    } catch (err) {
      console.error('Auth middleware error:', err);
      res.status(500).json({ error: 'Authentication check failed' });
    }
  };
}

module.exports = requireRole;
