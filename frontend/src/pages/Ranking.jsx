import { Trophy } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import ArtisanCard from '../components/ArtisanCard'
import { Empty, Loadable, PageTitle, Tabs } from '../components/ui'
import { useFetch } from '../lib/api'
import { cityOptions } from '../lib/countries'
import { usePageTitle } from '../lib/usePageTitle'

export default function Ranking() {
  const { t } = useTranslation()
  usePageTitle(t('ranking.title'))
  const [category, setCategory] = useState('')
  const [city, setCity] = useState('')
  const categories = useFetch('/categories/')
  const zones = useFetch('/zones/')
  const ranking = useFetch(`/artisans/?ordering=ranking&rated=1&page_size=20&category=${category}&city=${encodeURIComponent(city)}`)
  const cities = cityOptions(zones.data || [])

  return (
    <div>
      <PageTitle title={t('ranking.title')} subtitle={t('ranking.subtitle')} />
      <div className="flex flex-wrap items-start gap-x-3">
        <Tabs tabs={[['', t('common.all')], ...(categories.data || []).map((c) => [c.slug, c.name])]} value={category} onChange={setCategory} />
        <select aria-label={t('zone.city')} value={city} onChange={(e) => setCity(e.target.value)} className="mb-5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm">
          <option value="">{t('common.all_cities')}</option>
          {cities.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
      </div>
      <Loadable {...ranking}>
        {ranking.data?.results.length ? (
          <div className="grid grid-cols-1 gap-4 pl-2 md:grid-cols-2">
            {ranking.data.results.map((artisan, index) => <ArtisanCard key={artisan.id} artisan={artisan} rank={index + 1} index={index} />)}
          </div>
        ) : (
          <Empty icon={Trophy} title={t('ranking.empty')}>{t('ranking.empty_sub')}</Empty>
        )}
      </Loadable>
    </div>
  )
}
