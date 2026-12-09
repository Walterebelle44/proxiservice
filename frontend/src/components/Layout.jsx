import {
  Bell, ClipboardList, Flag, Heart, Home, LayoutDashboard, LogIn, Moon, Scale, Search, Star, Store, Sun, Tags, Trophy,
  User, UserCheck, Users, X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { api } from '../lib/api'
import { homeFor, useAuth } from '../lib/auth'
import { useCompare } from '../lib/compare'
import { APP_NAME } from '../lib/constants'
import { Avatar, Button } from './ui'

const NAV = {
  VISITOR: [
    ['/', 'Accueil', Home],
    ['/artisans', 'Artisans', Search],
    ['/classement', 'Classement', Trophy],
    ['/connexion', 'Connexion', LogIn],
  ],
  CLIENT: [
    ['/', 'Accueil', Home],
    ['/artisans', 'Rechercher', Search],
    ['/demandes', 'Demandes', ClipboardList],
    ['/favoris', 'Favoris', Heart],
    ['/compte', 'Compte', User],
  ],
  ARTISAN: [
    ['/artisan', 'Tableau', LayoutDashboard],
    ['/demandes', 'Demandes', ClipboardList],
    ['/artisan/profil', 'Profil', Store],
    ['/artisan/avis', 'Avis', Star],
    ['/compte', 'Compte', User],
  ],
  ADMIN: [
    ['/admin', 'Tableau', LayoutDashboard],
    ['/admin/artisans', 'Artisans', UserCheck],
    ['/admin/utilisateurs', 'Comptes', Users],
    ['/admin/catalogue', 'Catalogue', Tags],
    ['/admin/signalements', 'Alertes', Flag],
  ],
}
const EXACT = ['/', '/artisan', '/admin']

function useUnread(user) {
  const [unread, setUnread] = useState(0)
  const { pathname } = useLocation()
  useEffect(() => {
    if (!user) return undefined
    const load = () => api('/notifications/').then((data) => setUnread(data.unread)).catch(() => {})
    load()
    const timer = setInterval(load, 60000)
    window.addEventListener('notifications-read', load)
    return () => {
      clearInterval(timer)
      window.removeEventListener('notifications-read', load)
    }
  }, [user, pathname])
  return user ? unread : 0
}

function Footer() {
  const { user } = useAuth()
  return (
    <footer className="bg-slate-900 text-slate-300">
      <div className="mx-auto grid grid-cols-1 max-w-6xl gap-10 px-4 pb-28 pt-12 md:grid-cols-[1.4fr_1fr_1fr] md:pb-12">
        <div>
          <Link to="/" className="font-display flex items-center gap-2 text-lg font-bold text-white">
            <img src="/favicon.svg" alt="" className="size-8" />
            {APP_NAME}
          </Link>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
            La plateforme qui met en relation les clients et les artisans de confiance. Chaque avis provient d'une
            prestation réellement effectuée : la réputation se gagne, elle ne s'achète pas.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-slate-800 px-3 py-1.5 text-xs font-semibold text-emerald-300">
            Avis vérifiés · Artisans contrôlés · 100 % gratuit
          </p>
        </div>
        <nav aria-label="Liens de la plateforme">
          <p className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">Plateforme</p>
          <ul className="space-y-2.5 text-sm">
            <li><Link to="/artisans" className="hover:text-white">Trouver un artisan</Link></li>
            <li><Link to="/classement" className="hover:text-white">Classement des meilleurs artisans</Link></li>
            <li><Link to="/inscription?role=ARTISAN" className="hover:text-white">Devenir artisan partenaire</Link></li>
            <li><Link to="/inscription" className="hover:text-white">Créer un compte</Link></li>
            {user?.role === 'ADMIN' && <li><Link to="/admin" className="hover:text-white">Administration</Link></li>}
          </ul>
        </nav>
        <nav aria-label="Liens d'aide">
          <p className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">Aide & confiance</p>
          <ul className="space-y-2.5 text-sm">
            <li><Link to="/#questions" className="hover:text-white">Questions fréquentes</Link></li>
            <li><Link to="/cgu" className="hover:text-white">Conditions d'utilisation</Link></li>
            <li><Link to="/confidentialite" className="hover:text-white">Politique de confidentialité</Link></li>
            <li><a href="mailto:contact@proxiservice.app" className="hover:text-white">contact@proxiservice.app</a></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-slate-800 py-5 pb-24 md:pb-5">
        <p className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-slate-500">
          <span>© 2026 {APP_NAME} — Projet de licence. Des artisans fiables, notés par leurs clients.</span>
          <span>Fait pour valoriser l'artisanat local.</span>
        </p>
      </div>
    </footer>
  )
}

function ThemeToggle() {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem('proxiservice.theme')
    return saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches
  })
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('proxiservice.theme', dark ? 'dark' : 'light')
  }, [dark])
  return (
    <button
      onClick={() => setDark(!dark)}
      aria-label={dark ? 'Passer en mode clair' : 'Passer en mode sombre'}
      title={dark ? 'Mode clair' : 'Mode sombre'}
      className="rounded-full p-2 text-slate-600 hover:bg-slate-100"
    >
      {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </button>
  )
}

