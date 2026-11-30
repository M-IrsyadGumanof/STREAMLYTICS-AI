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
│   │   ├── Sidebar.vue          # Sidebar navigasi responsif (collapsible + mobile drawer)
│   │   ├── Navbar.vue           # Sticky navbar, indikator status API, & toggle tema
│   │   ├── StatCard.vue         # Kartu metrik KPI dengan skeleton loader
│   │   ├── HeroCluster3D.vue    # Visualisasi Ruang Cluster 3D interaktif di Dashboard
│   │   └── ClusterChart.vue     # Wrapper Chart.js (Doughnut & Bar) reaktif tema
│   ├── views/
│   │   ├── DashboardView.vue    # Homepage / Dashboard utama
│   │   ├── DatasetView.vue      # Dataset Explorer (dalam pengembangan)
│   │   ├── ClusteringView.vue   # Clustering Analysis (dalam pengembangan)
│   │   ├── VisualizationView.vue# Cluster Visualization (dalam pengembangan)
│   │   ├── InsightsView.vue     # Cluster Insights (dalam pengembangan)
│   │   └── PreprocessingView.vue# Preprocessing Information (dalam pengembangan)
│   ├── router/
│   │   └── index.js             # Routing 6 halaman wajib
│   ├── services/
│   │   └── api.js               # Instance Axios & endpoint REST API
│   ├── stores/
│   │   └── uiStore.js           # State tema, sidebar, dan status koneksi API
│   ├── App.vue                  # Kerangka layout utama
│   └── main.js
├── DESIGN.md                    # Panduan sistem desain visual UI/UX
├── .env.example                 # Contoh konfigurasi environment
└── package.json
```

---

## Status Progres Sementara

### Sudah Selesai
- Setup project Vue 3 + Vite + Tailwind CSS 4 + Vue Router + Pinia + Axios + Chart.js.
- Sistem tema **Dual Mode** (Dark Mode default + Toggle Light Mode tersimpan di `localStorage`).
- Layout utama responsif (`Sidebar.vue` collapsible di desktop / drawer di mobile, `Navbar.vue` sticky).
- Halaman **Dashboard (`DashboardView.vue`)** lengkap dengan efek **Ruang Cluster 3D Interaktif**, 4 `StatCard` KPI, grafik `ClusterChart`, skeleton loading, empty state, dan banner penanda data placeholder sementara saat backend belum aktif.
- Kerangka routing untuk seluruh 6 halaman wajib.

### Tahap Berikutnya
- Implementasi penuh halaman **Dataset Explorer** (pencarian, filter, paginasi, dan slide-over drawer detail konten).
- Implementasi halaman **Clustering Analysis**, **Cluster Visualization**, **Cluster Insights**, dan **Preprocessing Information**.
- Integrasi penuh dengan REST API Backend (Express.js & FastAPI ML Service).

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
