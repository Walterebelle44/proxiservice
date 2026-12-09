import { Trophy } from 'lucide-react'
import { useState } from 'react'
import ArtisanCard from '../components/ArtisanCard'
import { Empty, Loadable, PageTitle, Tabs } from '../components/ui'
import { useFetch } from '../lib/api'
import { cityOptions } from '../lib/countries'
import { usePageTitle } from '../lib/usePageTitle'

export default function Ranking() {
  usePageTitle('Classement')
  const [category, setCategory] = useState('')
  const [city, setCity] = useState('')
  const categories = useFetch('/categories/')
  const zones = useFetch('/zones/')
  const ranking = useFetch(`/artisans/?ordering=ranking&rated=1&page_size=20&category=${category}&city=${encodeURIComponent(city)}`)
  const cities = cityOptions(zones.data || [])

  return (
    <div>
      <PageTitle
        title="Classement des artisans"
        subtitle="Le classement tient compte de la note et du nombre d'avis : une bonne note confirmée par de nombreux clients pèse plus qu'un seul avis parfait."
      />
      <div className="flex flex-wrap items-start gap-x-3">
        <Tabs tabs={[['', 'Tous'], ...(categories.data || []).map((c) => [c.slug, c.name])]} value={category} onChange={setCategory} />
        <select aria-label="Ville" value={city} onChange={(e) => setCity(e.target.value)} className="mb-5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm">
          <option value="">Toutes les villes</option>
          {cities.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
      </div>
      <Loadable {...ranking}>
        {ranking.data?.results.length ? (
          <div className="grid grid-cols-1 gap-4 pl-2 md:grid-cols-2">
            {ranking.data.results.map((artisan, index) => <ArtisanCard key={artisan.id} artisan={artisan} rank={index + 1} />)}
          </div>
        ) : (
          <Empty icon={Trophy} title="Pas encore de classement">Aucun artisan noté ne correspond à ces critères.</Empty>
        )}
      </Loadable>
    </div>
  )
}
