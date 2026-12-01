<script setup>
import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import {
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
} from 'lucide-vue-next'
import { useUiStore } from '@/stores/uiStore'

const route = useRoute()
const uiStore = useUiStore()
const { isDark, sidebarCollapsed, apiStatus } = storeToRefs(uiStore)

const scrollProgress = shallowRef(0)
let scrollRafId = null

const pageTitle = computed(() => route.meta?.title || 'Dashboard')
const pageSubtitle = computed(() => route.meta?.subtitle || '')

const progressStyle = computed(() => ({
  transform: `scaleX(${scrollProgress.value})`,
}))

const statusBadge = computed(() => {
  switch (apiStatus.value) {
    case 'connected':
      return {
        label: 'API Terhubung',
        dotColor: 'var(--status-success)',
        textColor: 'var(--status-success)',
        borderColor: 'rgba(16, 185, 129, 0.35)',
        bgColor: 'rgba(16, 185, 129, 0.1)',
      }
    case 'dummy':
      return {
        label: 'Data Dummy Sementara',
        dotColor: 'var(--status-warning)',
        textColor: 'var(--status-warning)',
        borderColor: 'rgba(245, 158, 11, 0.35)',
        bgColor: 'rgba(245, 158, 11, 0.1)',
      }
    case 'error':
      return {
        label: 'API Offline',
        dotColor: 'var(--status-error)',
        textColor: 'var(--status-error)',
        borderColor: 'rgba(239, 68, 68, 0.35)',
        bgColor: 'rgba(239, 68, 68, 0.1)',
      }
    default:
      return {
        label: 'Memeriksa API',
        dotColor: 'var(--text-secondary)',
        textColor: 'var(--text-secondary)',
        borderColor: 'var(--border-subtle)',
        bgColor: 'var(--bg-surface-hover)',
      }
  }
})

function updateScrollProgress() {
  scrollRafId = null
  const docEl = document.documentElement
  const maxScroll = docEl.scrollHeight - window.innerHeight
  if (maxScroll <= 0) {
    scrollProgress.value = 0
    return
  }
  scrollProgress.value = Math.min(1, Math.max(0, window.scrollY / maxScroll))
}

function handleScroll() {
  if (scrollRafId !== null) return
  scrollRafId = window.requestAnimationFrame(updateScrollProgress)
}

onMounted(() => {
  updateScrollProgress()
  window.addEventListener('scroll', handleScroll, { passive: true })
  window.addEventListener('resize', handleScroll, { passive: true })
})

onBeforeUnmount(() => {
  if (scrollRafId !== null) {
    window.cancelAnimationFrame(scrollRafId)
  }
  window.removeEventListener('scroll', handleScroll)
  window.removeEventListener('resize', handleScroll)
})
</script>

<template>
  <header class="navbar-shell sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b px-4 sm:px-6 lg:px-8">
    <!-- Left controls & page title -->
    <div class="flex min-w-0 items-center gap-3">
      <button
        type="button"
        class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] lg:hidden"
        aria-label="Buka menu navigasi"
        @click="uiStore.openMobileSidebar()"
      >
        <Menu class="h-5 w-5" />
      </button>

      <button
        type="button"
        class="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] lg:inline-flex"
        :aria-label="sidebarCollapsed ? 'Perluas sidebar' : 'Ringkas sidebar'"
        :title="sidebarCollapsed ? 'Perluas sidebar' : 'Ringkas sidebar'"
        @click="uiStore.toggleSidebarCollapsed()"
      >
        <PanelLeftOpen v-if="sidebarCollapsed" class="h-4 w-4" />
        <PanelLeftClose v-else class="h-4 w-4" />
      </button>

      <div class="min-w-0">
        <h1 class="truncate text-base font-semibold tracking-tight text-[var(--text-primary)] sm:text-lg">
          {{ pageTitle }}
        </h1>
        <p
          v-if="pageSubtitle"
          class="hidden truncate text-xs text-[var(--text-secondary)] sm:block"
        >
          {{ pageSubtitle }}
        </p>
      </div>
    </div>

    <!-- Right status & theme toggle -->
    <div class="flex shrink-0 items-center gap-2.5">
      <div
        class="inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium"
        :style="{
          color: statusBadge.textColor,
          borderColor: statusBadge.borderColor,
          backgroundColor: statusBadge.bgColor,
        }"
        role="status"
        aria-live="polite"
      >
        <span
          class="h-2 w-2 rounded-full"
          :style="{ backgroundColor: statusBadge.dotColor }"
          aria-hidden="true"
        />
        <span class="hidden md:inline">{{ statusBadge.label }}</span>
        <span class="md:hidden">{{ apiStatus === 'connected' ? 'API' : 'Dummy' }}</span>
      </div>

      <button
        type="button"
        class="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-hover)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--text-secondary)]"
        :aria-label="isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'"
        @click="uiStore.toggleTheme()"
      >
        <Sun v-if="isDark" class="h-4 w-4 text-amber-400" />
        <Moon v-else class="h-4 w-4 text-[var(--accent-primary)]" />
        <span class="hidden sm:inline">{{ isDark ? 'Mode Terang' : 'Mode Gelap' }}</span>
      </button>
    </div>

    <!-- Top Scroll Progress Bar -->
    <div
      class="scroll-progress-bar pointer-events-none absolute right-0 bottom-0 left-0 h-[2px]"
      :style="progressStyle"
      aria-hidden="true"
    />
  </header>
</template>

<style scoped>
.navbar-shell {
  background-color: var(--bg-surface);
  border-color: var(--border-subtle);
}

.scroll-progress-bar {
  background-color: var(--accent-primary);
  transform-origin: left center;
  will-change: transform;
}
</style>
