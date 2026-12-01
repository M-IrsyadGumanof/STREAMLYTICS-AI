<script setup>
import { computed, onMounted, shallowRef } from 'vue'
import {
  CheckCircle2,
  Cpu,
  FileSpreadsheet,
  Filter,
  Info,
  Scale,
  SlidersHorizontal,
  TrendingUp,
  Workflow,
} from 'lucide-vue-next'
import DummyDataBanner from '@/components/DummyDataBanner.vue'
import RevealBlock from '@/components/RevealBlock.vue'
import { getDashboardSummary } from '@/services/api'
import { useUiStore } from '@/stores/uiStore'
import { PLACEHOLDER_DASHBOARD } from '@/utils/placeholderData'

const NUMERIC_FEATURES = [
  {
    name: 'popularity',
    label: 'Nilai Popularitas Konten',
    type: 'Float',
    scaling: 'StandardScaler (z-score)',
  },
  {
    name: 'vote_average',
    label: 'Rata-rata Rating Konten',
    type: 'Float',
    scaling: 'StandardScaler (z-score)',
  },
  {
    name: 'vote_count',
    label: 'Jumlah Vote Konten',
    type: 'Integer',
    scaling: 'StandardScaler (z-score)',
  },
  {
    name: 'release_year',
    label: 'Tahun Rilis Konten',
    type: 'Integer',
    scaling: 'StandardScaler (z-score)',
  },
]

const NON_NUMERIC_COLUMNS = [
  { name: 'title', role: 'Identifikasi judul film / serial TV pada tabel & tooltip' },
  { name: 'media_type', role: 'Pembeda tipe konten (movie / tv) untuk filter eksplorasi' },
  { name: 'genres', role: 'Konteks kategori genre untuk interpretasi hasil cluster' },
  { name: 'overview', role: 'Sinopsis ringkas konten pada panel detail' },
]

const PIPELINE_STAGES = [
  {
    step: 1,
    title: 'Exploratory Data Analysis (EDA)',
    description:
      'Memeriksa dimensi dataset streaming_content_trends.csv, tipe data kolom, statistik deskriptif, dan distribusi fitur numerik.',
    icon: FileSpreadsheet,
  },
  {
    step: 2,
    title: 'Pembersihan & Validasi Data',
    description:
      'Menangani missing value, memeriksa data duplikat, serta menyaring nilai yang tidak valid atau inkonsisten sebelum pemodelan.',
    icon: Filter,
  },
  {
    step: 3,
    title: 'Seleksi Fitur Numerik',
    description:
      'Memilih 4 atribut numerik utama dengan urutan input tetap agar proses training di Colab konsisten dengan prediksi FastAPI.',
    icon: SlidersHorizontal,
  },
  {
    step: 4,
    title: 'Normalisasi StandardScaler',
    description:
      'Menyetarakan skala seluruh fitur numerik (mean = 0, standar deviasi = 1) sehingga perbedaan rentang angka tidak mendominasi jarak K-Means.',
    icon: Scale,
  },
  {
    step: 5,
    title: 'Penentuan K & Training K-Means',
    description:
      'Mengevaluasi jumlah cluster optimal menggunakan Elbow Method dan Silhouette Score, lalu melatih K-Means dengan random_state tetap.',
    icon: Cpu,
  },
  {
    step: 6,
    title: 'Export Pipeline & Integrasi API',
    description:
      'Menyimpan scaler dan model terlatih dalam kmeans_pipeline.joblib untuk dimuat FastAPI ML Service dan dikirim melalui backend Express.',
    icon: Workflow,
  },
]

const uiStore = useUiStore()

const loading = shallowRef(true)
const usingDummy = shallowRef(false)
const summary = shallowRef(null)

const totalContentText = computed(() => {
  const val = Number(summary.value?.total_content || 0)
  return val > 0 ? val.toLocaleString('id-ID') : '—'
})

const yearRangeText = computed(() => {
  const minY = summary.value?.min_release_year
  const maxY = summary.value?.max_release_year
  return minY && maxY ? `${minY}–${maxY}` : '—'
})

