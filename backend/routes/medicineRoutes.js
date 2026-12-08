const express = require('express');
const router  = express.Router();
const { getMedicines, getMedicineById, getRecentMedicines, getMedicineCount } =
  require('../controllers/medicineController');

// GET /api/medicines/recent  — must come before /:id
router.get('/recent', getRecentMedicines);

// GET /api/medicines/count
router.get('/count', getMedicineCount);

// GET /api/medicines
router.get('/', getMedicines);

// GET /api/medicines/:id
router.get('/:id', getMedicineById);

module.exports = router;
