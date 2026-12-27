"""
Streamlytics AI — FastAPI ML Service
Backend Developer: Muhammad Irsyad Gumanof

Layanan ini:
- Menyediakan endpoint prediksi cluster menggunakan model K-Means dari Zahwa
- Jika model belum tersedia, endpoint akan merespons 503 dengan pesan yang jelas
- Siap diintegrasikan segera setelah file model/kmeans_pipeline.joblib diserahkan Zahwa

Cara menjalankan:
  uvicorn main:app --host 0.0.0.0 --port 8000 --reload
"""

import os
import logging
from contextlib import asynccontextmanager
from typing import List, Optional

import joblib
import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# ── Konfigurasi logging ───────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)
logger = logging.getLogger(__name__)

# ── Konstanta ─────────────────────────────────────────────────────────────────
MODEL_PATH = os.path.join(os.path.dirname(__file__), "model", "kmeans_pipeline.joblib")

# Urutan fitur HARUS sama dengan saat Zahwa melakukan training
# (akan dikonfirmasi setelah Zahwa menyerahkan dokumentasi)
FEATURE_NAMES = ["popularity", "vote_average", "vote_count", "release_year"]

# ── State global model ────────────────────────────────────────────────────────
model_state: dict = {
    "pipeline":  None,  # objek joblib yang dimuat
    "is_loaded": False,
    "n_clusters": None,
    "info": {},
}


