# ml-service — FastAPI ML Service

Layanan Machine Learning untuk **Streamlytics AI**.  
Dikerjakan oleh **Muhammad Irsyad Gumanof** (Backend Developer).

---

## Deskripsi

Service ini menyediakan REST API berbasis **FastAPI** untuk melakukan prediksi cluster menggunakan model K-Means yang dilatih oleh **Zahwa**.

> ⚠️ **Model belum tersedia saat ini.** Zahwa akan menyerahkan file `model/kmeans_pipeline.joblib` setelah proses training di Google Colab selesai. Semua endpoint prediksi sudah siap — cukup letakkan file model dan restart service.

---

## Struktur Folder

```
ml-service/
├── main.py               ← FastAPI application (entry point)
├── requirements.txt      ← Dependensi Python
├── model/
│   ├── .gitkeep          ← Placeholder (folder model di-track, file .joblib tidak)
│   └── kmeans_pipeline.joblib   ← (dari Zahwa, belum ada)
└── README.md
```

---

## Cara Menjalankan

### 1. Buat virtual environment

```bash
cd ml-service
python -m venv venv

# Windows
venv\Scripts\activate

# Linux/macOS
source venv/bin/activate
```

### 2. Install dependensi

```bash
pip install -r requirements.txt
```

### 3. Jalankan service

```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Service akan berjalan di `http://localhost:8000`.

> Jika model belum ada, service tetap berjalan. Endpoint `/predict` dan `/predict-batch` akan merespons `503` sampai model tersedia.

---

## Endpoint API

| Method | Endpoint          | Deskripsi                              |
|--------|-------------------|----------------------------------------|
| GET    | `/`               | Health check dan status model          |
| GET    | `/model-info`     | Info model yang dimuat                 |
| GET    | `/docs`           | Swagger UI (otomatis dari FastAPI)     |
| POST   | `/predict`        | Prediksi cluster satu item             |
| POST   | `/predict-batch`  | Prediksi cluster banyak item sekaligus |

### Contoh request `POST /predict`

```json
{
  "popularity": 85.5,
  "vote_average": 8.2,
  "vote_count": 1200,
  "release_year": 2024
}
```

### Contoh response

```json
{
  "cluster_id": 1
}
```

---

## Format Model dari Zahwa

Model yang diserahkan Zahwa (`kmeans_pipeline.joblib`) harus mengikuti salah satu format berikut:

**Format 1 — Dictionary (direkomendasikan):**
```python
{
  "scaler":    StandardScaler_instance,
  "kmeans":    KMeans_instance,
  "n_clusters": 3,
  "features":  ["popularity", "vote_average", "vote_count", "release_year"],
  "metadata":  { ... }  # opsional
}
```

**Format 2 — sklearn Pipeline:**
```python
sklearn.pipeline.Pipeline([
  ("scaler", StandardScaler()),
  ("kmeans", KMeans(n_clusters=3))
])
```

> Urutan fitur **HARUS** sama dengan saat training. Konfirmasi dengan Zahwa sebelum deploy.

---

## Integrasi dengan Backend Express

Backend Express (`backend/src/services/mlService.js`) sudah dikonfigurasi untuk memanggil service ini di `http://localhost:8000`.

Pastikan variabel `ML_SERVICE_URL` di file `.env` backend sudah diset dengan benar.