async function loadOverview() {
  loading.value = true
  uiStore.setApiStatus('checking')

  try {
    const res = await getDashboardSummary()
    summary.value = res.data?.data ?? res.data
    usingDummy.value = false
    uiStore.setApiStatus('connected')
  } catch {
    summary.value = PLACEHOLDER_DASHBOARD
    usingDummy.value = true
    uiStore.setApiStatus('dummy')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadOverview()
})
</script>

<template>
  <div class="space-y-6">
    <DummyDataBanner v-if="usingDummy && !loading" @retry="loadOverview" />

    <!-- Ownership & Overview Banner -->
    <section class="surface-card p-5 sm:p-6">
      <div class="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div class="flex items-start gap-3">
          <span class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-hover)]">
            <Info class="h-5 w-5 text-[var(--status-info)]" />
          </span>
          <div class="space-y-1">
            <h2 class="text-base font-semibold text-[var(--text-primary)]">
              Informasi Preprocessing &amp; Pipeline Machine Learning
            </h2>
            <p class="max-w-2xl text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              Eksperimen preprocessing, normalisasi, dan training K-Means Clustering dikelola oleh Data Analyst &amp; ML Developer (Zahwa) pada notebook Google Colab. Halaman ini merangkum alur persiapan dataset
              <span class="font-tabular text-[var(--text-primary)]">streaming_content_trends.csv</span>.
            </p>
          </div>
        </div>

        <div class="flex shrink-0 items-center gap-3">
          <div class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-right">
            <p class="text-[11px] text-[var(--text-secondary)]">Total Record</p>
            <p class="font-tabular text-base font-bold text-[var(--text-primary)]">
              {{ loading ? '—' : totalContentText }}
            </p>
          </div>
          <div class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-right">
            <p class="text-[11px] text-[var(--text-secondary)]">Rentang Rilis</p>
            <p class="font-tabular text-base font-bold text-[var(--text-primary)]">
              {{ loading ? '—' : yearRangeText }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- 6-Stage Pipeline Grid -->
    <section class="space-y-3">
      <div>
        <h3 class="text-base font-semibold text-[var(--text-primary)]">
          Tahapan Pembersihan &amp; Persiapan Data
        </h3>
        <p class="text-xs text-[var(--text-secondary)]">
          Alur berurutan sebelum hasil clustering ditampilkan pada dashboard
        </p>
      </div>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <RevealBlock
          v-for="(stage, idx) in PIPELINE_STAGES"
          :key="stage.step"
          :delay="idx * 50"
        >
          <article class="surface-card flex h-full flex-col justify-between p-5">
            <div class="space-y-3">
              <div class="flex items-center justify-between gap-2">
                <span class="font-tabular inline-flex h-7 items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-hover)] px-2.5 text-xs font-semibold text-[var(--accent-primary)]">
                  Tahap {{ stage.step }}
                </span>
                <component
                  :is="stage.icon"
                  class="h-4 w-4 text-[var(--text-secondary)]"
                />
              </div>

              <h4 class="text-sm font-semibold text-[var(--text-primary)]">
                {{ stage.title }}
              </h4>

              <p class="text-xs leading-relaxed text-[var(--text-secondary)]">
                {{ stage.description }}
              </p>
            </div>
          </article>
        </RevealBlock>
      </div>
    </section>

    <!-- Feature Schema Section -->
    <RevealBlock :delay="60">
      <section class="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <!-- 4 Fitur Numerik K-Means -->
        <div class="surface-card overflow-hidden lg:col-span-7">
          <div class="border-b border-[var(--border-subtle)] px-5 py-4">
            <h3 class="text-sm font-semibold text-[var(--text-primary)]">
              4 Fitur Numerik Input K-Means Clustering
            </h3>
            <p class="text-xs text-[var(--text-secondary)]">
              Urutan dan nama fitur wajib konsisten saat training maupun prediksi FastAPI
            </p>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr class="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-hover)]/60 text-xs font-medium text-[var(--text-secondary)]">
                  <th class="px-4 py-3">Nama Fitur</th>
                  <th class="px-4 py-3">Keterangan</th>
                  <th class="px-4 py-3">Tipe</th>
                  <th class="px-4 py-3">Preprocessing</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[var(--border-subtle)]">
                <tr v-for="feat in NUMERIC_FEATURES" :key="feat.name">
                  <td class="font-tabular px-4 py-3 font-semibold text-[var(--text-primary)]">
                    {{ feat.name }}
                  </td>
                  <td class="px-4 py-3 text-[var(--text-secondary)]">
                    {{ feat.label }}
                  </td>
                  <td class="font-tabular px-4 py-3 text-xs text-[var(--text-primary)]">
                    {{ feat.type }}
                  </td>
                  <td class="px-4 py-3">
                    <span class="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-info)]">
                      <CheckCircle2 class="h-3 w-3" />
                      {{ feat.scaling }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Non-Numeric Identification Columns -->
        <div class="surface-card p-5 lg:col-span-5">
          <h3 class="text-sm font-semibold text-[var(--text-primary)]">
            Kolom Non-Numerik (Identifikasi &amp; Interpretasi)
          </h3>
          <p class="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            Kolom teks berikut tidak dimasukkan langsung ke perhitungan jarak K-Means, melainkan dipertahankan untuk identifikasi konten dan interpretasi cluster.
          </p>

          <div class="mt-4 space-y-2.5">
            <div
              v-for="col in NON_NUMERIC_COLUMNS"
              :key="col.name"
              class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5"
            >
              <p class="font-tabular text-xs font-semibold text-[var(--text-primary)]">
                {{ col.name }}
              </p>
              <p class="mt-0.5 text-xs text-[var(--text-secondary)]">
                {{ col.role }}
              </p>
            </div>
          </div>
        </div>
      </section>
    </RevealBlock>

    <!-- Model Evaluation Reference Cards -->
    <RevealBlock :delay="100">
      <section class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <article class="surface-card p-6">
          <div class="flex items-start justify-between gap-3">
            <div class="space-y-1">
              <div class="flex items-center gap-2">
                <TrendingUp class="h-4 w-4 text-[var(--accent-primary)]" />
                <h3 class="text-base font-semibold text-[var(--text-primary)]">
                  Elbow Method (Penentuan Jumlah K)
                </h3>
              </div>
              <p class="text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                Mengukur penurunan nilai inertia (Within-Cluster Sum of Squares) untuk menemukan titik siku di mana penambahan jumlah cluster tidak lagi memberikan penurunan error yang signifikan.
              </p>
            </div>
          </div>

          <div class="mt-4 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs text-[var(--text-secondary)]">
            Artefak evaluasi grafik (<span class="font-tabular text-[var(--text-primary)]">elbow_method.png</span>) dan jumlah K final mengacu pada hasil eksperimen yang diserahkan oleh Zahwa (tidak dikarang di frontend).
          </div>
        </article>

        <article class="surface-card p-6">
          <div class="flex items-start justify-between gap-3">
            <div class="space-y-1">
              <div class="flex items-center gap-2">
                <Scale class="h-4 w-4 text-[var(--status-info)]" />
                <h3 class="text-base font-semibold text-[var(--text-primary)]">
                  Silhouette Score (Validasi Pemisahan Cluster)
                </h3>
              </div>
              <p class="text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                Mengukur seberapa dekat suatu data dengan cluster-nya sendiri dibandingkan cluster terdekat lainnya pada rentang nilai <span class="font-tabular text-[var(--text-primary)]">-1</span> hingga <span class="font-tabular text-[var(--text-primary)]">+1</span>.
              </p>
            </div>
          </div>

          <div class="mt-4 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs text-[var(--text-secondary)]">
            Skor dan grafik evaluasi (<span class="font-tabular text-[var(--text-primary)]">silhouette_score.png</span>) akan ditampilkan sesuai dokumentasi eksperimen final tim Machine Learning.
          </div>
        </article>
      </section>
    </RevealBlock>
  </div>
</template>
