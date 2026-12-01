<script setup>
import { computed, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import {
  ChevronLeft,
  ChevronRight,
  Database,
  Eye,
  Film,
  RefreshCw,
  RotateCcw,
  Search,
  Tv,
  X,
} from 'lucide-vue-next'
import ContentDetailDrawer from '@/components/ContentDetailDrawer.vue'
import DummyDataBanner from '@/components/DummyDataBanner.vue'
import RevealBlock from '@/components/RevealBlock.vue'
import { getClusteringSummary, getDataset } from '@/services/api'
import { useUiStore } from '@/stores/uiStore'
import {
  filterPlaceholderDataset,
  PLACEHOLDER_CLUSTERING,
} from '@/utils/placeholderData'

const uiStore = useUiStore()

const loading = shallowRef(true)
const usingDummy = shallowRef(false)
const errorMessage = shallowRef('')
const items = shallowRef([])

const searchInput = shallowRef('')
const debouncedSearch = shallowRef('')
const mediaTypeFilter = shallowRef('')
const page = shallowRef(1)
const limit = shallowRef(15)
const total = shallowRef(0)
const totalPages = shallowRef(0)

const drawerOpen = shallowRef(false)
const selectedContentId = shallowRef(null)
const selectedFallbackItem = shallowRef(null)
const clusterLabelMap = shallowRef({})

let searchTimer = null

const hasActiveFilters = computed(
  () => Boolean(debouncedSearch.value.trim()) || Boolean(mediaTypeFilter.value)
)

const rangeText = computed(() => {
  if (total.value === 0) return '0 konten'
  const start = (page.value - 1) * limit.value + 1
  const end = Math.min(page.value * limit.value, total.value)
  return `Menampilkan ${start}–${end} dari ${total.value.toLocaleString('id-ID')} konten`
})

async function loadClusterLabels() {
  try {
    const res = await getClusteringSummary()
    const payload = res.data?.data
    const list = Array.isArray(payload) ? payload : payload?.clusters ?? []
    const map = {}
    for (const c of list) {
      map[c.cluster_id] = c.label
    }
    clusterLabelMap.value = map
  } catch {
    const map = {}
    for (const c of PLACEHOLDER_CLUSTERING.clusters) {
      map[c.cluster_id] = c.label
    }
    clusterLabelMap.value = map
  }
}

async function loadDataset() {
  loading.value = true
  errorMessage.value = ''
  uiStore.setApiStatus('checking')

  const params = {
    page: page.value,
    limit: limit.value,
  }
  if (mediaTypeFilter.value) {
    params.media_type = mediaTypeFilter.value
  }
  if (debouncedSearch.value.trim()) {
    params.search = debouncedSearch.value.trim()
  }

  try {
    const res = await getDataset(params)
    const rows = Array.isArray(res.data?.data) ? res.data.data : []
    const pagination = res.data?.pagination || {}

    items.value = rows
    total.value = Number(pagination.total ?? rows.length)
    totalPages.value = Number(pagination.total_pages ?? 1)
    usingDummy.value = false
    uiStore.setApiStatus('connected')
  } catch (err) {
    if (!err?.response) {
      const placeholder = filterPlaceholderDataset(params)
      items.value = placeholder.data
      total.value = placeholder.pagination.total
      totalPages.value = placeholder.pagination.total_pages
      page.value = placeholder.pagination.page
      usingDummy.value = true
      uiStore.setApiStatus('dummy')
    } else {
      errorMessage.value =
        err.response?.data?.message || 'Terjadi kesalahan saat mengambil dataset.'
      uiStore.setApiStatus('error')
    }
  } finally {
    loading.value = false
  }
}

function setMediaType(type) {
  mediaTypeFilter.value = type
  page.value = 1
}

function resetFilters() {
  searchInput.value = ''
  debouncedSearch.value = ''
  mediaTypeFilter.value = ''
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

watch(searchInput, (value) => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    debouncedSearch.value = value
    page.value = 1
  }, 300)
})

watch([page, limit, mediaTypeFilter, debouncedSearch], () => {
  loadDataset()
})

onMounted(() => {
  loadClusterLabels()
  loadDataset()
})

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer)
})
</script>

