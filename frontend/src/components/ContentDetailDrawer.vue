<script setup>
import { computed, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import {
  Calendar,
  Film,
  Layers,
  RefreshCw,
  Star,
  TrendingUp,
  Tv,
  Users,
  X,
} from 'lucide-vue-next'
import { getDatasetById } from '@/services/api'
import { getClusterColor, getPlaceholderItemById } from '@/utils/placeholderData'

const {
  open = false,
  contentId = null,
  fallbackItem = null,
  usingDummy = false,
  clusterLabelMap = {},
} = defineProps({
  open: { type: Boolean, default: false },
  contentId: { type: [Number, String], default: null },
  fallbackItem: { type: Object, default: null },
  usingDummy: { type: Boolean, default: false },
  clusterLabelMap: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['close'])

const loading = shallowRef(false)
const errorMessage = shallowRef('')
const detail = shallowRef(null)

const genresList = computed(() => {
  const raw = detail.value?.genres
  if (!raw || typeof raw !== 'string') return []
  return raw
    .split(',')
    .map((g) => g.trim())
    .filter(Boolean)
})

const hasCluster = computed(
  () => detail.value?.cluster_id !== undefined && detail.value?.cluster_id !== null
)

const clusterBadgeLabel = computed(() => {
  if (!hasCluster.value) return 'Belum dikelompokkan'
  const cid = detail.value.cluster_id
  const mapped = clusterLabelMap[cid]
  return mapped ? `Cluster ${cid} — ${mapped}` : `Cluster ${cid}`
})

async function fetchDetail(id) {
  if (id === null || id === undefined) return
  loading.value = true
  errorMessage.value = ''

  if (usingDummy) {
    detail.value = fallbackItem || getPlaceholderItemById(id)
    loading.value = false
    return
  }

  try {
    const res = await getDatasetById(id)
    detail.value = res.data?.data ?? res.data
  } catch (err) {
    if (fallbackItem && !err?.response) {
      detail.value = fallbackItem
    } else {
      errorMessage.value =
        err?.response?.data?.message || 'Gagal memuat detail konten dari server.'
    }
  } finally {
    loading.value = false
  }
}

watch(
  () => [open, contentId],
  ([isOpen, nextId], _prev, onCleanup) => {
    let active = true
    onCleanup(() => {
      active = false
    })

    if (!isOpen || nextId === null || nextId === undefined) return

    loading.value = true
    errorMessage.value = ''

    if (usingDummy) {
      detail.value = fallbackItem || getPlaceholderItemById(nextId)
      loading.value = false
      return
    }

    getDatasetById(nextId)
      .then((res) => {
        if (!active) return
        detail.value = res.data?.data ?? res.data
      })
      .catch((err) => {
        if (!active) return
        if (fallbackItem && !err?.response) {
          detail.value = fallbackItem
        } else {
          errorMessage.value =
            err?.response?.data?.message || 'Gagal memuat detail konten dari server.'
        }
      })
      .finally(() => {
        if (active) loading.value = false
      })
  },
  { immediate: true }
)

function handleKeydown(event) {
  if (event.key === 'Escape' && open) {
    emit('close')
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="drawer-backdrop">
      <div
        v-if="open"
        class="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px]"
        aria-hidden="true"
        @click="emit('close')"
      />
    </Transition>

    <Transition name="drawer-panel">
      <aside
        v-if="open"
        class="drawer-panel fixed inset-y-0 right-0 z-50 flex h-full w-full max-w-[460px] flex-col border-l shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Detail Konten Dataset"
      >
        <header class="drawer-header flex h-16 shrink-0 items-center justify-between border-b px-5">
          <div class="min-w-0">
            <h2 class="truncate text-base font-semibold text-[var(--text-primary)]">
              Detail Konten
            </h2>
            <p class="font-tabular text-xs text-[var(--text-secondary)]">
              ID #{{ contentId }}
            </p>
          </div>

          <button
            type="button"
            class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
            aria-label="Tutup panel detail"
            @click="emit('close')"
          >
            <X class="h-4 w-4" />
          </button>
        </header>

        <div class="flex-1 overflow-y-auto p-5">
          <!-- Loading Skeleton -->
          <div v-if="loading" class="animate-pulse space-y-4">
            <div class="h-7 w-3/4 rounded bg-[var(--bg-surface-hover)]" />
            <div class="flex gap-2">
              <div class="h-6 w-20 rounded-md bg-[var(--bg-surface-hover)]" />
              <div class="h-6 w-28 rounded-md bg-[var(--bg-surface-hover)]" />
            </div>
            <div class="grid grid-cols-2 gap-3 pt-2">
              <div v-for="n in 4" :key="n" class="h-20 rounded-xl bg-[var(--bg-surface-hover)]" />
            </div>
            <div class="h-24 rounded-xl bg-[var(--bg-surface-hover)]" />
          </div>

          <!-- Error State -->
          <div
            v-else-if="errorMessage"
            class="surface-card flex flex-col items-center gap-3 p-6 text-center"
          >
            <p class="text-sm font-medium text-[var(--status-error)]">
              {{ errorMessage }}
            </p>
            <button
              type="button"
              class="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-hover)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)]"
              @click="fetchDetail(contentId)"
            >
              <RefreshCw class="h-3.5 w-3.5" />
              Muat Ulang Detail
            </button>
          </div>

          <!-- Detail Content -->
          <div v-else-if="detail" class="space-y-6">
            <div class="space-y-3">
              <div class="flex flex-wrap items-center gap-2">
                <span class="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-hover)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]">
                  <Tv v-if="detail.media_type === 'tv'" class="h-3.5 w-3.5 text-[var(--status-info)]" />
                  <Film v-else class="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  {{ detail.media_type === 'tv' ? 'Serial TV' : 'Film' }}
                </span>

                <span
                  v-if="hasCluster"
                  class="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)]"
                  :style="{
                    borderColor: getClusterColor(detail.cluster_id),
                    backgroundColor: 'var(--bg-surface-hover)',
                  }"
                >
                  <span
                    class="h-2 w-2 rounded-full"
                    :style="{ backgroundColor: getClusterColor(detail.cluster_id) }"
                    aria-hidden="true"
                  />
                  {{ clusterBadgeLabel }}
                </span>
                <span
                  v-else
                  class="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs text-[var(--text-secondary)]"
                >
                  <Layers class="h-3.5 w-3.5" />
                  Belum dikelompokkan
                </span>
              </div>

              <h3 class="text-xl font-bold leading-snug text-[var(--text-primary)]">
                {{ detail.title }}
              </h3>
            </div>

            <!-- 4 Atribut Numerik K-Means -->
            <div class="grid grid-cols-2 gap-3">
              <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div class="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span>Popularitas</span>
                  <TrendingUp class="h-3.5 w-3.5 text-[#F43F5E]" />
                </div>
                <p class="font-tabular mt-1.5 text-lg font-bold text-[var(--text-primary)]">
                  {{ Number(detail.popularity || 0).toFixed(1) }}
                </p>
              </div>

              <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div class="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span>Rata-rata Rating</span>
                  <Star class="h-3.5 w-3.5 text-[#F59E0B]" />
                </div>
                <p class="font-tabular mt-1.5 text-lg font-bold text-[var(--text-primary)]">
                  {{ Number(detail.vote_average || 0).toFixed(1) }}
                </p>
              </div>

              <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div class="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span>Jumlah Vote</span>
                  <Users class="h-3.5 w-3.5 text-[#06B6D4]" />
                </div>
                <p class="font-tabular mt-1.5 text-lg font-bold text-[var(--text-primary)]">
                  {{ Number(detail.vote_count || 0).toLocaleString('id-ID') }}
                </p>
              </div>

              <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div class="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span>Tahun Rilis</span>
                  <Calendar class="h-3.5 w-3.5 text-[#10B981]" />
                </div>
                <p class="font-tabular mt-1.5 text-lg font-bold text-[var(--text-primary)]">
                  {{ detail.release_year || '—' }}
                </p>
              </div>
            </div>

            <!-- Genres -->
            <div class="space-y-2">
              <h4 class="text-xs font-semibold text-[var(--text-secondary)]">
                Genre
              </h4>
              <div v-if="genresList.length > 0" class="flex flex-wrap gap-1.5">
                <span
                  v-for="genre in genresList"
                  :key="genre"
                  class="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-hover)] px-2.5 py-1 text-xs text-[var(--text-primary)]"
                >
                  {{ genre }}
                </span>
              </div>
              <p v-else class="text-xs text-[var(--text-secondary)]">
                Tidak ada informasi genre.
              </p>
            </div>

            <!-- Overview -->
            <div class="space-y-2">
              <h4 class="text-xs font-semibold text-[var(--text-secondary)]">
                Sinopsis / Overview
              </h4>
              <p class="text-sm leading-relaxed text-[var(--text-primary)]">
                {{ detail.overview || 'Sinopsis konten tidak tersedia pada dataset.' }}
              </p>
            </div>
          </div>
        </div>
      </aside>
    </Transition>
  </Teleport>
</template>

<style scoped>
.drawer-panel {
  background-color: var(--bg-surface);
  border-color: var(--border-subtle);
}

.drawer-header {
  border-color: var(--border-subtle);
}

.drawer-backdrop-enter-active,
.drawer-backdrop-leave-active {
  transition: opacity 220ms ease;
}

.drawer-backdrop-enter-from,
.drawer-backdrop-leave-to {
  opacity: 0;
}

.drawer-panel-enter-active,
.drawer-panel-leave-active {
  transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
}

.drawer-panel-enter-from,
.drawer-panel-leave-to {
  transform: translateX(100%);
}

@media (prefers-reduced-motion: reduce) {
  .drawer-backdrop-enter-active,
  .drawer-backdrop-leave-active,
  .drawer-panel-enter-active,
  .drawer-panel-leave-active {
    transition: none;
  }
}
</style>
