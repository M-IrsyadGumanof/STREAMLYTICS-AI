<script setup>
import { computed, onMounted, shallowRef } from 'vue'
import { RouterLink } from 'vue-router'
import {
  Eye,
  Film,
  Info,
  RefreshCw,
  Sparkles,
  Tv,
} from 'lucide-vue-next'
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

const uiStore = useUiStore()

const loading = shallowRef(true)
const usingDummy = shallowRef(false)
const errorMessage = shallowRef('')

const clusters = shallowRef([])
const samplePoints = shallowRef([])

const drawerOpen = shallowRef(false)
const selectedContentId = shallowRef(null)
const selectedFallbackItem = shallowRef(null)

const totalMembersAll = computed(() =>
  clusters.value.reduce((sum, item) => sum + Number(item.total_members || 0), 0)
)

const clusterLabelMap = computed(() => {
  const map = {}
  for (const c of clusters.value) {
    map[c.cluster_id] = c.label
  }
  return map
})

const featureMaxima = computed(() => {
  const list = clusters.value
  return {
    popularity: Math.max(1, ...list.map((c) => Number(c.avg_popularity || 0))),
    vote_average: 10,
    vote_count: Math.max(1, ...list.map((c) => Number(c.avg_vote_count || 0))),
  }
})

const samplesByCluster = computed(() => {
  const map = new Map()
  for (const item of samplePoints.value) {
    const cid = Number(item.cluster_id)
    if (!map.has(cid)) map.set(cid, [])
    map.get(cid).push(item)
  }
  for (const [cid, list] of map.entries()) {
    list.sort((a, b) => Number(b.popularity || 0) - Number(a.popularity || 0))
    map.set(cid, list.slice(0, 3))
  }
  return map
})

function getSharePercent(members) {
  if (!totalMembersAll.value) return '0.0'
  return ((Number(members || 0) / totalMembersAll.value) * 100).toFixed(1)
}

function getRelativeBarWidth(value, maxVal) {
  if (!maxVal) return '0%'
  const pct = Math.min(100, Math.max(6, (Number(value || 0) / maxVal) * 100))
  return `${pct.toFixed(1)}%`
}

function getClusterSamples(clusterId) {
  return samplesByCluster.value.get(Number(clusterId)) || []
}

function openDetail(item) {
  selectedContentId.value = item.id
  selectedFallbackItem.value = item
  drawerOpen.value = true
}

function closeDetail() {
  drawerOpen.value = false
}

async function loadInsightsData() {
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
      samplePoints.value = Array.isArray(resultsRes.value.data?.data)
        ? resultsRes.value.data.data
        : []
    }
    usingDummy.value = false
    uiStore.setApiStatus('connected')
  } else {
    const err = summaryRes.reason || resultsRes.reason
    if (!err?.response) {
      clusters.value = PLACEHOLDER_CLUSTERING.clusters
      samplePoints.value = PLACEHOLDER_ITEMS
      usingDummy.value = true
      uiStore.setApiStatus('dummy')
    } else {
      errorMessage.value =
        err.response?.data?.message || 'Gagal memuat karakteristik cluster dari server.'
      uiStore.setApiStatus('error')
    }
  }

  loading.value = false
}

onMounted(() => {
  loadInsightsData()
})
</script>

