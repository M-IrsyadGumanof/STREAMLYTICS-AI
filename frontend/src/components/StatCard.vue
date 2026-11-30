<script setup>
const {
  label,
  value = '—',
  subtext = '',
  icon = null,
  accentColor = 'var(--accent-primary)',
  loading = false,
} = defineProps({
  label: { type: String, required: true },
  value: { type: [String, Number], default: '—' },
  subtext: { type: String, default: '' },
  icon: { type: [Object, Function], default: null },
  accentColor: { type: String, default: 'var(--accent-primary)' },
  loading: { type: Boolean, default: false },
})
</script>

<template>
  <article class="surface-card p-5 transition-colors duration-150">
    <div v-if="loading" class="animate-pulse space-y-3">
      <div class="flex items-center justify-between">
        <div class="h-3.5 w-24 rounded bg-[var(--bg-surface-hover)]" />
        <div class="h-9 w-9 rounded-lg bg-[var(--bg-surface-hover)]" />
      </div>
      <div class="h-8 w-28 rounded bg-[var(--bg-surface-hover)]" />
      <div class="h-3 w-36 rounded bg-[var(--bg-surface-hover)]" />
    </div>

    <div v-else class="space-y-3">
      <div class="flex items-start justify-between gap-3">
        <p class="text-xs font-medium text-[var(--text-secondary)]">
          {{ label }}
        </p>
        <span
          v-if="icon"
          class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-hover)]"
        >
          <component
            :is="icon"
            class="h-4 w-4"
            :style="{ color: accentColor }"
          />
        </span>
      </div>

      <p class="font-tabular text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-[28px]">
        {{ value }}
      </p>

      <p v-if="subtext" class="text-xs leading-relaxed text-[var(--text-secondary)]">
        {{ subtext }}
      </p>
    </div>
  </article>
</template>
