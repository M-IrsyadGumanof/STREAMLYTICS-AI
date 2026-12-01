<script setup>
import { AlertTriangle, RefreshCw } from 'lucide-vue-next'

const {
  title = 'Menampilkan Data Placeholder Sementara (Format API Backend)',
  description = 'Server backend belum dijalankan. Data di bawah bukan hasil training K-Means yang sebenarnya dan akan otomatis terganti saat API terhubung.',
} = defineProps({
  title: { type: String, default: 'Menampilkan Data Placeholder Sementara (Format API Backend)' },
  description: {
    type: String,
    default:
      'Server backend belum dijalankan. Data di bawah bukan hasil training K-Means yang sebenarnya dan akan otomatis terganti saat API terhubung.',
  },
})

const emit = defineEmits(['retry'])
</script>

<template>
  <div
    class="dummy-banner flex flex-col justify-between gap-3 rounded-xl border px-4 py-3 sm:flex-row sm:items-center"
    role="status"
  >
    <div class="flex items-start gap-3">
      <AlertTriangle class="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-warning)]" />
      <div class="space-y-0.5 text-xs sm:text-sm">
        <p class="font-semibold text-[var(--text-primary)]">
          {{ title }}
        </p>
        <p class="text-[var(--text-secondary)]">
          {{ description }}
        </p>
      </div>
    </div>

    <button
      type="button"
      class="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-hover)]"
      @click="emit('retry')"
    >
      <RefreshCw class="h-3.5 w-3.5" />
      Coba Hubungkan API
    </button>
  </div>
</template>

<style scoped>
.dummy-banner {
  background-color: rgba(245, 158, 11, 0.1);
  border-color: rgba(245, 158, 11, 0.35);
}
</style>
