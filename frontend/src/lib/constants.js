import {
  Award, BadgeCheck, Clock, Droplets, Hammer, Paintbrush, Scissors, Sparkles, Star, Wrench, Zap,
} from 'lucide-react'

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

export const BADGES = {
  verified: { label: 'Vérifié', icon: BadgeCheck, classes: 'bg-emerald-100 text-emerald-800', hint: 'Identité et justificatifs contrôlés' },
  new: { label: 'Nouveau', icon: Sparkles, classes: 'bg-sky-100 text-sky-800', hint: 'Inscrit depuis moins de 30 jours' },
  top_rated: { label: 'Bien noté', icon: Star, classes: 'bg-amber-100 text-amber-800', hint: 'Note de 4,5 ou plus sur au moins 10 avis' },
  expert: { label: 'Expert', icon: Award, classes: 'bg-violet-100 text-violet-800', hint: 'Plus de 50 prestations terminées' },
  punctual: { label: 'Ponctuel', icon: Clock, classes: 'bg-teal-100 text-teal-800', hint: 'Respecte les rendez-vous et les délais' },
  reactive: { label: 'Réactif', icon: Zap, classes: 'bg-orange-100 text-orange-800', hint: 'Répond aux demandes en moins de 2 heures' },
}

export const STATUS = {
  PENDING: { label: 'En attente', classes: 'bg-amber-100 text-amber-800' },
  ACCEPTED: { label: 'Acceptée', classes: 'bg-sky-100 text-sky-800' },
  IN_PROGRESS: { label: 'En cours', classes: 'bg-indigo-100 text-indigo-800' },
  FINISHED: { label: 'À confirmer', classes: 'bg-violet-100 text-violet-800' },
  DONE: { label: 'Terminée', classes: 'bg-emerald-100 text-emerald-800' },
  REVIEWED: { label: 'Notée', classes: 'bg-emerald-100 text-emerald-800' },
  REFUSED: { label: 'Refusée', classes: 'bg-rose-100 text-rose-800' },
  EXPIRED: { label: 'Expirée', classes: 'bg-slate-200 text-slate-700' },
  CANCELLED: { label: 'Annulée', classes: 'bg-slate-200 text-slate-700' },
}
export const STEPS = ['PENDING', 'ACCEPTED', 'IN_PROGRESS', 'FINISHED', 'DONE']
export const STEP_LABELS = ['Envoyée', 'Acceptée', 'En cours', 'Terminée', 'Confirmée']

export const CRITERIA = [
  { key: 'quality', label: 'Qualité du travail', question: 'Le résultat est-il conforme à vos attentes ?' },
  { key: 'punctuality', label: 'Ponctualité', question: 'Le rendez-vous et le délai ont-ils été respectés ?' },
  { key: 'price', label: 'Rapport qualité-prix', question: 'Le prix était-il juste et conforme au devis ?' },
  { key: 'behavior', label: 'Professionnalisme', question: "L'artisan a-t-il été courtois et sérieux ?" },
]

export const DOCUMENT_KINDS = { ID: "Pièce d'identité", DIPLOMA: 'Diplôme', CERTIFICATE: 'Attestation' }

export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : ''

export const formatDateTime = (value) =>
  value ? new Date(value).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''

export const formatPrice = (value) => `${Number(value).toLocaleString('fr-FR')} FCFA`

export const formatRating = (value) => Number(value || 0).toFixed(1).replace('.', ',')

export function timeAgo(value) {
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000)
  if (minutes < 1) return "à l'instant"
  if (minutes < 60) return `il y a ${minutes} min`
  if (minutes < 60 * 24) return `il y a ${Math.round(minutes / 60)} h`
  if (minutes < 60 * 24 * 30) return `il y a ${Math.round(minutes / 1440)} j`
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
