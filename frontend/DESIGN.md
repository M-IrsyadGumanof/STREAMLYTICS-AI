# Design System: Streamlytics AI

**Peran:** Frontend Developer (Zikra) — Branch `frontend-zikra`  
**Tech Stack:** Vue 3 (`<script setup>`), Vite, Tailwind CSS 4, Vue Router, Pinia, Axios, Chart.js (`vue-chartjs`), Lucide Icons  
**Sumber Kebenaran Visual:** Dokumen ini menjadi acuan tunggal desain UI/UX seluruh halaman frontend Streamlytics AI.

---

## 1. Visual Theme & Atmosphere

**Streamlytics AI** mengusung atmosfer **Cinema Analytics Studio** — perpaduan antara ruang screening film modern yang tenang dan studio analitik data yang presisi. Antarmuka dirancang dalam **Dual Mode (Dark Mode sebagai default, disertai Toggle Light Mode)**:

- **Dark Mode (Default — *Cinema Analytics Studio*):** Permukaan bernuansa slate malam yang dalam menjaga fokus mata pada visualisasi cluster Chart.js, angka KPI, dan kontras aksen merah sinema.
- **Light Mode (Toggle — *Presentation Mode*):** Permukaan kertas bersih berlatar abu alabaster lembut dengan kontras teks tinggi agar tetap tajam saat dipresentasikan menggunakan proyektor atau di ruangan terang. Preferensi mode disimpan di `localStorage` dan dapat diubah kapan saja melalui tombol toggle di top navbar.
- **Prinsip Estetika (*Spend Boldness in One Place*):** Keberanian visual—khususnya **efek 3D interaktif**—dipusatkan pada area Hero di halaman utama (`DashboardView.vue`). Seluruh tabel data, filter, dan grafik analitik di halaman lainnya dijaga tetap datar, tenang, dan berdisiplin tinggi agar pembacaan data K-Means Clustering tidak terganggu.

---

## 2. Color Palette & Roles (`Midnight Slate & Crimson Cinema`)

### A. Dark Mode (Default)

| Nama Deskriptif | Hex Code | Peran Fungsional |
| :--- | :--- | :--- |
| **Deep Midnight Slate** | `#0B1120` | Latar belakang kanvas utama aplikasi |
| **Elevated Night Slate** | `#111827` | Permukaan sidebar, sticky navbar, card metrik, dan container tabel |
| **Interactive Slate Surface** | `#1E293B` | Latar hover baris tabel, tombol sekunder, input form, dan badge netral |
| **Crisp Slate Hairline** | `#273449` | Garis tepi (border `1px`) card, pemisah sidebar, dan garis tabel |
| **Crisp Porcelain** | `#F8FAFC` | Teks judul utama, angka KPI besar, dan isi data penting |
| **Muted Pewter** | `#94A3B8` | Teks deskripsi sekunder, label sumbu grafik, metadata, dan placeholder |
| **Cinema Crimson** | `#E11D48` | Aksen merek utama, tombol CTA primer, dan indikator menu sidebar aktif |
| **Deep Ruby** | `#BE123C` | State hover dan active untuk tombol primer |

### B. Light Mode (Toggle — Presentation Mode)

| Nama Deskriptif | Hex Code | Peran Fungsional |
| :--- | :--- | :--- |
| **Soft Alabaster Slate** | `#F8FAFC` | Latar belakang kanvas utama aplikasi |
| **Pure Paper White** | `#FFFFFF` | Permukaan sidebar, sticky navbar, card metrik, dan container tabel |
| **Cool Cloud Hover** | `#F1F5F9` | Latar hover baris tabel, tombol sekunder, dan input form |
| **Cool Mist Border** | `#E2E8F0` | Garis tepi (border `1px`) card, pemisah layout, dan garis tabel |
| **Ink Slate** | `#0F172A` | Teks judul utama, angka KPI, dan data tabel |
| **Graphite Muted** | `#475569` | Teks sekunder, subjudul, dan label sumbu grafik |
| **Cinema Crimson Accessible** | `#BE123C` | Aksen primer dengan rasio kontras WCAG AA di atas latar putih |
| **Dark Crimson** | `#9F1239` | State hover dan active untuk tombol primer di Light Mode |

### C. Warna Status Semantik

