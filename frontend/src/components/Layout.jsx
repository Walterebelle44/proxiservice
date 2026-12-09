import {
  Bell, ClipboardList, Flag, Globe, Heart, Home, LayoutDashboard, LogIn, Moon, Scale, Search, Star, Store, Sun, Tags,
  Trophy, User, UserCheck, Users, X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { api, patch } from '../lib/api'
import { homeFor, useAuth } from '../lib/auth'
import { useCompare } from '../lib/compare'
import { APP_NAME } from '../lib/constants'
import { Avatar, Button } from './ui'

const NAV = {
  VISITOR: [
    ['/', 'home', Home],
    ['/artisans', 'artisans', Search],
    ['/classement', 'ranking', Trophy],
    ['/connexion', 'login', LogIn],
  ],
  CLIENT: [
    ['/', 'home', Home],
    ['/artisans', 'search', Search],
    ['/demandes', 'requests', ClipboardList],
    ['/favoris', 'favorites', Heart],
    ['/compte', 'account', User],
  ],
  ARTISAN: [
    ['/artisan', 'dashboard', LayoutDashboard],
    ['/demandes', 'requests', ClipboardList],
    ['/artisan/profil', 'profile', Store],
    ['/artisan/avis', 'reviews', Star],
    ['/compte', 'account', User],
  ],
  ADMIN: [
    ['/admin', 'admin_dashboard', LayoutDashboard],
    ['/admin/artisans', 'admin_artisans', UserCheck],
    ['/admin/utilisateurs', 'admin_users', Users],
    ['/admin/catalogue', 'admin_catalog', Tags],
    ['/admin/signalements', 'admin_reports', Flag],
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
  const { t } = useTranslation()
  return (
    <footer className="bg-slate-900 text-slate-300">
      <div className="mx-auto grid grid-cols-1 max-w-6xl gap-10 px-4 pb-28 pt-12 md:grid-cols-[1.4fr_1fr_1fr] md:pb-12">
        <div>
          <Link to="/" className="font-display flex items-center gap-2 text-lg font-bold text-white">
            <img src="/favicon.svg" alt="" className="size-8" />
            {APP_NAME}
          </Link>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">{t('footer.tagline')}</p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-slate-800 px-3 py-1.5 text-xs font-semibold text-emerald-300">
            {t('footer.trust')}
          </p>
        </div>
        <nav aria-label={t('footer.platform_links')}>
          <p className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">{t('footer.platform')}</p>
          <ul className="space-y-2.5 text-sm">
            <li><Link to="/artisans" className="hover:text-white">{t('footer.find_artisan')}</Link></li>
            <li><Link to="/classement" className="hover:text-white">{t('footer.ranking')}</Link></li>
            <li><Link to="/inscription?role=ARTISAN" className="hover:text-white">{t('footer.become_artisan')}</Link></li>
            <li><Link to="/inscription" className="hover:text-white">{t('footer.create_account')}</Link></li>
            {user?.role === 'ADMIN' && <li><Link to="/admin" className="hover:text-white">{t('footer.admin')}</Link></li>}
          </ul>
        </nav>
        <nav aria-label={t('footer.help_links')}>
          <p className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">{t('footer.help')}</p>
          <ul className="space-y-2.5 text-sm">
            <li><Link to="/#questions" className="hover:text-white">{t('footer.faq')}</Link></li>
            <li><Link to="/cgu" className="hover:text-white">{t('footer.terms')}</Link></li>
            <li><Link to="/confidentialite" className="hover:text-white">{t('footer.privacy')}</Link></li>
            <li><a href="mailto:contact@proxiservice.app" className="hover:text-white">contact@proxiservice.app</a></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-slate-800 py-5 pb-24 md:pb-5">
        <p className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-slate-500">
          <span>{t('footer.copyright', { app: APP_NAME })}</span>
          <span>{t('footer.made_for')}</span>
        </p>
      </div>
    </footer>
  )
}

function ThemeToggle() {
  const { t } = useTranslation()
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
      aria-label={dark ? t('theme.to_light') : t('theme.to_dark')}
      title={dark ? t('theme.light') : t('theme.dark')}
      className="rounded-full p-2 text-slate-600 hover:bg-slate-100"
    >
      {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </button>
  )
}

function LanguageToggle() {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const next = i18n.language?.startsWith('fr') ? 'en' : 'fr'
  const switchLanguage = () => {
    i18n.changeLanguage(next)
    if (user) patch('/me/', { language: next }).catch(() => {})
  }
  return (
    <button
      onClick={switchLanguage}
      aria-label={t('language.switch')}
      title={t('language.switch')}
      className="inline-flex items-center gap-1 rounded-full p-2 text-slate-600 hover:bg-slate-100"
    >
      <Globe className="size-5" />
      <span className="text-xs font-bold uppercase">{next}</span>
    </button>
  )
}

function CompareBar() {
  const { t } = useTranslation()
  const { items, clear } = useCompare()
  if (!items.length) return null
  return (
    <div className="fixed inset-x-0 bottom-[4.5rem] z-40 flex justify-center px-4 md:bottom-6">
      <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 py-2 pl-4 pr-2 shadow-xl backdrop-blur">
        <Scale className="size-4 text-emerald-700" />
        <span className="text-sm font-semibold text-slate-800">{t('compare.bar', { count: items.length })}</span>
        <Button as={Link} to="/comparer" size="sm">{t('compare.compare')}</Button>
        <button
          type="button"
          onClick={clear}
          aria-label={t('compare.clear')}
          className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  )
}

export default function Layout() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { pathname } = useLocation()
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
          <nav className="hidden flex-1 items-center gap-1 md:flex" aria-label={t('nav.main_nav')}>
            {items.filter(([to]) => !['/compte', '/connexion'].includes(to)).map(([to, key]) => (
              <NavLink
                key={to}
                to={to}
                end={EXACT.includes(to)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600 hover:bg-slate-100'}`
                }
              >
                {t(`nav.${key}`)}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle />
            {user ? (
              <>
                <Link to="/notifications" aria-label={t('nav.notifications_unread', { count: unread })} className="group relative rounded-full p-2 text-slate-600 hover:bg-slate-100">
                  <Bell className={`size-6 ${unread > 0 ? 'group-hover:animate-ring' : ''}`} />
                  {unread > 0 && (
                    <span className="animate-pop-in absolute right-0.5 top-0.5 flex min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-xs font-bold text-white">
                      {unread > 9 ? '9+' : unread}
                    </span>
                  )}
                </Link>
                <Link to="/compte" aria-label={t('nav.my_account')} className="rounded-full">
                  <Avatar name={user.full_name} src={user.photo} size="size-9" text="text-sm" />
                </Link>
              </>
            ) : (
              <>
                <span className="hidden sm:inline-flex"><Button as={Link} to="/connexion" variant="ghost" size="sm">{t('nav.login')}</Button></span>
                <Button as={Link} to="/inscription" size="sm">{t('nav.register')}</Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 md:pb-16">
        <div key={pathname} className="animate-fade-in">
          <Outlet />
        </div>
      </main>

      <Footer />

      <CompareBar />

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden" aria-label={t('nav.mobile_nav')}>
        <div className="mx-auto flex max-w-lg">
          {items.map(([to, key, Icon]) => (
            <NavLink
              key={to}
              to={to}
              end={EXACT.includes(to)}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold ${isActive ? 'text-emerald-700' : 'text-slate-500'}`
              }
            >
              <Icon className="size-6" />
              {t(`nav.${key}`)}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
