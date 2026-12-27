const axios = require('axios');

const ML_BASE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

const mlClient = axios.create({
  baseURL: ML_BASE_URL,
  timeout: 60000, // 60 detik — clustering bisa lambat
  headers: { 'Content-Type': 'application/json' },
});

/**
 * Cek status / health FastAPI ML Service
 */
const getHealth = async () => {
  const res = await mlClient.get('/');
  return res.data;
};

/**
 * Info model yang sedang digunakan
 */
const getModelInfo = async () => {
  const res = await mlClient.get('/model-info');
  return res.data;
};

/**
 * Predict cluster untuk SATU item
 * @param {{ popularity, vote_average, vote_count, release_year }} features
 */
const predictSingle = async (features) => {
  const res = await mlClient.post('/predict', features);
  return res.data;
};

/**
 * Predict cluster untuk BANYAK item sekaligus
 * @param {Array<{ id, popularity, vote_average, vote_count, release_year }>} items
 */
const predictBatch = async (items) => {
  const res = await mlClient.post('/predict-batch', { items });
  return res.data;
};

/**
 * Wrapper dengan pesan error yang lebih informatif
 */
const safeCall = (fn) => async (...args) => {
  try {
    return await fn(...args);
  } catch (err) {
    if (err.response) {
      const status  = err.response.status;
      const message = err.response.data?.detail || err.response.data?.message || 'Error dari ML service';

      if (status === 503) {
        const e = new Error('Model Machine Learning belum tersedia. Tunggu Zahwa menyerahkan file model.');
        e.status = 503;
        throw e;
      }
      const e = new Error(`ML Service error (${status}): ${message}`);
      e.status = status;
      throw e;
    }
    if (err.code === 'ECONNREFUSED') {
      const e = new Error(`FastAPI ML Service tidak dapat diakses di ${ML_BASE_URL}. Pastikan ml-service sudah berjalan.`);
      e.status = 503;
      throw e;
    }
    throw err;
  }
};

module.exports = {
  getHealth:    safeCall(getHealth),
  getModelInfo: safeCall(getModelInfo),
  predictSingle: safeCall(predictSingle),
  predictBatch:  safeCall(predictBatch),
};

