import { Heart } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import ArtisanCard from '../components/ArtisanCard'
import { Button, CardsSkeleton, Empty, Loadable, PageTitle } from '../components/ui'
import { useFetch } from '../lib/api'
import { usePageTitle } from '../lib/usePageTitle'

export default function Favorites() {
  const { t } = useTranslation()
  usePageTitle(t('nav.favorites'))
  const favorites = useFetch('/favorites/')
  return (
    <div>
      <PageTitle title={t('nav.favorites')} subtitle={t('favorites.subtitle')} />
      <Loadable {...favorites} fallback={<CardsSkeleton />}>
        {favorites.data?.length ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {favorites.data.map((artisan, i) => <ArtisanCard key={artisan.id} artisan={artisan} index={i} />)}
          </div>
        ) : (
          <Empty icon={Heart} title={t('favorites.empty')} action={<Button as={Link} to="/artisans">{t('favorites.browse')}</Button>}>
            {t('favorites.empty_hint')}
          </Empty>
        )}
      </Loadable>
    </div>
  )
}