| Status | Nama Deskriptif | Hex Code | Peran Fungsional |
| :--- | :--- | :--- | :--- |
| **Success** | **Signal Emerald** | `#10B981` | Indikator API terhubung, proses clustering selesai, metrik valid |
| **Warning** | **Warm Amber** | `#F59E0B` | Banner penanda *Mode Data Dummy Sementara* atau peringatan proses |
| **Danger / Error** | **Crimson Alert** | `#EF4444` | Pesan kegagalan fetch API, timeout backend, dan status offline |
| **Info** | **Electric Cyan** | `#06B6D4` | Informasi metodologi preprocessing, tooltip bantuan, dan badge netral |

### D. Palet Kategorikal Cluster (Chart.js)

> **Catatan Metodologis:** Warna dan `cluster_id` (`0`, `1`, `2`, dst.) semata-mata berfungsi sebagai **pembeda kategori kelompok**, bukan tingkatan kualitas atau peringkat. Palet dipilih agar mudah dibedakan secara visual dan ramah terhadap defisiensi penglihatan warna.

- **Cluster 0:** **Crimson Coral** (`#F43F5E`)
- **Cluster 1:** **Electric Cyan** (`#06B6D4`)
- **Cluster 2:** **Warm Amber** (`#F59E0B`)
- **Cluster 3:** **Signal Emerald** (`#10B981`)
- **Cluster 4:** **Vivid Violet** (`#8B5CF6`)
- **Fallback Cluster 5+:** **Sky Indigo** (`#3B82F6`), **Tangerine** (`#F97316`)

### E. Referensi Token CSS (Tailwind CSS 4)

```css
@import "tailwindcss";

:root,
[data-theme="dark"] {
  --bg-canvas: #0B1120;
  --bg-surface: #111827;
  --bg-surface-hover: #1E293B;
  --border-subtle: #273449;
  --text-primary: #F8FAFC;
  --text-secondary: #94A3B8;
  --accent-primary: #E11D48;
  --accent-hover: #BE123C;
  --status-success: #10B981;
  --status-warning: #F59E0B;
  --status-error: #EF4444;
  --status-info: #06B6D4;
}

[data-theme="light"] {
  --bg-canvas: #F8FAFC;
  --bg-surface: #FFFFFF;
  --bg-surface-hover: #F1F5F9;
  --border-subtle: #E2E8F0;
  --text-primary: #0F172A;
  --text-secondary: #475569;
  --accent-primary: #BE123C;
  --accent-hover: #9F1239;
}
```

---

## 3. Typography Rules

Aplikasi menggunakan dua keluarga huruf dengan pembagian peran yang tegas:

- **UI & Display Sans (`Plus Jakarta Sans`, weights `400`, `500`, `600`, `700`):** Digunakan untuk seluruh judul halaman, navigasi sidebar, label filter, paragraf deskripsi, dan tombol. Memiliki karakter geometris modern yang bersih pada ukuran besar maupun kecil.
- **Tabular Data & Mono (`JetBrains Mono`, weights `400`, `500`, `600`):** Wajib digunakan dengan `font-variant-numeric: tabular-nums` pada seluruh angka KPI di `StatCard`, nilai numerik di tabel (`popularity`, `vote_average`, `vote_count`, `release_year`), `cluster_id`, serta angka pada tooltip Chart.js agar kolom angka sejajar vertikal dengan rapi.

### Skala Tipografi
- **Page Title:** `24px–28px`, Semibold (`600`) hingga Bold (`700`), *tight tracking* (`-0.02em`).
- **Section Heading:** `18px–20px`, Semibold (`600`).
- **Card Title:** `15px–16px`, Semibold (`600`).
- **KPI Metric Number:** `28px–32px`, Bold (`700`), `JetBrains Mono`, `tabular-nums`.
- **Body & Table Cell:** `14px`, Regular (`400`), line-height `1.6`.
- **Caption & Table Header:** `12px–13px`, Medium (`500`).

### Disiplin Penulisan Tipografi
- Gunakan *sentence case* yang alami pada judul dan label navigasi (hindari penggunaan *ALL-CAPS eyebrow* di atas setiap heading).
- Jangan memberi warna berbeda atau gaya miring hanya pada satu kata di tengah judul secara acak.
- Batasi panjang baris teks penjelasan maksimal ~75 karakter agar tetap nyaman dibaca.

---

