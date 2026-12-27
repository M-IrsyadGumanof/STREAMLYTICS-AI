/**
 * Global error handler middleware Express
 * Menangkap semua error yang di-throw dari controller
 */
const errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  const status  = err.status || 500;
  const message = err.message || 'Terjadi kesalahan pada server';

  // Log error (di production bisa diarahkan ke file / logger)
  if (status >= 500) {
    console.error(`[ERROR ${status}] ${req.method} ${req.path} — ${message}`);
    if (process.env.NODE_ENV !== 'production') {
      console.error(err.stack);
    }
  }

  res.status(status).json({
    success: false,
    message,
    ...(process.env.NODE_ENV !== 'production' && status >= 500
      ? { stack: err.stack }
      : {}),
  });
};

module.exports = errorHandler;

