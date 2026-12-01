<script setup>
import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { RouterLink } from 'vue-router'
import {
  ArrowRight,
  Box,
  Database,
  GitBranch,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-vue-next'

const CLUSTER_COLORS = [
  '#F43F5E',
  '#06B6D4',
  '#F59E0B',
  '#10B981',
  '#8B5CF6',
  '#3B82F6',
  '#F97316',
]

const DEFAULT_ANGLE_X = 0.28
const DEFAULT_ANGLE_Y = -0.58
const DEFAULT_ZOOM = 1.0

const {
  theme = 'dark',
  clusters = [],
  samplePoints = [],
  selectedClusterId = null,
  isPlaceholder = false,
  datasetMeta = {},
} = defineProps({
  theme: { type: String, default: 'dark' },
  clusters: { type: Array, default: () => [] },
  samplePoints: { type: Array, default: () => [] },
  selectedClusterId: { type: Number, default: null },
  isPlaceholder: { type: Boolean, default: false },
  datasetMeta: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['selectCluster'])

const canvasRef = useTemplateRef('canvasRef')
const stageRef = useTemplateRef('stageRef')

const isDragging = shallowRef(false)
const isAutoOrbit = shallowRef(true)
const reducedMotion = shallowRef(false)
const zoomLevel = shallowRef(DEFAULT_ZOOM)
const hoveredNode = shallowRef(null)
const tooltipPos = shallowRef({ x: 0, y: 0 })
const stageSize = shallowRef({ width: 960, height: 470 })

const activeClusterInfo = computed(() => {
  if (selectedClusterId === null) return null
  return clusters.find((c) => Number(c.cluster_id) === Number(selectedClusterId)) || null
})

const clusterCount = computed(() => {
  if (clusters.length > 0) return clusters.length
  const unique = new Set(samplePoints.map((p) => p.cluster_id))
  return unique.size || 3
})

const tooltipStyle = computed(() => {
  const maxX = Math.max(240, stageSize.value.width - 252)
  const maxY = Math.max(140, stageSize.value.height - 156)
  const left = Math.max(12, Math.min(maxX, tooltipPos.value.x + 14))
  const top = Math.max(12, Math.min(maxY, tooltipPos.value.y - 12))
  return {
    left: `${left}px`,
    top: `${top}px`,
  }
})

let animationFrameId = null
let resizeObserver = null
let mediaQuery = null
let angleX = DEFAULT_ANGLE_X
let angleY = DEFAULT_ANGLE_Y
let zoom = DEFAULT_ZOOM
let targetAngleX = null
let targetAngleY = null
let targetZoom = null
let velocityX = 0
let velocityY = 0.0026
let dragStartX = 0
let dragStartY = 0
let pointerTravel = 0
let pulsePhase = 0
let nodes3D = []
let centroids3D = []
let lastProjectedNodes = []

function seededRandom(seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return x - Math.floor(x)
}

function getClusterColor(clusterId, fallbackIndex = 0) {
  const idx = Number.isFinite(Number(clusterId)) ? Math.abs(Number(clusterId)) : fallbackIndex
  return CLUSTER_COLORS[idx % CLUSTER_COLORS.length]
}

function normalizeAxis(val, min, max) {
  if (max <= min) return 0
  return ((val - min) / (max - min)) * 1.75 - 0.875
}

function buildSceneData() {
  const compact = typeof window !== 'undefined' && window.innerWidth < 640

  if (samplePoints.length > 0) {
    const pops = samplePoints.map((p) => Number(p.popularity || 0))
    const votes = samplePoints.map((p) => Number(p.vote_average || 0))
    const counts = samplePoints.map((p) => Math.log1p(Math.max(0, Number(p.vote_count || 0))))

    const minPop = Math.min(...pops)
    const maxPop = Math.max(...pops)
    const minVote = Math.min(...votes)
    const maxVote = Math.max(...votes)
    const minCnt = Math.min(...counts)
    const maxCnt = Math.max(...counts)

    const limit = compact ? Math.min(samplePoints.length, 42) : Math.min(samplePoints.length, 90)
    const subset = samplePoints.slice(0, limit)

    const builtNodes = subset.map((item, idx) => {
      const cid = Number(item.cluster_id ?? 0)
      return {
        id: item.id ?? idx,
        title: item.title || `Konten #${idx + 1}`,
        media_type: item.media_type || 'movie',
        popularity: Number(item.popularity || 0),
        vote_average: Number(item.vote_average || 0),
        vote_count: Number(item.vote_count || 0),
        release_year: item.release_year ?? '—',
        cluster_id: cid,
        x: normalizeAxis(Number(item.popularity || 0), minPop, maxPop),
        y: -normalizeAxis(Number(item.vote_average || 0), minVote, maxVote),
        z: normalizeAxis(Math.log1p(Math.max(0, Number(item.vote_count || 0))), minCnt, maxCnt),
        r: 3.1 + Math.min(2.6, Math.log1p(Math.max(0, Number(item.vote_count || 0))) * 0.28),
        color: getClusterColor(cid, idx),
      }
    })

    const grouped = new Map()
    for (const node of builtNodes) {
      if (!grouped.has(node.cluster_id)) grouped.set(node.cluster_id, [])
      grouped.get(node.cluster_id).push(node)
    }

    const builtCentroids = []
    for (const [cid, list] of grouped.entries()) {
      const sum = list.reduce(
        (acc, n) => ({ x: acc.x + n.x, y: acc.y + n.y, z: acc.z + n.z }),
        { x: 0, y: 0, z: 0 }
      )
      const meta = clusters.find((c) => Number(c.cluster_id) === cid)
      builtCentroids.push({
        cluster_id: cid,
        label: meta?.label || `Cluster ${cid}`,
        x: sum.x / list.length,
        y: sum.y / list.length,
        z: sum.z / list.length,
        color: getClusterColor(cid),
      })
    }

    nodes3D = builtNodes
    centroids3D = builtCentroids
    return
  }

  // Fallback cloud if samplePoints has not arrived
  const baseCentroids = [
    { x: -0.68, y: 0.42, z: 0.35 },
    { x: 0.72, y: -0.25, z: -0.32 },
    { x: -0.1, y: -0.62, z: 0.52 },
    { x: 0.25, y: 0.6, z: -0.48 },
    { x: -0.55, y: -0.45, z: -0.5 },
  ]
  const activeCount = Math.max(2, Math.min(clusterCount.value, 6))
  const nodesPerCluster = compact ? 12 : 20
  const fallbackNodes = []
  const fallbackCentroids = []

  for (let c = 0; c < activeCount; c++) {
    const meta = clusters[c]
    const cid = meta ? Number(meta.cluster_id) : c
    const center = baseCentroids[c % baseCentroids.length]
    const color = getClusterColor(cid, c)

    fallbackCentroids.push({
      cluster_id: cid,
      label: meta?.label || `Cluster ${cid}`,
      ...center,
      color,
    })

    for (let i = 0; i < nodesPerCluster; i++) {
      const seed = cid * 100 + i + 1
      fallbackNodes.push({
        id: `${cid}-${i}`,
        title: `Sampel Cluster ${cid} #${i + 1}`,
        media_type: i % 3 === 0 ? 'tv' : 'movie',
        popularity: Number(meta?.avg_popularity ?? 45),
        vote_average: Number(meta?.avg_vote_average ?? 7.2),
        vote_count: Number(meta?.avg_vote_count ?? 500),
        release_year: Math.round(Number(meta?.avg_release_year ?? 2022)),
        cluster_id: cid,
        x: center.x + (seededRandom(seed) - 0.5) * 0.62,
        y: center.y + (seededRandom(seed + 17) - 0.5) * 0.62,
        z: center.z + (seededRandom(seed + 31) - 0.5) * 0.62,
        r: 2.8 + seededRandom(seed + 53) * 2.1,
        color,
      })
    }
  }

  nodes3D = fallbackNodes
  centroids3D = fallbackCentroids
}

function projectPoint(p, cx, cy, scale) {
  const cosY = Math.cos(angleY)
  const sinY = Math.sin(angleY)
  const cosX = Math.cos(angleX)
  const sinX = Math.sin(angleX)

  const x1 = p.x * cosY - p.z * sinY
  const z1 = p.x * sinY + p.z * cosY
  const y2 = p.y * cosX - z1 * sinX
  const z2 = p.y * sinX + z1 * cosX

  const cameraDist = 3.4
  const perspective = cameraDist / Math.max(0.75, cameraDist - z2)

  return {
    sx: cx + x1 * scale * zoom * perspective,
    sy: cy + y2 * scale * zoom * perspective,
    depth: z2,
    perspective,
  }
}

function focusCameraOnCluster(cid) {
  if (cid === null) {
    targetAngleX = DEFAULT_ANGLE_X
    targetAngleY = DEFAULT_ANGLE_Y
    targetZoom = DEFAULT_ZOOM
    return
  }

  const centroid = centroids3D.find((c) => Number(c.cluster_id) === Number(cid))
  if (!centroid) return

  targetAngleY = Math.atan2(-centroid.x, centroid.z || 0.001)
  const horizDist = Math.hypot(centroid.x, centroid.z)
  targetAngleX = Math.max(-0.85, Math.min(0.85, Math.atan2(centroid.y, horizDist || 0.5) * 0.75))
  targetZoom = 1.24
}

function drawFrame() {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const width = canvas.clientWidth
  const height = canvas.clientHeight
  if (!width || !height) return

  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
    canvas.width = Math.floor(width * dpr)
    canvas.height = Math.floor(height * dpr)
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)

  const isDesktop = width >= 1024
  const cx = isDesktop ? width * 0.66 : width * 0.5
  const cy = isDesktop ? height * 0.48 : height * 0.6
  const scale = Math.min(width, height) * (isDesktop ? 0.38 : 0.28)
  const isLight = theme === 'light'

  // Draw subtle wireframe bounding cube
  const boxBound = 1.05
  const vertices = [
    { x: -boxBound, y: -boxBound, z: -boxBound },
    { x: boxBound, y: -boxBound, z: -boxBound },
    { x: boxBound, y: boxBound, z: -boxBound },
    { x: -boxBound, y: boxBound, z: -boxBound },
    { x: -boxBound, y: -boxBound, z: boxBound },
    { x: boxBound, y: -boxBound, z: boxBound },
    { x: boxBound, y: boxBound, z: boxBound },
    { x: -boxBound, y: boxBound, z: boxBound },
  ].map((v) => projectPoint(v, cx, cy, scale))

  const edges = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ]

  ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(148, 163, 184, 0.1)'
  ctx.lineWidth = 1
  for (const [a, b] of edges) {
    ctx.beginPath()
    ctx.moveTo(vertices[a].sx, vertices[a].sy)
    ctx.lineTo(vertices[b].sx, vertices[b].sy)
    ctx.stroke()
  }

  // Draw principal axes with labels
  const axes = [
    { from: { x: -1.18, y: 0, z: 0 }, to: { x: 1.18, y: 0, z: 0 }, label: 'Popularity' },
    { from: { x: 0, y: 1.18, z: 0 }, to: { x: 0, y: -1.18, z: 0 }, label: 'Rating' },
    { from: { x: 0, y: 0, z: -1.18 }, to: { x: 0, y: 0, z: 1.18 }, label: 'Votes' },
  ]

  ctx.strokeStyle = isLight ? 'rgba(71, 85, 105, 0.24)' : 'rgba(148, 163, 184, 0.22)'
  ctx.fillStyle = isLight ? 'rgba(71, 85, 105, 0.7)' : 'rgba(148, 163, 184, 0.65)'
  ctx.font = '500 10px "JetBrains Mono", monospace'
  for (const axis of axes) {
    const p1 = projectPoint(axis.from, cx, cy, scale)
    const p2 = projectPoint(axis.to, cx, cy, scale)
    ctx.beginPath()
    ctx.moveTo(p1.sx, p1.sy)
    ctx.lineTo(p2.sx, p2.sy)
    ctx.stroke()
    ctx.fillText(axis.label, p2.sx + 5, p2.sy - 4)
  }

  // Project centroids
  const projectedCentroids = centroids3D.map((c) => ({
    ...c,
    ...projectPoint(c, cx, cy, scale),
  }))

  const centroidMap = new Map(projectedCentroids.map((c) => [c.cluster_id, c]))

  // Project & depth-sort nodes
  const projectedNodes = nodes3D
    .map((n) => ({
      ...n,
      ...projectPoint(n, cx, cy, scale),
    }))
    .sort((a, b) => a.depth - b.depth)

  lastProjectedNodes = projectedNodes

  const hasFilter = selectedClusterId !== null

  // Draw member-to-centroid tether lines
  ctx.lineWidth = 0.85
  for (const node of projectedNodes) {
    const centroid = centroidMap.get(node.cluster_id)
    if (!centroid) continue
    const isSelected = !hasFilter || Number(node.cluster_id) === Number(selectedClusterId)
    ctx.strokeStyle = node.color
    ctx.globalAlpha = isSelected ? (isLight ? 0.2 : 0.16) : 0.03
    ctx.beginPath()
    ctx.moveTo(node.sx, node.sy)
    ctx.lineTo(centroid.sx, centroid.sy)
    ctx.stroke()
  }

  // Draw 3D nodes
  for (const node of projectedNodes) {
    const isSelected = !hasFilter || Number(node.cluster_id) === Number(selectedClusterId)
    const isHovered = hoveredNode.value && hoveredNode.value.id === node.id
    const depthAlpha = Math.max(0.32, Math.min(0.96, 0.56 + node.depth * 0.34))
    ctx.globalAlpha = isSelected ? depthAlpha : 0.16

    const radius = node.r * node.perspective * Math.min(1.28, Math.max(0.85, zoom * 0.9))
    ctx.fillStyle = node.color
    ctx.beginPath()
    ctx.arc(node.sx, node.sy, isHovered ? radius + 2.5 : radius, 0, Math.PI * 2)
    ctx.fill()

    if (isHovered) {
      ctx.globalAlpha = 1
      ctx.strokeStyle = isLight ? '#0F172A' : '#F8FAFC'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(node.sx, node.sy, radius + 5, 0, Math.PI * 2)
      ctx.stroke()
    }
  }

  // Draw centroid markers with pulsing radar rings
  for (const c of projectedCentroids) {
    const isSelected = !hasFilter || Number(c.cluster_id) === Number(selectedClusterId)
    const pulse = reducedMotion.value ? 0.5 : (Math.sin(pulsePhase + c.cluster_id * 1.4) + 1) * 0.5

    if (isSelected) {
      ctx.globalAlpha = 0.22 + (1 - pulse) * 0.35
      ctx.strokeStyle = c.color
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.arc(c.sx, c.sy, (10 + pulse * 10) * c.perspective, 0, Math.PI * 2)
      ctx.stroke()
    }

    ctx.globalAlpha = isSelected ? 0.95 : 0.25
    ctx.strokeStyle = c.color
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(c.sx, c.sy, 8 * c.perspective, 0, Math.PI * 2)
    ctx.stroke()

    ctx.globalAlpha = isSelected ? 1 : 0.3
    ctx.fillStyle = isLight ? '#FFFFFF' : '#0B1120'
    ctx.beginPath()
    ctx.arc(c.sx, c.sy, 3.6 * c.perspective, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.globalAlpha = 1
}

function animate() {
  pulsePhase += 0.045

  if (!isDragging.value) {
    if (targetAngleY !== null && targetAngleX !== null && targetZoom !== null) {
      angleY += (targetAngleY - angleY) * 0.08
      angleX += (targetAngleX - angleX) * 0.08
      zoom += (targetZoom - zoom) * 0.1
      zoomLevel.value = Number(zoom.toFixed(2))

      if (
        Math.abs(targetAngleY - angleY) < 0.004 &&
        Math.abs(targetAngleX - angleX) < 0.004 &&
        Math.abs(targetZoom - zoom) < 0.004
      ) {
        targetAngleX = null
        targetAngleY = null
        targetZoom = null
      }
    } else if (isAutoOrbit.value) {
      angleY += velocityY
      angleX += velocityX
      velocityX *= 0.92
      velocityY += (0.0026 - velocityY) * 0.03
    }
  }

  drawFrame()

  if (!reducedMotion.value) {
    animationFrameId = window.requestAnimationFrame(animate)
  }
}

function findNodeAtPosition(x, y) {
  let closest = null
  let minDistance = 16
  // Iterate top-most projected nodes first
  for (let i = lastProjectedNodes.length - 1; i >= 0; i--) {
    const node = lastProjectedNodes[i]
    const dist = Math.hypot(node.sx - x, node.sy - y)
    if (dist <= minDistance) {
      closest = node
      minDistance = dist
    }
  }
  return closest
}

function handlePointerDown(event) {
  isDragging.value = true
  targetAngleX = null
  targetAngleY = null
  targetZoom = null
  dragStartX = event.clientX
  dragStartY = event.clientY
  pointerTravel = 0
  event.currentTarget?.setPointerCapture?.(event.pointerId)
}

function handlePointerMove(event) {
  const canvas = canvasRef.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  const localX = event.clientX - rect.left
  const localY = event.clientY - rect.top

  if (isDragging.value) {
    const dx = event.clientX - dragStartX
    const dy = event.clientY - dragStartY
    dragStartX = event.clientX
    dragStartY = event.clientY
    pointerTravel += Math.hypot(dx, dy)

    angleY += dx * 0.0075
    angleX = Math.max(-1.15, Math.min(1.15, angleX + dy * 0.0075))
    velocityY = dx * 0.002
    velocityX = dy * 0.002
    hoveredNode.value = null

    if (reducedMotion.value) drawFrame()
    return
  }

  const found = findNodeAtPosition(localX, localY)
  hoveredNode.value = found
  if (found) {
    tooltipPos.value = { x: localX, y: localY }
  }
  if (reducedMotion.value) drawFrame()
}

function handlePointerUp() {
  const wasClick = pointerTravel < 5
  isDragging.value = false
  if (wasClick && hoveredNode.value) {
    emit('selectCluster', hoveredNode.value.cluster_id)
  }
}

function handlePointerLeave() {
  isDragging.value = false
  hoveredNode.value = null
  if (reducedMotion.value) drawFrame()
}

function adjustZoom(delta) {
  targetZoom = null
  zoom = Math.max(0.7, Math.min(1.75, zoom + delta))
  zoomLevel.value = Number(zoom.toFixed(2))
  if (reducedMotion.value) drawFrame()
}

function toggleOrbit() {
  isAutoOrbit.value = !isAutoOrbit.value
}

function resetCamera() {
  emit('selectCluster', null)
  targetAngleX = DEFAULT_ANGLE_X
  targetAngleY = DEFAULT_ANGLE_Y
  targetZoom = DEFAULT_ZOOM
  velocityX = 0
  velocityY = 0.0026
  isAutoOrbit.value = true
  if (reducedMotion.value) {
    angleX = DEFAULT_ANGLE_X
    angleY = DEFAULT_ANGLE_Y
    zoom = DEFAULT_ZOOM
    zoomLevel.value = DEFAULT_ZOOM
    drawFrame()
  }
}

function handleReducedMotionChange() {
  if (!mediaQuery) return
  reducedMotion.value = mediaQuery.matches
  if (reducedMotion.value && animationFrameId) {
    window.cancelAnimationFrame(animationFrameId)
    animationFrameId = null
    drawFrame()
  } else if (!reducedMotion.value && !animationFrameId) {
    animationFrameId = window.requestAnimationFrame(animate)
  }
}

watch(
  () => [clusters, samplePoints],
  () => {
    buildSceneData()
    drawFrame()
  },
  { deep: true }
)

watch(
  () => selectedClusterId,
  (cid) => {
    focusCameraOnCluster(cid)
    if (reducedMotion.value) {
      if (targetAngleX !== null) angleX = targetAngleX
      if (targetAngleY !== null) angleY = targetAngleY
      if (targetZoom !== null) {
        zoom = targetZoom
        zoomLevel.value = Number(zoom.toFixed(2))
      }
      drawFrame()
    }
  }
)

watch(
  () => theme,
  () => {
    drawFrame()
  }
)

onMounted(() => {
  mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotion.value = mediaQuery.matches
  mediaQuery.addEventListener('change', handleReducedMotionChange)

  buildSceneData()

  if (stageRef.value) {
    resizeObserver = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect
      if (rect) {
        stageSize.value = { width: rect.width, height: rect.height }
      }
      drawFrame()
    })
    resizeObserver.observe(stageRef.value)
  }

  drawFrame()
  if (!reducedMotion.value) {
    animationFrameId = window.requestAnimationFrame(animate)
  }
})

