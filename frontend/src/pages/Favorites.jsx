import { Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import ArtisanCard from '../components/ArtisanCard'
import { Button, CardsSkeleton, Empty, Loadable, PageTitle } from '../components/ui'
import { useFetch } from '../lib/api'
import { usePageTitle } from '../lib/usePageTitle'

export default function Favorites() {
  usePageTitle('Mes favoris')
  const favorites = useFetch('/favorites/')
  return (
    <div>
      <PageTitle title="Mes favoris" subtitle="Les artisans que vous avez enregistrés." />
      <Loadable {...favorites} fallback={<CardsSkeleton />}>
        {favorites.data?.length ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {favorites.data.map((artisan) => <ArtisanCard key={artisan.id} artisan={artisan} />)}
          </div>
        ) : (
          <Empty icon={Heart} title="Aucun favori pour l'instant" action={<Button as={Link} to="/artisans">Parcourir les artisans</Button>}>
            Touchez le cœur sur le profil d'un artisan pour le retrouver ici.
          </Empty>
        )}
      </Loadable>
    </div>
  )
}
