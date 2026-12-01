<script setup>
import { computed, onMounted, shallowRef, watch } from 'vue'
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Film,
  GitBranch,
  Play,
  RefreshCw,
  RotateCcw,
  Tv,
} from 'lucide-vue-next'
import ContentDetailDrawer from '@/components/ContentDetailDrawer.vue'
import DummyDataBanner from '@/components/DummyDataBanner.vue'
import RevealBlock from '@/components/RevealBlock.vue'
import {
  getClusteringResults,
  getClusteringSummary,
  runClustering,
} from '@/services/api'
import { useUiStore } from '@/stores/uiStore'
import {
  filterPlaceholderClustering,
  getClusterColor,
  PLACEHOLDER_CLUSTERING,
} from '@/utils/placeholderData'

const uiStore = useUiStore()

const loading = shallowRef(true)
const running = shallowRef(false)
const usingDummy = shallowRef(false)
const errorMessage = shallowRef('')
const runNotice = shallowRef(null)

const clusters = shallowRef([])
const results = shallowRef([])
const selectedClusterId = shallowRef(null)
const page = shallowRef(1)
const limit = shallowRef(15)
const total = shallowRef(0)
const totalPages = shallowRef(0)

const drawerOpen = shallowRef(false)
const selectedContentId = shallowRef(null)
const selectedFallbackItem = shallowRef(null)

const totalAllMembers = computed(() =>
  clusters.value.reduce((sum, item) => sum + Number(item.total_members || 0), 0)
)

const clusterLabelMap = computed(() => {
  const map = {}
  for (const c of clusters.value) {
    map[c.cluster_id] = c.label
  }
  return map
})

const rangeText = computed(() => {
  if (total.value === 0) return '0 hasil'
  const start = (page.value - 1) * limit.value + 1
  const end = Math.min(page.value * limit.value, total.value)
  return `Menampilkan ${start}–${end} dari ${total.value.toLocaleString('id-ID')} konten`
})

async function loadClusteringData() {
  loading.value = true
  errorMessage.value = ''
  uiStore.setApiStatus('checking')

  const params = {
    page: page.value,
    limit: limit.value,
  }
  if (selectedClusterId.value !== null) {
    params.cluster_id = selectedClusterId.value
  }

  const [summaryRes, resultsRes] = await Promise.allSettled([
    getClusteringSummary(),
    getClusteringResults(params),
  ])

  const summaryOk = summaryRes.status === 'fulfilled'
  const resultsOk = resultsRes.status === 'fulfilled'

  if (summaryOk || resultsOk) {
    if (summaryOk) {
      const payload = summaryRes.value.data?.data
      clusters.value = Array.isArray(payload) ? [] : payload?.clusters ?? []
    }

    if (resultsOk) {
      const rows = Array.isArray(resultsRes.value.data?.data)
        ? resultsRes.value.data.data
        : []
      const pagination = resultsRes.value.data?.pagination || {}
      results.value = rows
      total.value = Number(pagination.total ?? rows.length)
      totalPages.value = Number(pagination.total_pages ?? 1)
    }

    usingDummy.value = false
    uiStore.setApiStatus('connected')
  } else {
    const err = resultsRes.reason || summaryRes.reason
    if (!err?.response) {
      clusters.value = PLACEHOLDER_CLUSTERING.clusters
      const placeholder = filterPlaceholderClustering(params)
      results.value = placeholder.data
      total.value = placeholder.pagination.total
      totalPages.value = placeholder.pagination.total_pages
      page.value = placeholder.pagination.page
      usingDummy.value = true
      uiStore.setApiStatus('dummy')
    } else {
      errorMessage.value =
        err.response?.data?.message || 'Gagal memuat hasil clustering dari server.'
      uiStore.setApiStatus('error')
    }
  }

  loading.value = false
}

async function handleRunClustering() {
  running.value = true
  runNotice.value = null

  try {
    const res = await runClustering({})
    const data = res.data?.data || {}
    runNotice.value = {
      type: 'success',
      title: res.data?.message || 'Proses clustering berhasil dijalankan.',
      detail: data.run_id
        ? `Run ID: ${data.run_id} · ${Number(data.total_data || 0).toLocaleString('id-ID')} konten dipetakan ke ${data.n_clusters || 0} cluster.`
        : '',
    }
    page.value = 1
    await loadClusteringData()
  } catch (err) {
    if (!err?.response) {
      runNotice.value = {
        type: 'error',
        title: 'Backend API atau FastAPI ML Service belum aktif.',
        detail:
          'Frontend tidak menjalankan algoritma K-Means secara lokal. Pastikan server Express (port 3000) dan layanan FastAPI (port 8000) sudah berjalan bersama model .joblib.',
      }
    } else {
      runNotice.value = {
        type: 'error',
        title: err.response?.data?.message || 'Gagal menjalankan clustering.',
        detail: `Kode respons server: ${err.response.status}`,
      }
    }
  } finally {
    running.value = false
  }
}

function selectCluster(clusterId) {
  selectedClusterId.value = clusterId === null ? null : Number(clusterId)
  page.value = 1
}

