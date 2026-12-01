<script setup>
import { computed, useTemplateRef } from 'vue'
import { useInView } from '@/composables/useInView'

const { delay = 0 } = defineProps({
  delay: { type: Number, default: 0 },
})

const blockRef = useTemplateRef('blockRef')
const { isInView } = useInView(blockRef, { threshold: 0.08 })

const transitionStyle = computed(() =>
  delay > 0 ? { transitionDelay: `${delay}ms` } : undefined
)
</script>

<template>
  <div
    ref="blockRef"
    :class="['reveal-block', { 'reveal-visible': isInView }]"
    :style="transitionStyle"
  >
    <slot :visible="isInView" />
  </div>
</template>
