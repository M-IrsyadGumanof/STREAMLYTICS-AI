<script setup>
import { SlidersHorizontal } from 'lucide-vue-next'
</script>

<template>
  <section class="surface-card p-6 sm:p-8">
    <div class="flex items-start gap-4">
      <span class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-hover)]">
        <SlidersHorizontal class="h-5 w-5 text-[var(--accent-primary)]" />
      </span>
      <div class="space-y-1.5">
        <h2 class="text-lg font-semibold text-[var(--text-primary)]">
          Preprocessing Information
        </h2>
        <p class="max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
          Halaman ini akan menampilkan tahapan pembersihan dan persiapan dataset
          <code class="font-tabular text-[var(--text-primary)]">streaming_content_trends.csv</code>,
          normalisasi StandardScaler, serta informasi evaluasi Elbow Method dan Silhouette Score.
        </p>
      </div>
    </div>
  </section>
</template>
