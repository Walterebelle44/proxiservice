import { MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar, Badges, Rating } from './ui'

export default function ArtisanCard({ artisan, rank }) {
  return (
    <Link
      to={`/artisans/${artisan.id}`}
      className="card-hover group flex gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="relative">
        <Avatar name={artisan.name} src={artisan.photo} size="size-16" text="text-xl" />
        {rank && (
          <span className="absolute -left-2 -top-2 flex size-7 items-center justify-center rounded-full bg-amber-400 text-sm font-extrabold text-slate-900 ring-2 ring-white">
            {rank}
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate font-bold text-slate-900 group-hover:text-emerald-800">{artisan.name}</h3>
          <span className={`mt-1 shrink-0 text-xs font-semibold ${artisan.available ? 'text-emerald-700' : 'text-slate-400'}`}>
            <span className={`mr-1 inline-block size-2 rounded-full ${artisan.available ? 'bg-emerald-500' : 'bg-slate-300'}`} />
            {artisan.available ? 'Disponible' : 'Occupé'}
          </span>
        </div>
        <p className="text-sm font-medium text-emerald-800">{artisan.categories.map((c) => c.name).join(' · ')}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          <Rating value={artisan.rating_avg} count={artisan.review_count} />
          <span className="inline-flex items-center gap-1 text-sm text-slate-500">
            <MapPin className="size-3.5" />
            {[artisan.zone.district, artisan.zone.city, artisan.zone.country].filter(Boolean).join(', ')}
            {artisan.distance_km != null && <span className="font-semibold text-emerald-700">· à {String(artisan.distance_km).replace('.', ',')} km</span>}
          </span>
        </div>
        {artisan.specialties && <p className="mt-1.5 line-clamp-1 text-sm text-slate-600">{artisan.specialties}</p>}
        <Badges codes={artisan.badges} className="mt-2" />
      </div>
    </Link>
  )
}
