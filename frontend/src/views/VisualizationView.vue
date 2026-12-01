<script setup>
import { computed, onMounted, shallowRef } from 'vue'
import { RouterLink } from 'vue-router'
import { storeToRefs } from 'pinia'
import {
  ArrowLeftRight,
  BarChart3,
  PieChart,
  RefreshCw,
  RotateCcw,
  ScatterChart,
} from 'lucide-vue-next'
import ClusterChart from '@/components/ClusterChart.vue'
import ClusterScatterChart from '@/components/ClusterScatterChart.vue'
import ContentDetailDrawer from '@/components/ContentDetailDrawer.vue'
import DummyDataBanner from '@/components/DummyDataBanner.vue'
import RevealBlock from '@/components/RevealBlock.vue'
import { getClusteringResults, getClusteringSummary } from '@/services/api'
import { useUiStore } from '@/stores/uiStore'
import {
  getClusterColor,
  PLACEHOLDER_CLUSTERING,
  PLACEHOLDER_ITEMS,
} from '@/utils/placeholderData'

const AXIS_OPTIONS = [
  { value: 'popularity', label: 'Popularitas (popularity)' },
  { value: 'vote_average', label: 'Rata-rata Rating (vote_average)' },
  { value: 'vote_count', label: 'Jumlah Vote (vote_count)' },
  { value: 'release_year', label: 'Tahun Rilis (release_year)' },
]

const uiStore = useUiStore()
const { theme } = storeToRefs(uiStore)

const loading = shallowRef(true)
const usingDummy = shallowRef(false)
const errorMessage = shallowRef('')

const clusters = shallowRef([])
const points = shallowRef([])
const xAxis = shallowRef('popularity')
const yAxis = shallowRef('vote_average')
const selectedClusterId = shallowRef(null)

const drawerOpen = shallowRef(false)
const selectedContentId = shallowRef(null)
const selectedFallbackItem = shallowRef(null)

const clusterLabelMap = computed(() => {
  const map = {}
  for (const c of clusters.value) {
    map[c.cluster_id] = c.label
  }
  return map
})

function swapAxes() {
  const prevX = xAxis.value
  xAxis.value = yAxis.value
  yAxis.value = prevX
}

function handleSelectCluster(clusterId) {
  if (clusterId === null || clusterId === undefined) {
    selectedClusterId.value = null
    return
  }
  const normalized = Number(clusterId)
  selectedClusterId.value = Number(selectedClusterId.value) === normalized ? null : normalized
}

function handleSelectPoint(item) {
  selectedContentId.value = item.id
  selectedFallbackItem.value = item
  drawerOpen.value = true
}

function closeDetail() {
  drawerOpen.value = false
}

async function loadVisualizationData() {
  loading.value = true
  errorMessage.value = ''
  uiStore.setApiStatus('checking')

  const [summaryRes, resultsRes] = await Promise.allSettled([
    getClusteringSummary(),
    getClusteringResults({ limit: 100 }),
  ])

  const summaryOk = summaryRes.status === 'fulfilled'
  const resultsOk = resultsRes.status === 'fulfilled'

  if (summaryOk || resultsOk) {
    if (summaryOk) {
      const payload = summaryRes.value.data?.data
      clusters.value = Array.isArray(payload) ? [] : payload?.clusters ?? []
    }
    if (resultsOk) {
      points.value = Array.isArray(resultsRes.value.data?.data)
        ? resultsRes.value.data.data
        : []
    }
    usingDummy.value = false
    uiStore.setApiStatus('connected')
  } else {
    const err = resultsRes.reason || summaryRes.reason
    if (!err?.response) {
      clusters.value = PLACEHOLDER_CLUSTERING.clusters
      points.value = PLACEHOLDER_ITEMS
      usingDummy.value = true
      uiStore.setApiStatus('dummy')
    } else {
      errorMessage.value =
        err.response?.data?.message || 'Gagal memuat data visualisasi cluster.'
      uiStore.setApiStatus('error')
    }
  }

  loading.value = false
}

onMounted(() => {
  loadVisualizationData()
})
</script>

