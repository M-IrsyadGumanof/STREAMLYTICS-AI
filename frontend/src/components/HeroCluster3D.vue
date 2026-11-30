<script setup>
import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { Box } from 'lucide-vue-next'

const CLUSTER_COLORS = [
  '#F43F5E',
  '#06B6D4',
  '#F59E0B',
  '#10B981',
  '#8B5CF6',
  '#3B82F6',
  '#F97316',
]

const { theme = 'dark', clusters = [] } = defineProps({
  theme: { type: String, default: 'dark' },
  clusters: { type: Array, default: () => [] },
})

const canvasRef = useTemplateRef('canvasRef')
const stageRef = useTemplateRef('stageRef')

const tiltX = shallowRef(0)
const tiltY = shallowRef(0)
const isDragging = shallowRef(false)
const reducedMotion = shallowRef(false)

const clusterCount = computed(() => (clusters.length > 0 ? clusters.length : 3))

const stageStyle = computed(() => {
  if (reducedMotion.value) return {}
  return {
    transform: `perspective(1000px) rotateX(${tiltX.value}deg) rotateY(${tiltY.value}deg)`,
  }
})

let animationFrameId = null
let resizeObserver = null
let mediaQuery = null
let angleY = 0.55
let angleX = 0.28
let dragStartX = 0
let dragStartY = 0
let velocityY = 0.0032
let velocityX = 0
let points = []
let centroids = []

function seededRandom(seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return x - Math.floor(x)
}

