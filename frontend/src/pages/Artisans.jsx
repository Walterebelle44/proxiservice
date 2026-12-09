import { Search, SearchX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ArtisanCard from '../components/ArtisanCard'
import { Button, Empty, ErrorBox, Spinner } from '../components/ui'
import { api, errorMessage, useFetch } from '../lib/api'
import { cityOptions } from '../lib/countries'
import { usePageTitle } from '../lib/usePageTitle'

const SELECT = 'rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none'

export default function Artisans() {
  usePageTitle('Trouver un artisan')
  const [params, setParams] = useSearchParams()
  const categories = useFetch('/categories/')
  const zones = useFetch('/zones/')
  const [query, setQuery] = useState(params.get('q') || '')
  const [state, setState] = useState({ items: [], count: 0, page: 1, loading: true, error: '' })
  const filters = params.toString()

  useEffect(() => {
    let active = true
    setState((s) => ({ ...s, loading: true, error: '' }))
    api(`/artisans/?${filters}`)
      .then((data) => active && setState({ items: data.results, count: data.count, page: 1, loading: false, error: '' }))
      .catch((error) => active && setState((s) => ({ ...s, loading: false, error: errorMessage(error) })))
    return () => {
      active = false
    }
  }, [filters])

  const update = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const loadMore = () => {
    const page = state.page + 1
    setState((s) => ({ ...s, loading: true }))
    api(`/artisans/?${filters}&page=${page}`)
      .then((data) => setState((s) => ({ ...s, items: [...s.items, ...data.results], page, loading: false })))
      .catch((error) => setState((s) => ({ ...s, loading: false, error: errorMessage(error) })))
  }

  const cities = cityOptions(zones.data || [])
  const category = params.get('category') || ''

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-slate-900">Trouver un artisan</h1>

      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          update('q', query.trim())
        }}
        className="mb-3 flex gap-2"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nom, spécialité, quartier..."
            aria-label="Rechercher"
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>
        <Button type="submit">Rechercher</Button>
      </form>

      <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
        {[{ slug: '', name: 'Tous les métiers' }, ...(categories.data || [])].map((item) => (
          <button
            key={item.slug}
            onClick={() => update('category', item.slug)}
            aria-pressed={category === item.slug}
            className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition ${
              category === item.slug ? 'border-emerald-700 bg-emerald-700 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-emerald-400'
            }`}
          >
            {item.name}
          </button>
        ))}
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <select aria-label="Ville" className={SELECT} value={params.get('city') || ''} onChange={(e) => update('city', e.target.value)}>
          <option value="">Toutes les villes</option>
          {cities.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
        <select aria-label="Note minimale" className={SELECT} value={params.get('min_rating') || ''} onChange={(e) => update('min_rating', e.target.value)}>
          <option value="">Toutes les notes</option>
          <option value="4.5">4,5 étoiles et plus</option>
          <option value="4">4 étoiles et plus</option>
          <option value="3">3 étoiles et plus</option>
        </select>
        <select aria-label="Trier par" className={SELECT} value={params.get('ordering') || ''} onChange={(e) => update('ordering', e.target.value)}>
          <option value="">Tri : recommandés</option>
          <option value="rating">Tri : meilleure note</option>
          <option value="reviews">Tri : nombre d'avis</option>
          <option value="recent">Tri : plus récents</option>
        </select>
        <label className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm">
          <input type="checkbox" className="size-4 accent-emerald-700" checked={params.get('available') === '1'} onChange={(e) => update('available', e.target.checked ? '1' : '')} />
          Disponibles
        </label>
      </div>

      <ErrorBox className="mb-4">{state.error}</ErrorBox>
      {!state.loading && !state.error && (
        <p className="mb-3 text-sm text-slate-500" aria-live="polite">
          {state.count} artisan{state.count > 1 ? 's' : ''} trouvé{state.count > 1 ? 's' : ''}
        </p>
      )}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {state.items.map((artisan) => <ArtisanCard key={artisan.id} artisan={artisan} />)}
      </div>
      {state.loading && <Spinner />}
      {!state.loading && !state.error && state.count === 0 && (
        <Empty icon={SearchX} title="Aucun artisan ne correspond" action={<Button variant="secondary" onClick={() => { setQuery(''); setParams({}) }}>Effacer les filtres</Button>}>
          Essayez un autre métier, une autre ville ou retirez un filtre.
        </Empty>
      )}
      {!state.loading && state.items.length < state.count && (
        <div className="mt-6 text-center">
          <Button variant="secondary" onClick={loadMore}>Afficher plus d'artisans</Button>
        </div>
      )}
    </div>
  )
}
