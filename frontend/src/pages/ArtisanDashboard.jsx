import { AlertTriangle, CheckCircle2, ClipboardList, Clock, ExternalLink, Inbox, Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Badges, Button, Card, Empty, Loadable, PageTitle } from '../components/ui'
import { patch, useFetch } from '../lib/api'
import { useAuth } from '../lib/auth'
import { badges, formatRating } from '../lib/constants'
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
  const { t } = useTranslation()
  const steps = [
    [t('dashboard.step_photo'), Boolean(profile.photo)],
    [t('dashboard.step_desc'), Boolean(profile.description)],
    [t('dashboard.step_specs'), Boolean(profile.specialties)],
    [t('dashboard.step_address'), Boolean(profile.address)],
    [t('dashboard.step_map'), profile.latitude != null],
    [t('dashboard.step_rates'), profile.rates.length > 0],
    [t('dashboard.step_portfolio'), profile.portfolio.length > 0],
    [t('dashboard.step_doc'), profile.documents.length > 0],
  ]
  const missing = steps.filter(([, done]) => !done)
  const percent = Math.round(((steps.length - missing.length) / steps.length) * 100)
  if (!missing.length) return null
  return (
    <Card>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-bold text-slate-900">{t('dashboard.complete')}</h2>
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
      <Button as={Link} to="/artisan/profil" variant="secondary" size="sm" className="mt-4">{t('dashboard.complete_cta')}</Button>
    </Card>
  )
}

function ValidationBanner({ profile }) {
  const { t } = useTranslation()
  if (profile.validation_status === 'VALIDATED') return null
  const rejected = profile.validation_status === 'REJECTED'
  return (
    <div className={`mb-5 flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center ${rejected ? 'border-rose-200 bg-rose-50' : 'border-amber-200 bg-amber-50'}`}>
      {rejected ? <AlertTriangle className="size-6 shrink-0 text-rose-600" /> : <Clock className="size-6 shrink-0 text-amber-600" />}
      <div className="flex-1 text-sm">
        <p className="font-bold text-slate-900">{rejected ? t('dashboard.rejected_title') : t('dashboard.pending_title')}</p>
        <p className="text-slate-700">
          {rejected
            ? t('dashboard.rejected_body', { reason: profile.rejection_reason || t('dashboard.rejected_na') })
            : profile.documents.length
              ? t('dashboard.pending_docs')
              : t('dashboard.pending_nodocs')}
        </p>
      </div>
      <Button as={Link} to="/artisan/profil" variant="secondary" size="sm">{t('dashboard.complete_profile')}</Button>
    </div>
  )
}

export default function ArtisanDashboard() {
  const { t } = useTranslation()
  usePageTitle(t('dashboard.title'))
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
            title={t('dashboard.hello', { name: user.first_name })}
            subtitle={t('dashboard.subtitle')}
            action={profile.data.validation_status === 'VALIDATED' && (
              <Button as={Link} to={`/artisans/${profile.data.id}`} variant="secondary" size="sm"><ExternalLink className="size-4" /> {t('dashboard.public_profile')}</Button>
            )}
          />
          <ValidationBanner profile={profile.data} />

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat icon={Star} label={t('dashboard.stat_rating', { count: profile.data.review_count })} value={profile.data.review_count ? formatRating(profile.data.rating_avg) : '-'} tone="bg-amber-100 text-amber-700" />
            <Stat icon={CheckCircle2} label={t('dashboard.stat_done')} value={profile.data.completed_count} tone="bg-emerald-100 text-emerald-700" />
            <Stat icon={Inbox} label={t('dashboard.stat_pending')} value={pending.length} tone="bg-rose-100 text-rose-700" />
            <Stat icon={ClipboardList} label={t('dashboard.stat_active')} value={active.length} tone="bg-sky-100 text-sky-700" />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[1fr_20rem] lg:items-start">
            <div className="space-y-5">
              <section>
                <h2 className="mb-3 text-lg font-bold text-slate-900">{t('dashboard.stat_pending')}</h2>
                <Loadable loading={requests.loading} error={requests.error}>
                  {pending.length ? (
                    <div className="space-y-3">{pending.map((request) => <RequestCard key={request.id} request={request} asArtisan />)}</div>
                  ) : (
                    <Empty icon={Inbox} title={t('dashboard.no_requests')}>{t('dashboard.no_requests_sub')}</Empty>
                  )}
                </Loadable>
              </section>
              {active.length > 0 && (
                <section>
                  <h2 className="mb-3 text-lg font-bold text-slate-900">{t('dashboard.stat_active')}</h2>
                  <div className="space-y-3">{active.map((request) => <RequestCard key={request.id} request={request} asArtisan />)}</div>
                </section>
              )}
            </div>

            <aside className="space-y-5">
              <CompletionCard profile={profile.data} />
              <Card>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-slate-900">{profile.data.available ? t('dashboard.available') : t('dashboard.unavailable')}</p>
                    <p className="text-sm text-slate-500">{t('dashboard.available_hint')}</p>
                  </div>
                  <button
                    role="switch"
                    aria-checked={profile.data.available}
                    aria-label={t('dashboard.availability')}
                    onClick={toggleAvailable}
                    className={`relative h-7 w-12 rounded-full transition ${profile.data.available ? 'bg-emerald-600' : 'bg-slate-300'}`}
                  >
                    <span className={`absolute top-0.5 size-6 rounded-full bg-white shadow transition-all ${profile.data.available ? 'left-[1.375rem]' : 'left-0.5'}`} />
                  </button>
                </div>
              </Card>
              <Card>
                <h2 className="mb-3 font-bold text-slate-900">{t('dashboard.my_badges')}</h2>
                {profile.data.badges.length ? <Badges codes={profile.data.badges} /> : <p className="text-sm text-slate-500">{t('dashboard.no_badges')}</p>}
                <ul className="mt-4 space-y-2 text-sm">
                  {Object.entries(badges()).filter(([code]) => !profile.data.badges.includes(code)).map(([code, badge]) => (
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
