import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import { AppProviders, Button, Empty, ErrorBoundary, Spinner } from './components/ui'
import { AuthProvider, homeFor, useAuth } from './lib/auth'
import { CompareProvider } from './lib/compare'
import { usePageTitle } from './lib/usePageTitle'
import Account from './pages/Account'
import ArtisanDashboard from './pages/ArtisanDashboard'
import ArtisanDetail from './pages/ArtisanDetail'
import ArtisanProfileEdit from './pages/ArtisanProfileEdit'
import ArtisanReviews from './pages/ArtisanReviews'
import Artisans from './pages/Artisans'
import Compare from './pages/Compare'
import Favorites from './pages/Favorites'
import Home from './pages/Home'
import { PrivacyPage, TermsPage } from './pages/Legal'
import Login from './pages/Login'
import { ForgotPassword, ResetPassword } from './pages/PasswordReset'
import NewRequest from './pages/NewRequest'
import Notifications from './pages/Notifications'
import Ranking from './pages/Ranking'
import Register from './pages/Register'
import RequestDetail from './pages/RequestDetail'
import Requests from './pages/Requests'
import AdminArtisans from './pages/admin/AdminArtisans'
import AdminCatalog from './pages/admin/AdminCatalog'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminReports from './pages/admin/AdminReports'
import AdminUsers from './pages/admin/AdminUsers'

function Protected({ roles, children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Spinner />
  if (!user) return <Navigate to="/connexion" state={{ from: location.pathname }} replace />
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user)} replace />
  return children
}

function NotFound() {
  const { t } = useTranslation()
  usePageTitle(t('notfound.title'))
  return (
    <Empty title={t('notfound.title')} action={<Button as={Link} to="/">{t('notfound.back')}</Button>}>
      {t('notfound.body')}
    </Empty>
  )
}

const guard = (element, ...roles) => <Protected roles={roles.length ? roles : null}>{element}</Protected>

function Boundary({ children }) {
  const { pathname } = useLocation()
  return <ErrorBoundary key={pathname}>{children}</ErrorBoundary>
}

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    let anchor = null
    try {
      anchor = hash && document.getElementById(decodeURIComponent(hash.slice(1)))
    } catch {
      anchor = null
    }
    if (anchor) anchor.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <AppProviders>
        <CompareProvider>
        <Boundary>
          <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="artisans" element={<Artisans />} />
            <Route path="artisans/:id" element={<ArtisanDetail />} />
            <Route path="comparer" element={<Compare />} />
            <Route path="artisans/:id/demande" element={guard(<NewRequest />, 'CLIENT')} />
            <Route path="classement" element={<Ranking />} />
            <Route path="connexion" element={<Login />} />
            <Route path="inscription" element={<Register />} />
            <Route path="mot-de-passe-oublie" element={<ForgotPassword />} />
            <Route path="reinitialiser" element={<ResetPassword />} />
            <Route path="cgu" element={<TermsPage />} />
            <Route path="confidentialite" element={<PrivacyPage />} />
            <Route path="demandes" element={guard(<Requests />, 'CLIENT', 'ARTISAN')} />
            <Route path="demandes/:id" element={guard(<RequestDetail />, 'CLIENT', 'ARTISAN')} />
            <Route path="favoris" element={guard(<Favorites />, 'CLIENT')} />
            <Route path="notifications" element={guard(<Notifications />)} />
            <Route path="compte" element={guard(<Account />)} />
            <Route path="artisan" element={guard(<ArtisanDashboard />, 'ARTISAN')} />
            <Route path="artisan/profil" element={guard(<ArtisanProfileEdit />, 'ARTISAN')} />
            <Route path="artisan/avis" element={guard(<ArtisanReviews />, 'ARTISAN')} />
            <Route path="admin" element={guard(<AdminDashboard />, 'ADMIN')} />
            <Route path="admin/artisans" element={guard(<AdminArtisans />, 'ADMIN')} />
            <Route path="admin/utilisateurs" element={guard(<AdminUsers />, 'ADMIN')} />
            <Route path="admin/catalogue" element={guard(<AdminCatalog />, 'ADMIN')} />
            <Route path="admin/signalements" element={guard(<AdminReports />, 'ADMIN')} />
            <Route path="*" element={<NotFound />} />
          </Route>
          </Routes>
        </Boundary>
        </CompareProvider>
        </AppProviders>
      </BrowserRouter>
    </AuthProvider>
  )
}