## 4. Component Stylings (`Subtle Border & Crisp Elevation`)

Seluruh komponen mengikuti prinsip permukaan yang rapi, terstruktur, dan bebas dari efek dekoratif berlebihan:

- **Buttons:**
  - Memiliki sudut membulat lembut (`8px`), padding nyaman (`px-4 py-2`), dan transisi warna cepat (`150ms`).
  - **Primary CTA:** Berlatar *Cinema Crimson* (`#E11D48` di Dark / `#BE123C` di Light) dengan teks putih crisp dan *focus-visible ring* yang jelas.
  - **Secondary / Ghost:** Berlatar transparan atau *Interactive Slate Surface* dengan border tipis `1px`.
- **Cards & Containers:**
  - Sudut membulat halus (`12px`), border tegas `1px solid` (*Crisp Slate Hairline* / *Cool Mist Border*), dengan bayangan minimal (nyaris datar di Dark Mode; bayangan lembut tipis `0 1px 3px rgba(15, 23, 42, 0.06)` di Light Mode).
- **Inputs, Search, & Filters:**
  - Sudut membulat lembut (`8px`), tinggi seragam (`40px`), border `1px`, dan highlight fokus cincin crimson lembut saat aktif.
- **Data Tables:**
  - Header tabel memiliki latar sedikit kontras dengan *sticky top* halus saat scroll.
  - Baris tabel memiliki ruang vertikal lega (`py-3 px-4`), highlight hover halus, dan kolom angka rata kanan memakai `JetBrains Mono tabular-nums`.
  - Klik baris pada **Dataset Explorer** memicu *Slide-over Detail Drawer*.
- **Slide-over Detail Drawer (`Dataset Explorer`):**
  - Panel geser dari sisi kanan dengan lebar `440px–480px` di desktop dan *full-width sheet* di layar mobile, disertai backdrop redup lembut.
  - Menampilkan detail lengkap konten dari `GET /api/dataset/:id` (judul, tipe media, genre/overview jika tersedia, serta seluruh metrik numerik dan status cluster) tanpa meninggalkan posisi tabel.
- **System States (Wajib di Semua Halaman):**
  - **Loading State:** Skeleton loader berbentuk kontur card/baris tabel yang berdenyut halus (bukan sekadar spinner kosong di tengah layar).
  - **Dummy Mode Banner:** Banner peringatan bernuansa *Warm Amber* (`#F59E0B`) di bagian atas halaman atau badge di navbar apabila backend belum terhubung dan frontend menampilkan data dummy sementara.
  - **Error State:** Kartu pesan lugas yang menjelaskan kendala koneksi API beserta tombol aksi **"Muat Ulang Data"**.
  - **Empty State:** Ilustrasi ikon minimalis dengan penjelasan singkat dan tombol tindakan (misalnya **"Reset Filter"**) ketika hasil pencarian/filter kosong.

---

## 5. Layout Principles & Navigation Architecture

Aplikasi menggunakan pola **Collapsible Left Sidebar + Sticky Top Navbar** dengan lebar maksimal area konten `1440px`:

- **Collapsible Left Sidebar:**
  - **Desktop (`>= 1024px`):** Lebar `248px` saat terbuka (*expanded*) dan `72px` saat diringkas (*collapsed*, hanya menampilkan ikon Lucide dengan tooltip nama menu).
  - **Mobile (`< 1024px`):** Tersembunyi secara default dan terbuka sebagai *slide-in drawer* dengan backdrop saat tombol menu di navbar ditekan.
  - Berisi logo/identitas **Streamlytics AI** dan daftar 6 halaman wajib sesuai buku panduan.
- **Sticky Top Navbar (`64px` tinggi):**
  - Kiri: Tombol toggle collapse sidebar (desktop) / tombol buka drawer (mobile) + Judul halaman aktif.
  - Kanan: Indikator status API (*Terhubung* / *Data Dummy Sementara*) + Tombol Toggle **Dark / Light Mode**.
