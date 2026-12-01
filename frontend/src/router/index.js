import { createRouter, createWebHistory } from 'vue-router'
import { prefersReducedMotion } from '@/composables/useInView'

const routes = [
  {
    path: '/',
    name: 'dashboard',
    component: () => import('@/views/DashboardView.vue'),
    meta: {
      title: 'Dashboard',
      subtitle: 'Ringkasan tren konten dan pengelompokan K-Means',
    },
  },
  {
    path: '/dataset',
    name: 'dataset',
    component: () => import('@/views/DatasetView.vue'),
    meta: {
      title: 'Dataset Explorer',
      subtitle: 'Eksplorasi daftar film dan serial televisi',
    },
  },
  {
    path: '/clustering',
    name: 'clustering',
    component: () => import('@/views/ClusteringView.vue'),
    meta: {
      title: 'Clustering Analysis',
      subtitle: 'Hasil proses algoritma K-Means Clustering',
    },
  },
  {
    path: '/visualization',
    name: 'visualization',
    component: () => import('@/views/VisualizationView.vue'),
    meta: {
      title: 'Cluster Visualization',
      subtitle: 'Grafik sebaran dan distribusi cluster',
    },
  },
  {
    path: '/insights',
    name: 'insights',
    component: () => import('@/views/InsightsView.vue'),
    meta: {
      title: 'Cluster Insights',
      subtitle: 'Karakteristik dan interpretasi setiap cluster',
    },
  },
  {
    path: '/preprocessing',
    name: 'preprocessing',
    component: () => import('@/views/PreprocessingView.vue'),
    meta: {
      title: 'Preprocessing Information',
      subtitle: 'Tahapan pembersihan dan persiapan dataset',
    },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(_to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    return {
      top: 0,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    }
  },
})

router.afterEach((to) => {
  const pageTitle = to.meta?.title
  document.title = pageTitle ? `${pageTitle} — Streamlytics AI` : 'Streamlytics AI'
})

export default router
