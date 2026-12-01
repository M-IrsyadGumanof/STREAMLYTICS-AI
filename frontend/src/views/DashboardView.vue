<script setup>
import { computed, onMounted, shallowRef } from 'vue'
import { RouterLink } from 'vue-router'
import { storeToRefs } from 'pinia'
import {
  Film,
  Layers,
  RefreshCw,
  RotateCcw,
  Star,
  Tv,
} from 'lucide-vue-next'
import ClusterChart from '@/components/ClusterChart.vue'
import DummyDataBanner from '@/components/DummyDataBanner.vue'
import HeroCluster3D from '@/components/HeroCluster3D.vue'
import RevealBlock from '@/components/RevealBlock.vue'
import StatCard from '@/components/StatCard.vue'
import {
  getClusteringResults,
  getClusteringSummary,
  getDashboardSummary,
} from '@/services/api'
import { useUiStore } from '@/stores/uiStore'
import {
  getClusterColor,
  PLACEHOLDER_CLUSTERING,
  PLACEHOLDER_DASHBOARD,
  PLACEHOLDER_ITEMS,
} from '@/utils/placeholderData'

const uiStore = useUiStore()
const { theme } = storeToRefs(uiStore)

const loading = shallowRef(true)
const usingDummy = shallowRef(false)
const summaryData = shallowRef(null)
const clusteringData = shallowRef(null)
const samplePoints = shallowRef([])
const selectedClusterId = shallowRef(null)

const clusters = computed(() => {
  const list = clusteringData.value?.clusters
  return Array.isArray(list) ? list : []
})

const totalContent = computed(() => {
  const val = Number(summaryData.value?.total_content ?? clusteringData.value?.total_data ?? 0)
  return Number.isFinite(val) ? val : 0
})

const totalClusters = computed(() => {
  const val = Number(
    summaryData.value?.n_clusters ?? clusteringData.value?.n_clusters ?? clusters.value.length
  )
  return Number.isFinite(val) ? val : 0
})

const averageRating = computed(() => {
  const val = Number(summaryData.value?.avg_vote_average)
  if (!Number.isFinite(val) || summaryData.value?.avg_vote_average == null) return '—'
  return val.toFixed(2)
})

const ratingSubtext = computed(() => {
  const pop = Number(summaryData.value?.avg_popularity)
  const votes = Number(summaryData.value?.avg_vote_count)
  if (Number.isFinite(pop) && Number.isFinite(votes)) {
    return `Pop rata-rata ${pop.toFixed(1)} · ${Math.round(votes).toLocaleString('id-ID')} votes`
  }
  return 'Skor rata-rata vote_average'
})

const mediaComposition = computed(() => {
  const movies = Number(summaryData.value?.total_movies)
  const tv = Number(summaryData.value?.total_tv)
  if (Number.isFinite(movies) && Number.isFinite(tv)) {
    return `${movies.toLocaleString('id-ID')} / ${tv.toLocaleString('id-ID')}`
  }
  return '—'
})

const mediaSubtext = computed(() => {
  const movies = Number(summaryData.value?.total_movies)
  const tv = Number(summaryData.value?.total_tv)
  const total = movies + tv
  if (total > 0) {
    const moviePct = Math.round((movies / total) * 100)
    return `${moviePct}% Film · ${100 - moviePct}% Serial TV`
  }
  return 'Perbandingan jumlah tipe media'
})

const yearRangeSubtext = computed(() => {
  const minY = summaryData.value?.min_release_year
  const maxY = summaryData.value?.max_release_year
  if (minY && maxY) return `Tahun rilis ${minY}–${maxY}`
  return 'Film dan serial TV yang tercatat'
})

const clusterStatSubtext = computed(() => {
  if (selectedClusterId.value !== null) {
    return `Fokus aktif: Cluster ${selectedClusterId.value}`
  }
  return 'Kelompok hasil model K-Means'
})

const totalClusterMembers = computed(() =>
  clusters.value.reduce((acc, item) => acc + Number(item.total_members || 0), 0)
)

const isEmptyState = computed(
  () => !loading.value && !usingDummy.value && totalContent.value === 0
)

function getClusterPercent(members) {
  if (!totalClusterMembers.value) return 0
  return Math.round((Number(members || 0) / totalClusterMembers.value) * 1000) / 10
}

