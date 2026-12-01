<script setup>
import { onBeforeUnmount, shallowRef, useTemplateRef, watch } from 'vue'
import { prefersReducedMotion, useInView } from '@/composables/useInView'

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

const cardRef = useTemplateRef('cardRef')
const { isInView } = useInView(cardRef, { threshold: 0.1 })

const displayValue = shallowRef(String(value))
let animFrameId = null

function parseNumericToken(token) {
  const clean = token.trim()
  if (/^\d{1,3}(\.\d{3})+$/.test(clean)) {
    return { target: Number(clean.replace(/\./g, '')), decimals: 0, useLocale: true }
  }
  if (/^\d+$/.test(clean)) {
    return { target: Number(clean), decimals: 0, useLocale: true }
  }
  const decimalMatch = clean.match(/^(\d+)\.(\d+)$/)
  if (decimalMatch) {
    return {
      target: Number(clean),
      decimals: decimalMatch[2].length,
      useLocale: false,
    }
  }
  return null
}

function formatToken(num, spec) {
  if (spec.decimals > 0) {
    return num.toFixed(spec.decimals)
  }
  return spec.useLocale ? Math.round(num).toLocaleString('id-ID') : String(Math.round(num))
}

function stopAnimation() {
  if (animFrameId !== null) {
    window.cancelAnimationFrame(animFrameId)
    animFrameId = null
  }
}

function runCountUp(rawVal) {
  stopAnimation()
  const rawStr = String(rawVal ?? '—')

  if (loading || !isInView.value || prefersReducedMotion()) {
    displayValue.value = rawStr
    return
  }

  // Handle paired ratio values like "682 / 306"
  if (rawStr.includes('/')) {
    const parts = rawStr.split('/')
    if (parts.length === 2) {
      const left = parseNumericToken(parts[0])
      const right = parseNumericToken(parts[1])
      if (left && right) {
        const start = performance.now()
        const duration = 650

        const step = (now) => {
          const progress = Math.min(1, (now - start) / duration)
          const eased = 1 - Math.pow(1 - progress, 3)
          displayValue.value = `${formatToken(left.target * eased, left)} / ${formatToken(
            right.target * eased,
            right
          )}`
          if (progress < 1) {
            animFrameId = window.requestAnimationFrame(step)
          } else {
            displayValue.value = rawStr
            animFrameId = null
          }
        }

        animFrameId = window.requestAnimationFrame(step)
        return
      }
    }
  }

  const spec = parseNumericToken(rawStr)
  if (!spec || spec.target <= 0) {
    displayValue.value = rawStr
    return
  }

  const start = performance.now()
  const duration = 650

  const step = (now) => {
    const progress = Math.min(1, (now - start) / duration)
    const eased = 1 - Math.pow(1 - progress, 3)
    displayValue.value = formatToken(spec.target * eased, spec)
    if (progress < 1) {
      animFrameId = window.requestAnimationFrame(step)
    } else {
      displayValue.value = rawStr
      animFrameId = null
    }
  }

  animFrameId = window.requestAnimationFrame(step)
}

watch(
  () => [value, loading, isInView.value],
  ([nextVal]) => {
    runCountUp(nextVal)
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  stopAnimation()
})
</script>

<template>
  <article ref="cardRef" class="surface-card p-5 transition-colors duration-150">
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
        {{ displayValue }}
      </p>

      <p v-if="subtext" class="text-xs leading-relaxed text-[var(--text-secondary)]">
        {{ subtext }}
      </p>
    </div>
  </article>
</template>
