const medicineService = require('../services/medicineService');

/**
 * GET /api/medicines
 * Fetch all medicines with optional query filters
 */
async function getMedicines(req, res) {
  try {
    const { category, search, sortBy, inStockOnly } = req.query;
    const medicines = await medicineService.getAllMedicines({
      category,
      search,
      sortBy,
      inStockOnly,
    });

    return res.status(200).json({
      success: true,
      count: medicines.length,
      data: medicines,
    });
  } catch (error) {
    console.error('getMedicines error:', error.message);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch medicines',
    });
  }
}

/**
 * GET /api/medicines/recent
 * Fetch recently added medicines for dashboard
 */
async function getRecentMedicines(req, res) {
  try {
    const limit = parseInt(req.query.limit) || 6;
    const medicines = await medicineService.getRecentMedicines(limit);

    return res.status(200).json({
      success: true,
      data: medicines,
    });
  } catch (error) {
    console.error('getRecentMedicines error:', error.message);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch recent medicines',
    });
  }
}

/**
 * GET /api/medicines/count
 * Get total medicine count
 */
async function getMedicineCount(req, res) {
  try {
    const count = await medicineService.getMedicineCount();
    return res.status(200).json({ success: true, count });
  } catch (error) {
    console.error('getMedicineCount error:', error.message);
    return res.status(500).json({ success: false, error: 'Failed to count medicines' });
  }
}

/**
 * GET /api/medicines/:id
 * Fetch individual medicine details
 */
async function getMedicineById(req, res) {
  try {
    const id = parseInt(req.params.id);

    if (isNaN(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid medicine ID',
      });
    }

    const medicine = await medicineService.getMedicineById(id);

    if (!medicine) {
      return res.status(404).json({
        success: false,
        error: 'Medicine not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: medicine,
    });
  } catch (error) {
    console.error('getMedicineById error:', error.message);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch medicine details',
    });
  }
}

module.exports = {
  getMedicines,
  getMedicineById,
  getRecentMedicines,
  getMedicineCount,
};
