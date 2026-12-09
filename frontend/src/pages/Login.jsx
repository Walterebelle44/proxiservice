import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Button, Card, ErrorBox, Field } from '../components/ui'
import { errorMessage } from '../lib/api'
import { usePageTitle } from '../lib/usePageTitle'
import { homeFor, useAuth } from '../lib/auth'

export default function Login() {
  const { t } = useTranslation()
  usePageTitle(t('auth.login_title'))
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const from = useLocation().state?.from
  const [form, setForm] = useState({ identifier: '', password: '' })
  const [state, setState] = useState({ loading: false, error: '' })

  if (user && !state.loading) return <Navigate to={from || homeFor(user)} replace />

  const submit = (event) => {
    event.preventDefault()
    setState({ loading: true, error: '' })
    login(form.identifier, form.password)
      .then((logged) => navigate(from || homeFor(logged), { replace: true }))
      .catch((error) => setState({ loading: false, error: errorMessage(error) }))
  }

  return (
    <div className="mx-auto max-w-md">
      <Card className="p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">{t('auth.login_title')}</h1>
        <p className="mb-6 mt-1 text-sm text-slate-500">{t('auth.login_sub')}</p>
        <form onSubmit={submit} className="space-y-4">
          <Field label={t('auth.identifier')} required autoComplete="username" placeholder="Ex. 97000001" value={form.identifier} onChange={(e) => setForm({ ...form, identifier: e.target.value })} />
          <Field label={t('auth.password')} required type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <p className="text-right">
            <Link to="/mot-de-passe-oublie" className="text-sm font-semibold text-emerald-700 hover:underline">{t('auth.forgot')}</Link>
          </p>
          <ErrorBox>{state.error}</ErrorBox>
          <Button type="submit" size="lg" loading={state.loading} className="w-full">{t('auth.sign_in')}</Button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-600">
          {t('auth.no_account')} <Link to="/inscription" className="font-semibold text-emerald-700 hover:underline">{t('auth.create_account')}</Link>
        </p>
      </Card>
    </div>
  )
}