<template>
  <div class="space-y-6">
    <DummyDataBanner v-if="usingDummy && !loading" @retry="loadDataset" />

    <!-- Filter & Search Toolbar -->
    <section class="surface-card p-4 sm:p-5" aria-label="Pencarian dan filter dataset">
      <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <!-- Search Input -->
        <div class="relative flex-1 lg:max-w-md">
          <Search
            class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
            aria-hidden="true"
          />
          <input
            v-model="searchInput"
            type="text"
            placeholder="Cari judul film atau serial TV..."
            class="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pr-9 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]"
            aria-label="Cari judul konten"
          />
          <button
            v-if="searchInput"
            type="button"
            class="absolute top-1/2 right-2.5 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
            aria-label="Hapus kata kunci pencarian"
            @click="searchInput = ''"
          >
            <X class="h-3.5 w-3.5" />
          </button>
        </div>

        <!-- Media Type Filter + Limit + Reset -->
        <div class="flex flex-wrap items-center gap-2.5">
          <div
            class="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
            role="group"
            aria-label="Filter tipe media"
          >
            <button
              type="button"
              :class="[
                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                mediaTypeFilter === ''
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
              ]"
              @click="setMediaType('')"
            >
              Semua
            </button>
            <button
              type="button"
              :class="[
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                mediaTypeFilter === 'movie'
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
              ]"
              @click="setMediaType('movie')"
            >
              <Film class="h-3.5 w-3.5" />
              Film
            </button>
            <button
              type="button"
              :class="[
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                mediaTypeFilter === 'tv'
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
              ]"
              @click="setMediaType('tv')"
            >
              <Tv class="h-3.5 w-3.5" />
              Serial TV
            </button>
          </div>

          <select
            v-model.number="limit"
            class="font-tabular h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--text-primary)]"
            aria-label="Jumlah baris per halaman"
            @change="page = 1"
          >
            <option :value="15">15 / hal</option>
            <option :value="30">30 / hal</option>
            <option :value="50">50 / hal</option>
          </select>

          <button
            v-if="hasActiveFilters"
            type="button"
            class="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-hover)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-secondary)]"
            @click="resetFilters"
          >
            <RotateCcw class="h-3.5 w-3.5" />
            Reset Filter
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
        @click="loadDataset"
      >
        <RefreshCw class="h-4 w-4" />
        Muat Ulang Data
      </button>
    </section>

    <!-- Data Table Container -->
    <RevealBlock v-else>
      <section class="surface-card overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-5 py-3.5">
        <div class="flex items-center gap-2">
          <Database class="h-4 w-4 text-[var(--accent-primary)]" />
          <h2 class="text-sm font-semibold text-[var(--text-primary)]">
            Daftar Konten Film &amp; Serial TV
          </h2>
        </div>
        <span class="font-tabular text-xs text-[var(--text-secondary)]">
          {{ rangeText }}
        </span>
      </div>

      <!-- Loading Skeleton -->
      <div v-if="loading" class="space-y-3 p-5">
        <div v-for="n in 8" :key="n" class="h-11 animate-pulse rounded-lg bg-[var(--bg-surface-hover)]" />
      </div>

      <!-- Empty State -->
      <div
        v-else-if="items.length === 0"
        class="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center"
      >
        <Database class="h-8 w-8 text-[var(--text-secondary)]" />
        <h3 class="text-base font-semibold text-[var(--text-primary)]">
          Tidak ada konten yang sesuai
        </h3>
        <p class="max-w-md text-sm text-[var(--text-secondary)]">
          Coba ubah kata kunci pencarian atau hapus filter tipe media yang sedang aktif.
        </p>
        <button
          v-if="hasActiveFilters"
          type="button"
          class="primary-cta mt-1 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white"
          @click="resetFilters"
        >
          <RotateCcw class="h-3.5 w-3.5" />
          Reset Filter
        </button>
      </div>

      <!-- Responsive Table -->
      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[780px] border-collapse text-left text-sm">
          <thead>
            <tr class="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-hover)]/60 text-xs font-medium text-[var(--text-secondary)]">
              <th class="px-4 py-3 font-tabular">ID</th>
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
              v-for="item in items"
              :key="item.id"
              class="cursor-pointer transition-colors hover:bg-[var(--bg-surface-hover)]/70"
              @click="openDetail(item)"
            >
              <td class="font-tabular px-4 py-3 text-xs text-[var(--text-secondary)]">
                #{{ item.id }}
              </td>
              <td class="max-w-[280px] px-4 py-3">
                <p class="truncate font-medium text-[var(--text-primary)]">
                  {{ item.title }}
                </p>
                <p class="truncate text-xs text-[var(--text-secondary)]">
                  {{ item.genres || 'Genre tidak tersedia' }}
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

      <!-- Pagination Footer -->
      <div
        v-if="!loading && items.length > 0"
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
</style>