function CompareBar() {
  const { items, clear } = useCompare()
  if (!items.length) return null
  return (
    <div className="fixed inset-x-0 bottom-[4.5rem] z-40 flex justify-center px-4 md:bottom-6">
      <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 py-2 pl-4 pr-2 shadow-xl backdrop-blur">
        <Scale className="size-4 text-emerald-700" />
        <span className="text-sm font-semibold text-slate-800">
          {items.length} artisan{items.length > 1 ? 's' : ''}
        </span>
        <Button as={Link} to="/comparer" size="sm">Comparer</Button>
        <button
          type="button"
          onClick={clear}
          aria-label="Vider la comparaison"
          className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  )
}

export default function Layout() {
  const { user } = useAuth()
  const unread = useUnread(user)
  const items = NAV[user?.role || 'VISITOR']

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 md:gap-6">
          <Link to={homeFor(user)} className="font-display flex shrink-0 items-center gap-2 text-base font-bold tracking-tight text-slate-900 sm:text-lg">
            <img src="/favicon.svg" alt="" className="size-8" />
            {APP_NAME}
          </Link>
          <nav className="hidden flex-1 items-center gap-1 md:flex" aria-label="Navigation principale">
            {items.filter(([to]) => !['/compte', '/connexion'].includes(to)).map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                end={EXACT.includes(to)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600 hover:bg-slate-100'}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <>
                <Link to="/notifications" aria-label={`Notifications (${unread} non lues)`} className="relative rounded-full p-2 text-slate-600 hover:bg-slate-100">
                  <Bell className="size-6" />
                  {unread > 0 && (
                    <span className="absolute right-0.5 top-0.5 flex min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-xs font-bold text-white">
                      {unread > 9 ? '9+' : unread}
                    </span>
                  )}
                </Link>
                <Link to="/compte" aria-label="Mon compte" className="rounded-full">
                  <Avatar name={user.full_name} src={user.photo} size="size-9" text="text-sm" />
                </Link>
              </>
            ) : (
              <>
                <span className="hidden sm:inline-flex"><Button as={Link} to="/connexion" variant="ghost" size="sm">Connexion</Button></span>
                <Button as={Link} to="/inscription" size="sm">S'inscrire</Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 md:pb-16">
        <Outlet />
      </main>

      <Footer />

      <CompareBar />

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Navigation mobile">
        <div className="mx-auto flex max-w-lg">
          {items.map(([to, label, Icon]) => (
            <NavLink
              key={to}
              to={to}
              end={EXACT.includes(to)}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold ${isActive ? 'text-emerald-700' : 'text-slate-500'}`
              }
            >
              <Icon className="size-6" />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
