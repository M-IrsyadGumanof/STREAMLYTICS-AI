/**
 * Streamlytics AI — Script Import Dataset CSV ke MySQL
 *
 * Cara pakai:
 *   1. Letakkan file CSV di: database/streaming_content_trends.csv
 *      (atau database/cleaned_dataset.csv)
 *   2. Jalankan dari folder backend/:
 *      npm run import
 *      atau: node scripts/importDataset.js
 *      atau dengan path custom: node scripts/importDataset.js ../path/ke/file.csv
 *      atau reset isi tabel dulu: node scripts/importDataset.js --reset
 */

const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const mysql = require('mysql2/promise');

const DEFAULT_CSV_PATHS = [
  path.resolve(__dirname, '../../database/cleaned_dataset.csv'),
  path.resolve(__dirname, '../../database/streaming_content_trends.csv'),
];

/**
 * Parser CSV standar RFC-4180 (mendukung tanda kutip, koma di dalam kutip, dan multiline).
 */
function parseCSV(content) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    const next = content[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

function normalizeMediaType(val) {
  const v = String(val || '').trim().toLowerCase();
  if (v === 'tv' || v === 'tv show' || v === 'series' || v === 'tv_show') {
    return 'tv';
  }
  return 'movie';
}

function parseReleaseYear(record) {
  if (record.release_year !== undefined && record.release_year !== '') {
    const y = parseInt(record.release_year, 10);
    return Number.isNaN(y) ? null : y;
  }
  if (record.release_date) {
    const match = String(record.release_date).match(/^(\d{4})/);
    if (match) return parseInt(match[1], 10);
  }
  return null;
}

function toFloat(val, fallback = 0) {
  const n = parseFloat(val);
  return Number.isNaN(n) ? fallback : n;
}

function toInt(val, fallback = 0) {
  const n = parseInt(val, 10);
  return Number.isNaN(n) ? fallback : n;
}

async function main() {
  const args = process.argv.slice(2);
  const shouldReset = args.includes('--reset');
  const customPath = args.find((a) => !a.startsWith('--'));

  let csvPath = customPath ? path.resolve(process.cwd(), customPath) : null;
  if (!csvPath) {
    csvPath = DEFAULT_CSV_PATHS.find((p) => fs.existsSync(p));
  }

  if (!csvPath || !fs.existsSync(csvPath)) {
    console.error('❌ File dataset CSV tidak ditemukan.');
    console.error('   Letakkan file dataset di salah satu lokasi berikut:');
    DEFAULT_CSV_PATHS.forEach((p) => console.error(`   - ${p}`));
    console.error('   Atau kirim path file sebagai argumen: node scripts/importDataset.js <path-csv>');
    process.exit(1);
  }

  console.log(`📂 Membaca dataset: ${csvPath}`);
  const raw = fs.readFileSync(csvPath, 'utf8').replace(/^\uFEFF/, '');
  const parsed = parseCSV(raw);

  if (parsed.length < 2) {
    console.error('❌ File CSV kosong atau tidak memiliki baris data.');
    process.exit(1);
  }

  const headers = parsed[0].map((h) => h.trim().toLowerCase());
  const dataRows = parsed.slice(1).filter((r) => r.some((cell) => cell.trim() !== ''));

  console.log(`📊 Ditemukan ${dataRows.length} baris data. Menghubungkan ke MySQL...`);

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'streamlytics_db',
    charset: 'utf8mb4',
  });

  try {
    if (shouldReset) {
      console.log('🧹 Menghapus data lama (--reset)...');
      await conn.query('DELETE FROM cluster_results');
      await conn.query('DELETE FROM contents');
      await conn.query('ALTER TABLE contents AUTO_INCREMENT = 1');
    } else {
      const [[{ total }]] = await conn.query('SELECT COUNT(*) AS total FROM contents');
      if (total > 0) {
        console.log(`⚠️  Tabel contents sudah berisi ${total} data. Menambahkan data baru...`);
        console.log('   (Gunakan flag --reset jika ingin mengosongkan tabel terlebih dahulu)');
      }
    }

    const values = [];
    for (const r of dataRows) {
      const record = {};
      headers.forEach((h, idx) => {
        record[h] = r[idx] !== undefined ? r[idx].trim() : '';
      });

      const title = record.title || record.name || 'Untitled';
      const mediaType = normalizeMediaType(record.media_type || record.type);
      const popularity = toFloat(record.popularity, 0);
      const voteAverage = toFloat(record.vote_average, 0);
      const voteCount = toInt(record.vote_count, 0);
      const releaseYear = parseReleaseYear(record);
      const genres = record.genres || null;
      const overview = record.overview || null;

      values.push([
        title.slice(0, 500),
        mediaType,
        popularity,
        voteAverage,
        voteCount,
        releaseYear,
        genres ? genres.slice(0, 500) : null,
        overview,
      ]);
    }

    const BATCH_SIZE = 500;
    let inserted = 0;

    for (let i = 0; i < values.length; i += BATCH_SIZE) {
      const batch = values.slice(i, i + BATCH_SIZE);
      await conn.query(
        `INSERT INTO contents
           (title, media_type, popularity, vote_average, vote_count, release_year, genres, overview)
         VALUES ?`,
        [batch]
      );
      inserted += batch.length;
    }

    console.log(`✅ Berhasil mengimport ${inserted} data ke tabel contents!`);
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('❌ Gagal import dataset:', err.message);
  process.exit(1);
});

