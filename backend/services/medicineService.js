const supabase = require('../config/supabase');

/**
 * Fetch all medicines with optional filters
 */
async function getAllMedicines({ category, search, sortBy, inStockOnly } = {}) {
  let query = supabase.from('medicines').select('*');

  if (category && category !== 'all') {
    query = query.eq('category', category);
  }

  if (search) {
    query = query.ilike('name', `%${search}%`);
  }

  if (inStockOnly === 'true' || inStockOnly === true) {
    query = query.gt('stock', 0);
  }

  if (sortBy === 'price_asc') {
    query = query.order('price', { ascending: true });
  } else if (sortBy === 'price_desc') {
    query = query.order('price', { ascending: false });
  } else {
    query = query.order('id', { ascending: true });
  }

  const { data, error } = await query;

  if (error) throw new Error(`Failed to fetch medicines: ${error.message}`);
  return data;
}

/**
 * Fetch a single medicine by ID
 */
async function getMedicineById(id) {
  const { data, error } = await supabase
    .from('medicines')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // Not found
    throw new Error(`Failed to fetch medicine: ${error.message}`);
  }
  return data;
}

/**
 * Fetch medicines by multiple IDs (used by cart calculation)
 */
async function getMedicinesByIds(ids) {
  const { data, error } = await supabase
    .from('medicines')
    .select('id, name, price, stock, prescription_required')
    .in('id', ids);

  if (error) throw new Error(`Failed to fetch medicines by IDs: ${error.message}`);
  return data;
}

/**
 * Get total count of medicines
 */
async function getMedicineCount() {
  const { count, error } = await supabase
    .from('medicines')
    .select('*', { count: 'exact', head: true });

  if (error) throw new Error(`Failed to count medicines: ${error.message}`);
  return count;
}

/**
 * Get recently added medicines (for dashboard)
 */
async function getRecentMedicines(limit = 6) {
  const { data, error } = await supabase
    .from('medicines')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Failed to fetch recent medicines: ${error.message}`);
  return data;
}

module.exports = {
  getAllMedicines,
  getMedicineById,
  getMedicinesByIds,
  getMedicineCount,
  getRecentMedicines,
};
