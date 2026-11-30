import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api',
  timeout: 15000,
})

export function getDashboardSummary() {
  return api.get('/dashboard/summary')
}

export function getDataset(params) {
  return api.get('/dataset', { params })
}

export function getDatasetById(id) {
  return api.get(`/dataset/${id}`)
}

export function getClusteringResults(params) {
  return api.get('/clustering/results', { params })
}

export function getClusteringSummary() {
  return api.get('/clustering/summary')
}

export function runClustering(payload) {
  return api.post('/clustering/run', payload)
}

export default api
