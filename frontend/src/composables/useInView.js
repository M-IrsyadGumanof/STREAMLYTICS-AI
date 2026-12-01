import { onBeforeUnmount, onMounted, readonly, shallowRef, watch } from 'vue'

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function useInView(targetRef, options = {}) {
  const {
    threshold = 0.12,
    rootMargin = '0px 0px -24px 0px',
    once = true,
  } = options

  const isInView = shallowRef(false)
  let observer = null

  function cleanup() {
    if (observer) {
      observer.disconnect()
      observer = null
    }
  }

  function observeElement(el) {
    cleanup()
    if (!el) return

    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      isInView.value = true
      return
    }

    observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry) return
        if (entry.isIntersecting) {
          isInView.value = true
          if (once) cleanup()
        } else if (!once) {
          isInView.value = false
        }
      },
      { threshold, rootMargin }
    )

    observer.observe(el)
  }

  onMounted(() => {
    watch(
      targetRef,
      (el) => {
        if (el) observeElement(el)
      },
      { immediate: true }
    )
  })

  onBeforeUnmount(() => {
    cleanup()
  })

  return {
    isInView: readonly(isInView),
  }
}
