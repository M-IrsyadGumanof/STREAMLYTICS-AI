<script setup>
import { computed } from 'vue'
import { Bar, Doughnut } from 'vue-chartjs'
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js'

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend)

const CLUSTER_COLORS = [
  '#F43F5E',
  '#06B6D4',
  '#F59E0B',
  '#10B981',
  '#8B5CF6',
  '#3B82F6',
  '#F97316',
]

const {
  type = 'doughnut',
  clusters = [],
  theme = 'dark',
} = defineProps({
  type: {
    type: String,
    default: 'doughnut',
    validator: (val) => ['doughnut', 'bar'].includes(val),
  },
  clusters: { type: Array, default: () => [] },
  theme: { type: String, default: 'dark' },
})

const totalMembers = computed(() =>
  clusters.reduce((sum, item) => sum + Number(item.total_members || 0), 0)
)

const chartData = computed(() => {
  const labels = clusters.map((item) =>
    item.label ? `Cluster ${item.cluster_id} — ${item.label}` : `Cluster ${item.cluster_id}`
  )
  const values = clusters.map((item) => Number(item.total_members || 0))
  const colors = clusters.map(
    (item, idx) => CLUSTER_COLORS[(item.cluster_id ?? idx) % CLUSTER_COLORS.length]
  )

  return {
    labels,
    datasets: [
      {
        label: 'Jumlah Konten',
        data: values,
        backgroundColor: colors,
        borderColor: theme === 'dark' ? '#111827' : '#FFFFFF',
        borderWidth: type === 'doughnut' ? 2 : 0,
        borderRadius: type === 'bar' ? 6 : 0,
      },
    ],
  }
})

const chartOptions = computed(() => {
  const isDark = theme === 'dark'
  const textColor = isDark ? '#94A3B8' : '#475569'
  const titleColor = isDark ? '#F8FAFC' : '#0F172A'
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.08)'
  const tooltipBg = isDark ? '#0B1120' : '#FFFFFF'
  const tooltipBorder = isDark ? '#273449' : '#E2E8F0'

  const base = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: type === 'doughnut',
        position: 'bottom',
        labels: {
          color: textColor,
          boxWidth: 10,
          boxHeight: 10,
          padding: 14,
          font: {
            family: '"Plus Jakarta Sans", sans-serif',
            size: 12,
          },
        },
      },
      tooltip: {
        backgroundColor: tooltipBg,
        titleColor,
        bodyColor: textColor,
        borderColor: tooltipBorder,
        borderWidth: 1,
        padding: 10,
        titleFont: {
          family: '"Plus Jakarta Sans", sans-serif',
          size: 12,
          weight: '600',
        },
        bodyFont: {
          family: '"JetBrains Mono", monospace',
          size: 12,
        },
        callbacks: {
          label(context) {
            const count = Number(context.raw || 0)
            const total = totalMembers.value
            const pct = total > 0 ? ((count / total) * 100).toFixed(1) : '0.0'
            return ` ${count.toLocaleString('id-ID')} konten (${pct}%)`
          },
        },
      },
    },
  }

  if (type === 'bar') {
    return {
      ...base,
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: textColor,
            font: { family: '"JetBrains Mono", monospace', size: 11 },
          },
        },
        y: {
          beginAtZero: true,
          grid: { color: gridColor },
          ticks: {
            color: textColor,
            font: { family: '"JetBrains Mono", monospace', size: 11 },
          },
        },
      },
    }
  }

  return {
    ...base,
    cutout: '64%',
  }
})
</script>

<template>
  <div class="chart-wrapper relative h-[260px] w-full">
    <Doughnut v-if="type === 'doughnut'" :data="chartData" :options="chartOptions" />
    <Bar v-else :data="chartData" :options="chartOptions" />
  </div>
</template>
