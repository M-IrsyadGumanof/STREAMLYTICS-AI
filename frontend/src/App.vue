<script setup>
import { RouterView } from 'vue-router'
import Sidebar from '@/components/Sidebar.vue'
import Navbar from '@/components/Navbar.vue'
</script>

<template>
  <div class="app-shell flex min-h-screen w-full overflow-x-clip">
    <Sidebar />

    <div class="flex min-w-0 flex-1 flex-col">
      <Navbar />

      <main class="flex-1">
        <div class="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
          <RouterView />
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
.app-shell {
  background-color: var(--bg-canvas);
  color: var(--text-primary);
}
</style>
