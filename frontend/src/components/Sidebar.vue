<script setup>
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import {
  Database,
  Film,
  GitBranch,
  LayoutDashboard,
  ScatterChart,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-vue-next'
import { useUiStore } from '@/stores/uiStore'

const route = useRoute()
const uiStore = useUiStore()
const { sidebarCollapsed, mobileSidebarOpen } = storeToRefs(uiStore)

const navItems = [
  { to: '/', name: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/dataset', name: 'dataset', label: 'Dataset Explorer', icon: Database },
  { to: '/clustering', name: 'clustering', label: 'Clustering Analysis', icon: GitBranch },
  { to: '/visualization', name: 'visualization', label: 'Cluster Visualization', icon: ScatterChart },
  { to: '/insights', name: 'insights', label: 'Cluster Insights', icon: Sparkles },
  { to: '/preprocessing', name: 'preprocessing', label: 'Preprocessing Info', icon: SlidersHorizontal },
]

const desktopWidthClass = computed(() =>
  sidebarCollapsed.value ? 'lg:w-[72px]' : 'lg:w-[248px]'
)

function isActiveRoute(itemName) {
  return route.name === itemName
}

function handleKeydown(event) {
  if (event.key === 'Escape' && mobileSidebarOpen.value) {
    uiStore.closeMobileSidebar()
  }
}

watch(
  () => route.path,
  () => {
    if (mobileSidebarOpen.value) {
      uiStore.closeMobileSidebar()
    }
  }
)

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div>
    <!-- Mobile backdrop -->
    <div
      v-if="mobileSidebarOpen"
      class="fixed inset-0 z-40 bg-black/60 backdrop-blur-[1px] lg:hidden"
      aria-hidden="true"
      @click="uiStore.closeMobileSidebar()"
    />

    <!-- Sidebar container -->
    <aside
      :class="[
        'sidebar-shell fixed inset-y-0 left-0 z-50 flex h-screen flex-col border-r transition-[width,transform] duration-200 ease-out lg:sticky lg:top-0 lg:translate-x-0',
        desktopWidthClass,
        mobileSidebarOpen ? 'translate-x-0 w-[248px]' : '-translate-x-full w-[248px]',
      ]"
      aria-label="Navigasi utama"
    >
      <!-- Brand Header -->
      <div
        :class="[
          'sidebar-header flex h-16 shrink-0 items-center border-b px-4',
          sidebarCollapsed ? 'lg:justify-center lg:px-2' : 'justify-between',
        ]"
      >
        <RouterLink
          to="/"
          class="flex items-center gap-3 overflow-hidden rounded-lg py-1"
          :title="sidebarCollapsed ? 'Streamlytics AI' : undefined"
        >
          <span class="brand-badge flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white">
            <Film class="h-5 w-5" />
          </span>
          <div
            :class="[
              'min-w-0 transition-opacity duration-150',
              sidebarCollapsed ? 'lg:hidden' : 'block',
            ]"
          >
            <p class="truncate text-sm font-bold tracking-tight text-[var(--text-primary)]">
              Streamlytics AI
            </p>
            <p class="truncate text-[11px] text-[var(--text-secondary)]">
              K-Means Analytics
            </p>
          </div>
        </RouterLink>

        <button
          type="button"
          class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] lg:hidden"
          aria-label="Tutup menu navigasi"
          @click="uiStore.closeMobileSidebar()"
        >
          <X class="h-4 w-4" />
        </button>
      </div>

      <!-- Navigation Links -->
      <nav class="flex-1 space-y-1.5 overflow-y-auto px-3 py-4">
        <RouterLink
          v-for="item in navItems"
          :key="item.name"
          :to="item.to"
          :title="sidebarCollapsed ? item.label : undefined"
          :aria-current="isActiveRoute(item.name) ? 'page' : undefined"
          :class="[
            'nav-link group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150',
            sidebarCollapsed ? 'lg:justify-center lg:px-2' : '',
            isActiveRoute(item.name)
              ? 'nav-link-active text-[var(--text-primary)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]',
          ]"
        >
          <span
            v-if="isActiveRoute(item.name)"
            class="nav-indicator absolute left-0 top-2 bottom-2 w-1 rounded-r-full"
            aria-hidden="true"
          />
          <component
            :is="item.icon"
            :class="[
              'h-5 w-5 shrink-0 transition-colors',
              isActiveRoute(item.name)
                ? 'text-[var(--accent-primary)]'
                : 'text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]',
            ]"
          />
          <span
            :class="[
              'truncate',
              sidebarCollapsed ? 'lg:hidden' : 'block',
            ]"
          >
            {{ item.label }}
          </span>
        </RouterLink>
      </nav>

      <!-- Footer Context -->
      <div
        :class="[
          'sidebar-footer border-t px-4 py-3',
          sidebarCollapsed ? 'lg:px-2 lg:text-center' : '',
        ]"
      >
        <div v-if="!sidebarCollapsed" class="space-y-0.5">
          <p class="text-xs font-medium text-[var(--text-primary)]">
            Frontend Workspace
          </p>
          <p class="font-tabular text-[11px] text-[var(--text-secondary)]">
            Branch: frontend-zikra
          </p>
        </div>
        <span
          v-else
          class="hidden font-tabular text-[11px] font-semibold text-[var(--text-secondary)] lg:inline"
          title="Branch: frontend-zikra"
        >
          FE
        </span>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.sidebar-shell {
  background-color: var(--bg-surface);
  border-color: var(--border-subtle);
}

.sidebar-header,
.sidebar-footer {
  border-color: var(--border-subtle);
}

.brand-badge {
  background-color: var(--accent-primary);
}

.nav-link-active {
  background-color: var(--accent-soft);
}

.nav-indicator {
  background-color: var(--accent-primary);
}
</style>
