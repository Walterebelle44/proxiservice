import { FileText, ImagePlus, LocateFixed, Plus, Search, Trash2 } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { Button, Card, ErrorBox, Field, Loadable, PageTitle, useToast } from '../components/ui'
import ZonePicker from '../components/ZonePicker'
import { del, errorMessage, patch, post, toFormData, useFetch } from '../lib/api'
import { useAuth } from '../lib/auth'
import { DOCUMENT_KINDS, compressImage, formatDate, formatPrice } from '../lib/constants'
import { usePageTitle } from '../lib/usePageTitle'

const MiniMap = lazy(() => import('../components/MiniMap'))

const VALIDATION = {
  PENDING: ['En attente de validation', 'bg-amber-100 text-amber-800'],
  VALIDATED: ['Profil validé et visible', 'bg-emerald-100 text-emerald-800'],
  REJECTED: ['Profil non validé', 'bg-rose-100 text-rose-800'],
}

function ProfileForm({ profile, onSaved }) {
  const categories = useFetch('/categories/')
  const [form, setForm] = useState(() => ({
    description: profile.description, specialties: profile.specialties, years_experience: profile.years_experience,
    address: profile.address, hours: profile.hours, categories: profile.categories.map((c) => c.id),
    latitude: profile.latitude ?? '', longitude: profile.longitude ?? '',
  }))
  const [zoneSel, setZoneSel] = useState(() => ({
    zone: profile.zone.id,
    zone_country: profile.zone.country, zone_city: profile.zone.city, zone_district: profile.zone.district,
  }))
  const [state, setState] = useState({ loading: false, error: '', saved: false })
  const toast = useToast()
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value })
  const toggle = (id) =>
    setForm({ ...form, categories: form.categories.includes(id) ? form.categories.filter((c) => c !== id) : [...form.categories, id] })

  const locate = () => {
    if (!navigator.geolocation) return setState((s) => ({ ...s, error: 'La géolocalisation n\'est pas supportée par ce navigateur.' }))
    navigator.geolocation.getCurrentPosition(
      (pos) => setForm((f) => ({ ...f, latitude: pos.coords.latitude.toFixed(6), longitude: pos.coords.longitude.toFixed(6) })),
      () => setState((s) => ({ ...s, error: 'Géolocalisation refusée — saisissez vos coordonnées ou utilisez la recherche d\'adresse.' })),
    )
  }

  const geocode = () => {
    const query = [form.address, zoneSel.zone_district, zoneSel.zone_city, zoneSel.zone_country].filter(Boolean).join(', ')
    if (!query.trim()) return
    setState((s) => ({ ...s, loading: true, error: '' }))
    fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`)
      .then((r) => r.json())
      .then(([hit]) => {
        setState((s) => ({ ...s, loading: false, error: hit ? '' : 'Adresse introuvable — précisez la rue ou saisissez les coordonnées.' }))
        if (hit) setForm((f) => ({ ...f, latitude: parseFloat(hit.lat).toFixed(6), longitude: parseFloat(hit.lon).toFixed(6) }))
      })
      .catch(() => setState((s) => ({ ...s, loading: false, error: 'Service de géocodage indisponible.' })))
  }

  const submit = (event) => {
    event.preventDefault()
    setState({ loading: true, error: '', saved: false })
    const latitude = form.latitude === '' ? null : Number(form.latitude)
    const longitude = form.longitude === '' ? null : Number(form.longitude)
    patch('/artisans/me/', { ...form, ...zoneSel, latitude, longitude })
      .then((updated) => {
        onSaved(updated)
        toast('Profil enregistré.')
        setState({ loading: false, error: '', saved: true })
      })
      .catch((error) => setState({ loading: false, error: errorMessage(error), saved: false }))
  }

  return (
    <Card>
      <h2 className="mb-4 text-lg font-bold text-slate-900">Ma vitrine</h2>
      <form onSubmit={submit} className="space-y-4">
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-slate-700">Métiers exercés</legend>
          <div className="flex flex-wrap gap-2">
            {categories.data?.map((category) => (
              <button
                key={category.id}
                type="button"
                aria-pressed={form.categories.includes(category.id)}
                onClick={() => toggle(category.id)}
                className={`rounded-full border px-4 py-2 text-sm font-semibold ${
                  form.categories.includes(category.id) ? 'border-emerald-700 bg-emerald-700 text-white' : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>
        </fieldset>
        <Field label="Spécialités" placeholder="Ex. : dépannage de fuites, installation sanitaire" value={form.specialties} onChange={set('specialties')} />
        <Field as="textarea" rows={4} label="Présentation" placeholder="Présentez votre parcours, votre façon de travailler, vos garanties." value={form.description} onChange={set('description')} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field type="number" min="0" max="70" label="Années d'expérience" value={form.years_experience} onChange={set('years_experience')} />
        </div>
        <ZonePicker initial={profile.zone} onChange={setZoneSel} />
        <Field label="Adresse de l'atelier" placeholder="Quartier, rue, repère" value={form.address} onChange={set('address')} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field type="number" step="any" label="Latitude" placeholder="Ex. : 4.0511" value={form.latitude} onChange={set('latitude')} />
          <Field type="number" step="any" label="Longitude" placeholder="Ex. : 9.7679" value={form.longitude} onChange={set('longitude')} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={locate}><LocateFixed className="size-4" /> Ma position actuelle</Button>
          <Button type="button" variant="secondary" onClick={geocode} disabled={state.loading}><Search className="size-4" /> Trouver depuis l'adresse</Button>
        </div>
        {form.latitude !== '' && form.longitude !== '' && !Number.isNaN(Number(form.latitude)) && !Number.isNaN(Number(form.longitude)) && (
          <Suspense fallback={<div className="h-48 rounded-xl bg-slate-100" />}>
            <MiniMap latitude={Number(form.latitude)} longitude={Number(form.longitude)} label="Votre atelier" />
          </Suspense>
        )}
        <Field label="Horaires" placeholder="Ex. : Lun - Sam, 8h - 18h" value={form.hours} onChange={set('hours')} />
        <ErrorBox>{state.error}</ErrorBox>
        {state.saved && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Profil enregistré.</p>}
        <Button type="submit" loading={state.loading}>Enregistrer</Button>
      </form>
    </Card>
  )
}

