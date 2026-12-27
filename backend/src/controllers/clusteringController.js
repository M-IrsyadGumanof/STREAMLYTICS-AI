const { v4: uuidv4 } = require('uuid');
const pool     = require('../config/database');
const mlService = require('../services/mlService');

/**
 * GET /api/clustering/results
 * Mengambil hasil clustering (konten + cluster_id)
 * Query params: cluster_id, page, limit
 */
const getResults = async (req, res, next) => {
  try {
    const page      = Math.max(1, parseInt(req.query.page  || '1'));
    const limit     = Math.min(100, parseInt(req.query.limit || '20'));
    const offset    = (page - 1) * limit;
    const clusterId = req.query.cluster_id;

    let where  = ['cr.content_id IS NOT NULL'];
    let params = [];

    if (clusterId !== undefined) {
      where.push('cr.cluster_id = ?');
      params.push(parseInt(clusterId));
    }

    const whereClause = `WHERE ${where.join(' AND ')}`;

    const [rows] = await pool.query(
      `SELECT
         c.id, c.title, c.media_type, c.popularity,
         c.vote_average, c.vote_count, c.release_year, c.genres,
         cr.cluster_id
       FROM contents c
       INNER JOIN cluster_results cr ON c.id = cr.content_id
       ${whereClause}
       ORDER BY cr.cluster_id ASC, c.popularity DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM contents c
       INNER JOIN cluster_results cr ON c.id = cr.content_id
       ${whereClause}`,
      params
    );

    res.json({
      success: true,
      data: rows,
      pagination: { page, limit, total, total_pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/clustering/summary
 * Mengembalikan ringkasan karakteristik setiap cluster
 */
const getSummary = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT cluster_id, label, total_members,
              avg_popularity, avg_vote_average, avg_vote_count, avg_release_year,
              description
       FROM cluster_summary
       ORDER BY cluster_id ASC`
    );

    if (rows.length === 0) {
      return res.json({
        success: true,
        message: 'Belum ada hasil clustering. Jalankan POST /api/clustering/run terlebih dahulu.',
        data: [],
      });
    }

    res.json({
      success: true,
      data: {
        total_data:  rows.reduce((s, r) => s + r.total_members, 0),
        n_clusters:  rows.length,
        clusters:    rows,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/clustering/run
 * Meminta FastAPI ML Service menjalankan clustering pada seluruh dataset,
 * lalu menyimpan hasilnya ke database.
 *
 * Catatan: endpoint ini menggunakan model yang sudah dilatih Zahwa.
 * Jika model belum tersedia, FastAPI akan merespons 503.
 */
const runClustering = async (req, res, next) => {
  const runId = uuidv4();
  const conn  = await pool.getConnection();

  try {
    // 1. Catat run ke DB
    await conn.query(
      `INSERT INTO clustering_runs (run_id, status) VALUES (?, 'running')`,
      [runId]
    );

    // 2. Ambil semua data dari DB untuk dikirim ke ML service
    const [contents] = await conn.query(
      `SELECT id, popularity, vote_average, vote_count, release_year
       FROM contents`
    );

    if (contents.length === 0) {
      await conn.query(
        `UPDATE clustering_runs SET status='failed', message=? WHERE run_id=?`,
        ['Tidak ada data di tabel contents. Import dataset terlebih dahulu.', runId]
      );
      conn.release();
      return res.status(400).json({
        success: false,
        message: 'Tidak ada data di tabel contents. Import dataset streaming_content_trends.csv terlebih dahulu.',
      });
    }

    // 3. Panggil FastAPI ML Service
    const mlResponse = await mlService.predictBatch(contents.map(c => ({
      id:           c.id,
      popularity:   c.popularity,
      vote_average: c.vote_average,
      vote_count:   c.vote_count,
      release_year: c.release_year,
    })));

    const { predictions, cluster_summary, n_clusters } = mlResponse;

    // 4. Simpan hasil per-item ke cluster_results
    await conn.query(`DELETE FROM cluster_results WHERE run_id IS NULL OR run_id = ?`, [runId]);

    const resultValues = predictions.map(p => [p.id, p.cluster_id, runId]);
    await conn.query(
      `INSERT INTO cluster_results (content_id, cluster_id, run_id) VALUES ?`,
      [resultValues]
    );

    // 5. Simpan ringkasan cluster ke cluster_summary
    await conn.query(`DELETE FROM cluster_summary`);
    const summaryValues = cluster_summary.map(s => [
      s.cluster_id, s.label, s.total_members,
      s.avg_popularity, s.avg_vote_average, s.avg_vote_count, s.avg_release_year,
      s.description || null, runId,
    ]);
    await conn.query(
      `INSERT INTO cluster_summary
         (cluster_id, label, total_members, avg_popularity, avg_vote_average,
          avg_vote_count, avg_release_year, description, run_id)
       VALUES ?`,
      [summaryValues]
    );

    // 6. Update run status
    await conn.query(
      `UPDATE clustering_runs
       SET status='success', n_clusters=?, total_data=?
       WHERE run_id=?`,
      [n_clusters, contents.length, runId]
    );

    conn.release();

    res.json({
      success:    true,
      message:    'Clustering berhasil dijalankan dan hasil disimpan ke database.',
      data: {
        run_id:     runId,
        total_data: contents.length,
        n_clusters,
      },
    });
  } catch (err) {
    // Update run status jadi failed
    try {
      await conn.query(
        `UPDATE clustering_runs SET status='failed', message=? WHERE run_id=?`,
        [err.message, runId]
      );
    } catch (_) { /* abaikan */ }
    conn.release();
    next(err);
  }
};

module.exports = { getResults, getSummary, runClustering };

