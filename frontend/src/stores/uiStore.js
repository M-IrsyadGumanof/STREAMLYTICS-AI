import { computed, shallowRef, watch } from 'vue'
import { defineStore } from 'pinia'

const THEME_STORAGE_KEY = 'streamlytics-theme'
const SIDEBAR_STORAGE_KEY = 'streamlytics-sidebar-collapsed'

function readInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    return saved === 'light' || saved === 'dark' ? saved : 'dark'
  } catch {
    return 'dark'
  }
}

function readInitialSidebarCollapsed() {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

export const useUiStore = defineStore('ui', () => {
  const theme = shallowRef(readInitialTheme())
  const sidebarCollapsed = shallowRef(readInitialSidebarCollapsed())
  const mobileSidebarOpen = shallowRef(false)
  const apiStatus = shallowRef('checking')

  const isDark = computed(() => theme.value === 'dark')

  watch(
    theme,
    (value) => {
      if (typeof document !== 'undefined') {
        document.documentElement.dataset.theme = value
      }
      try {
        localStorage.setItem(THEME_STORAGE_KEY, value)
      } catch {
        // Ignore storage errors in restricted environments
      }
    },
    { immediate: true }
  )

  watch(sidebarCollapsed, (value) => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(value))
    } catch {
      // Ignore storage errors in restricted environments
    }
  })

  function setTheme(mode) {
    if (mode === 'dark' || mode === 'light') {
      theme.value = mode
    }
  }

  function toggleTheme() {
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
  }

  function toggleSidebarCollapsed() {
    sidebarCollapsed.value = !sidebarCollapsed.value
  }

  function openMobileSidebar() {
    mobileSidebarOpen.value = true
  }

  function closeMobileSidebar() {
    mobileSidebarOpen.value = false
  }

  function setApiStatus(status) {
    apiStatus.value = status
  }

  return {
    theme,
    isDark,
    sidebarCollapsed,
    mobileSidebarOpen,
    apiStatus,
    setTheme,
    toggleTheme,
    toggleSidebarCollapsed,
    openMobileSidebar,
    closeMobileSidebar,
    setApiStatus,
  }
})
