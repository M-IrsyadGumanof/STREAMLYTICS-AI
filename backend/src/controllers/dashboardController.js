const pool = require('../config/database');

/**
 * GET /api/dashboard/summary
 * Mengembalikan statistik ringkasan dataset untuk dashboard
 */
const getSummary = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        COUNT(*)                                   AS total_content,
        SUM(media_type = 'movie')                  AS total_movies,
        SUM(media_type = 'tv')                     AS total_tv,
        ROUND(AVG(popularity), 2)                  AS avg_popularity,
        ROUND(AVG(vote_average), 2)                AS avg_vote_average,
        ROUND(AVG(vote_count), 0)                  AS avg_vote_count,
        MIN(release_year)                          AS min_release_year,
        MAX(release_year)                          AS max_release_year
      FROM contents
    `);

    // Jumlah cluster (dari cluster_summary jika sudah ada)
    const [clusterRows] = await pool.query(`
      SELECT COUNT(DISTINCT cluster_id) AS n_clusters
      FROM cluster_summary
    `);

    const summary = rows[0];
    summary.n_clusters = clusterRows[0]?.n_clusters || 0;

    res.json({ success: true, data: summary });
  } catch (err) {
    next(err);
  }
};

module.exports = { getSummary };

