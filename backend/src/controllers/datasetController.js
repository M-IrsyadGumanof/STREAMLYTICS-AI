const pool = require('../config/database');

/**
 * GET /api/dataset
 * Mengambil daftar konten dengan pagination dan filter opsional
 * Query params: page, limit, media_type, search
 */
const getAll = async (req, res, next) => {
  try {
    const page       = Math.max(1, parseInt(req.query.page  || '1'));
    const limit      = Math.min(100, parseInt(req.query.limit || '20'));
    const offset     = (page - 1) * limit;
    const mediaType  = req.query.media_type;
    const search     = req.query.search;

    let where  = [];
    let params = [];

    if (mediaType && ['movie', 'tv'].includes(mediaType)) {
      where.push('media_type = ?');
      params.push(mediaType);
    }
    if (search) {
      where.push('title LIKE ?');
      params.push(`%${search}%`);
    }

    const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [rows]  = await pool.query(
      `SELECT id, title, media_type, popularity, vote_average, vote_count, release_year, genres
       FROM contents ${whereClause}
       ORDER BY popularity DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM contents ${whereClause}`,
      params
    );

    res.json({
      success: true,
      data: rows,
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/dataset/:id
 * Mengambil detail satu konten berdasarkan ID
 */
const getById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.query(
      `SELECT c.*, cr.cluster_id
       FROM contents c
       LEFT JOIN cluster_results cr ON c.id = cr.content_id
       WHERE c.id = ?
       LIMIT 1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Konten dengan id ${id} tidak ditemukan`,
      });
    }

    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAll, getById };