<template>
  <div class="space-y-6">
    <DummyDataBanner v-if="usingDummy && !loading" @retry="loadVisualizationData" />

    <!-- Axis & Cluster Controls -->
    <section class="surface-card p-5" aria-label="Pengaturan sumbu visualisasi">
      <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div class="flex flex-wrap items-end gap-3">
          <div class="space-y-1.5">
            <label
              for="axis-x"
              class="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Sumbu X (Horizontal)
            </label>
            <select
              id="axis-x"
              v-model="xAxis"
              class="h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--text-primary)] sm:text-sm"
            >
              <option v-for="opt in AXIS_OPTIONS" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>
          </div>

          <button
            type="button"
            class="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-hover)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--text-secondary)]"
            title="Tukar sumbu X dan Y"
            @click="swapAxes"
          >
            <ArrowLeftRight class="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Tukar Sumbu
          </button>

          <div class="space-y-1.5">
            <label
              for="axis-y"
              class="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Sumbu Y (Vertikal)
            </label>
            <select
              id="axis-y"
              v-model="yAxis"
              class="h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--text-primary)] sm:text-sm"
            >
              <option v-for="opt in AXIS_OPTIONS" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            :class="[
              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
              selectedClusterId === null
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            ]"
            @click="handleSelectCluster(null)"
          >
            Semua Cluster
          </button>

          <button
            v-for="(cluster, idx) in clusters"
            :key="cluster.cluster_id"
            type="button"
            :class="[
              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
              selectedClusterId === Number(cluster.cluster_id)
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            ]"
            @click="handleSelectCluster(cluster.cluster_id)"
          >
            <span
              class="h-2.5 w-2.5 rounded-full"
              :style="{ backgroundColor: getClusterColor(cluster.cluster_id, idx) }"
              aria-hidden="true"
            />
            <span class="font-tabular">Cluster {{ cluster.cluster_id }}</span>
          </button>
        </div>
      </div>
    </section>

    <!-- Error State -->
    <section
      v-if="errorMessage && !loading"
      class="surface-card flex flex-col items-center justify-center gap-3 p-10 text-center"
    >
      <p class="text-sm font-medium text-[var(--status-error)]">
        {{ errorMessage }}
      </p>
      <button
        type="button"
        class="primary-cta inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white"
        @click="loadVisualizationData"
      >
        <RefreshCw class="h-4 w-4" />
        Muat Ulang Grafik
      </button>
    </section>

    <!-- Empty State -->
    <section
      v-else-if="!loading && points.length === 0 && clusters.length === 0"
      class="surface-card flex flex-col items-center justify-center gap-3 p-10 text-center"
    >
      <ScatterChart class="h-8 w-8 text-[var(--text-secondary)]" />
      <h3 class="text-base font-semibold text-[var(--text-primary)]">
        Data visualisasi cluster belum tersedia
      </h3>
      <p class="max-w-md text-sm text-[var(--text-secondary)]">
        Jalankan proses clustering terlebih dahulu pada halaman Clustering Analysis agar grafik sebaran dan distribusi dapat ditampilkan.
      </p>
      <RouterLink
        to="/clustering"
        class="primary-cta mt-1 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white"
      >
        Buka Clustering Analysis
      </RouterLink>
    </section>

    <template v-else>
      <RevealBlock>
        <!-- Scatter Plot Card -->
        <section class="surface-card p-6">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <ScatterChart class="h-5 w-5 text-[var(--accent-primary)]" />
              <div>
                <h2 class="text-base font-semibold text-[var(--text-primary)]">
                  Sebaran Konten &amp; Posisi Centroid (Scatter Plot)
                </h2>
                <p class="text-xs text-[var(--text-secondary)]">
                  Lingkaran = item konten, berlian = centroid cluster. Klik titik untuk membuka detail konten.
                </p>
              </div>
            </div>

            <button
              v-if="selectedClusterId !== null"
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-hover)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
              @click="handleSelectCluster(null)"
            >
              <RotateCcw class="h-3.5 w-3.5" />
              Reset Fokus Cluster
            </button>
          </div>

          <div
            v-if="loading"
            class="h-[360px] animate-pulse rounded-xl bg-[var(--bg-surface-hover)] sm:h-[420px]"
          />
          <ClusterScatterChart
            v-else
            :points="points"
            :clusters="clusters"
            :x-axis="xAxis"
            :y-axis="yAxis"
            :selected-cluster-id="selectedClusterId"
            :theme="theme"
            @select-point="handleSelectPoint"
          />
        </section>
      </RevealBlock>

      <RevealBlock :delay="80">
        <!-- Bar & Doughnut Comparison Grid -->
        <section class="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div class="surface-card p-6">
            <div class="mb-4 flex items-center gap-2">
              <BarChart3 class="h-4 w-4 text-[var(--accent-primary)]" />
              <div>
                <h3 class="text-base font-semibold text-[var(--text-primary)]">
                  Jumlah Anggota per Cluster (Bar Chart)
                </h3>
                <p class="text-xs text-[var(--text-secondary)]">
                  Klik batang untuk menyorot cluster pada grafik sebaran
                </p>
              </div>
            </div>

            <div
              v-if="loading"
              class="h-[260px] animate-pulse rounded-lg bg-[var(--bg-surface-hover)]"
            />
            <ClusterChart
              v-else
              type="bar"
              :clusters="clusters"
              :theme="theme"
              :selected-cluster-id="selectedClusterId"
              @select-cluster="handleSelectCluster"
            />
          </div>

          <div class="surface-card p-6">
            <div class="mb-4 flex items-center gap-2">
              <PieChart class="h-4 w-4 text-[var(--accent-primary)]" />
              <div>
                <h3 class="text-base font-semibold text-[var(--text-primary)]">
                  Proporsi Anggota Cluster (Doughnut Chart)
                </h3>
                <p class="text-xs text-[var(--text-secondary)]">
                  Persentase sebaran konten pada masing-masing cluster
                </p>
              </div>
            </div>

            <div
              v-if="loading"
              class="h-[260px] animate-pulse rounded-lg bg-[var(--bg-surface-hover)]"
            />
            <ClusterChart
              v-else
              type="doughnut"
              :clusters="clusters"
              :theme="theme"
              :selected-cluster-id="selectedClusterId"
              @select-cluster="handleSelectCluster"
            />
          </div>
        </section>
      </RevealBlock>
    </template>

    <ContentDetailDrawer
      :open="drawerOpen"
      :content-id="selectedContentId"
      :fallback-item="selectedFallbackItem"
      :using-dummy="usingDummy"
      :cluster-label-map="clusterLabelMap"
      @close="closeDetail"
    />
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
