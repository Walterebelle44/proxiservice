import { useCallback, useEffect, useState } from 'react'
import i18n from '../i18n'

const BASE = '/api'
const STORAGE_KEY = 'proxiservice.tokens'

let tokens = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
let refreshing = null

export function setTokens(value) {
  tokens = value
  if (value) localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
  else localStorage.removeItem(STORAGE_KEY)
}

export const hasSession = () => Boolean(tokens?.refresh)

export class ApiError extends Error {
  constructor(status, data) {
    super(describe(data) || i18n.t('common.error'))
    this.status = status
    this.data = data
  }
}

function describe(data) {
  if (!data) return ''
  if (typeof data === 'string') return data
  if (Array.isArray(data)) return data.map(describe).filter(Boolean).join(' ')
  if (data.detail) return describe(data.detail)
  return Object.values(data).map(describe).filter(Boolean).join(' ')
}

export const errorMessage = (error) =>
  error instanceof ApiError ? error.message : i18n.t('errors.offline')

async function refreshAccess() {
  refreshing ??= fetch(`${BASE}/auth/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh: tokens.refresh }),
  })
    .then(async (res) => {
      if (!res.ok) throw new Error('refresh')
      setTokens({ ...tokens, ...(await res.json()) })
      return true
    })
    .catch(() => {
      setTokens(null)
      window.dispatchEvent(new Event('session-expired'))
      return false
    })
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

function send(path, method, body) {
  const headers = { 'Accept-Language': i18n.language?.startsWith('en') ? 'en' : 'fr' }
  if (tokens?.access) headers.Authorization = `Bearer ${tokens.access}`
  const isForm = body instanceof FormData
  if (body && !isForm) headers['Content-Type'] = 'application/json'
  return fetch(BASE + path, { method, headers, body: body && !isForm ? JSON.stringify(body) : body })
}

export async function api(path, { method = 'GET', body } = {}) {
  let res = await send(path, method, body)
  if (res.status === 401 && tokens?.refresh) {
    await refreshAccess()
    res = await send(path, method, body)
  }
  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, data)
  return data
}

export const post = (path, body) => api(path, { method: 'POST', body })
export const patch = (path, body) => api(path, { method: 'PATCH', body })
export const del = (path) => api(path, { method: 'DELETE' })

export async function download(path, filename) {
  let res = await send(path, 'GET')
  if (res.status === 401 && tokens?.refresh) {
    await refreshAccess()
    res = await send(path, 'GET')
  }
  if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => null))
  const url = URL.createObjectURL(await res.blob())
  const anchor = Object.assign(document.createElement('a'), { href: url, download: filename })
  anchor.click()
  URL.revokeObjectURL(url)
}

export function toFormData(values) {
  const form = new FormData()
  Object.entries(values).forEach(([key, value]) => {
    if (value === null || value === undefined || value === '') return
    if (Array.isArray(value)) value.forEach((item) => form.append(key, item))
    else form.append(key, value)
  })
  return form
}

export function useFetch(path) {
  const [state, setState] = useState({ data: null, loading: Boolean(path), error: null })
  const [prevPath, setPrevPath] = useState(path)
  if (prevPath !== path) {
    setPrevPath(path)
    setState({ data: null, loading: Boolean(path), error: null })
  }

  const load = useCallback(() => {
    if (!path) return undefined
    let active = true
    api(path)
      .then((data) => active && setState({ data, loading: false, error: null }))
      .catch((error) => active && setState({ data: null, loading: false, error: errorMessage(error) }))
    return () => {
      active = false
    }
  }, [path])

  useEffect(load, [load])

  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }))
    load()
  }, [load])

  const setData = useCallback((data) => setState((s) => ({ ...s, data: typeof data === 'function' ? data(s.data) : data })), [])
  return { ...state, reload, setData }
}