function Rates({ profile, reload }) {
  const [form, setForm] = useState({ label: '', price_min: '', price_max: '' })
  const [error, setError] = useState('')
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value })

  const add = (event) => {
    event.preventDefault()
    setError('')
    post('/artisans/me/rates/', { ...form, price_max: form.price_max || null })
      .then(() => {
        setForm({ label: '', price_min: '', price_max: '' })
        reload()
      })
      .catch((failure) => setError(errorMessage(failure)))
  }

  return (
    <Card>
      <h2 className="text-lg font-bold text-slate-900">Tarifs indicatifs</h2>
      <p className="mb-3 text-sm text-slate-500">Des prix affichés rassurent les clients.</p>
      <ul className="mb-4 divide-y divide-slate-100 text-sm">
        {profile.rates.map((rate) => (
          <li key={rate.id} className="flex items-center gap-3 py-2">
            <span className="flex-1 text-slate-700">{rate.label}</span>
            <span className="whitespace-nowrap font-semibold">{rate.price_max ? `${rate.price_min.toLocaleString('fr-FR')} - ${formatPrice(rate.price_max)}` : `dès ${formatPrice(rate.price_min)}`}</span>
            <button aria-label={`Supprimer ${rate.label}`} onClick={() => del(`/artisans/me/rates/${rate.id}/`).then(reload)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
              <Trash2 className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_7rem_7rem_auto] sm:items-end">
        <Field required label="Service" placeholder="Ex. : réparation de fuite" value={form.label} onChange={set('label')} />
        <Field required type="number" min="0" label="Prix min." value={form.price_min} onChange={set('price_min')} />
        <Field type="number" min="0" label="Prix max." value={form.price_max} onChange={set('price_max')} />
        <Button type="submit" variant="secondary"><Plus className="size-4" /> Ajouter</Button>
      </form>
      <ErrorBox className="mt-3">{error}</ErrorBox>
    </Card>
  )
}

function Portfolio({ profile, reload }) {
  const [state, setState] = useState({ loading: false, error: '' })

  const upload = async (event) => {
    const files = [...event.target.files]
    event.target.value = ''
    if (!files.length) return
    setState({ loading: true, error: '' })
    try {
      for (const file of files) {
        await post('/artisans/me/portfolio/', toFormData({ image: await compressImage(file) }))
      }
      setState({ loading: false, error: '' })
    } catch (failure) {
      setState({ loading: false, error: errorMessage(failure) })
    }
    reload()
  }

  return (
    <Card>
      <h2 className="text-lg font-bold text-slate-900">Mes réalisations</h2>
      <p className="mb-3 text-sm text-slate-500">Montrez votre travail : les profils avec photos inspirent davantage confiance. 20 photos maximum.</p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {profile.portfolio.map((item) => (
          <div key={item.id} className="group relative overflow-hidden rounded-xl bg-slate-100">
            <img src={item.image} alt={item.caption} loading="lazy" className="aspect-square w-full object-cover" />
            <button aria-label="Supprimer la photo" onClick={() => del(`/artisans/me/portfolio/${item.id}/`).then(reload)} className="absolute right-1 top-1 rounded-full bg-white/90 p-1.5 text-rose-600 shadow">
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
        <label className="relative flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-slate-300 text-xs font-semibold text-slate-500 hover:border-emerald-600 hover:text-emerald-700">
          <ImagePlus className="size-6" />
          {state.loading ? 'Envoi...' : 'Ajouter'}
          <input type="file" accept="image/*" multiple className="sr-only" disabled={state.loading} onChange={upload} />
        </label>
      </div>
      <ErrorBox className="mt-3">{state.error}</ErrorBox>
    </Card>
  )
}

function Documents({ profile, reload }) {
  const [kind, setKind] = useState('ID')
  const [state, setState] = useState({ loading: false, error: '' })

  const upload = (event) => {
    const [file] = event.target.files
    event.target.value = ''
    if (!file) return
    setState({ loading: true, error: '' })
    post('/artisans/me/documents/', toFormData({ kind, file }))
      .then(() => {
        setState({ loading: false, error: '' })
        reload()
      })
      .catch((failure) => setState({ loading: false, error: errorMessage(failure) }))
  }

  return (
    <Card>
      <h2 className="text-lg font-bold text-slate-900">Justificatifs</h2>
      <p className="mb-3 text-sm text-slate-500">Visibles uniquement par l'administrateur, pour vérifier votre identité et vos qualifications.</p>
      <ul className="mb-4 space-y-2 text-sm">
        {profile.documents.map((document) => (
          <li key={document.id} className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2">
            <FileText className="size-4 text-slate-400" />
            <a href={document.file} target="_blank" rel="noreferrer" className="flex-1 font-medium text-emerald-700 hover:underline">{DOCUMENT_KINDS[document.kind]}</a>
            <span className="text-xs text-slate-500">{formatDate(document.created_at)}</span>
          </li>
        ))}
        {!profile.documents.length && <li className="text-slate-500">Aucun justificatif envoyé.</li>}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Type de justificatif" value={kind} onChange={(e) => setKind(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm">
          {Object.entries(DOCUMENT_KINDS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <label className="relative inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          <Plus className="size-4" /> {state.loading ? 'Envoi...' : 'Ajouter un fichier'}
          <input type="file" accept="image/*,.pdf" className="sr-only" disabled={state.loading} onChange={upload} />
        </label>
      </div>
      <p className="mt-2 text-xs text-slate-500">PDF ou image, 5 Mo maximum.</p>
      <ErrorBox className="mt-3">{state.error}</ErrorBox>
    </Card>
  )
}

export default function ArtisanProfileEdit() {
  usePageTitle('Mon profil')
  const { refreshUser } = useAuth()
  const profile = useFetch('/artisans/me/')
  const [label, classes] = VALIDATION[profile.data?.validation_status] || VALIDATION.PENDING
  const reload = () => {
    profile.reload()
    refreshUser()
  }

  if (!profile.data) return <Loadable loading={profile.loading} error={profile.error} />
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageTitle title="Mon profil d'artisan" action={<span className={`rounded-full px-3 py-1 text-xs font-semibold ${classes}`}>{label}</span>} />
      {profile.data.validation_status === 'REJECTED' && (
        <ErrorBox>Motif du refus : {profile.data.rejection_reason || 'non précisé'}. Ajoutez un nouveau justificatif pour soumettre à nouveau votre profil.</ErrorBox>
      )}
      <ProfileForm profile={profile.data} onSaved={profile.setData} />
      <Documents profile={profile.data} reload={reload} />
      <Portfolio profile={profile.data} reload={reload} />
      <Rates profile={profile.data} reload={reload} />
    </div>
  )
}
