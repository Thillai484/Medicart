require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

function cleanEnv(value) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/^['"]|['"]$/g, '').trim();
}

const rawUrl = cleanEnv(process.env.SUPABASE_URL || process.env.SUPABASE_PROJECT_URL);
const supabaseUrl = rawUrl.replace(/\/+$/, '');
const supabaseServiceRoleKey = cleanEnv(
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY
);

if (!supabaseUrl) {
  throw new Error(
    'Missing SUPABASE_URL environment variable. Expected format: https://xxxx.supabase.co'
  );
}

if (supabaseUrl.startsWith('postgresql://') || supabaseUrl.startsWith('postgres://')) {
  throw new Error(
    'Invalid SUPABASE_URL: Use the Project URL (https://xxxx.supabase.co), not the database connection string.'
  );
}

if (!supabaseUrl.startsWith('https://')) {
  throw new Error(
    'Invalid SUPABASE_URL: Must start with https:// (e.g. https://xxxx.supabase.co)'
  );
}

if (!supabaseServiceRoleKey) {
  throw new Error(
    'Missing SUPABASE_SERVICE_ROLE_KEY environment variable. Set it to your Supabase service_role secret key.'
  );
}

// Service role client – bypasses RLS for backend operations
const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

module.exports = supabase;