<template>
  <div class="space-y-6">
    <DummyDataBanner v-if="usingDummy && !loading" @retry="loadInsightsData" />

    <!-- Methodological Context Header -->
    <section class="surface-card p-5 sm:p-6">
      <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div class="flex items-start gap-3">
          <span class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-hover)]">
            <Info class="h-5 w-5 text-[var(--status-info)]" />
          </span>
          <div class="space-y-1">
            <h2 class="text-base font-semibold text-[var(--text-primary)]">
              Karakteristik &amp; Interpretasi Setiap Cluster
            </h2>
            <p class="max-w-2xl text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              Setiap kartu menampilkan profil rata-rata centroid (<span class="font-tabular">popularity</span>, <span class="font-tabular">vote_average</span>, <span class="font-tabular">vote_count</span>, <span class="font-tabular">release_year</span>). Nomor <span class="font-tabular">cluster_id</span> merupakan identitas kategori, bukan urutan kualitas.
            </p>
          </div>
        </div>

        <div class="flex shrink-0 items-center gap-3 self-start sm:self-center">
          <div class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-right">
            <p class="text-[11px] text-[var(--text-secondary)]">Total Cluster</p>
            <p class="font-tabular text-base font-bold text-[var(--text-primary)]">
              {{ loading ? '—' : clusters.length }}
            </p>
          </div>
          <div class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-right">
            <p class="text-[11px] text-[var(--text-secondary)]">Total Anggota</p>
            <p class="font-tabular text-base font-bold text-[var(--text-primary)]">
              {{ loading ? '—' : totalMembersAll.toLocaleString('id-ID') }}
            </p>
          </div>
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
        @click="loadInsightsData"
      >
        <RefreshCw class="h-4 w-4" />
        Muat Ulang Insights
      </button>
    </section>

    <!-- Loading Skeletons -->
    <section v-else-if="loading" class="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <div v-for="n in 3" :key="n" class="surface-card h-80 animate-pulse p-6" />
    </section>

    <!-- Empty State -->
    <section
      v-else-if="clusters.length === 0"
      class="surface-card flex flex-col items-center justify-center gap-3 p-10 text-center"
    >
      <Sparkles class="h-8 w-8 text-[var(--text-secondary)]" />
      <h3 class="text-base font-semibold text-[var(--text-primary)]">
        Ringkasan karakteristik cluster belum tersedia
      </h3>
      <p class="max-w-md text-sm text-[var(--text-secondary)]">
        Jalankan proses clustering di halaman Clustering Analysis terlebih dahulu agar interpretasi centroid dapat ditampilkan.
      </p>
      <RouterLink
        to="/clustering"
        class="primary-cta mt-1 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white"
      >
        Buka Clustering Analysis
      </RouterLink>
    </section>

    <!-- Cluster Profile Cards Grid -->
    <section v-else class="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <RevealBlock
        v-for="(cluster, index) in clusters"
        :key="cluster.cluster_id"
        v-slot="{ visible }"
        :delay="index * 70"
      >
        <article class="surface-card flex h-full flex-col justify-between overflow-hidden">
          <div
            class="h-1.5 w-full"
            :style="{ backgroundColor: getClusterColor(cluster.cluster_id, index) }"
            aria-hidden="true"
          />

          <div class="flex flex-1 flex-col justify-between space-y-5 p-6">
            <!-- Card Header -->
            <div class="space-y-3">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="flex flex-wrap items-center gap-2.5">
                  <span
                    class="font-tabular inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)]"
                    :style="{
                      borderColor: getClusterColor(cluster.cluster_id, index),
                      backgroundColor: 'var(--bg-canvas)',
                    }"
                  >
                    <span
                      class="h-2.5 w-2.5 rounded-full"
                      :style="{ backgroundColor: getClusterColor(cluster.cluster_id, index) }"
                      aria-hidden="true"
                    />
                    Cluster {{ cluster.cluster_id }}
                  </span>

                  <h3 class="text-lg font-bold text-[var(--text-primary)]">
                    {{ cluster.label || `Kelompok ${cluster.cluster_id}` }}
                  </h3>
                </div>

                <span class="font-tabular rounded-lg bg-[var(--bg-surface-hover)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)]">
                  {{ Number(cluster.total_members || 0).toLocaleString('id-ID') }} konten ({{ getSharePercent(cluster.total_members) }}%)
                </span>
              </div>

              <p class="text-sm leading-relaxed text-[var(--text-secondary)]">
                {{
                  cluster.description ||
                  'Deskripsi interpretasi centroid akan mengikuti dokumentasi hasil eksperimen tim Machine Learning.'
                }}
              </p>
            </div>

            <!-- Comparative Centroid Bars -->
            <div class="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <p class="text-xs font-semibold text-[var(--text-secondary)]">
                Profil Rata-Rata Fitur Centroid
              </p>

              <div class="space-y-2.5">
                <div>
                  <div class="mb-1 flex justify-between text-xs">
                    <span class="text-[var(--text-secondary)]">Popularitas (avg_popularity)</span>
                    <span class="font-tabular font-semibold text-[var(--text-primary)]">
                      {{ Number(cluster.avg_popularity || 0).toFixed(1) }}
                    </span>
                  </div>
                  <div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-hover)]">
                    <div
                      class="h-full rounded-full transition-all duration-700 ease-out"
                      :style="{
                        width: visible ? getRelativeBarWidth(cluster.avg_popularity, featureMaxima.popularity) : '0%',
                        backgroundColor: getClusterColor(cluster.cluster_id, index),
                      }"
                    />
                  </div>
                </div>

                <div>
                  <div class="mb-1 flex justify-between text-xs">
                    <span class="text-[var(--text-secondary)]">Rating (avg_vote_average)</span>
                    <span class="font-tabular font-semibold text-[var(--text-primary)]">
                      {{ Number(cluster.avg_vote_average || 0).toFixed(2) }} / 10
                    </span>
                  </div>
                  <div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-hover)]">
                    <div
                      class="h-full rounded-full transition-all duration-700 ease-out"
                      :style="{
                        width: visible ? getRelativeBarWidth(cluster.avg_vote_average, featureMaxima.vote_average) : '0%',
                        backgroundColor: getClusterColor(cluster.cluster_id, index),
                      }"
                    />
                  </div>
                </div>

                <div>
                  <div class="mb-1 flex justify-between text-xs">
                    <span class="text-[var(--text-secondary)]">Jumlah Vote (avg_vote_count)</span>
                    <span class="font-tabular font-semibold text-[var(--text-primary)]">
                      {{ Math.round(Number(cluster.avg_vote_count || 0)).toLocaleString('id-ID') }}
                    </span>
                  </div>
                  <div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-hover)]">
                    <div
                      class="h-full rounded-full transition-all duration-700 ease-out"
                      :style="{
                        width: visible ? getRelativeBarWidth(cluster.avg_vote_count, featureMaxima.vote_count) : '0%',
                        backgroundColor: getClusterColor(cluster.cluster_id, index),
                      }"
                    />
                  </div>
                </div>

                <div class="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-xs">
                  <span class="text-[var(--text-secondary)]">Rata-rata Tahun Rilis (avg_release_year)</span>
                  <span class="font-tabular font-semibold text-[var(--text-primary)]">
                    {{ Math.round(Number(cluster.avg_release_year || 0)) || '—' }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Representative Content Samples -->
            <div class="space-y-2.5">
              <p class="text-xs font-semibold text-[var(--text-secondary)]">
                Contoh Konten Representatif
              </p>

              <div
                v-if="getClusterSamples(cluster.cluster_id).length > 0"
                class="space-y-2"
              >
                <button
                  v-for="item in getClusterSamples(cluster.cluster_id)"
                  :key="item.id"
                  type="button"
                  class="flex w-full items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--bg-surface-hover)]"
                  @click="openDetail(item)"
                >
                  <div class="flex min-w-0 items-center gap-2.5">
                    <Tv
                      v-if="item.media_type === 'tv'"
                      class="h-3.5 w-3.5 shrink-0 text-[var(--status-info)]"
                    />
                    <Film
                      v-else
                      class="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]"
                    />
                    <div class="min-w-0">
                      <p class="truncate text-xs font-medium text-[var(--text-primary)]">
                        {{ item.title }}
                      </p>
                      <p class="font-tabular text-[11px] text-[var(--text-secondary)]">
                        {{ item.release_year || '—' }} · Rating {{ Number(item.vote_average || 0).toFixed(1) }} · Pop {{ Number(item.popularity || 0).toFixed(1) }}
                      </p>
                    </div>
                  </div>
                  <Eye class="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
                </button>
              </div>

              <p v-else class="text-xs text-[var(--text-secondary)]">
                Belum ada sampel konten yang dimuat untuk cluster ini.
              </p>
            </div>
          </div>
        </article>
      </RevealBlock>
    </section>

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
