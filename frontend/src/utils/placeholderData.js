export const CLUSTER_COLORS = [
  '#F43F5E',
  '#06B6D4',
  '#F59E0B',
  '#10B981',
  '#8B5CF6',
  '#3B82F6',
  '#F97316',
]

export function getClusterColor(clusterId, fallbackIndex = 0) {
  const num = Number(clusterId)
  const idx = Number.isFinite(num) ? Math.abs(num) : fallbackIndex
  return CLUSTER_COLORS[idx % CLUSTER_COLORS.length]
}

// Placeholder sementara saat backend Express/FastAPI belum dijalankan.
// Struktur field disamakan 100% dengan response controller backend Irsyad.
export const PLACEHOLDER_DASHBOARD = {
  total_content: 988,
  total_movies: 682,
  total_tv: 306,
  avg_popularity: 42.6,
  avg_vote_average: 7.38,
  avg_vote_count: 1420,
  min_release_year: 1998,
  max_release_year: 2025,
  n_clusters: 3,
}

export const PLACEHOLDER_CLUSTERING = {
  total_data: 988,
  n_clusters: 3,
  clusters: [
    {
      cluster_id: 0,
      label: 'Placeholder Populer Tinggi',
      total_members: 210,
      avg_popularity: 92.4,
      avg_vote_average: 7.9,
      avg_vote_count: 3850,
      avg_release_year: 2023.4,
      description:
        'Data placeholder sementara: kelompok konten dengan popularitas dan jumlah vote tinggi.',
    },
    {
      cluster_id: 1,
      label: 'Placeholder Rating Stabil',
      total_members: 468,
      avg_popularity: 36.2,
      avg_vote_average: 7.5,
      avg_vote_count: 980,
      avg_release_year: 2019.8,
      description:
        'Data placeholder sementara: kelompok konten berating stabil dengan jumlah vote menengah.',
    },
    {
      cluster_id: 2,
      label: 'Placeholder Niche & Klasik',
      total_members: 310,
      avg_popularity: 18.5,
      avg_vote_average: 6.7,
      avg_vote_count: 340,
      avg_release_year: 2012.6,
      description:
        'Data placeholder sementara: kelompok konten rilis lebih lama atau segmentasi khusus.',
    },
  ],
}

function generatePlaceholderItems() {
  const specs = [
    {
      cid: 0,
      basePop: 90,
      baseVote: 8.0,
      baseCount: 3800,
      year: 2023,
      prefix: 'Sampel Blockbuster',
      genres: 'Action, Sci-Fi',
    },
    {
      cid: 1,
      basePop: 36,
      baseVote: 7.4,
      baseCount: 950,
      year: 2020,
      prefix: 'Sampel Serial/Film',
      genres: 'Drama, Thriller',
    },
    {
      cid: 2,
      basePop: 18,
      baseVote: 6.6,
      baseCount: 310,
      year: 2013,
      prefix: 'Sampel Katalog',
      genres: 'Documentary, Mystery',
    },
  ]

  const items = []
  let idCounter = 1

  for (const spec of specs) {
    for (let i = 0; i < 15; i++) {
      const waveA = Math.sin(idCounter * 1.7)
      const waveB = Math.cos(idCounter * 2.3)
      const mediaType = i % 3 === 0 ? 'tv' : 'movie'
      const releaseYear = spec.year + ((i % 5) - 2)
      items.push({
        id: idCounter,
        title: `${spec.prefix} #${i + 1} (Placeholder)`,
        media_type: mediaType,
        popularity: Math.max(4, Number((spec.basePop + waveA * 18).toFixed(1))),
        vote_average: Math.min(9.5, Math.max(4.5, Number((spec.baseVote + waveB * 0.7).toFixed(1)))),
        vote_count: Math.max(45, Math.round(spec.baseCount + waveA * spec.baseCount * 0.42)),
        release_year: releaseYear,
        genres: spec.genres,
        overview:
          'Ringkasan placeholder sementara untuk pratinjau antarmuka sebelum terhubung ke database MySQL dan layanan FastAPI backend.',
        cluster_id: spec.cid,
      })
      idCounter++
    }
  }

  return items
}

export const PLACEHOLDER_ITEMS = generatePlaceholderItems()

export function filterPlaceholderDataset({
  page = 1,
  limit = 15,
  media_type = '',
  search = '',
} = {}) {
  const normalizedSearch = String(search || '').trim().toLowerCase()
  const filtered = PLACEHOLDER_ITEMS.filter((item) => {
    if (media_type && item.media_type !== media_type) return false
    if (normalizedSearch && !item.title.toLowerCase().includes(normalizedSearch)) return false
    return true
  }).sort((a, b) => b.popularity - a.popularity)

  const safeLimit = Math.max(1, Number(limit) || 15)
  const total = filtered.length
  const totalPages = Math.max(1, Math.ceil(total / safeLimit))
  const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages)
  const offset = (safePage - 1) * safeLimit

  return {
    data: filtered.slice(offset, offset + safeLimit),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      total_pages: total === 0 ? 0 : totalPages,
    },
  }
}

export function getPlaceholderItemById(id) {
  return PLACEHOLDER_ITEMS.find((item) => Number(item.id) === Number(id)) || null
}

export function filterPlaceholderClustering({
  page = 1,
  limit = 15,
  cluster_id = undefined,
} = {}) {
  const hasClusterFilter = cluster_id !== undefined && cluster_id !== null && cluster_id !== ''
  const filtered = PLACEHOLDER_ITEMS.filter((item) => {
    if (hasClusterFilter && Number(item.cluster_id) !== Number(cluster_id)) return false
    return true
  }).sort((a, b) => a.cluster_id - b.cluster_id || b.popularity - a.popularity)

  const safeLimit = Math.max(1, Number(limit) || 15)
  const total = filtered.length
  const totalPages = Math.max(1, Math.ceil(total / safeLimit))
  const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages)
  const offset = (safePage - 1) * safeLimit

  return {
    data: filtered.slice(offset, offset + safeLimit),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      total_pages: total === 0 ? 0 : totalPages,
    },
  }
}
