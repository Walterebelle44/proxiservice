import { Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Avatar, Badges, Button, Card, Empty, ErrorBox, Loadable, Rating } from '../components/ui'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useCompare } from '../lib/compare'
import { countryName } from '../lib/countries'
import { formatPrice } from '../lib/constants'
import { usePageTitle } from '../lib/usePageTitle'

const rateLabel = (t, rate) => {
  const min = formatPrice(rate.price_min)
  return rate.price_max ? `${min} – ${formatPrice(rate.price_max)}` : t('compare.rate_from', { price: min })
}

function Cell({ best, children }) {
  return <td className={`px-4 py-3 align-top text-sm ${best ? 'font-bold text-emerald-800' : 'text-slate-700'}`}>{children}</td>
}

export default function Compare() {
  const { t } = useTranslation()
  usePageTitle(t('compare.title'))
  const { user } = useAuth()
  const { items, remove, clear } = useCompare()
  const [details, setDetails] = useState(items.length ? null : [])
  const [error, setError] = useState('')

  const ids = items.map((a) => a.id).join(',')
  const [prevIds, setPrevIds] = useState(ids)
  if (prevIds !== ids) {
    setPrevIds(ids)
    setDetails(items.length ? null : [])
    setError('')
  }
  useEffect(() => {
    if (!items.length) return undefined
    let alive = true
    Promise.all(items.map((a) => api(`/artisans/${a.id}/`).then((d) => ({ ...a, ...d })).catch(() => null)))
      .then((list) => alive && setDetails(list.filter(Boolean)))
      .catch(() => alive && setError(t('compare.load_error')))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids])

  if (!items.length)
    return (
      <Empty title={t('compare.empty_title')} action={<Button as={Link} to="/artisans"><Search className="size-4" /> {t('compare.browse')}</Button>}>
        {t('compare.empty_body')}
      </Empty>
    )
  if (!details) return error ? <ErrorBox>{error}</ErrorBox> : <Loadable loading />

  const bestRating = Math.max(...details.map((a) => a.rating_avg || 0))
  const bestCount = Math.max(...details.map((a) => a.completed_count || 0))
  const minRate = (a) => Math.min(...a.rates.map((r) => r.price_min).filter((p) => p != null), Infinity)
  const bestPrice = Math.min(...details.map(minRate))

  const rows = [
    {
      label: t('compare.rows.categories'),
      render: (a) => a.categories.map((c) => c.name).join(' · '),
    },
    {
      label: t('compare.rows.location'),
      render: (a) => [a.zone.district, a.zone.city, countryName(a.zone.country)].filter(Boolean).join(', '),
    },
    {
      label: t('compare.rows.distance'),
      render: (a) => (a.distance_km != null ? t('artisan.distance_km', { km: String(a.distance_km).replace('.', ',') }) : '—'),
    },
    {
      label: t('compare.rows.rating'),
      render: (a) => (
        <span className="inline-flex flex-col gap-0.5">
          <Rating value={a.rating_avg} count={a.review_count} />
        </span>
      ),
      best: (a) => a.rating_avg > 0 && a.rating_avg === bestRating && details.filter((x) => x.rating_avg === bestRating).length < details.length,
    },
    {
      label: t('compare.rows.criteria'),
      render: (a) =>
        a.review_count
          ? [a.rating_quality, a.rating_punctuality, a.rating_price, a.rating_behavior]
              .map((v) => (v != null ? Number(v).toFixed(1).replace('.', ',') : '—'))
              .join(' · ')
          : '—',
    },
    {
      label: t('compare.rows.completed'),
      render: (a) => a.completed_count,
      best: (a) => a.completed_count === bestCount && bestCount > 0 && details.filter((x) => x.completed_count === bestCount).length < details.length,
    },
    {
      label: t('compare.rows.experience'),
      render: (a) => (a.years_experience ? t('compare.years', { count: a.years_experience }) : '—'),
    },
    {
      label: t('compare.rows.rates'),
      render: (a) =>
        a.rates.length ? (
          <ul className="space-y-1">
            {a.rates.map((r) => (
              <li key={r.id}>
                {r.label} : <span className="font-semibold">{rateLabel(t, r)}</span>
              </li>
            ))}
          </ul>
        ) : (
          t('compare.rates_none')
        ),
      best: (a) => minRate(a) === bestPrice && bestPrice !== Infinity && details.filter((x) => minRate(x) === bestPrice).length < details.length,
    },
    {
      label: t('compare.rows.hours'),
      render: (a) => a.hours || '—',
    },
    {
      label: t('compare.rows.specialties'),
      render: (a) => a.specialties || '—',
    },
    {
      label: t('compare.rows.badges'),
      render: (a) => (a.badges.length ? <Badges codes={a.badges} /> : '—'),
    },
  ]

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">{t('compare.title')}</h1>
          <p className="mt-1 text-sm text-slate-600">{t('compare.subtitle', { count: details.length })}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={clear}>{t('compare.remove_all')}</Button>
      </div>

      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[560px] border-collapse">
          <thead>
            <tr className="border-b border-slate-200">
              <th className="w-40 px-4 py-3" />
              {details.map((a) => (
                <th key={a.id} className="px-4 py-4 text-left align-top">
                  <div className="relative flex flex-col items-start gap-2">
                    <button
                      type="button"
                      onClick={() => remove(a.id)}
                      aria-label={t('compare.remove', { name: a.name })}
                      className="absolute -right-1 -top-1 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <X className="size-4" />
                    </button>
                    <Avatar name={a.name} src={a.photo} size="size-14" text="text-lg" />
                    <Link to={`/artisans/${a.id}`} className="font-bold text-slate-900 hover:text-emerald-700 hover:underline">
                      {a.name}
                    </Link>
                    <span className={`text-xs font-semibold ${a.available ? 'text-emerald-700' : 'text-slate-400'}`}>
                      <span className={`mr-1 inline-block size-2 rounded-full ${a.available ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                      {a.available ? t('compare.available') : t('compare.busy')}
                    </span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-b border-slate-100 last:border-0">
                <th scope="row" className="bg-slate-50 px-4 py-3 text-left align-top text-xs font-bold uppercase tracking-wide text-slate-500">
                  {row.label}
                </th>
                {details.map((a) => (
                  <Cell key={a.id} best={row.best?.(a)}>{row.render(a)}</Cell>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row" className="bg-slate-50 px-4 py-3" />
              {details.map((a) => (
                <td key={a.id} className="px-4 py-4">
                  <div className="flex flex-col gap-2">
                    <Button as={Link} to={`/artisans/${a.id}`} variant="secondary" size="sm">{t('compare.view_profile')}</Button>
                    {(!user || user.role === 'CLIENT') && (
                      <Button as={Link} to={`/artisans/${a.id}/demande`} size="sm">{t('compare.request_quote')}</Button>
                    )}
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </Card>
    </div>
  )
}
