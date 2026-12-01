# Streamlytics AI — Frontend

Dokumentasi sementara untuk bagian **Frontend Developer (Zikra)** pada branch `frontend-zikra`.

**Judul Proyek:** Pengembangan Sistem Analisis dan Pengelompokan Tren Konten Film dan Serial Televisi Menggunakan Algoritma K-Means Clustering Berbasis Web.

---

## Tech Stack

- **Framework:** Vue 3 (Composition API `<script setup>`)
- **Build Tool:** Vite
- **Styling:** Tailwind CSS 4
- **Routing:** Vue Router
- **State Management:** Pinia
- **HTTP Client:** Axios
- **Visualisasi:** Chart.js (`vue-chartjs`)
- **Ikon UI:** Lucide (`lucide-vue-next`)

---

## Struktur Folder `frontend/`

```text
frontend/
├── src/
│   ├── assets/
│   │   └── main.css             # Konfigurasi Tailwind CSS 4 & token tema Dark/Light
│   ├── components/
│   │   ├── Sidebar.vue            # Sidebar navigasi responsif (collapsible + mobile drawer)
│   │   ├── Navbar.vue             # Sticky navbar, indikator status API, & toggle tema
│   │   ├── StatCard.vue           # Kartu metrik KPI dengan skeleton loader
│   │   ├── DummyDataBanner.vue    # Banner penanda mode data placeholder sementara
│   │   ├── ContentDetailDrawer.vue# Slide-over drawer detail konten (GET /api/dataset/:id)
│   │   ├── HeroCluster3D.vue      # Observatorium Ruang Cluster 3D interaktif di Dashboard
│   │   ├── ClusterChart.vue       # Grafik Chart.js (Doughnut & Bar) reaktif tema
│   │   └── ClusterScatterChart.vue# Scatter Plot interaktif & posisi centroid (Chart.js)
│   ├── utils/
│   │   └── placeholderData.js     # Palet cluster & placeholder sementara berformat API backend
│   ├── views/
│   │   ├── DashboardView.vue      # Homepage / Dashboard utama + sinkronisasi 3D
│   │   ├── DatasetView.vue        # Dataset Explorer (search, filter, paginasi, drawer)
│   │   ├── ClusteringView.vue     # Clustering Analysis (filter cluster & POST run)
│   │   ├── VisualizationView.vue  # Cluster Visualization (Scatter, Bar, Doughnut)
│   │   ├── InsightsView.vue       # Cluster Insights (profil centroid & contoh konten)
│   │   └── PreprocessingView.vue  # Preprocessing Information (alur pipeline & fitur)
│   ├── router/
│   │   └── index.js               # Routing 6 halaman wajib
│   ├── services/
│   │   └── api.js                 # Instance Axios & endpoint REST API
│   ├── stores/
│   │   └── uiStore.js             # State tema, sidebar, dan status koneksi API
│   ├── App.vue                    # Kerangka layout utama
│   └── main.js
├── DESIGN.md                      # Panduan sistem desain visual UI/UX
├── .env.example                   # Contoh konfigurasi environment
└── package.json
```

---

## Status Progres Sementara

### Sudah Selesai
- Setup project Vue 3 + Vite + Tailwind CSS 4 + Vue Router + Pinia + Axios + Chart.js.
- Sistem tema **Dual Mode** (Dark Mode default + Toggle Light Mode tersimpan di `localStorage`).
- Layout utama responsif (`Sidebar.vue` collapsible di desktop / drawer di mobile, `Navbar.vue` sticky).
- **Seluruh 6 Halaman Utama telah diimplementasikan** dan diselaraskan dengan struktur JSON backend Express:
  1. `DashboardView.vue` — Full-width Observatorium Ruang Cluster 3D interaktif, 4 KPI `StatCard`, grafik & ringkasan cluster tersinkronisasi dua arah.
  2. `DatasetView.vue` — Pencarian judul, filter `media_type`, paginasi, dan `ContentDetailDrawer`.
  3. `ClusteringView.vue` — Filter cluster, tabel hasil K-Means, dan pemicu `POST /api/clustering/run`.
  4. `VisualizationView.vue` — Scatter Plot interaktif (pilihan sumbu X/Y + posisi centroid) serta Bar & Doughnut Chart.
  5. `InsightsView.vue` — Kartu karakteristik tiap cluster beserta perbandingan fitur centroid dan contoh konten representatif.
  6. `PreprocessingView.vue` — Ringkasan tahapan preprocessing `streaming_content_trends.csv`, `StandardScaler`, dan referensi evaluasi model.

### Tahap Berikutnya
- Penambahan animasi mikro ringan & polesan transisi UI.
- Integrasi langsung dengan server Backend Express + MySQL + FastAPI ML Service saat model final dari tim ML siap.

---

## Cara Menjalankan di Lokal

**Prasyarat:** Node.js (disarankan v20+) dan npm.

1. Masuk ke folder `frontend/`:
   ```bash
   cd frontend
   ```
2. Install dependensi:
   ```bash
   npm install
   ```
3. Salin `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```
   *(Di PowerShell Windows: `Copy-Item .env.example .env`)*
   Sesuaikan nilai `VITE_API_BASE_URL` di `.env` jika URL backend berbeda (default: `http://localhost:3000/api`).
4. Jalankan server development:
   ```bash
   npm run dev
   ```
5. Build untuk produksi:
   ```bash
   npm run build
   ```

---

## Kontrak Endpoint API yang Digunakan

| Method | Endpoint | Fungsi |
| :--- | :--- | :--- |
| `GET` | `/api/dashboard/summary` | Statistik ringkasan dashboard |
| `GET` | `/api/dataset` | Daftar konten film & serial TV |
| `GET` | `/api/dataset/:id` | Detail konten berdasarkan ID |
| `GET` | `/api/clustering/results` | Hasil clustering setiap data |
| `GET` | `/api/clustering/summary` | Ringkasan karakteristik cluster |
| `POST` | `/api/clustering/run` | Menjalankan atau meminta proses clustering |