- **Grid & Spacing:**
  - Padding kanvas utama `16px` pada mobile dan `24px–32px` pada desktop.
  - Grid KPI 4 kolom di desktop (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-4`) dengan jarak antar elemen (`gap`) konsisten `16px–24px`.

### Wireframe Layout Desktop & Mobile

```text
DESKTOP (>= 1024px)
+------------------+-------------------------------------------------------+
| STREAMLYTICS AI  | [=] Halaman Aktif        [API Status]  [Dark/Light]  |
+------------------+-------------------------------------------------------+
| [>] Dashboard    |                                                       |
| [ ] Dataset      |   +-----------------------------------------------+   |
| [ ] Clustering   |   |  Konten Utama (max-width: 1440px)             |   |
| [ ] Visualisasi  |   |  - Dashboard: Hero 3D + KPI Grid + Ringkasan  |   |
| [ ] Insights     |   |  - Halaman lain: Filter + Tabel / Chart.js    |   |
| [ ] Preprocessing|   +-----------------------------------------------+   |
+------------------+-------------------------------------------------------+

MOBILE (< 1024px)
+------------------------------------------+
| [=] Halaman Aktif    [API] [Dark/Light]  |
+------------------------------------------+
|  (Sidebar terbuka sebagai slide drawer)  |
|                                          |
|  [KPI Card 1]                            |
|  [KPI Card 2]                            |
|  [Konten / Tabel Scrollable]             |
+------------------------------------------+
```

---

## 6. Homepage 3D Spatial Signature Effect (`DashboardView.vue`)

Sesuai arahan ketua tim dan preferensi desain, halaman Homepage (`DashboardView.vue`) menghadirkan **Full-Width Hybrid 3D Spatial Cluster Observatory** — panggung 3D lebar penuh (`min-height: 450px–480px`) berbasis HTML5 `<canvas>` 60fps yang ringan (tanpa library eksternal berat) dan tersinkronisasi dua arah dengan grafik serta kartu ringkasan cluster:

1. **Full-Width Interactive 3D Cluster Canvas:**
   - Memproyeksikan titik konten (`popularity`, `vote_average`, `vote_count`) beserta bingkai kubus sumbu 3D, garis taut ke pusat centroid, dan **pulsing radar ring** pada setiap centroid dengan warna **Palet Kategorikal Cluster**.
   - Pada layar desktop (`>= 1024px`), pusat proyeksi 3D digeser ke area kanan agar overlay judul, deskripsi, dan CTA di sebelah kiri tetap terbaca jelas tanpa menghalangi awan titik 3D.
2. **Kontrol Kamera, Hover Tooltip, & Sinkronisasi Dua Arah:**
   - **Drag 360° & Kontrol HUD:** Pengguna dapat memutar ruang 3D bebas dengan pointer, melakukan *Zoom In/Out*, menjeda/memutar *auto-orbit*, serta mereset kamera.
   - **Hover Node Tooltip:** Mengarahkan kursor ke titik konten menampilkan tooltip detail (`title`, `media_type`, `release_year`, `cluster_id`, `popularity`, `vote_average`, `vote_count`).
   - **Bidirectional Sync:** Mengklik titik 3D, pill filter cluster di bawah panggung, segmen `ClusterChart`, atau kartu ringkasan cluster akan menerbangkan sudut kamera 3D (*fly-to centroid*) dan meredupkan cluster lainnya secara serempak.
3. **Batasan & Aksesibilitas:**
   - Efek 3D **hanya hadir di area Hero Homepage** (`DashboardView.vue`), tidak diterapkan pada tabel atau grafik analitik di halaman lain agar akurasi pembacaan data tetap terjaga.
   - Menghormati `prefers-reduced-motion: reduce`: animasi orbit otomatis dan denyut centroid berhenti menjadi tampilan statis yang rapi, sementara pada mobile jumlah sampel titik disederhanakan agar performa tetap lancar.

---

## 7. Data Visualization Guidelines (Chart.js)

Seluruh grafik pada `ClusterChart.vue` dan `VisualizationView.vue` menggunakan standar konfigurasi Chart.js berikut:

- **Grid & Sumbu:** Garis grid sangat tipis (`rgba(148, 163, 184, 0.12)` pada Dark Mode; `rgba(15, 23, 42, 0.08)` pada Light Mode). Label sumbu menggunakan `JetBrains Mono` ukuran `11px–12px`.
- **Legenda:** Ditempatkan rapi di atas atau bawah area plot dengan nama/label cluster dari hasil API (`cluster_id` + `label`).
- **Tooltip Kustom:** Berlatar permukaan kontras dengan border tipis `1px`, menampilkan:
  - `title` dan `media_type` (Movie / TV Show)
  - `cluster_id` dan `label` interpretasi cluster
  - Empat fitur numerik dengan format rapi: `popularity`, `vote_average`, `vote_count`, dan `release_year`.
- **Reaktif Tema:** Warna teks label, garis grid, dan latar tooltip otomatis menyesuaikan ketika pengguna berpindah antara Dark Mode dan Light Mode.

---

## 8. Blueprint 6 Halaman Utama

1. **`DashboardView.vue` (Dashboard / Homepage):**
   - **Hero 3D Spatial Cluster Showcase:** Pengenalan singkat Streamlytics AI, tombol pintasan ke *Clustering Analysis* & *Dataset Explorer*, serta kanvas efek 3D interaktif.
   - **4 StatCard KPI:** Total Konten, Total Cluster (`n_clusters`), Rata-rata Rating (`vote_average`), dan Konten Terpopuler / Rasio Movie vs TV.
   - **Ringkasan Distribusi:** Grafik ringkas proporsi anggota tiap cluster dan distribusi tipe media (`movie` vs `tv`).
2. **`DatasetView.vue` (Dataset Explorer):**
   - Toolbar pencarian judul, filter `media_type` (`all`, `movie`, `tv`), dan filter rentang/tahun `release_year`.
   - Tabel data responsif (`id`, `title`, `media_type`, `popularity`, `vote_average`, `vote_count`, `release_year`) dengan paginasi.
   - Klik baris membuka **Slide-over Detail Drawer** yang mengambil data dari `GET /api/dataset/:id`.
3. **`ClusteringView.vue` (Clustering Analysis):**
   - Panel ringkasan status clustering dan tombol **"Jalankan Clustering"** (`POST /api/clustering/run`) dengan indikator proses loading yang jelas.
   - Filter berdasarkan `cluster_id` / label cluster.
   - Tabel hasil pengelompokan konten beserta status cluster masing-masing dari `GET /api/clustering/results`.
4. **`VisualizationView.vue` (Cluster Visualization):**
   - Panel kontrol pemilih sumbu **X** dan **Y** dari atribut numerik (`popularity`, `vote_average`, `vote_count`, `release_year`) untuk **Scatter Plot** interaktif Chart.js.
   - Grafik **Bar Chart** dan **Doughnut Chart** perbandingan jumlah anggota antar cluster.
5. **`InsightsView.vue` (Cluster Insights):**
   - Grid kartu karakteristik setiap cluster dari `GET /api/clustering/summary`.
   - Setiap kartu menampilkan badge warna kategorikal cluster, `cluster_id`, `label` interpretasi centroid, `total_members` + persentase, ringkasan nilai rata-rata fitur, serta daftar contoh judul representatif.
6. **`PreprocessingView.vue` (Preprocessing Information):**
   - Alur visual bertahap (*step-by-step pipeline*) proses pembersihan dan persiapan dataset `streaming_content_trends.csv`: pengecekan *missing value*, penghapusan duplikat, seleksi 4 fitur numerik awal, serta normalisasi menggunakan `StandardScaler`.
   - Bagian ringkasan evaluasi model (informasi penentuan jumlah *K* dengan *Elbow Method* dan *Silhouette Score* berdasarkan dokumentasi eksperimen tim ML).

---

## 9. Copywriting, Bahasa, & Standar Aksesibilitas

- **Bahasa Antarmuka:** Bahasa Indonesia yang lugas, profesional, dan konsisten, sambil mempertahankan istilah teknis Machine Learning standar (`Cluster`, `Centroid`, `Silhouette Score`, `StandardScaler`, `Elbow Method`).
- **Suara Aktif pada Tombol (CTA):** Gunakan kata kerja langsung sesuai aksi, seperti **"Jalankan Clustering"**, **"Muat Ulang Data"**, **"Lihat Detail"**, dan **"Reset Filter"**.
- **Aksesibilitas Wajib:**
  - Kontras warna teks minimal memenuhi standar **WCAG 2.1 AA** di Dark Mode maupun Light Mode.
  - Seluruh elemen interaktif (tombol, tautan sidebar, baris tabel yang dapat diklik, toggle tema) memiliki indikator `focus-visible` yang jelas untuk navigasi keyboard.
  - Tata letak diuji responsif mulai dari lebar layar mobile `375px` hingga desktop `1440px+` tanpa horizontal overflow pada container utama.
