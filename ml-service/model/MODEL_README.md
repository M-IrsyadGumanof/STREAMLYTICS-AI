# Streamlytics AI - Machine Learning (K-Means Clustering)

Model klasterisasi tren konten streaming menggunakan **K-Means Clustering** dalam `scikit-learn` `Pipeline` (`SimpleImputer` → `StandardScaler` → `KMeans`).

## Dataset
- Sumber: `dataset/streaming_content_trends.csv` (988 baris, 14 kolom)
- Hasil preprocessing: `dataset/cleaned_dataset.csv`

## Fitur Training (Urutan Harus Konsisten)
1. `popularity`
2. `vote_average`
3. `vote_count`
4. `release_year`

## Preprocessing
- Konversi 4 fitur utama ke tipe numerik (`errors="coerce"`) dan mengganti nilai `inf`/`-inf` menjadi `NaN`.
- Baris dengan `vote_average == 0` dan `vote_count == 0` (48 baris) diubah menjadi `NaN` karena dianggap belum memiliki rating, bukan rating buruk.
- Baris duplikat identik dihapus menggunakan `drop_duplicates()` (0 baris duplikat ditemukan).
- Missing value pada fitur numerik (48 pada `vote_average`, 1 pada `release_year`) diisi otomatis menggunakan `SimpleImputer(strategy="median")` di dalam pipeline.
- Pencilan (*outliers*) alami tetap dipertahankan karena merepresentasikan konten populer nyata.

## Normalisasi & Model
- Normalisasi: `StandardScaler` (Z-score normalization)
- Model: `KMeans(n_clusters=3, random_state=42, n_init=10)`

## Evaluasi Model Final (`K = 3`)
- **Inertia:** `2339.571195`
- **Silhouette Score:** `0.406550`
- Catatan: setelah perbaikan `mask_unrated`, skor silhouette tertinggi ada pada `K = 4` (`0.442754`). `K = 3` dipilih untuk mempertahankan 3 segmen utama yang mudah diinterpretasikan.

### Interpretasi Cluster
| Cluster | Jumlah | Popularity (mean) | Vote Average (mean) | Vote Count (mean) | Release Year (mean) | Karakteristik |
|---:|---:|---:|---:|---:|---:|---|
| 0 | 631 | 42.77 | 8.13 | 1,392.07 | 2018.5 | Konten modern berating tinggi |
| 1 | 170 | 49.22 | 8.10 | 14,420.35 | 1991.2 | Konten klasik/ikonik dengan jumlah vote sangat tinggi |
| 2 | 187 | 120.50 | 5.98 | 639.73 | 2015.5 | Konten hype/popularitas tinggi dengan rating lebih rendah |

## Cara Memuat Model
```python
import joblib
import pandas as pd

loaded_model = joblib.load("model/kmeans_pipeline.joblib")

sample = pd.DataFrame([{
    "popularity": 120.5,
    "vote_average": 7.5,
    "vote_count": 500,
    "release_year": 2026.0,
}])

cluster_id = loaded_model.predict(sample)
print(cluster_id)
```

## Format Input & Output Prediksi
- **Input:** Data tabular / `DataFrame` dengan 4 fitur numerik utama secara berurutan (`popularity`, `vote_average`, `vote_count`, `release_year`).
- **Output:** Array integer berisi ID Cluster (`0`, `1`, atau `2`) untuk setiap baris data.

## Struktur Folder
```text
streamlytics-ml/
├── notebooks/
│   └── streamlytics_kmeans.ipynb
├── dataset/
│   ├── streaming_content_trends.csv
│   └── cleaned_dataset.csv
├── model/
│   └── kmeans_pipeline.joblib
├── results/
│   ├── cluster_results.csv
│   ├── cluster_summary.csv
│   ├── cluster_centroids.csv
│   ├── cluster_distribution.png
│   ├── cluster_visualization.png
│   ├── model_evaluation.csv
│   ├── elbow_method.png
│   └── silhouette_score.png
├── README.md
└── requirements.txt
```
