import { AlertTriangle, CheckCircle2, ClipboardList, Clock, ExternalLink, Inbox, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badges, Button, Card, Empty, Loadable, PageTitle } from '../components/ui'
import { patch, useFetch } from '../lib/api'
import { useAuth } from '../lib/auth'
import { BADGES, formatRating } from '../lib/constants'
import { RequestCard } from './Requests'
import { usePageTitle } from '../lib/usePageTitle'

function Stat({ icon: Icon, label, value, tone }) {
  return (
    <Card className="p-4">
      <span className={`mb-2 inline-flex size-9 items-center justify-center rounded-xl ${tone}`}><Icon className="size-5" /></span>
      <p className="text-2xl font-extrabold text-slate-900">{value}</p>
      <p className="text-sm text-slate-500">{label}</p>
    </Card>
  )
}

function CompletionCard({ profile }) {
  const steps = [
    ['Photo de profil', Boolean(profile.photo)],
    ['Présentation', Boolean(profile.description)],
    ['Spécialités', Boolean(profile.specialties)],
    ['Adresse de l\'atelier', Boolean(profile.address)],
    ['Position sur la carte', profile.latitude != null],
    ['Au moins un tarif indicatif', profile.rates.length > 0],
    ['Une réalisation en photo', profile.portfolio.length > 0],
    ['Justificatif d\'identité', profile.documents.length > 0],
  ]
  const missing = steps.filter(([, done]) => !done)
  const percent = Math.round(((steps.length - missing.length) / steps.length) * 100)
  if (!missing.length) return null
  return (
    <Card>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-bold text-slate-900">Complétez votre vitrine</h2>
        <span className="text-sm font-bold text-emerald-700">{percent} %</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={percent} aria-valuemin="0" aria-valuemax="100">
        <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${percent}%` }} />
      </div>
      <ul className="mt-3 space-y-1.5 text-sm">
        {missing.map(([label]) => (
          <li key={label} className="flex items-center gap-2 text-slate-600"><span className="size-1.5 rounded-full bg-amber-400" />{label}</li>
        ))}
      </ul>
      <Button as={Link} to="/artisan/profil" variant="secondary" size="sm" className="mt-4">Compléter</Button>
    </Card>
  )
}

function ValidationBanner({ profile }) {
  if (profile.validation_status === 'VALIDATED') return null
  const rejected = profile.validation_status === 'REJECTED'
  return (
    <div className={`mb-5 flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center ${rejected ? 'border-rose-200 bg-rose-50' : 'border-amber-200 bg-amber-50'}`}>
      {rejected ? <AlertTriangle className="size-6 shrink-0 text-rose-600" /> : <Clock className="size-6 shrink-0 text-amber-600" />}
      <div className="flex-1 text-sm">
        <p className="font-bold text-slate-900">{rejected ? "Votre profil n'a pas été validé" : 'Profil en attente de validation'}</p>
        <p className="text-slate-700">
          {rejected
            ? `Motif : ${profile.rejection_reason || 'non précisé'}. Corrigez votre profil et ajoutez un nouveau justificatif pour le soumettre à nouveau.`
            : profile.documents.length
              ? "L'administrateur examine vos justificatifs. Vous serez visible des clients dès la validation."
              : "Ajoutez une pièce d'identité à votre profil pour que l'administrateur puisse le valider."}
        </p>
      </div>
      <Button as={Link} to="/artisan/profil" variant="secondary" size="sm">Compléter mon profil</Button>
    </div>
  )
}

export default function ArtisanDashboard() {
  usePageTitle('Tableau de bord')
  const { user } = useAuth()
  const profile = useFetch('/artisans/me/')
  const requests = useFetch('/requests/?group=open')
  const pending = (requests.data || []).filter((request) => request.status === 'PENDING')
  const active = (requests.data || []).filter((request) => request.status !== 'PENDING')

  const toggleAvailable = () => patch('/artisans/me/', { available: !profile.data.available }).then(profile.setData)

  return (
    <Loadable loading={profile.loading} error={profile.error}>
      {profile.data && (
        <div>
          <PageTitle
            title={`Bonjour ${user.first_name}`}
            subtitle="Voici l'activité de votre vitrine."
            action={profile.data.validation_status === 'VALIDATED' && (
              <Button as={Link} to={`/artisans/${profile.data.id}`} variant="secondary" size="sm"><ExternalLink className="size-4" /> Voir mon profil public</Button>
            )}
          />
          <ValidationBanner profile={profile.data} />

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat icon={Star} label={`Note sur ${profile.data.review_count} avis`} value={profile.data.review_count ? formatRating(profile.data.rating_avg) : '-'} tone="bg-amber-100 text-amber-700" />
            <Stat icon={CheckCircle2} label="Prestations terminées" value={profile.data.completed_count} tone="bg-emerald-100 text-emerald-700" />
            <Stat icon={Inbox} label="Demandes à traiter" value={pending.length} tone="bg-rose-100 text-rose-700" />
            <Stat icon={ClipboardList} label="Prestations en cours" value={active.length} tone="bg-sky-100 text-sky-700" />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[1fr_20rem] lg:items-start">
            <div className="space-y-5">
              <section>
                <h2 className="mb-3 text-lg font-bold text-slate-900">Demandes à traiter</h2>
                <Loadable loading={requests.loading} error={requests.error}>
                  {pending.length ? (
                    <div className="space-y-3">{pending.map((request) => <RequestCard key={request.id} request={request} asArtisan />)}</div>
                  ) : (
                    <Empty icon={Inbox} title="Aucune nouvelle demande">Les demandes des clients apparaîtront ici. Répondez vite pour obtenir le badge « Réactif ».</Empty>
                  )}
                </Loadable>
              </section>
              {active.length > 0 && (
                <section>
                  <h2 className="mb-3 text-lg font-bold text-slate-900">Prestations en cours</h2>
                  <div className="space-y-3">{active.map((request) => <RequestCard key={request.id} request={request} asArtisan />)}</div>
                </section>
              )}
            </div>

            <aside className="space-y-5">
              <CompletionCard profile={profile.data} />
              <Card>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-slate-900">{profile.data.available ? 'Disponible' : 'Indisponible'}</p>
                    <p className="text-sm text-slate-500">Affiché sur votre profil</p>
                  </div>
                  <button
                    role="switch"
                    aria-checked={profile.data.available}
                    aria-label="Disponibilité"
                    onClick={toggleAvailable}
                    className={`relative h-7 w-12 rounded-full transition ${profile.data.available ? 'bg-emerald-600' : 'bg-slate-300'}`}
                  >
                    <span className={`absolute top-0.5 size-6 rounded-full bg-white shadow transition-all ${profile.data.available ? 'left-[1.375rem]' : 'left-0.5'}`} />
                  </button>
                </div>
              </Card>
              <Card>
                <h2 className="mb-3 font-bold text-slate-900">Mes badges</h2>
                {profile.data.badges.length ? <Badges codes={profile.data.badges} /> : <p className="text-sm text-slate-500">Aucun badge pour le moment.</p>}
                <ul className="mt-4 space-y-2 text-sm">
                  {Object.entries(BADGES).filter(([code]) => !profile.data.badges.includes(code)).map(([code, badge]) => (
                    <li key={code} className="text-slate-500"><span className="font-semibold text-slate-700">{badge.label}</span> : {badge.hint.toLowerCase()}</li>
                  ))}
                </ul>
              </Card>
            </aside>
          </div>
        </div>
      )}
    </Loadable>
  )
}
