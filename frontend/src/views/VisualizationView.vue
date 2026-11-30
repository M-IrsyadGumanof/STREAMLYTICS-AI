<script setup>
import { ScatterChart } from 'lucide-vue-next'
</script>

<template>
  <section class="surface-card p-6 sm:p-8">
    <div class="flex items-start gap-4">
      <span class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-hover)]">
        <ScatterChart class="h-5 w-5 text-[var(--accent-primary)]" />
      </span>
      <div class="space-y-1.5">
        <h2 class="text-lg font-semibold text-[var(--text-primary)]">
          Cluster Visualization
        </h2>
        <p class="max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
          Halaman ini akan menampilkan visualisasi Scatter Plot interaktif dan grafik distribusi anggota cluster menggunakan Chart.js berdasarkan 4 fitur numerik utama.
        </p>
      </div>
    </div>
  </section>
</template>
