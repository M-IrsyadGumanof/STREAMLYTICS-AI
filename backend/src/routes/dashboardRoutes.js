const express = require('express');
const { getSummary } = require('../controllers/dashboardController');

const router = express.Router();

// GET /api/dashboard/summary
router.get('/summary', getSummary);

module.exports = router;

