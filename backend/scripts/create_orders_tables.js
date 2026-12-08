require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function createTables() {
  // Create orders table by inserting a dummy row to test, then using upsert approach
  // Since we can't run raw SQL via REST, we create records directly and let Supabase manage the schema
  // The tables are pre-created via orders_schema.sql in the database/ folder

  // Check if tables exist
  const checks = ['orders', 'order_items', 'payment_sessions'];
  for (const table of checks) {
    const { data, error } = await supabase.from(table).select('id').limit(1);
    if (error) {
      console.log(`Table '${table}': NOT FOUND - Run database/orders_schema.sql in Supabase SQL Editor`);
    } else {
      console.log(`Table '${table}': EXISTS ✓`);
    }
  }
}

createTables();
