<script setup>
import { Sparkles } from 'lucide-vue-next'
</script>

<template>
  <section class="surface-card p-6 sm:p-8">
    <div class="flex items-start gap-4">
      <span class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-hover)]">
        <Sparkles class="h-5 w-5 text-[var(--accent-primary)]" />
      </span>
      <div class="space-y-1.5">
        <h2 class="text-lg font-semibold text-[var(--text-primary)]">
          Cluster Insights
        </h2>
        <p class="max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
          Halaman ini akan menyajikan profil karakteristik masing-masing cluster, interpretasi centroid, jumlah anggota, serta contoh konten representatif dari
          <code class="font-tabular text-[var(--text-primary)]">GET /api/clustering/summary</code>.
        </p>
      </div>
    </div>
  </section>
</template>