def load_model() -> None:
    """
    Coba muat model dari file .joblib.
    Dipanggil saat startup; jika gagal, service tetap berjalan tapi
    endpoint prediksi akan merespons 503.
    """
    global model_state
    if not os.path.exists(MODEL_PATH):
        logger.warning(
            f"File model tidak ditemukan: {MODEL_PATH}\n"
            "  → Endpoint prediksi akan merespons 503 sampai model tersedia.\n"
            "  → Letakkan file kmeans_pipeline.joblib dari Zahwa di folder model/."
        )
        return

    try:
        pipeline = joblib.load(MODEL_PATH)
        # Ekspektasi: pipeline adalah dict dengan keys 'scaler' dan 'kmeans',
        # atau langsung sklearn Pipeline — disesuaikan setelah Zahwa memberikan formatnya.
        # Format default yang diasumsikan:
        # {
        #   "scaler":    StandardScaler instance,
        #   "kmeans":    KMeans instance,
        #   "n_clusters": int,
        #   "features":  list[str],
        #   "metadata":  dict (opsional)
        # }
        if isinstance(pipeline, dict):
            model_state["pipeline"]  = pipeline
            model_state["n_clusters"] = pipeline.get("n_clusters") or pipeline["kmeans"].n_clusters
            model_state["info"]      = pipeline.get("metadata", {})
        else:
            # Jika Zahwa menyimpan langsung sebagai sklearn Pipeline
            model_state["pipeline"]  = {"pipeline_obj": pipeline}
            model_state["n_clusters"] = pipeline.named_steps["kmeans"].n_clusters if hasattr(pipeline, "named_steps") else None

        model_state["is_loaded"] = True
        logger.info(f"✅ Model K-Means berhasil dimuat. n_clusters={model_state['n_clusters']}")
    except Exception as exc:
        logger.error(f"❌ Gagal memuat model: {exc}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifecycle: muat model saat startup."""
    load_model()
    yield


# ── Inisialisasi FastAPI ──────────────────────────────────────────────────────
app = FastAPI(
    title="Streamlytics AI — ML Service",
    description=(
        "FastAPI service untuk prediksi cluster K-Means.\n\n"
        "Model dilatih oleh **Zahwa** dan diintegrasikan oleh **Irsyad**.\n\n"
        "⚠️ Jika model belum tersedia, endpoint `/predict` dan `/predict-batch` akan merespons 503."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_URL", "http://localhost:5173"),
                   os.getenv("BACKEND_URL",  "http://localhost:3000")],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Schema Pydantic ───────────────────────────────────────────────────────────

class ContentFeatures(BaseModel):
    """Fitur satu konten untuk prediksi cluster."""
    popularity:   float = Field(..., description="Nilai popularitas konten")
    vote_average: float = Field(..., description="Rata-rata rating (0–10)")
    vote_count:   int   = Field(..., description="Jumlah vote")
    release_year: int   = Field(..., description="Tahun rilis")


class ContentItem(ContentFeatures):
    """Seperti ContentFeatures, ditambah ID untuk batch prediksi."""
    id: int = Field(..., description="ID konten dari database")


class BatchRequest(BaseModel):
    items: List[ContentItem]


class PredictionResult(BaseModel):
    cluster_id: int


class BatchPredictionResult(BaseModel):
    predictions:     List[dict]
    cluster_summary: List[dict]
    n_clusters:      int


# ── Helper ────────────────────────────────────────────────────────────────────

def require_model():
    """Raise 503 jika model belum dimuat."""
    if not model_state["is_loaded"]:
        raise HTTPException(
            status_code=503,
            detail=(
                "Model K-Means belum tersedia. "
                "Letakkan file model/kmeans_pipeline.joblib dari Zahwa, "
                "lalu restart service."
            ),
        )


def features_to_array(item: ContentFeatures) -> np.ndarray:
    """Ubah Pydantic model ke numpy array sesuai urutan FEATURE_NAMES."""
    return np.array([[
        item.popularity,
        item.vote_average,
        item.vote_count,
        item.release_year,
    ]])


def predict_cluster(features_arr: np.ndarray) -> int:
    """Normalisasi + prediksi cluster menggunakan pipeline model Zahwa."""
    pipeline = model_state["pipeline"]

    # Format dict (default)
    if "scaler" in pipeline and "kmeans" in pipeline:
        scaled = pipeline["scaler"].transform(features_arr)
        return int(pipeline["kmeans"].predict(scaled)[0])

    # Format sklearn Pipeline
    if "pipeline_obj" in pipeline:
        return int(pipeline["pipeline_obj"].predict(features_arr)[0])

    raise RuntimeError("Format model tidak dikenali. Hubungi Zahwa untuk klarifikasi format file .joblib.")


# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/", summary="Health check dan status model")
def root():
    return {
        "service":    "Streamlytics AI ML Service",
        "version":    "1.0.0",
        "model_ready": model_state["is_loaded"],
        "n_clusters": model_state["n_clusters"],
        "message": (
            "Model siap digunakan." if model_state["is_loaded"]
            else "⚠️ Model belum tersedia. Letakkan kmeans_pipeline.joblib di folder model/."
        ),
    }


@app.get("/model-info", summary="Informasi model yang dimuat")
def model_info():
    require_model()
    return {
        "model_path": MODEL_PATH,
        "n_clusters": model_state["n_clusters"],
        "features":   FEATURE_NAMES,
        "metadata":   model_state["info"],
    }


@app.post("/predict", response_model=PredictionResult, summary="Prediksi cluster satu item")
def predict(item: ContentFeatures):
    """
    Prediksi cluster untuk satu konten berdasarkan fitur numeriknya.
    Membutuhkan model dari Zahwa.
    """
    require_model()
    arr        = features_to_array(item)
    cluster_id = predict_cluster(arr)
    return {"cluster_id": cluster_id}


@app.post("/predict-batch", response_model=BatchPredictionResult, summary="Prediksi cluster banyak item")
def predict_batch(request: BatchRequest):
    """
    Prediksi cluster untuk banyak konten sekaligus.
    Juga mengembalikan ringkasan karakteristik setiap cluster.
    Membutuhkan model dari Zahwa.
    """
    require_model()

    if not request.items:
        raise HTTPException(status_code=400, detail="Daftar items tidak boleh kosong.")

    predictions = []
    cluster_members: dict = {}

    for item in request.items:
        arr        = features_to_array(item)
        cluster_id = predict_cluster(arr)
        predictions.append({"id": item.id, "cluster_id": cluster_id})

        if cluster_id not in cluster_members:
            cluster_members[cluster_id] = {
                "popularities":   [],
                "vote_averages":  [],
                "vote_counts":    [],
                "release_years":  [],
            }
        cluster_members[cluster_id]["popularities"].append(item.popularity)
        cluster_members[cluster_id]["vote_averages"].append(item.vote_average)
        cluster_members[cluster_id]["vote_counts"].append(item.vote_count)
        cluster_members[cluster_id]["release_years"].append(item.release_year)

    # Buat ringkasan per cluster
    cluster_summary = []
    for cid, vals in sorted(cluster_members.items()):
        cluster_summary.append({
            "cluster_id":      cid,
            "label":           f"Cluster {cid}",  # Label final ditentukan dari interpretasi centroid Zahwa
            "total_members":   len(vals["popularities"]),
            "avg_popularity":  round(float(np.mean(vals["popularities"])),  2),
            "avg_vote_average": round(float(np.mean(vals["vote_averages"])), 2),
            "avg_vote_count":  round(float(np.mean(vals["vote_counts"])),   2),
            "avg_release_year": round(float(np.mean(vals["release_years"])), 1),
            "description":     None,  # Diisi setelah interpretasi cluster oleh Zahwa
        })

    return {
        "predictions":    predictions,
        "cluster_summary": cluster_summary,
        "n_clusters":     model_state["n_clusters"] or len(cluster_members),
    }

