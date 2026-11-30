<script setup>
import { computed, onMounted, shallowRef } from 'vue'
import { RouterLink } from 'vue-router'
import { storeToRefs } from 'pinia'
import {
  AlertTriangle,
  ArrowRight,
  Database,
  Film,
  GitBranch,
  Layers,
  RefreshCw,
  Star,
  Tv,
} from 'lucide-vue-next'
import HeroCluster3D from '@/components/HeroCluster3D.vue'
import ClusterChart from '@/components/ClusterChart.vue'
import StatCard from '@/components/StatCard.vue'
import { getClusteringSummary, getDashboardSummary } from '@/services/api'
import { useUiStore } from '@/stores/uiStore'

const CLUSTER_COLORS = [
  '#F43F5E',
  '#06B6D4',
  '#F59E0B',
  '#10B981',
  '#8B5CF6',
  '#3B82F6',
  '#F97316',
]

// Placeholder sementara saat backend Express/FastAPI belum aktif.
// Wajib otomatis terganti ketika API backend merespons (sesuai AGENTS.md).
const PLACEHOLDER_DASHBOARD = {
  total_data: 988,
  avg_rating: 7.4,
  movie_count: 682,
  tv_count: 306,
}

const PLACEHOLDER_CLUSTERING = {
  total_data: 988,
  n_clusters: 3,
  clusters: [
    { cluster_id: 0, total_members: 250, label: 'Placeholder Cluster A (Menunggu API)' },
    { cluster_id: 1, total_members: 438, label: 'Placeholder Cluster B (Menunggu API)' },
    { cluster_id: 2, total_members: 300, label: 'Placeholder Cluster C (Menunggu API)' },
  ],
}

const uiStore = useUiStore()
const { theme } = storeToRefs(uiStore)

const loading = shallowRef(true)
const usingDummy = shallowRef(false)
const errorMessage = shallowRef('')
const summaryData = shallowRef(null)
const clusteringData = shallowRef(null)

const clusters = computed(() => clusteringData.value?.clusters ?? [])

const totalContent = computed(() => {
  const val = summaryData.value?.total_data ?? clusteringData.value?.total_data
  return typeof val === 'number' ? val : 0
})

const totalClusters = computed(() => {
  const val = clusteringData.value?.n_clusters ?? clusters.value.length
  return typeof val === 'number' ? val : 0
})

const averageRating = computed(() => {
  const val = summaryData.value?.avg_rating ?? summaryData.value?.average_vote
  if (typeof val !== 'number') return '—'
  return val.toFixed(2)
})

const mediaComposition = computed(() => {
  const movies = summaryData.value?.movie_count
  const tv = summaryData.value?.tv_count
  if (typeof movies === 'number' && typeof tv === 'number') {
    return `${movies.toLocaleString('id-ID')} / ${tv.toLocaleString('id-ID')}`
  }
  return '—'
})

const totalClusterMembers = computed(() =>
  clusters.value.reduce((acc, item) => acc + Number(item.total_members || 0), 0)
)

const isEmptyState = computed(
  () => !loading.value && !errorMessage.value && totalContent.value === 0
)

function getClusterColor(clusterId, index) {
  return CLUSTER_COLORS[(clusterId ?? index) % CLUSTER_COLORS.length]
}

function getClusterPercent(members) {
  if (!totalClusterMembers.value) return 0
  return Math.round((Number(members || 0) / totalClusterMembers.value) * 1000) / 10
}

async function loadDashboardData() {
  loading.value = true
  errorMessage.value = ''
  uiStore.setApiStatus('checking')

  const [summaryRes, clusteringRes] = await Promise.allSettled([
    getDashboardSummary(),
    getClusteringSummary(),
  ])

  const hasSummary = summaryRes.status === 'fulfilled'
  const hasClustering = clusteringRes.status === 'fulfilled'

  if (hasSummary || hasClustering) {
    summaryData.value = hasSummary ? summaryRes.value.data?.data ?? summaryRes.value.data : {}
    clusteringData.value = hasClustering
      ? clusteringRes.value.data?.data ?? clusteringRes.value.data
      : { total_data: 0, n_clusters: 0, clusters: [] }
    usingDummy.value = false
    uiStore.setApiStatus('connected')
  } else {
    summaryData.value = PLACEHOLDER_DASHBOARD
    clusteringData.value = PLACEHOLDER_CLUSTERING
    usingDummy.value = true
    uiStore.setApiStatus('dummy')
  }

  loading.value = false
}