onBeforeUnmount(() => {
  if (animationFrameId) {
    window.cancelAnimationFrame(animationFrameId)
  }
  resizeObserver?.disconnect()
  mediaQuery?.removeEventListener('change', handleReducedMotionChange)
})
</script>

<template>
  <section
    ref="stageRef"
    class="observatory-shell surface-card relative min-h-[450px] w-full overflow-hidden sm:min-h-[480px]"
    aria-label="Panggung Observatorium Ruang Cluster 3D Interaktif"
  >
    <!-- Full-width interactive 3D Canvas -->
    <canvas
      ref="canvasRef"
      class="absolute inset-0 z-0 h-full w-full cursor-grab touch-none active:cursor-grabbing"
      aria-label="Visualisasi 3D interaktif sebaran cluster konten berdasarkan popularity, rating, dan jumlah vote"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
      @pointercancel="handlePointerLeave"
      @pointerleave="handlePointerLeave"
    />

    <!-- Soft directional gradient scrim so left HUD stays readable without hiding the 3D scene -->
    <div
      :class="[
        'pointer-events-none absolute inset-0 z-10',
        theme === 'light' ? 'hero-scrim-light' : 'hero-scrim-dark',
      ]"
      aria-hidden="true"
    />

    <!-- Top-Right 3D Camera Controls HUD -->
    <div class="relative z-20 flex items-center justify-between gap-3 px-5 pt-4 sm:px-7 sm:pt-5">
      <div class="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] backdrop-blur-xs">
        <Box class="h-3.5 w-3.5 text-[var(--accent-primary)]" />
        <span>Observatorium Ruang 3D</span>
        <span v-if="isPlaceholder" class="font-tabular text-[var(--status-warning)]">• Placeholder</span>
      </div>

      <div class="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 p-1 backdrop-blur-xs">
        <button
          type="button"
          class="hud-btn inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
          title="Perbesar (Zoom In)"
          aria-label="Perbesar tampilan 3D"
          @click="adjustZoom(0.16)"
        >
          <ZoomIn class="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          class="hud-btn inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
          title="Perkecil (Zoom Out)"
          aria-label="Perkecil tampilan 3D"
          @click="adjustZoom(-0.16)"
        >
          <ZoomOut class="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          class="hud-btn inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
          :title="isAutoOrbit ? 'Jeda rotasi otomatis' : 'Putar otomatis'"
          :aria-label="isAutoOrbit ? 'Jeda rotasi otomatis' : 'Aktifkan rotasi otomatis'"
          @click="toggleOrbit"
        >
          <Pause v-if="isAutoOrbit" class="h-3.5 w-3.5" />
          <Play v-else class="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          class="hud-btn inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
          title="Reset kamera & filter"
          aria-label="Reset kamera dan filter cluster"
          @click="resetCamera"
        >
          <RotateCcw class="h-3.5 w-3.5" />
        </button>
      </div>
    </div>

    <!-- Main Hero HUD Overlay (Left Column) -->
    <div class="pointer-events-none relative z-20 flex min-h-[340px] flex-col justify-between px-5 pt-6 pb-4 sm:min-h-[370px] sm:px-7">
      <div class="max-w-xl space-y-4">
        <div class="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
          <span class="h-2 w-2 rounded-full bg-[var(--accent-primary)]" aria-hidden="true" />
          <span>Analisis Tren Konten Film &amp; Serial TV</span>
          <span
            v-if="datasetMeta.min_release_year && datasetMeta.max_release_year"
            class="font-tabular text-[var(--text-primary)]"
          >
            ({{ datasetMeta.min_release_year }}–{{ datasetMeta.max_release_year }})
          </span>
        </div>

        <h2 class="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl lg:text-[34px] lg:leading-[1.18]">
          Pemetaan kelompok konten streaming berbasis K-Means Clustering.
        </h2>

        <p class="max-w-lg text-sm leading-relaxed text-[var(--text-secondary)] sm:text-[15px]">
          Eksplorasi posisi konten pada ruang 3D berdasarkan
          <span class="font-tabular text-[var(--text-primary)]">popularity</span>,
          <span class="font-tabular text-[var(--text-primary)]">vote_average</span>, dan
          <span class="font-tabular text-[var(--text-primary)]">vote_count</span>
          dari dataset <span class="font-tabular text-[var(--text-primary)]">streaming_content_trends.csv</span>.
        </p>

        <!-- Active Cluster Spotlight Card when a cluster is selected -->
        <div
          v-if="activeClusterInfo"
          class="pointer-events-auto inline-flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-3.5 py-2.5 text-xs backdrop-blur-xs"
        >
          <div class="flex items-center gap-2">
            <span
              class="h-2.5 w-2.5 rounded-full"
              :style="{ backgroundColor: getClusterColor(activeClusterInfo.cluster_id) }"
            />
            <span class="font-semibold text-[var(--text-primary)]">
              Cluster {{ activeClusterInfo.cluster_id }}: {{ activeClusterInfo.label }}
            </span>
          </div>
          <span class="font-tabular text-[var(--text-secondary)]">
            Pop {{ Number(activeClusterInfo.avg_popularity || 0).toFixed(1) }} ·
            Rating {{ Number(activeClusterInfo.avg_vote_average || 0).toFixed(1) }} ·
            Votes {{ Math.round(Number(activeClusterInfo.avg_vote_count || 0)).toLocaleString('id-ID') }}
          </span>
          <button
            type="button"
            class="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-[var(--accent-primary)] hover:bg-[var(--bg-surface-hover)]"
            @click="emit('selectCluster', null)"
          >
            <X class="h-3 w-3" />
            Reset
          </button>
        </div>

        <div class="pointer-events-auto flex flex-wrap items-center gap-3 pt-1">
          <RouterLink
            to="/dataset"
            class="primary-cta inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            <Database class="h-4 w-4" />
            Jelajahi Dataset
          </RouterLink>

          <RouterLink
            to="/clustering"
            class="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] backdrop-blur-xs transition-colors hover:bg-[var(--bg-surface-hover)]"
          >
            <GitBranch class="h-4 w-4 text-[var(--accent-primary)]" />
            Analisis Clustering
            <ArrowRight class="h-4 w-4" />
          </RouterLink>
        </div>
      </div>

      <!-- Bottom Cluster Focus Pills & Interaction Hint -->
      <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3.5">
        <div class="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            :class="[
              'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
              selectedClusterId === null
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            ]"
            @click="emit('selectCluster', null)"
          >
            <Sparkles class="h-3 w-3 text-[var(--accent-primary)]" />
            Semua Cluster
          </button>

          <button
            v-for="(cluster, idx) in clusters"
            :key="cluster.cluster_id"
            type="button"
            :class="[
              'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
              Number(selectedClusterId) === Number(cluster.cluster_id)
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            ]"
            @click="emit('selectCluster', cluster.cluster_id)"
          >
            <span
              class="h-2 w-2 rounded-full"
              :style="{ backgroundColor: getClusterColor(cluster.cluster_id, idx) }"
              aria-hidden="true"
            />
            <span class="font-tabular">Cluster {{ cluster.cluster_id }}</span>
          </button>
        </div>

        <p class="font-tabular text-[11px] text-[var(--text-secondary)]">
          Drag 360° · Klik titik untuk fokus · Zoom {{ Math.round(zoomLevel * 100) }}%
        </p>
      </div>
    </div>

    <!-- Floating Hover Tooltip for 3D Node -->
    <div
      v-if="hoveredNode"
      class="pointer-events-none absolute z-30 w-60 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 p-3 shadow-lg backdrop-blur-xs"
      :style="tooltipStyle"
      role="tooltip"
    >
      <div class="flex items-start justify-between gap-2">
        <p class="line-clamp-2 text-xs font-semibold text-[var(--text-primary)]">
          {{ hoveredNode.title }}
        </p>
        <span
          class="font-tabular shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold text-white"
          :style="{ backgroundColor: hoveredNode.color }"
        >
          C{{ hoveredNode.cluster_id }}
        </span>
      </div>

      <p class="mt-0.5 text-[11px] text-[var(--text-secondary)]">
        {{ hoveredNode.media_type === 'tv' ? 'Serial TV' : 'Film' }} · {{ hoveredNode.release_year }}
      </p>

      <div class="font-tabular mt-2 grid grid-cols-3 gap-1.5 border-t border-[var(--border-subtle)] pt-2 text-[11px]">
        <div>
          <span class="block text-[10px] text-[var(--text-secondary)]">Pop</span>
          <span class="font-semibold text-[var(--text-primary)]">{{ hoveredNode.popularity.toFixed(1) }}</span>
        </div>
        <div>
          <span class="block text-[10px] text-[var(--text-secondary)]">Rating</span>
          <span class="font-semibold text-[var(--text-primary)]">{{ hoveredNode.vote_average.toFixed(1) }}</span>
        </div>
        <div>
          <span class="block text-[10px] text-[var(--text-secondary)]">Votes</span>
          <span class="font-semibold text-[var(--text-primary)]">{{ hoveredNode.vote_count.toLocaleString('id-ID') }}</span>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero-scrim-dark {
  background: linear-gradient(
    90deg,
    rgba(11, 17, 32, 0.92) 0%,
    rgba(11, 17, 32, 0.72) 44%,
    rgba(11, 17, 32, 0.14) 78%,
    rgba(11, 17, 32, 0.05) 100%
  );
}

.hero-scrim-light {
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0.94) 0%,
    rgba(255, 255, 255, 0.78) 44%,
    rgba(255, 255, 255, 0.18) 78%,
    rgba(255, 255, 255, 0.05) 100%
  );
}

@media (max-width: 1023px) {
  .hero-scrim-dark {
    background: linear-gradient(
      180deg,
      rgba(11, 17, 32, 0.92) 0%,
      rgba(11, 17, 32, 0.72) 50%,
      rgba(11, 17, 32, 0.35) 100%
    );
  }

  .hero-scrim-light {
    background: linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.95) 0%,
      rgba(255, 255, 255, 0.8) 50%,
      rgba(255, 255, 255, 0.4) 100%
    );
  }
}

.primary-cta {
  background-color: var(--accent-primary);
}

.primary-cta:hover {
  background-color: var(--accent-hover);
}
</style>
