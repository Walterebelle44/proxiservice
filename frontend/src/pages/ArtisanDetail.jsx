import { Briefcase, Clock, Heart, MapPin, Share2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import ReviewItem from '../components/ReviewItem'
import { Avatar, Badges, Button, Card, Loadable, PhotoGrid, Stars } from '../components/ui'
import { api, post, useFetch } from '../lib/api'
import { useAuth } from '../lib/auth'
import { criteria, formatPrice, formatRating } from '../lib/constants'
import { countryName } from '../lib/countries'
import { usePageTitle } from '../lib/usePageTitle'
import { usePageMeta } from '../lib/usePageMeta'

const MiniMap = lazy(() => import('../components/MiniMap'))

function RatingSummary({ artisan }) {
  const { t } = useTranslation()
  const total = artisan.review_count || 1
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-[auto_1fr_1fr] sm:items-center">
      <div className="text-center">
        <p className="text-5xl font-extrabold text-slate-900">{formatRating(artisan.rating_avg)}</p>
        <Stars value={artisan.rating_avg} size="size-5" />
        <p className="mt-1 text-sm text-slate-500">{t('detail.reviews_verified', { count: artisan.review_count })}</p>
      </div>
      <div className="space-y-1.5">
        {[5, 4, 3, 2, 1].map((stars) => (
          <div key={stars} className="flex items-center gap-2 text-sm">
            <span className="w-3 text-slate-600">{stars}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-amber-400" style={{ width: `${(artisan.distribution[stars] / total) * 100}%` }} />
            </div>
            <span className="w-6 text-right text-slate-500">{artisan.distribution[stars]}</span>
          </div>
        ))}
      </div>
      <dl className="space-y-1.5 text-sm">
        {criteria().map(({ key, label }) => (
          <div key={key} className="flex items-center justify-between gap-3">
            <dt className="text-slate-600">{label}</dt>
            <dd className="font-bold text-slate-900">{formatRating(artisan[`rating_${key}`])}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function Reviews({ artisanId, count }) {
  const { t } = useTranslation()
  const [state, setState] = useState({ items: [], page: 0, loading: true })
  const [prevId, setPrevId] = useState(artisanId)
  if (prevId !== artisanId) {
    setPrevId(artisanId)
    setState({ items: [], page: 0, loading: true })
  }

  const load = (page) => {
    setState((s) => ({ ...s, loading: true }))
    api(`/artisans/${artisanId}/reviews/?page_size=5&page=${page}`)
      .then((data) => setState((s) => ({ items: page === 1 ? data.results : [...s.items, ...data.results], page, loading: false })))
      .catch(() => setState((s) => ({ ...s, loading: false })))
  }
  useEffect(() => {
    let active = true
    api(`/artisans/${artisanId}/reviews/?page_size=5&page=1`)
      .then((data) => active && setState({ items: data.results, page: 1, loading: false }))
      .catch(() => active && setState((s) => ({ ...s, loading: false })))
    return () => {
      active = false
    }
  }, [artisanId])

  const replace = (updated) => setState((s) => ({ ...s, items: s.items.map((item) => (item.id === updated.id ? updated : item)) }))

  return (
    <div>
      {state.items.map((review) => <ReviewItem key={review.id} review={review} onReplied={replace} />)}
      {state.items.length < count && (
        <Button variant="secondary" size="sm" loading={state.loading} onClick={() => load(state.page + 1)} className="mt-2">
          {t('detail.more_reviews')}
        </Button>
      )}
    </div>
  )
}

export default function ArtisanDetail() {
  const { t } = useTranslation()
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const { data: artisan, loading, error, setData } = useFetch(`/artisans/${id}/`)
  usePageTitle(artisan?.name)
  usePageMeta({
    title: artisan?.name,
    description: artisan
      ? t('detail.meta_desc', { categories: artisan.categories.map((c) => c.name).join(', '), city: artisan.zone.city, rating: formatRating(artisan.rating_avg), count: artisan.review_count })
      : undefined,
    jsonLd: artisan && {
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: artisan.name,
      description: (artisan.description || artisan.specialties || '').slice(0, 300) || undefined,
      address: {
        '@type': 'PostalAddress',
        addressLocality: artisan.zone.city,
        addressRegion: artisan.zone.district,
        addressCountry: artisan.zone.country,
      },
      geo: artisan.latitude != null ? { '@type': 'GeoCoordinates', latitude: artisan.latitude, longitude: artisan.longitude } : undefined,
      aggregateRating: artisan.review_count
        ? { '@type': 'AggregateRating', ratingValue: artisan.rating_avg, reviewCount: artisan.review_count }
        : undefined,
    },
  })
  const [shared, setShared] = useState(false)

  const toggleFavorite = () => {
    if (!user) return navigate('/connexion', { state: { from: `/artisans/${id}` } })
    return post(`/favorites/${id}/`).then((result) => setData((a) => ({ ...a, ...result })))
  }

  const share = async () => {
    const data = { title: artisan.name, text: `${artisan.name}, ${artisan.categories.map((c) => c.name).join(', ')}`, url: window.location.href }
    try {
      if (navigator.share) await navigator.share(data)
      else {
        await navigator.clipboard.writeText(data.url)
        setShared(true)
        setTimeout(() => setShared(false), 2500)
      }
    } catch {
      /* partage annulé par l'utilisateur */
    }
  }

  const canRequest = !user || user.role === 'CLIENT'
  const requestButton = artisan && canRequest && (
    <Button as={Link} to={`/artisans/${id}/demande`} size="lg" className="w-full">
      {t('detail.request_cta')}
    </Button>
  )

  return (
    <Loadable loading={loading} error={error}>
      {artisan && (
        <div className="grid grid-cols-1 gap-5 pb-16 lg:grid-cols-[1fr_20rem] lg:items-start lg:pb-0">
          <div className="space-y-5">
            <Card>
              <div className="flex flex-col gap-4 sm:flex-row">
                <Avatar name={artisan.name} src={artisan.photo} size="size-24" text="text-3xl" />
                <div className="min-w-0 flex-1">
                  <h1 className="text-2xl font-bold text-slate-900">{artisan.name}</h1>
                  <p className="font-semibold text-emerald-800">{artisan.categories.map((c) => c.name).join(' · ')}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1"><MapPin className="size-4" />{[artisan.zone.district, artisan.zone.city, countryName(artisan.zone.country)].filter(Boolean).join(', ')}</span>
                    {artisan.years_experience > 0 && (
                      <span className="inline-flex items-center gap-1"><Briefcase className="size-4" />{t('detail.years', { count: artisan.years_experience })}</span>
                    )}
                    {artisan.hours && <span className="inline-flex items-center gap-1"><Clock className="size-4" />{artisan.hours}</span>}
                  </div>
                  <Badges codes={artisan.badges} className="mt-3" />
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {user?.role !== 'ARTISAN' && user?.role !== 'ADMIN' && (
                  <Button variant="secondary" size="sm" onClick={toggleFavorite} aria-pressed={Boolean(artisan.is_favorite)}>
                    <Heart className={`size-4 ${artisan.is_favorite ? 'fill-rose-500 text-rose-500' : ''}`} />
                    {artisan.is_favorite ? t('detail.favorites_in') : t('detail.favorites_add')}
                  </Button>
                )}
                <Button variant="secondary" size="sm" onClick={share}>
                  <Share2 className="size-4" />
                  {shared ? t('detail.link_copied') : t('detail.share')}
                </Button>
              </div>
            </Card>

            {(artisan.description || artisan.specialties) && (
              <Card>
                <h2 className="mb-2 text-lg font-bold text-slate-900">{t('detail.about')}</h2>
                {artisan.specialties && <p className="mb-2 text-sm font-medium text-slate-800">{t('detail.specialties', { text: artisan.specialties })}</p>}
                <p className="whitespace-pre-line text-sm text-slate-600">{artisan.description}</p>
                {artisan.address && <p className="mt-2 text-sm text-slate-500">{t('detail.workshop', { address: artisan.address })}</p>}
              </Card>
            )}

            {artisan.latitude !== null && artisan.longitude !== null && (
              <Card>
                <h2 className="mb-3 text-lg font-bold text-slate-900">{t('zone.legend')}</h2>
                <Suspense fallback={<div className="h-56 rounded-xl bg-slate-100" />}>
                  <MiniMap latitude={artisan.latitude} longitude={artisan.longitude} label={`${artisan.name} — ${artisan.zone.district}, ${artisan.zone.city}`} />
                </Suspense>
                <p className="mt-2 text-xs text-slate-500">{t('detail.map_hint')}</p>
              </Card>
            )}

            {artisan.portfolio.length > 0 && (
              <Card>
                <h2 className="mb-3 text-lg font-bold text-slate-900">{t('detail.portfolio')}</h2>
                <PhotoGrid photos={artisan.portfolio.map((item) => item.image)} />
              </Card>
            )}

            <Card>
              <h2 className="mb-4 text-lg font-bold text-slate-900">{t('detail.reviews_title')}</h2>
              {artisan.review_count > 0 ? (
                <>
                  <RatingSummary artisan={artisan} />
                  <div className="mt-4 border-t border-slate-100">
                    <Reviews artisanId={artisan.id} count={artisan.review_count} />
                  </div>
                </>
              ) : (
                <p className="text-sm text-slate-500">{t('detail.no_reviews')}</p>
              )}
            </Card>
          </div>

          <aside className="space-y-5 lg:sticky lg:top-20">
            <Card>
              <p className={`mb-3 text-sm font-semibold ${artisan.available ? 'text-emerald-700' : 'text-slate-500'}`}>
                {artisan.available ? t('detail.avail_now') : t('detail.avail_low')}
              </p>
              <div className="hidden lg:block">{requestButton}</div>
              <p className="mt-3 text-xs text-slate-500">
                {t('detail.completed', { count: artisan.completed_count })} {t('detail.phone_hint')}
              </p>
            </Card>
            {artisan.rates.length > 0 && (
              <Card>
                <h2 className="mb-3 text-lg font-bold text-slate-900">{t('detail.rates')}</h2>
                <ul className="divide-y divide-slate-100 text-sm">
                  {artisan.rates.map((rate) => (
                    <li key={rate.id} className="flex justify-between gap-3 py-2">
                      <span className="text-slate-600">{rate.label}</span>
                      <span className="whitespace-nowrap font-semibold text-slate-900">
                        {rate.price_max ? `${formatPrice(rate.price_min)} – ${formatPrice(rate.price_max)}` : t('detail.rate_from', { price: formatPrice(rate.price_min) })}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </aside>

          {requestButton && (
            <div className="fixed inset-x-0 bottom-[4.2rem] z-30 border-t border-slate-200 bg-white p-3 lg:hidden">{requestButton}</div>
          )}
        </div>
      )}
    </Loadable>
  )
}
