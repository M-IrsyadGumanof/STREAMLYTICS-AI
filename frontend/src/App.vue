<script setup>
import { onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { RouterView } from 'vue-router'
import { ArrowUp } from 'lucide-vue-next'
import Sidebar from '@/components/Sidebar.vue'
import Navbar from '@/components/Navbar.vue'
import { prefersReducedMotion } from '@/composables/useInView'

const showBackToTop = shallowRef(false)

function handleScroll() {
  showBackToTop.value = window.scrollY > 320
}

function scrollToTop() {
  window.scrollTo({
    top: 0,
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
  })
}

onMounted(() => {
  handleScroll()
  window.addEventListener('scroll', handleScroll, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<template>
  <div class="app-shell flex min-h-screen w-full overflow-x-clip">
    <Sidebar />

    <div class="flex min-w-0 flex-1 flex-col">
      <Navbar />

      <main class="flex-1">
        <div class="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
          <RouterView v-slot="{ Component, route }">
            <Transition name="page-lift" mode="out-in">
              <component :is="Component" :key="route.path" />
            </Transition>
          </RouterView>
        </div>
      </main>
    </div>

    <Transition name="back-top">
      <button
        v-if="showBackToTop"
        type="button"
        class="back-top-btn fixed right-5 bottom-5 z-30 inline-flex h-10 w-10 items-center justify-center rounded-xl border shadow-lg transition-colors"
        title="Kembali ke atas"
        aria-label="Kembali ke atas halaman"
        @click="scrollToTop"
      >
        <ArrowUp class="h-4 w-4" />
      </button>
    </Transition>
  </div>
</template>

<style scoped>
.app-shell {
  background-color: var(--bg-canvas);
  color: var(--text-primary);
}

.back-top-btn {
  background-color: var(--bg-surface);
  border-color: var(--border-subtle);
  color: var(--text-primary);
}

.back-top-btn:hover {
  border-color: var(--accent-primary);
  color: var(--accent-primary);
}

.back-top-enter-active,
.back-top-leave-active {
  transition: opacity 200ms ease, transform 200ms ease;
}

.back-top-enter-from,
.back-top-leave-to {
  opacity: 0;
  transform: translateY(10px) scale(0.95);
}

@media (prefers-reduced-motion: reduce) {
  .back-top-enter-active,
  .back-top-leave-active {
    transition: none;
  }
}
</style>
