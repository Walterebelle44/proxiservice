import {
  Award, BadgeCheck, Clock, Droplets, Hammer, Paintbrush, Scissors, Sparkles, Star, Wrench, Zap,
} from 'lucide-react'
import i18n from '../i18n'

export const APP_NAME = 'ProxiService'

export const CATEGORY_STYLES = {
  droplets: { icon: Droplets, classes: 'bg-sky-100 text-sky-700' },
  zap: { icon: Zap, classes: 'bg-amber-100 text-amber-700' },
  scissors: { icon: Scissors, classes: 'bg-rose-100 text-rose-700' },
  hammer: { icon: Hammer, classes: 'bg-orange-100 text-orange-700' },
  paintbrush: { icon: Paintbrush, classes: 'bg-violet-100 text-violet-700' },
  wrench: { icon: Wrench, classes: 'bg-slate-200 text-slate-700' },
}
export const categoryStyle = (icon) => CATEGORY_STYLES[icon] || CATEGORY_STYLES.wrench

export const badges = () => ({
  verified: { label: i18n.t('badge.verified'), icon: BadgeCheck, classes: 'bg-emerald-100 text-emerald-800', hint: i18n.t('badge.verified_hint') },
  new: { label: i18n.t('badge.new'), icon: Sparkles, classes: 'bg-sky-100 text-sky-800', hint: i18n.t('badge.new_hint') },
  top_rated: { label: i18n.t('badge.top_rated'), icon: Star, classes: 'bg-amber-100 text-amber-800', hint: i18n.t('badge.top_rated_hint') },
  expert: { label: i18n.t('badge.expert'), icon: Award, classes: 'bg-violet-100 text-violet-800', hint: i18n.t('badge.expert_hint') },
  punctual: { label: i18n.t('badge.punctual'), icon: Clock, classes: 'bg-teal-100 text-teal-800', hint: i18n.t('badge.punctual_hint') },
  reactive: { label: i18n.t('badge.reactive'), icon: Zap, classes: 'bg-orange-100 text-orange-800', hint: i18n.t('badge.reactive_hint') },
})

export const status = () => ({
  PENDING: { label: i18n.t('status.PENDING'), classes: 'bg-amber-100 text-amber-800' },
  ACCEPTED: { label: i18n.t('status.ACCEPTED'), classes: 'bg-sky-100 text-sky-800' },
  IN_PROGRESS: { label: i18n.t('status.IN_PROGRESS'), classes: 'bg-indigo-100 text-indigo-800' },
  FINISHED: { label: i18n.t('status.FINISHED'), classes: 'bg-violet-100 text-violet-800' },
  DONE: { label: i18n.t('status.DONE'), classes: 'bg-emerald-100 text-emerald-800' },
  REVIEWED: { label: i18n.t('status.REVIEWED'), classes: 'bg-emerald-100 text-emerald-800' },
  REFUSED: { label: i18n.t('status.REFUSED'), classes: 'bg-rose-100 text-rose-800' },
  EXPIRED: { label: i18n.t('status.EXPIRED'), classes: 'bg-slate-200 text-slate-700' },
  CANCELLED: { label: i18n.t('status.CANCELLED'), classes: 'bg-slate-200 text-slate-700' },
})
export const STEPS = ['PENDING', 'ACCEPTED', 'IN_PROGRESS', 'FINISHED', 'DONE']
export const stepLabels = () => STEPS.map((s) => i18n.t(`step.${s}`))

export const criteria = () => [
  { key: 'quality', label: i18n.t('criteria.quality'), question: i18n.t('criteria.quality_q') },
  { key: 'punctuality', label: i18n.t('criteria.punctuality'), question: i18n.t('criteria.punctuality_q') },
  { key: 'price', label: i18n.t('criteria.price'), question: i18n.t('criteria.price_q') },
  { key: 'behavior', label: i18n.t('criteria.behavior'), question: i18n.t('criteria.behavior_q') },
]

export const documentKinds = () => ({ ID: i18n.t('doc.ID'), DIPLOMA: i18n.t('doc.DIPLOMA'), CERTIFICATE: i18n.t('doc.CERTIFICATE') })

const dateLocale = () => (i18n.language?.startsWith('en') ? 'en-GB' : 'fr-FR')

export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' }) : ''

export const formatDateTime = (value) =>
  value ? new Date(value).toLocaleString(dateLocale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''

export const formatPrice = (value) => `${Number(value).toLocaleString(dateLocale())} FCFA`

export const formatRating = (value) => Number(value || 0).toFixed(1).replace('.', i18n.language?.startsWith('en') ? '.' : ',')

export function timeAgo(value) {
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000)
  if (minutes < 1) return i18n.t('time.now')
  if (minutes < 60) return i18n.t('time.min', { count: minutes })
  if (minutes < 60 * 24) return i18n.t('time.hour', { count: Math.round(minutes / 60) })
  if (minutes < 60 * 24 * 30) return i18n.t('time.day', { count: Math.round(minutes / 1440) })
  return formatDate(value)
}

// Réduit le poids des photos avant envoi (connexions lentes et coûteuses).
export async function compressImage(file, maxSize = 1280, quality = 0.8) {
  if (!file.type.startsWith('image/')) return file
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (!blob || blob.size >= file.size) return file
    return new File([blob], file.name.replace(/\.\w+$/, '.jpg'), { type: 'image/jpeg' })
  } catch {
    return file
  }
}
