const express = require('express');
const { getAll, getById } = require('../controllers/datasetController');

const router = express.Router();

// GET /api/dataset         — daftar konten (pagination + filter)
router.get('/', getAll);

// GET /api/dataset/:id     — detail satu konten
router.get('/:id', getById);

module.exports = router;

