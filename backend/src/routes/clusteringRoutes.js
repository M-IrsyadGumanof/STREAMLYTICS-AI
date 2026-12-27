const express = require('express');
const { getResults, getSummary, runClustering } = require('../controllers/clusteringController');

const router = express.Router();

// GET  /api/clustering/results  — daftar konten + cluster_id
router.get('/results', getResults);

// GET  /api/clustering/summary  — karakteristik setiap cluster
router.get('/summary', getSummary);

// POST /api/clustering/run      — jalankan clustering (butuh model Zahwa)
router.post('/run', runClustering);

module.exports = router;

