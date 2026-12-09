import { Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar, Badges, Button, Card, Empty, ErrorBox, Loadable, Rating } from '../components/ui'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useCompare } from '../lib/compare'
import { formatPrice } from '../lib/constants'
import { usePageTitle } from '../lib/usePageTitle'

function rateLabel(rate) {
  const min = formatPrice(rate.price_min)
  return rate.price_max ? `${min} – ${formatPrice(rate.price_max)}` : `dès ${min}`
}

function Cell({ best, children }) {
  return <td className={`px-4 py-3 align-top text-sm ${best ? 'font-bold text-emerald-800' : 'text-slate-700'}`}>{children}</td>
}

export default function Compare() {
  usePageTitle('Comparer des artisans')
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
      .catch(() => alive && setError('Impossible de charger les profils à comparer.'))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids])

  if (!items.length)
    return (
      <Empty title="Aucun artisan à comparer" action={<Button as={Link} to="/artisans"><Search className="size-4" /> Parcourir les artisans</Button>}>
        Cochez « Comparer » sur jusqu'à 3 cartes d'artisans pour les mettre côte à côte.
      </Empty>
    )
  if (!details) return error ? <ErrorBox message={error} /> : <Loadable loading />

  const bestRating = Math.max(...details.map((a) => a.rating_avg || 0))
  const bestCount = Math.max(...details.map((a) => a.completed_count || 0))
  const minRate = (a) => Math.min(...a.rates.map((r) => r.price_min).filter((p) => p != null), Infinity)
  const bestPrice = Math.min(...details.map(minRate))

  const rows = [
    {
      label: 'Métiers',
      render: (a) => a.categories.map((c) => c.name).join(' · '),
    },
    {
      label: 'Localisation',
      render: (a) => [a.zone.district, a.zone.city, a.zone.country].filter(Boolean).join(', '),
    },
    {
      label: 'Distance',
      render: (a) => (a.distance_km != null ? `à ${String(a.distance_km).replace('.', ',')} km` : '—'),
    },
    {
      label: 'Note globale',
      render: (a) => (
        <span className="inline-flex flex-col gap-0.5">
          <Rating value={a.rating_avg} count={a.review_count} />
        </span>
      ),
      best: (a) => a.rating_avg > 0 && a.rating_avg === bestRating && details.filter((x) => x.rating_avg === bestRating).length < details.length,
    },
    {
      label: 'Qualité / Ponctualité / Prix / Comportement',
      render: (a) =>
        a.review_count
          ? [a.rating_quality, a.rating_punctuality, a.rating_price, a.rating_behavior]
              .map((v) => (v != null ? Number(v).toFixed(1).replace('.', ',') : '—'))
              .join(' · ')
          : '—',
    },
    {
      label: 'Interventions terminées',
      render: (a) => a.completed_count,
      best: (a) => a.completed_count === bestCount && bestCount > 0 && details.filter((x) => x.completed_count === bestCount).length < details.length,
    },
    {
      label: "Années d'expérience",
      render: (a) => (a.years_experience ? `${a.years_experience} an${a.years_experience > 1 ? 's' : ''}` : '—'),
    },
    {
      label: 'Tarifs indicatifs',
      render: (a) =>
        a.rates.length ? (
          <ul className="space-y-1">
            {a.rates.map((r) => (
              <li key={r.id}>
                {r.label} : <span className="font-semibold">{rateLabel(r)}</span>
              </li>
            ))}
          </ul>
        ) : (
          'Non renseignés'
        ),
      best: (a) => minRate(a) === bestPrice && bestPrice !== Infinity && details.filter((x) => minRate(x) === bestPrice).length < details.length,
    },
    {
      label: 'Horaires',
      render: (a) => a.hours || '—',
    },
    {
      label: 'Spécialités',
      render: (a) => a.specialties || '—',
    },
    {
      label: 'Badges',
      render: (a) => (a.badges.length ? <Badges codes={a.badges} /> : '—'),
    },
  ]

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Comparateur d'artisans</h1>
          <p className="mt-1 text-sm text-slate-600">{details.length} profil{details.length > 1 ? 's' : ''} côte à côte — les meilleures valeurs sont en vert.</p>
        </div>
        <Button variant="ghost" size="sm" onClick={clear}>Tout retirer</Button>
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
                      aria-label={`Retirer ${a.name} de la comparaison`}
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
                      {a.available ? 'Disponible' : 'Occupé'}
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
                    <Button as={Link} to={`/artisans/${a.id}`} variant="secondary" size="sm">Voir le profil</Button>
                    {(!user || user.role === 'CLIENT') && (
                      <Button as={Link} to={`/artisans/${a.id}/demande`} size="sm">Demander un devis</Button>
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