function handleSelectCluster(clusterId) {
  if (clusterId === null || clusterId === undefined) {
    selectedClusterId.value = null
    return
  }
  const normalized = Number(clusterId)
  selectedClusterId.value = Number(selectedClusterId.value) === normalized ? null : normalized
}

async function loadDashboardData() {
  loading.value = true
  uiStore.setApiStatus('checking')

  const [summaryRes, clusteringRes, resultsRes] = await Promise.allSettled([
    getDashboardSummary(),
    getClusteringSummary(),
    getClusteringResults({ limit: 80 }),
  ])

  const hasSummary = summaryRes.status === 'fulfilled'
  const hasClustering = clusteringRes.status === 'fulfilled'
  const hasResults = resultsRes.status === 'fulfilled'

  if (hasSummary || hasClustering) {
    const rawSummary = hasSummary ? summaryRes.value.data?.data ?? summaryRes.value.data : {}
    summaryData.value = rawSummary || {}

    if (hasClustering) {
      const rawClusterPayload = clusteringRes.value.data?.data
      if (Array.isArray(rawClusterPayload)) {
        clusteringData.value = { total_data: 0, n_clusters: 0, clusters: [] }
      } else {
        clusteringData.value = rawClusterPayload ?? { total_data: 0, n_clusters: 0, clusters: [] }
      }
    } else {
      clusteringData.value = { total_data: 0, n_clusters: 0, clusters: [] }
    }

    samplePoints.value =
      hasResults && Array.isArray(resultsRes.value.data?.data) ? resultsRes.value.data.data : []

    usingDummy.value = false
    uiStore.setApiStatus('connected')
  } else {
    summaryData.value = PLACEHOLDER_DASHBOARD
    clusteringData.value = PLACEHOLDER_CLUSTERING
    samplePoints.value = PLACEHOLDER_ITEMS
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
    <DummyDataBanner v-if="usingDummy && !loading" @retry="loadDashboardData" />

    <!-- Full-Width 3D Hybrid Spatial Cluster Observatory -->
    <HeroCluster3D
      :theme="theme"
      :clusters="clusters"
      :sample-points="samplePoints"
      :selected-cluster-id="selectedClusterId"
      :is-placeholder="usingDummy"
      :dataset-meta="summaryData || {}"
      @select-cluster="handleSelectCluster"
    />

    <!-- Empty State -->
    <section
      v-if="isEmptyState"
      class="surface-card flex flex-col items-center justify-center gap-3 p-10 text-center"
    >
      <Layers class="h-8 w-8 text-[var(--text-secondary)]" />
      <h3 class="text-base font-semibold text-[var(--text-primary)]">
        Belum ada data dataset yang tersedia
      </h3>
      <p class="max-w-md text-sm text-[var(--text-secondary)]">
        Backend sudah terhubung, tetapi tabel dataset atau hasil clustering di database masih kosong.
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

    <!-- KPI Grid + Synchronized Cluster Overview -->
    <template v-else>
      <RevealBlock>
        <section aria-label="Ringkasan statistik dataset">
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Konten Dataset"
              :value="loading ? '—' : totalContent.toLocaleString('id-ID')"
              :subtext="yearRangeSubtext"
              :icon="Film"
              accent-color="#F43F5E"
              :loading="loading"
            />

            <StatCard
              label="Jumlah Cluster Aktif"
              :value="loading ? '—' : totalClusters"
              :subtext="clusterStatSubtext"
              :icon="Layers"
              accent-color="#06B6D4"
              :loading="loading"
            />

            <StatCard
              label="Rata-rata Rating"
              :value="loading ? '—' : averageRating"
              :subtext="ratingSubtext"
              :icon="Star"
              accent-color="#F59E0B"
              :loading="loading"
            />

            <StatCard
              label="Film / Serial TV"
              :value="loading ? '—' : mediaComposition"
              :subtext="mediaSubtext"
              :icon="Tv"
              accent-color="#10B981"
              :loading="loading"
            />
          </div>
        </section>
      </RevealBlock>

      <RevealBlock v-slot="{ visible }" :delay="80">
        <section class="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <!-- Chart Distribusi Cluster -->
          <div class="surface-card p-6 lg:col-span-5">
            <div class="mb-4 flex items-center justify-between gap-2">
              <div>
                <h3 class="text-base font-semibold text-[var(--text-primary)]">
                  Distribusi Anggota Cluster
                </h3>
                <p class="text-xs text-[var(--text-secondary)]">
                  Klik segmen grafik untuk sinkron fokus di ruang 3D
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
              :selected-cluster-id="selectedClusterId"
              @select-cluster="handleSelectCluster"
            />
            <p v-else class="py-16 text-center text-sm text-[var(--text-secondary)]">
              Ringkasan cluster belum tersedia dari backend.
            </p>
          </div>

          <!-- Daftar Ringkasan Karakteristik Cluster -->
          <div class="surface-card p-6 lg:col-span-7">
            <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 class="text-base font-semibold text-[var(--text-primary)]">
                  Ringkasan Kelompok Cluster
                </h3>
                <p class="text-xs text-[var(--text-secondary)]">
                  Pilih kartu cluster untuk menyorot kelompok tersebut di Observatorium 3D
                </p>
              </div>

              <div class="flex items-center gap-3">
                <button
                  v-if="selectedClusterId !== null"
                  type="button"
                  class="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-hover)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-secondary)]"
                  @click="handleSelectCluster(null)"
                >
                  <RotateCcw class="h-3 w-3" />
                  Reset Pilihan
                </button>

                <RouterLink
                  to="/insights"
                  class="text-xs font-medium text-[var(--accent-primary)] hover:underline"
                >
                  Detail Insights
                </RouterLink>
              </div>
            </div>

            <div v-if="loading" class="space-y-3">
              <div v-for="n in 3" :key="n" class="h-20 animate-pulse rounded-lg bg-[var(--bg-surface-hover)]" />
            </div>

            <div v-else-if="clusters.length > 0" class="space-y-3">
              <button
                v-for="(cluster, index) in clusters"
                :key="cluster.cluster_id"
                type="button"
                :aria-pressed="Number(selectedClusterId) === Number(cluster.cluster_id)"
                :class="[
                  'w-full rounded-xl border p-4 text-left transition-colors duration-150',
                  Number(selectedClusterId) === Number(cluster.cluster_id)
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface-hover)]',
                ]"
                @click="handleSelectCluster(cluster.cluster_id)"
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
                    <span class="text-sm font-semibold text-[var(--text-primary)]">
                      {{ cluster.label || `Kelompok ${cluster.cluster_id}` }}
                    </span>
                  </div>

                  <span class="font-tabular text-xs font-semibold text-[var(--text-secondary)]">
                    {{ Number(cluster.total_members || 0).toLocaleString('id-ID') }} konten ({{ getClusterPercent(cluster.total_members) }}%)
                  </span>
                </div>

                <div class="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface-hover)]">
                  <div
                    class="h-full rounded-full transition-all duration-700 ease-out"
                    :style="{
                      width: visible ? `${getClusterPercent(cluster.total_members)}%` : '0%',
                      backgroundColor: getClusterColor(cluster.cluster_id, index),
                    }"
                  />
                </div>

                <div class="font-tabular mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-secondary)]">
                  <span>
                    Pop: <strong class="text-[var(--text-primary)]">{{ Number(cluster.avg_popularity || 0).toFixed(1) }}</strong>
                  </span>
                  <span>
                    Rating: <strong class="text-[var(--text-primary)]">{{ Number(cluster.avg_vote_average || 0).toFixed(2) }}</strong>
                  </span>
                  <span>
                    Votes: <strong class="text-[var(--text-primary)]">{{ Math.round(Number(cluster.avg_vote_count || 0)).toLocaleString('id-ID') }}</strong>
                  </span>
                  <span>
                    Rilis: <strong class="text-[var(--text-primary)]">{{ Math.round(Number(cluster.avg_release_year || 0)) || '—' }}</strong>
                  </span>
                </div>

                <p
                  v-if="cluster.description"
                  class="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]"
                >
                  {{ cluster.description }}
                </p>
              </button>
            </div>

            <p v-else class="py-16 text-center text-sm text-[var(--text-secondary)]">
              Belum ada hasil clustering. Jalankan proses clustering pada menu Clustering Analysis setelah model siap.
            </p>
          </div>
        </section>
      </RevealBlock>
    </template>
  </div>
</template>

<style scoped>
.primary-cta {
  background-color: var(--accent-primary);
}

.primary-cta:hover {
  background-color: var(--accent-hover);
}
</style>
