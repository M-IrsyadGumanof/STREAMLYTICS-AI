-- ============================================================
-- STREAMLYTICS AI — Database Schema
-- Backend Developer: Muhammad Irsyad Gumanof
-- ============================================================

CREATE DATABASE IF NOT EXISTS streamlytics_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE streamlytics_db;

-- ============================================================
-- Tabel: contents
-- Menyimpan data film dan serial TV dari streaming_content_trends.csv
-- ============================================================
CREATE TABLE IF NOT EXISTS contents (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  title         VARCHAR(500)   NOT NULL,
  media_type    ENUM('movie', 'tv') NOT NULL DEFAULT 'movie',
  popularity    FLOAT          DEFAULT 0,
  vote_average  FLOAT          DEFAULT 0,
  vote_count    INT            DEFAULT 0,
  release_year  INT            DEFAULT NULL,
  genres        VARCHAR(500)   DEFAULT NULL,
  overview      TEXT           DEFAULT NULL,
  created_at    TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_media_type   (media_type),
  INDEX idx_release_year (release_year),
  INDEX idx_popularity   (popularity)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- Tabel: cluster_results
-- Menyimpan hasil clustering per konten (dari model Zahwa)
-- ============================================================
CREATE TABLE IF NOT EXISTS cluster_results (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  content_id    INT            NOT NULL,
  cluster_id    INT            NOT NULL,
  run_id        VARCHAR(50)    DEFAULT NULL COMMENT 'ID sesi clustering (opsional)',
  created_at    TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY   (content_id)  REFERENCES contents(id) ON DELETE CASCADE,
  INDEX idx_cluster_id  (cluster_id),
  INDEX idx_run_id      (run_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- Tabel: cluster_summary
-- Menyimpan karakteristik setiap cluster (centroid, label, dll.)
-- Diisi setelah model Zahwa diserahkan dan dijalankan
-- ============================================================
CREATE TABLE IF NOT EXISTS cluster_summary (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  cluster_id        INT           NOT NULL UNIQUE,
  label             VARCHAR(255)  DEFAULT NULL COMMENT 'Label interpretasi cluster',
  total_members     INT           DEFAULT 0,
  avg_popularity    FLOAT         DEFAULT 0,
  avg_vote_average  FLOAT         DEFAULT 0,
  avg_vote_count    FLOAT         DEFAULT 0,
  avg_release_year  FLOAT         DEFAULT 0,
  description       TEXT          DEFAULT NULL,
  run_id            VARCHAR(50)   DEFAULT NULL,
  created_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- Tabel: clustering_runs
-- Log setiap kali proses clustering dijalankan
-- ============================================================
CREATE TABLE IF NOT EXISTS clustering_runs (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  run_id        VARCHAR(50)    NOT NULL UNIQUE,
  n_clusters    INT            DEFAULT NULL,
  total_data    INT            DEFAULT NULL,
  status        ENUM('pending', 'running', 'success', 'failed') DEFAULT 'pending',
  message       VARCHAR(500)   DEFAULT NULL,
  created_at    TIMESTAMP      DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