function buildClusterCloud(count, compact) {
  const baseCentroids = [
    { x: -0.78, y: -0.45, z: 0.45 },
    { x: 0.82, y: 0.25, z: -0.35 },
    { x: -0.1, y: 0.72, z: -0.58 },
    { x: 0.25, y: -0.68, z: -0.42 },
    { x: -0.62, y: 0.48, z: 0.65 },
  ]

  const activeCount = Math.max(2, Math.min(count, 6))
  const nodesPerCluster = compact ? 14 : 24
  const nextPoints = []
  const nextCentroids = []

  for (let c = 0; c < activeCount; c++) {
    const template = baseCentroids[c % baseCentroids.length]
    const color = CLUSTER_COLORS[c % CLUSTER_COLORS.length]
    nextCentroids.push({ ...template, color, id: c })

    for (let i = 0; i < nodesPerCluster; i++) {
      const seed = c * 100 + i + 1
      const spread = 0.34
      const ox = (seededRandom(seed) - 0.5) * 2 * spread
      const oy = (seededRandom(seed + 17) - 0.5) * 2 * spread
      const oz = (seededRandom(seed + 31) - 0.5) * 2 * spread
      const radius = 2.2 + seededRandom(seed + 53) * 2.4
      nextPoints.push({
        x: template.x + ox,
        y: template.y + oy,
        z: template.z + oz,
        r: radius,
        color,
        clusterIndex: c,
      })
    }
  }

  points = nextPoints
  centroids = nextCentroids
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

  const cameraDist = 3.2
  const perspective = cameraDist / (cameraDist - z2)

  return {
    sx: cx + x1 * scale * perspective,
    sy: cy + y2 * scale * perspective,
    depth: z2,
    perspective,
  }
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

  const cx = width / 2
  const cy = height / 2
  const scale = Math.min(width, height) * 0.34
  const isLightMode = theme === 'light'

  // Draw subtle 3D spatial axes
  const axisColor = isLightMode ? 'rgba(71, 85, 105, 0.24)' : 'rgba(148, 163, 184, 0.2)'
  const axes = [
    [{ x: -1.15, y: 0, z: 0 }, { x: 1.15, y: 0, z: 0 }],
    [{ x: 0, y: -1.15, z: 0 }, { x: 0, y: 1.15, z: 0 }],
    [{ x: 0, y: 0, z: -1.15 }, { x: 0, y: 0, z: 1.15 }],
  ]

  ctx.strokeStyle = axisColor
  ctx.lineWidth = 1
  for (const [start, end] of axes) {
    const p1 = projectPoint(start, cx, cy, scale)
    const p2 = projectPoint(end, cx, cy, scale)
    ctx.beginPath()
    ctx.moveTo(p1.sx, p1.sy)
    ctx.lineTo(p2.sx, p2.sy)
    ctx.stroke()
  }

  // Project centroids and points, then depth-sort back-to-front
  const projectedCentroids = centroids.map((c) => ({
    ...c,
    ...projectPoint(c, cx, cy, scale),
  }))

  const projectedPoints = points
    .map((pt) => {
      const proj = projectPoint(pt, cx, cy, scale)
      return { ...pt, ...proj }
    })
    .sort((a, b) => a.depth - b.depth)

  // Subtle links from cluster points to their centroid
  ctx.lineWidth = 0.75
  for (const pt of projectedPoints) {
    const centroid = projectedCentroids[pt.clusterIndex]
    if (!centroid) continue
    ctx.strokeStyle = pt.color
    ctx.globalAlpha = isLightMode ? 0.14 : 0.12
    ctx.beginPath()
    ctx.moveTo(pt.sx, pt.sy)
    ctx.lineTo(centroid.sx, centroid.sy)
    ctx.stroke()
  }

  // Draw cluster points with depth-based size and opacity
  for (const pt of projectedPoints) {
    const alpha = Math.max(0.28, Math.min(0.95, 0.55 + pt.depth * 0.35))
    ctx.globalAlpha = alpha
    ctx.fillStyle = pt.color
    ctx.beginPath()
    ctx.arc(pt.sx, pt.sy, pt.r * pt.perspective, 0, Math.PI * 2)
    ctx.fill()
  }

  // Draw centroid halos
  for (const c of projectedCentroids) {
    ctx.globalAlpha = 0.9
    ctx.strokeStyle = c.color
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.arc(c.sx, c.sy, 7.5 * c.perspective, 0, Math.PI * 2)
    ctx.stroke()

    ctx.globalAlpha = 1
    ctx.fillStyle = isLightMode ? '#FFFFFF' : '#0B1120'
    ctx.beginPath()
    ctx.arc(c.sx, c.sy, 3.2 * c.perspective, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.globalAlpha = 1
}

function animate() {
  if (!isDragging.value) {
    angleY += velocityY
    angleX += velocityX
    velocityX *= 0.94
    velocityY += (0.0032 - velocityY) * 0.03
  }
  drawFrame()
  if (!reducedMotion.value) {
    animationFrameId = window.requestAnimationFrame(animate)
  }
}

function handleStageMouseMove(event) {
  if (reducedMotion.value || isDragging.value || !stageRef.value) return
  const rect = stageRef.value.getBoundingClientRect()
  const normX = (event.clientX - rect.left) / rect.width - 0.5
  const normY = (event.clientY - rect.top) / rect.height - 0.5
  tiltY.value = Number((normX * 7).toFixed(2))
  tiltX.value = Number((-normY * 7).toFixed(2))
}

function handleStageMouseLeave() {
  tiltX.value = 0
  tiltY.value = 0
}

function handlePointerDown(event) {
  isDragging.value = true
  dragStartX = event.clientX
  dragStartY = event.clientY
  event.currentTarget?.setPointerCapture?.(event.pointerId)
}

function handlePointerMove(event) {
  if (!isDragging.value) return
  const dx = event.clientX - dragStartX
  const dy = event.clientY - dragStartY
  dragStartX = event.clientX
  dragStartY = event.clientY

  angleY += dx * 0.008
  angleX = Math.max(-1.1, Math.min(1.1, angleX + dy * 0.008))
  velocityY = dx * 0.0025
  velocityX = dy * 0.0025

  if (reducedMotion.value) {
    drawFrame()
  }
}

function handlePointerUp() {
  isDragging.value = false
}

function updateReducedMotion() {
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
  () => [clusterCount.value, theme],
  () => {
    const compact = typeof window !== 'undefined' && window.innerWidth < 640
    buildClusterCloud(clusterCount.value, compact)
    drawFrame()
  }
)

onMounted(() => {
  mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotion.value = mediaQuery.matches
  mediaQuery.addEventListener('change', updateReducedMotion)

  const compact = window.innerWidth < 640
  buildClusterCloud(clusterCount.value, compact)

  if (canvasRef.value) {
    resizeObserver = new ResizeObserver(() => drawFrame())
    resizeObserver.observe(canvasRef.value)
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
  mediaQuery?.removeEventListener('change', updateReducedMotion)
})
</script>

<template>
  <div
    ref="stageRef"
    class="stage-card surface-card relative flex h-[280px] flex-col overflow-hidden p-4 transition-transform duration-200 ease-out sm:h-[310px]"
    :style="stageStyle"
    @mousemove="handleStageMouseMove"
    @mouseleave="handleStageMouseLeave"
  >
    <div class="stage-glow pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full opacity-20 blur-3xl" aria-hidden="true" />

    <div class="relative z-10 flex items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <Box class="h-4 w-4 text-[var(--accent-primary)]" />
        <span class="text-xs font-semibold text-[var(--text-primary)]">
          Ruang Cluster 3D Interaktif
        </span>
      </div>
      <span class="font-tabular rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-hover)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
        {{ clusterCount }} Cluster
      </span>
    </div>

    <div class="relative my-1 flex-1">
      <canvas
        ref="canvasRef"
        class="h-full w-full cursor-grab touch-none active:cursor-grabbing"
        aria-label="Visualisasi ruang 3D sebaran cluster konten"
        @pointerdown="handlePointerDown"
        @pointermove="handlePointerMove"
        @pointerup="handlePointerUp"
        @pointercancel="handlePointerUp"
      />
    </div>

    <div class="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-[11px] text-[var(--text-secondary)]">
      <span class="font-tabular">popularity / vote_average / vote_count</span>
      <span>Geser untuk memutar</span>
    </div>
  </div>
</template>

<style scoped>
.stage-card {
  transform-style: preserve-3d;
}

.stage-glow {
  background-color: var(--accent-primary);
}
</style>