onMounted(() => {
  loadDashboardData()
})
</script>

<template>
  <div class="space-y-6">
    <!-- Banner Mode Data Placeholder Sementara -->
    <div
      v-if="usingDummy && !loading"
      class="dummy-banner flex flex-col justify-between gap-3 rounded-xl border px-4 py-3 sm:flex-row sm:items-center"
      role="status"
    >
      <div class="flex items-start gap-3">
        <AlertTriangle class="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-warning)]" />
        <div class="space-y-0.5 text-xs sm:text-sm">
          <p class="font-semibold text-[var(--text-primary)]">
            Menampilkan Data Placeholder Sementara
          </p>
          <p class="text-[var(--text-secondary)]">
            API backend belum merespons. Angka dan label cluster di bawah bukan hasil training model K-Means yang sebenarnya dan akan otomatis terganti saat API aktif.
          </p>
        </div>
      </div>

      <button
        type="button"
        class="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-hover)]"
        @click="loadDashboardData"
      >
        <RefreshCw class="h-3.5 w-3.5" />
        Coba Hubungkan API
      </button>
    </div>

    <!-- Hero Section + Efek 3D Spatial Cluster Stage -->
    <section class="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
      <div class="surface-card flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
        <div class="space-y-4">
          <div class="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-hover)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
            <span class="h-2 w-2 rounded-full bg-[var(--accent-primary)]" aria-hidden="true" />
            <span>Analisis Tren Konten Film &amp; Serial TV</span>
          </div>

          <h2 class="max-w-xl text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Pemetaan kelompok konten streaming berbasis algoritma K-Means Clustering.
          </h2>

          <p class="max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Telusuri karakteristik popularitas, rata-rata rating, jumlah vote, dan tahun rilis dari dataset
            <span class="font-tabular text-[var(--text-primary)]">streaming_content_trends.csv</span>
            melalui dashboard analitik yang terhubung dengan layanan Machine Learning.
          </p>
        </div>

        <div class="mt-6 flex flex-wrap items-center gap-3 pt-2">
          <RouterLink
            to="/dataset"
            class="primary-cta inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            <Database class="h-4 w-4" />
            Jelajahi Dataset
          </RouterLink>

          <RouterLink
            to="/clustering"
            class="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-hover)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--text-secondary)]"
          >
            <GitBranch class="h-4 w-4 text-[var(--accent-primary)]" />
            Analisis Clustering
            <ArrowRight class="h-4 w-4" />
          </RouterLink>
        </div>
      </div>

      <div class="lg:col-span-5">
        <HeroCluster3D :theme="theme" :clusters="clusters" />
      </div>
    </section>

    <!-- Empty State -->
    <section
      v-if="isEmptyState"
      class="surface-card flex flex-col items-center justify-center gap-3 p-10 text-center"
    >
      <Database class="h-8 w-8 text-[var(--text-secondary)]" />
      <h3 class="text-base font-semibold text-[var(--text-primary)]">
        Belum ada data dataset yang tersedia
      </h3>
      <p class="max-w-md text-sm text-[var(--text-secondary)]">
        Backend sudah terhubung, tetapi dataset atau hasil clustering masih kosong.
      </p>
      <button
        type="button"
        class="primary-cta mt-2 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white"
        @click="loadDashboardData"
      >
        <RefreshCw class="h-4 w-4" />
        Muat Ulang Data
      </button>
    </section>

    <!-- KPI Grid + Cluster Summary -->
    <template v-else>
      <section aria-label="Ringkasan statistik dataset">
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Konten Dataset"
            :value="loading ? '—' : totalContent.toLocaleString('id-ID')"
            subtext="Film dan serial TV yang tercatat"
            :icon="Film"
            accent-color="#F43F5E"
            :loading="loading"
          />

          <StatCard
            label="Jumlah Cluster Aktif"
            :value="loading ? '—' : totalClusters"
            subtext="Kelompok hasil model K-Means"
            :icon="Layers"
            accent-color="#06B6D4"
            :loading="loading"
          />

          <StatCard
            label="Rata-rata Rating"
            :value="loading ? '—' : averageRating"
            subtext="Skor rata-rata vote_average"
            :icon="Star"
            accent-color="#F59E0B"
            :loading="loading"
          />

          <StatCard
            label="Film / Serial TV"
            :value="loading ? '—' : mediaComposition"
            subtext="Perbandingan jumlah tipe media"
            :icon="Tv"
            accent-color="#10B981"
            :loading="loading"
          />
        </div>
      </section>

      <section class="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <!-- Chart Distribusi Cluster -->
        <div class="surface-card p-6 lg:col-span-5">
          <div class="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 class="text-base font-semibold text-[var(--text-primary)]">
                Distribusi Anggota Cluster
              </h3>
              <p class="text-xs text-[var(--text-secondary)]">
                Proporsi konten pada setiap kelompok
              </p>
            </div>
            <RouterLink
              to="/visualization"
              class="text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              Lihat Grafik
            </RouterLink>
          </div>

          <div v-if="loading" class="h-[260px] animate-pulse rounded-lg bg-[var(--bg-surface-hover)]" />
          <ClusterChart
            v-else-if="clusters.length > 0"
            type="doughnut"
            :clusters="clusters"
            :theme="theme"
          />
          <p v-else class="py-16 text-center text-sm text-[var(--text-secondary)]">
            Ringkasan cluster belum tersedia.
          </p>
        </div>

        <!-- Daftar Ringkasan Karakteristik Cluster -->
        <div class="surface-card p-6 lg:col-span-7">
          <div class="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 class="text-base font-semibold text-[var(--text-primary)]">
                Ringkasan Kelompok Cluster
              </h3>
              <p class="text-xs text-[var(--text-secondary)]">
                ID cluster berfungsi sebagai label kategori, bukan peringkat kualitas
              </p>
            </div>
            <RouterLink
              to="/insights"
              class="text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              Detail Insights
            </RouterLink>
          </div>

          <div v-if="loading" class="space-y-3">
            <div v-for="n in 3" :key="n" class="h-16 animate-pulse rounded-lg bg-[var(--bg-surface-hover)]" />
          </div>

          <div v-else-if="clusters.length > 0" class="space-y-3">
            <div
              v-for="(cluster, index) in clusters"
              :key="cluster.cluster_id"
              class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2.5">
                  <span
                    class="h-3 w-3 shrink-0 rounded-full"
                    :style="{ backgroundColor: getClusterColor(cluster.cluster_id, index) }"
                    aria-hidden="true"
                  />
                  <span class="font-tabular rounded bg-[var(--bg-surface-hover)] px-2 py-0.5 text-xs font-semibold text-[var(--text-primary)]">
                    Cluster {{ cluster.cluster_id }}
                  </span>
                  <span class="text-sm font-medium text-[var(--text-primary)]">
                    {{ cluster.label }}
                  </span>
                </div>

                <span class="font-tabular text-xs font-semibold text-[var(--text-secondary)]">
                  {{ Number(cluster.total_members || 0).toLocaleString('id-ID') }} konten ({{ getClusterPercent(cluster.total_members) }}%)
                </span>
              </div>

              <div class="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface-hover)]">
                <div
                  class="h-full rounded-full transition-all duration-300"
                  :style="{
                    width: `${getClusterPercent(cluster.total_members)}%`,
                    backgroundColor: getClusterColor(cluster.cluster_id, index),
                  }"
                />
              </div>
            </div>
          </div>

          <p v-else class="py-16 text-center text-sm text-[var(--text-secondary)]">
            Belum ada ringkasan cluster dari backend.
          </p>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.dummy-banner {
  background-color: rgba(245, 158, 11, 0.1);
  border-color: rgba(245, 158, 11, 0.35);
}

.primary-cta {
  background-color: var(--accent-primary);
}

.primary-cta:hover {
  background-color: var(--accent-hover);
}
</style>
