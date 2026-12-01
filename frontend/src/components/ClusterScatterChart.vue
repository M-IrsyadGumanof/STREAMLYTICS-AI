<script setup>
import { computed, useTemplateRef } from 'vue'
import { Scatter } from 'vue-chartjs'
import {
  Chart as ChartJS,
  Legend,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js'
import { prefersReducedMotion, useInView } from '@/composables/useInView'
import { getClusterColor } from '@/utils/placeholderData'

ChartJS.register(PointElement, LinearScale, Tooltip, Legend)

const chartBoxRef = useTemplateRef('chartBoxRef')
const { isInView } = useInView(chartBoxRef, { threshold: 0.15 })

const AXIS_LABELS = {
  popularity: 'Popularitas (popularity)',
  vote_average: 'Rata-rata Rating (vote_average)',
  vote_count: 'Jumlah Vote (vote_count)',
  release_year: 'Tahun Rilis (release_year)',
}

const CENTROID_KEY_MAP = {
  popularity: 'avg_popularity',
  vote_average: 'avg_vote_average',
  vote_count: 'avg_vote_count',
  release_year: 'avg_release_year',
}

const {
  points = [],
  clusters = [],
  xAxis = 'popularity',
  yAxis = 'vote_average',
  selectedClusterId = null,
  theme = 'dark',
} = defineProps({
  points: { type: Array, default: () => [] },
  clusters: { type: Array, default: () => [] },
  xAxis: { type: String, default: 'popularity' },
  yAxis: { type: String, default: 'vote_average' },
  selectedClusterId: { type: Number, default: null },
  theme: { type: String, default: 'dark' },
})

const emit = defineEmits(['selectPoint'])

function hexToRgba(hex, alpha) {
  const clean = hex.replace('#', '')
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

const chartData = computed(() => {
  const hasFilter = selectedClusterId !== null
  const grouped = new Map()

  for (const item of points) {
    const cid = Number(item.cluster_id ?? 0)
    if (!grouped.has(cid)) grouped.set(cid, [])
    grouped.get(cid).push({
      x: Number(item[xAxis] ?? 0),
      y: Number(item[yAxis] ?? 0),
      raw: item,
    })
  }

  const sortedIds = Array.from(grouped.keys()).sort((a, b) => a - b)
  const datasets = sortedIds.map((cid) => {
    const meta = clusters.find((c) => Number(c.cluster_id) === cid)
    const baseHex = getClusterColor(cid)
    const isActive = !hasFilter || Number(selectedClusterId) === cid
    return {
      label: meta?.label ? `Cluster ${cid} — ${meta.label}` : `Cluster ${cid}`,
      data: grouped.get(cid),
      backgroundColor: hexToRgba(baseHex, isActive ? 0.78 : 0.16),
      borderColor: hexToRgba(baseHex, isActive ? 1 : 0.25),
      borderWidth: 1,
      pointRadius: isActive ? 5.5 : 4,
      pointHoverRadius: 8,
      isCentroidDataset: false,
    }
  })

  // Centroid overlay dataset
  const xCentroidKey = CENTROID_KEY_MAP[xAxis]
  const yCentroidKey = CENTROID_KEY_MAP[yAxis]
  const centroidPoints = clusters
    .filter((c) => c[xCentroidKey] != null && c[yCentroidKey] != null)
    .map((c) => ({
      x: Number(c[xCentroidKey]),
      y: Number(c[yCentroidKey]),
      centroid: c,
    }))

  if (centroidPoints.length > 0) {
    datasets.push({
      label: 'Centroid Cluster',
      data: centroidPoints,
      pointStyle: 'rectRot',
      pointRadius: 9,
      pointHoverRadius: 11,
      backgroundColor: centroidPoints.map((p) => getClusterColor(p.centroid.cluster_id)),
      borderColor: theme === 'dark' ? '#F8FAFC' : '#0F172A',
      borderWidth: 2,
      isCentroidDataset: true,
    })
  }

  return { datasets }
})

const chartOptions = computed(() => {
  const isDark = theme === 'dark'
  const textColor = isDark ? '#94A3B8' : '#475569'
  const titleColor = isDark ? '#F8FAFC' : '#0F172A'
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.08)'
  const tooltipBg = isDark ? '#0B1120' : '#FFFFFF'
  const tooltipBorder = isDark ? '#273449' : '#E2E8F0'

  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: prefersReducedMotion()
      ? false
      : {
          duration: 700,
          easing: 'easeOutQuart',
        },
    onHover(event, elements) {
      const target = event?.native?.target
      if (!target) return
      const hit = elements[0]
      if (hit && !chartData.value.datasets[hit.datasetIndex]?.isCentroidDataset) {
        target.style.cursor = 'pointer'
      } else {
        target.style.cursor = 'default'
      }
    },
    onClick(_event, elements) {
      if (!elements || elements.length === 0) return
      const { datasetIndex, index } = elements[0]
      const ds = chartData.value.datasets[datasetIndex]
      if (!ds || ds.isCentroidDataset) return
      const point = ds.data[index]
      if (point?.raw) {
        emit('selectPoint', point.raw)
      }
    },
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: textColor,
          usePointStyle: true,
          padding: 16,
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
        padding: 12,
        titleFont: {
          family: '"Plus Jakarta Sans", sans-serif',
          size: 13,
          weight: '600',
        },
        bodyFont: {
          family: '"JetBrains Mono", monospace',
          size: 11.5,
        },
        callbacks: {
          title(items) {
            const first = items[0]
            if (!first) return ''
            const raw = first.raw?.raw
            const centroid = first.raw?.centroid
            if (centroid) {
              return `Centroid Cluster ${centroid.cluster_id} (${centroid.label || 'Kelompok'})`
            }
            if (raw) {
              return raw.title
            }
            return ''
          },
          label(context) {
            const raw = context.raw?.raw
            const centroid = context.raw?.centroid
            if (centroid) {
              return [
                `Anggota: ${Number(centroid.total_members || 0).toLocaleString('id-ID')} konten`,
                `Avg Pop: ${Number(centroid.avg_popularity || 0).toFixed(1)} · Avg Rating: ${Number(centroid.avg_vote_average || 0).toFixed(2)}`,
                `Avg Votes: ${Math.round(Number(centroid.avg_vote_count || 0)).toLocaleString('id-ID')} · Avg Rilis: ${Math.round(Number(centroid.avg_release_year || 0))}`,
              ]
            }
            if (!raw) return ''
            const media = raw.media_type === 'tv' ? 'Serial TV' : 'Film'
            return [
              `Cluster ${raw.cluster_id} · ${media} · ${raw.release_year ?? '—'}`,
              `Popularity: ${Number(raw.popularity || 0).toFixed(1)} | Rating: ${Number(raw.vote_average || 0).toFixed(1)}`,
              `Votes: ${Number(raw.vote_count || 0).toLocaleString('id-ID')}`,
            ]
          },
        },
      },
    },
    scales: {
      x: {
        title: {
          display: true,
          text: AXIS_LABELS[xAxis] || xAxis,
          color: textColor,
          font: {
            family: '"Plus Jakarta Sans", sans-serif',
            size: 12,
            weight: '600',
          },
        },
        grid: { color: gridColor },
        ticks: {
          color: textColor,
          font: { family: '"JetBrains Mono", monospace', size: 11 },
        },
      },
      y: {
        title: {
          display: true,
          text: AXIS_LABELS[yAxis] || yAxis,
          color: textColor,
          font: {
            family: '"Plus Jakarta Sans", sans-serif',
            size: 12,
            weight: '600',
          },
        },
        grid: { color: gridColor },
        ticks: {
          color: textColor,
          font: { family: '"JetBrains Mono", monospace', size: 11 },
        },
      },
    },
  }
})
</script>

<template>
  <div ref="chartBoxRef" class="relative h-[360px] w-full sm:h-[420px]">
    <Scatter v-if="isInView" :data="chartData" :options="chartOptions" />
  </div>
</template>