function goToPage(nextPage) {
  if (nextPage < 1 || nextPage > totalPages.value) return
  page.value = nextPage
}

function openDetail(item) {
  selectedContentId.value = item.id
  selectedFallbackItem.value = item
  drawerOpen.value = true
}

function closeDetail() {
  drawerOpen.value = false
}

watch([page, limit, selectedClusterId], () => {
  loadClusteringData()
})

onMounted(() => {
  loadClusteringData()
})
</script>

<template>
  <div class="space-y-6">
    <DummyDataBanner v-if="usingDummy && !loading" @retry="loadClusteringData" />

    <!-- Control & Run Clustering Card -->
    <section class="surface-card p-5 sm:p-6">
      <div class="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div class="space-y-1.5">
          <div class="flex items-center gap-2">
            <GitBranch class="h-5 w-5 text-[var(--accent-primary)]" />
            <h2 class="text-base font-semibold text-[var(--text-primary)] sm:text-lg">
              Hasil Pengelompokan K-Means Clustering
            </h2>
          </div>
          <p class="max-w-2xl text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
            Proses clustering dijalankan oleh layanan FastAPI ML Service menggunakan model terlatih tim ML, lalu disimpan ke database melalui backend Express.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <button
            type="button"
            :disabled="running"
            class="primary-cta inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
            @click="handleRunClustering"
          >
            <RefreshCw v-if="running" class="h-4 w-4 animate-spin" />
            <Play v-else class="h-4 w-4" />
            {{ running ? 'Memproses Clustering...' : 'Jalankan Clustering' }}
          </button>
        </div>
      </div>

      <!-- Run Feedback Banner -->
      <div
        v-if="runNotice"
        :class="[
          'mt-4 flex items-start gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm',
          runNotice.type === 'success' ? 'notice-success' : 'notice-error',
        ]"
        role="status"
      >
        <CheckCircle2
          v-if="runNotice.type === 'success'"
          class="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-success)]"
        />
        <AlertCircle
          v-else
          class="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-error)]"
        />
        <div class="space-y-0.5">
          <p class="font-semibold text-[var(--text-primary)]">
            {{ runNotice.title }}
          </p>
          <p v-if="runNotice.detail" class="text-[var(--text-secondary)]">
            {{ runNotice.detail }}
          </p>
        </div>
      </div>
    </section>

    <!-- Cluster Filter Pills -->
    <section
      v-if="clusters.length > 0"
      class="flex flex-wrap items-center gap-2"
      aria-label="Filter berdasarkan cluster"
    >
      <button
        type="button"
        :class="[
          'inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
          selectedClusterId === null
            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
        ]"
        @click="selectCluster(null)"
      >
        <span>Semua Cluster</span>
        <span class="font-tabular text-[11px] opacity-80">
          ({{ totalAllMembers.toLocaleString('id-ID') }})
        </span>
      </button>

      <button
        v-for="(cluster, idx) in clusters"
        :key="cluster.cluster_id"
        type="button"
        :class="[
          'inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
          selectedClusterId === Number(cluster.cluster_id)
            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
        ]"
        @click="selectCluster(cluster.cluster_id)"
      >
        <span
          class="h-2.5 w-2.5 rounded-full"
          :style="{ backgroundColor: getClusterColor(cluster.cluster_id, idx) }"
          aria-hidden="true"
        />
        <span class="font-tabular">Cluster {{ cluster.cluster_id }}</span>
        <span v-if="cluster.label" class="hidden sm:inline text-[var(--text-secondary)]">
          — {{ cluster.label }}
        </span>
        <span class="font-tabular text-[11px] text-[var(--text-secondary)]">
          ({{ Number(cluster.total_members || 0).toLocaleString('id-ID') }})
        </span>
      </button>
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
        @click="loadClusteringData"
      >
        <RefreshCw class="h-4 w-4" />
        Muat Ulang Hasil
      </button>
    </section>

    <!-- Results Table -->
    <RevealBlock v-else>
      <section class="surface-card overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-5 py-3.5">
        <h3 class="text-sm font-semibold text-[var(--text-primary)]">
          Daftar Hasil Pengelompokan Konten
        </h3>
        <div class="flex items-center gap-3">
          <span class="font-tabular text-xs text-[var(--text-secondary)]">
            {{ rangeText }}
          </span>
          <select
            v-model.number="limit"
            class="font-tabular h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-xs text-[var(--text-primary)]"
            aria-label="Jumlah baris per halaman"
            @change="page = 1"
          >
            <option :value="15">15 / hal</option>
            <option :value="30">30 / hal</option>
            <option :value="50">50 / hal</option>
          </select>
        </div>
      </div>

      <!-- Skeleton Loading -->
      <div v-if="loading" class="space-y-3 p-5">
        <div v-for="n in 8" :key="n" class="h-11 animate-pulse rounded-lg bg-[var(--bg-surface-hover)]" />
      </div>

      <!-- Empty State -->
      <div
        v-else-if="results.length === 0"
        class="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center"
      >
        <GitBranch class="h-8 w-8 text-[var(--text-secondary)]" />
        <h4 class="text-base font-semibold text-[var(--text-primary)]">
          {{ selectedClusterId !== null ? 'Tidak ada konten pada cluster ini' : 'Belum ada hasil clustering' }}
        </h4>
        <p class="max-w-md text-sm text-[var(--text-secondary)]">
          {{
            selectedClusterId !== null
              ? 'Pilih "Semua Cluster" untuk melihat seluruh konten hasil pengelompokan.'
              : 'Klik tombol "Jalankan Clustering" di atas untuk memproses dataset dengan model K-Means backend.'
          }}
        </p>
        <button
          v-if="selectedClusterId !== null"
          type="button"
          class="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-hover)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
          @click="selectCluster(null)"
        >
          <RotateCcw class="h-3.5 w-3.5" />
          Tampilkan Semua Cluster
        </button>
      </div>

      <!-- Table -->
      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[800px] border-collapse text-left text-sm">
          <thead>
            <tr class="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-hover)]/60 text-xs font-medium text-[var(--text-secondary)]">
              <th class="px-4 py-3">Cluster</th>
              <th class="px-4 py-3">Judul &amp; Genre</th>
              <th class="px-4 py-3">Tipe</th>
              <th class="px-4 py-3 text-right">Popularitas</th>
              <th class="px-4 py-3 text-right">Rating</th>
              <th class="px-4 py-3 text-right">Votes</th>
              <th class="px-4 py-3 text-right">Tahun</th>
              <th class="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-[var(--border-subtle)]">
            <tr
              v-for="item in results"
              :key="item.id"
              class="cursor-pointer transition-colors hover:bg-[var(--bg-surface-hover)]/70"
              @click="openDetail(item)"
            >
              <td class="px-4 py-3">
                <span
                  class="font-tabular inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-semibold text-[var(--text-primary)]"
                  :style="{
                    borderColor: getClusterColor(item.cluster_id),
                    backgroundColor: 'var(--bg-canvas)',
                  }"
                >
                  <span
                    class="h-2 w-2 rounded-full"
                    :style="{ backgroundColor: getClusterColor(item.cluster_id) }"
                    aria-hidden="true"
                  />
                  Cluster {{ item.cluster_id }}
                </span>
              </td>
              <td class="max-w-[260px] px-4 py-3">
                <p class="truncate font-medium text-[var(--text-primary)]">
                  {{ item.title }}
                </p>
                <p class="truncate text-xs text-[var(--text-secondary)]">
                  {{ clusterLabelMap[item.cluster_id] || item.genres || '—' }}
                </p>
              </td>
              <td class="px-4 py-3">
                <span class="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-xs font-medium text-[var(--text-primary)]">
                  <Tv v-if="item.media_type === 'tv'" class="h-3 w-3 text-[var(--status-info)]" />
                  <Film v-else class="h-3 w-3 text-[var(--accent-primary)]" />
                  {{ item.media_type === 'tv' ? 'Serial TV' : 'Film' }}
                </span>
              </td>
              <td class="font-tabular px-4 py-3 text-right text-[var(--text-primary)]">
                {{ Number(item.popularity || 0).toFixed(1) }}
              </td>
              <td class="font-tabular px-4 py-3 text-right font-semibold text-[var(--text-primary)]">
                {{ Number(item.vote_average || 0).toFixed(1) }}
              </td>
              <td class="font-tabular px-4 py-3 text-right text-[var(--text-secondary)]">
                {{ Number(item.vote_count || 0).toLocaleString('id-ID') }}
              </td>
              <td class="font-tabular px-4 py-3 text-right text-[var(--text-secondary)]">
                {{ item.release_year || '—' }}
              </td>
              <td class="px-4 py-3 text-right">
                <button
                  type="button"
                  class="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-hover)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]"
                  @click.stop="openDetail(item)"
                >
                  <Eye class="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  Detail
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div
        v-if="!loading && results.length > 0"
        class="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-5 py-3.5"
      >
        <span class="font-tabular text-xs text-[var(--text-secondary)]">
          Halaman {{ page }} dari {{ Math.max(1, totalPages) }}
        </span>

        <div class="flex items-center gap-2">
          <button
            type="button"
            :disabled="page <= 1"
            class="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-hover)] disabled:cursor-not-allowed disabled:opacity-40"
            @click="goToPage(page - 1)"
          >
            <ChevronLeft class="h-3.5 w-3.5" />
            Sebelumnya
          </button>

          <button
            type="button"
            :disabled="page >= totalPages"
            class="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-hover)] disabled:cursor-not-allowed disabled:opacity-40"
            @click="goToPage(page + 1)"
          >
            Berikutnya
            <ChevronRight class="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      </section>
    </RevealBlock>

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

.notice-success {
  background-color: rgba(16, 185, 129, 0.1);
  border-color: rgba(16, 185, 129, 0.35);
}

.notice-error {
  background-color: rgba(239, 68, 68, 0.1);
  border-color: rgba(239, 68, 68, 0.35);
}
</style>
