import {
  ArrowRight, BadgeCheck, CheckCircle2, ChevronDown, ClipboardCheck, MapPin, Quote, Search, ShieldCheck, Star,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ArtisanCard from '../components/ArtisanCard'
import { Avatar, Badges, Button, CategoryIcon, Loadable, Stars } from '../components/ui'
import { useFetch } from '../lib/api'
import { useAuth } from '../lib/auth'
import { cityOptions } from '../lib/countries'
import { FAQ, TRUST_FEATURES } from '../lib/content'
import { usePageTitle } from '../lib/usePageTitle'

const STEPS = [
  [Search, 'Décrivez votre besoin', 'Un métier, un quartier, quelques photos : votre demande part directement aux artisans vérifiés près de chez vous.'],
  [ClipboardCheck, "L'artisan répond en 48 h", 'Il accepte, propose un prix et un délai. Son numéro vous est alors communiqué pour convenir du reste.'],
  [Star, 'Notez le travail réalisé', 'Votre avis sur la qualité, la ponctualité, le prix et le comportement construit sa réputation — et guide les autres.'],
]

function Hero({ categories, zones, artisan, testimonial }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [city, setCity] = useState('')
  const cities = cityOptions(zones.data || [])

  const search = (event) => {
    event.preventDefault()
    const params = new URLSearchParams()
    if (query.trim()) params.set('q', query.trim())
    if (city) params.set('city', city)
    navigate(`/artisans${params.size ? `?${params}` : ''}`)
  }

  return (
    <section className="relative -mx-4 -mt-6 overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-800 to-teal-700 md:mx-0 md:mt-0 md:rounded-[2rem]">
      <div className="hero-dots absolute inset-0" aria-hidden />
      <div className="absolute -right-24 -top-24 size-96 rounded-full bg-teal-400/20 blur-3xl" aria-hidden />
      <div className="absolute -bottom-32 -left-16 size-80 rounded-full bg-emerald-400/20 blur-3xl" aria-hidden />

      <div className="relative grid grid-cols-1 items-center gap-10 px-5 py-12 md:grid-cols-[1.15fr_0.85fr] md:px-12 md:py-20">
        <div>
          <p className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-50 backdrop-blur">
            <ShieldCheck className="size-4 text-amber-300" />
            Des avis issus de prestations réellement effectuées
          </p>
          <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-white md:text-6xl">
            Trouvez l'artisan
            <span className="text-amber-300"> qu'il vous faut</span>, prouvé par ses clients
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-emerald-100 md:text-lg">
            Plombiers, électriciens, couturiers… Choisissez un professionnel vérifié, comparé sur la qualité,
            la ponctualité et le prix — pas sur sa promesse.
          </p>

          <form onSubmit={search} role="search" className="mt-7 flex flex-col gap-2 rounded-2xl bg-white p-2.5 shadow-2xl sm:flex-row">
            <div className="relative flex-[2]">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Un métier, un nom, un quartier…"
                aria-label="Rechercher un artisan"
                className="w-full rounded-xl px-11 py-3 text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            <div className="relative flex-1">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
              <select aria-label="Ville" value={city} onChange={(e) => setCity(e.target.value)} className="w-full appearance-none rounded-xl py-3 pl-11 pr-8 text-slate-900 focus:outline-none">
                <option value="">Toutes les villes</option>
                {cities.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            </div>
            <Button type="submit" variant="accent" size="lg" className="shrink-0">Rechercher</Button>
          </form>

          <div className="mt-4 flex flex-wrap gap-2">
            {categories.data?.map((category) => (
              <Link
                key={category.id}
                to={`/artisans?category=${category.slug}`}
                className="rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/25"
              >
                {category.name}
              </Link>
            ))}
          </div>
        </div>

        {artisan && (
          <div className="relative mx-auto hidden w-full max-w-sm md:block" aria-hidden>
            <div className="relative z-10 rotate-2 rounded-3xl bg-white p-6 shadow-2xl">
              <div className="flex items-center gap-3">
                <Avatar name={artisan.name} src={artisan.photo} size="size-14" text="text-lg" />
                <div className="min-w-0">
                  <p className="truncate font-bold text-slate-900">{artisan.name}</p>
                  <p className="truncate text-sm font-medium text-emerald-700">
                    {artisan.categories.map((c) => c.name).join(' · ')} · {artisan.zone.city}
                  </p>
                </div>
                <BadgeCheck className="ml-auto size-6 shrink-0 text-emerald-600" />
              </div>
              <div className="mt-4 flex items-center gap-2">
                <Stars value={artisan.rating_avg} size="size-5" />
                <span className="font-bold text-slate-900">{Number(artisan.rating_avg).toFixed(1).replace('.', ',')}</span>
                <span className="text-sm text-slate-500">({artisan.review_count} avis)</span>
              </div>
              {testimonial && (
                <p className="mt-3 line-clamp-3 rounded-xl bg-slate-50 p-3 text-sm italic text-slate-600">« {testimonial.comment} »</p>
              )}
              <Badges codes={artisan.badges} className="mt-4" />
            </div>
            <div className="absolute -bottom-6 -left-10 z-20 -rotate-3 rounded-2xl bg-white px-4 py-3 shadow-xl">
              <p className="flex items-center gap-2 text-sm font-bold text-slate-900"><CheckCircle2 className="size-5 text-emerald-600" /> Prestation terminée</p>
              <p className="mt-1 text-xs text-slate-500">Avis vérifié · il y a 2 jours</p>
            </div>
            <div className="absolute -top-5 -right-4 z-20 rotate-6 rounded-2xl bg-amber-400 px-4 py-3 shadow-xl">
              <p className="text-sm font-extrabold text-slate-900">Réponse en 48 h</p>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

function StatBand({ stats }) {
  const items = [
    [stats.data?.artisans, 'artisans vérifiés'],
    [stats.data?.completed_requests, 'prestations réalisées'],
    [stats.data?.reviews, 'avis authentiques'],
    [stats.data ? stats.data.average_rating.toFixed(1).replace('.', ',') + '/5' : null, 'note moyenne'],
  ]
  return (
    <div className="relative z-10 -mt-8 grid grid-cols-2 gap-3 md:-mt-12 lg:grid-cols-4">
      {items.map(([value, label]) => (
        <div key={label} className="rounded-2xl border border-slate-200 bg-white px-5 py-4 text-center shadow-lg shadow-slate-900/5">
          <p className="text-2xl font-extrabold text-emerald-800 md:text-3xl">{value ?? '—'}</p>
          <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        </div>
      ))}
    </div>
  )
}

function Faq() {
  return (
    <section id="questions">
      <div className="mx-auto max-w-3xl">
        <h2 className="text-center text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">Questions fréquentes</h2>
        <div className="mt-6 space-y-3">
          {FAQ.map(({ question, answer }) => (
            <details key={question} className="group rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
                {question}
                <ChevronDown className="size-5 shrink-0 text-slate-400 transition group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  usePageTitle()
  const { user } = useAuth()
  const categories = useFetch('/categories/')
  const zones = useFetch('/zones/')
  const stats = useFetch('/stats/')
  const top = useFetch('/artisans/?ordering=ranking&rated=1&page_size=3')

  return (
    <div className="space-y-16 md:space-y-20">
      <div>
        <Hero categories={categories} zones={zones} artisan={top.data?.results?.[0]} testimonial={stats.data?.testimonials?.[0]} />
        <StatBand stats={stats} />
      </div>

      <section>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">De quel artisan avez-vous besoin ?</h2>
            <p className="mt-1 text-slate-600">Choisissez un métier, comparez les profils, contactez le bon artisan.</p>
          </div>
          <Link to="/artisans" className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline">
            Tous les artisans <ArrowRight className="size-4" />
          </Link>
        </div>
        <Loadable {...categories}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {categories.data?.map((category) => (
              <Link key={category.id} to={`/artisans?category=${category.slug}`} className="card-hover flex flex-col items-start gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <CategoryIcon icon={category.icon} size="size-14" iconSize="size-7" />
                <div>
                  <p className="font-bold text-slate-900">{category.name}</p>
                  <p className="text-sm text-slate-500">{category.artisan_count} artisan{category.artisan_count > 1 ? 's' : ''} vérifié{category.artisan_count > 1 ? 's' : ''}</p>
                </div>
              </Link>
            ))}
          </div>
        </Loadable>
      </section>

      <section className="-mx-4 bg-white px-4 py-12 md:mx-0 md:rounded-[2rem] md:px-10">
        <h2 className="text-center text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">Comment ça marche</h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-slate-600">Trois étapes, aucune surprise. Tout se fait en ligne, jusqu'à l'avis final.</p>
        <div className="relative mt-10 grid grid-cols-1 gap-10 md:grid-cols-3">
          <div className="absolute left-[16%] right-[16%] top-7 hidden border-t-2 border-dashed border-emerald-200 md:block" aria-hidden />
          {STEPS.map(([Icon, title, text], index) => (
            <div key={title} className="relative flex flex-col items-center text-center">
              <span className="relative z-10 flex size-14 items-center justify-center rounded-2xl bg-emerald-700 text-white shadow-lg shadow-emerald-900/20">
                <Icon className="size-7" />
              </span>
              <p className="mt-4 font-bold text-slate-900">{index + 1}. {title}</p>
              <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-center text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">Pourquoi nous faire confiance</h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-slate-600">Trois règles simples font la différence.</p>
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {TRUST_FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card-hover flex gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800">
                <Icon className="size-6" />
              </span>
              <div>
                <p className="font-bold text-slate-900">{title}</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {stats.data?.testimonials?.length > 0 && (
        <section>
          <h2 className="text-center text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">Ce que disent les clients</h2>
          <p className="mx-auto mt-2 max-w-xl text-center text-slate-600">De vrais avis, déposés après de vraies prestations.</p>
          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {stats.data.testimonials.map(({ client, category, artisan, rating, comment }) => (
              <figure key={`${client}-${artisan}`} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <Quote className="size-7 text-emerald-200" aria-hidden />
                <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-slate-700">« {comment} »</blockquote>
                <figcaption className="mt-4 flex items-center gap-3 border-t border-slate-100 pt-4">
                  <Avatar name={client} size="size-10" text="text-sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">{client}</p>
                    <p className="truncate text-xs text-slate-500">{category} par {artisan}</p>
                  </div>
                  <Stars value={rating} size="size-3.5" />
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">Les artisans les mieux notés</h2>
            <p className="mt-1 text-slate-600">Classés sur leurs notes et le nombre d'avis, pas sur leur ancienneté.</p>
          </div>
          <Link to="/classement" className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline">
            Voir le classement <ArrowRight className="size-4" />
          </Link>
        </div>
        <Loadable {...top}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {top.data?.results.map((artisan, index) => <ArtisanCard key={artisan.id} artisan={artisan} rank={index + 1} />)}
          </div>
        </Loadable>
      </section>

      <section className="relative overflow-hidden rounded-[2rem] bg-slate-900 px-6 py-12 text-white md:px-12">
        <div className="absolute -right-20 -top-20 size-72 rounded-full bg-emerald-500/20 blur-3xl" aria-hidden />
        <div className="relative grid grid-cols-1 items-center gap-8 md:grid-cols-[1.2fr_0.8fr]">
          <div>
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Vous êtes artisan ? Laissez votre travail parler pour vous.</h2>
            <ul className="mt-5 space-y-3 text-sm md:text-base">
              {[
                'Une vitrine gratuite : présentation, spécialités, photos de vos réalisations et tarifs.',
                'Des clients qui vous trouvent, au lieu de courir après les chantiers.',
                'Une réputation qui grandit avec chaque prestation bien notée — badges et classement.',
                "Zéro commission : vous gardez 100 % de ce que vous facturez.",
              ].map((text) => (
                <li key={text} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-400" />
                  <span className="text-slate-200">{text}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl bg-white/10 p-6 backdrop-blur">
            <p className="text-center text-lg font-bold">Prêt en 3 minutes</p>
            <ol className="mt-3 space-y-2 text-sm text-slate-300">
              <li>1. Créez votre compte gratuitement</li>
              <li>2. Ajoutez votre pièce d'identité</li>
              <li>3. Recevez vos premières demandes</li>
            </ol>
            <Button as={Link} to="/inscription?role=ARTISAN" variant="accent" size="lg" className="mt-5 w-full">
              {user?.role === 'ARTISAN' ? 'Compléter mon profil' : "Créer mon profil d'artisan"}
            </Button>
          </div>
        </div>
      </section>

      <Faq />

      <section className="rounded-[2rem] bg-gradient-to-br from-emerald-800 to-teal-700 px-6 py-12 text-center text-white md:px-12">
        <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Votre prochain artisan est à 3 clics</h2>
        <p className="mx-auto mt-2 max-w-md text-emerald-100">Gratuit, sans engagement, et si le premier ne répond pas, un autre prendra le relais.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button as={Link} to="/artisans" variant="accent" size="lg"><Search className="size-5" /> Trouver un artisan</Button>
          {!user && <Button as={Link} to="/inscription" size="lg" className="bg-white/15 text-white hover:bg-white/25">Créer un compte</Button>}
        </div>
      </section>
    </div>
  )
}
