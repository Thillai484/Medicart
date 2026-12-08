const adminClient = require('../config/supabase');

/**
 * Middleware: verify Supabase JWT from Authorization: Bearer <token>
 * Sets req.user on success, returns 401/500 on failure
 */
async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Unauthorized: No token provided' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const { data: { user }, error } = await adminClient.auth.getUser(token);

    if (error || !user) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Invalid or expired token' });
    }

    req.user  = user;
    req.token = token;
    next();
  } catch (err) {
    console.error('Auth middleware error:', err.message);
    return res.status(500).json({ success: false, error: 'Authentication error' });
  }
}

module.exports = { requireAuth };
