const express = require('express');
const cors = require('cors');

const dashboardRoutes  = require('./routes/dashboardRoutes');
const datasetRoutes    = require('./routes/datasetRoutes');
const clusteringRoutes = require('./routes/clusteringRoutes');
const errorHandler     = require('./middleware/errorHandler');

const app = express();

// ── Middleware ────────────────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Health check / root ───────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Streamlytics AI Backend API',
    version: '1.0.0',
    endpoints: [
      'GET  /api/dashboard/summary',
      'GET  /api/dataset',
      'GET  /api/dataset/:id',
      'GET  /api/clustering/results',
      'GET  /api/clustering/summary',
      'POST /api/clustering/run',
    ],
  });
});

// ── Routes ────────────────────────────────────────────────────
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/dataset',   datasetRoutes);
app.use('/api/clustering', clusteringRoutes);

// ── 404 handler ───────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.path} tidak ditemukan`,
  });
});

// ── Global error handler ──────────────────────────────────────
app.use(errorHandler);

module.exports = app;

