import { KeyRound, MailCheck } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { Button, Card, ErrorBox, Field } from '../components/ui'
import { errorMessage, post } from '../lib/api'
import { useAuth } from '../lib/auth'
import { usePageTitle } from '../lib/usePageTitle'

export function ForgotPassword() {
  const { t } = useTranslation()
  usePageTitle(t('password.forgot_title'))
  const { user } = useAuth()
  const [identifier, setIdentifier] = useState('')
  const [state, setState] = useState({ loading: false, error: '', done: null })

  if (user) return <Navigate to="/" replace />

  const submit = (event) => {
    event.preventDefault()
    setState({ loading: true, error: '', done: null })
    post('/auth/forgot-password/', { identifier, origin: window.location.origin })
      .then((data) => setState({ loading: false, error: '', done: data }))
      .catch((error) => setState({ loading: false, error: errorMessage(error), done: null }))
  }

  return (
    <div className="mx-auto max-w-md">
      <Card className="p-6 sm:p-8">
        {state.done ? (
          <div className="text-center">
            <MailCheck className="mx-auto mb-3 size-12 text-emerald-600" />
            <h1 className="text-xl font-bold text-slate-900">{t('password.check_mail')}</h1>
            <p className="mt-2 text-sm text-slate-600">{state.done.detail}</p>
            {state.done.dev_link && (
              <p className="mt-3 break-all rounded-xl bg-amber-50 p-3 text-left text-xs text-amber-900">
                {t('password.demo_note')} <Link to={state.done.dev_link.replace(window.location.origin, '')} className="font-bold underline">{state.done.dev_link}</Link>
              </p>
            )}
            <Button as={Link} to="/connexion" variant="secondary" className="mt-5 w-full">{t('password.back_login')}</Button>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-slate-900">{t('password.forgot_title')}</h1>
            <p className="mb-6 mt-1 text-sm text-slate-500">{t('password.forgot_help')}</p>
            <form onSubmit={submit} className="space-y-4">
              <Field label={t('auth.identifier')} required value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
              <ErrorBox>{state.error}</ErrorBox>
              <Button type="submit" size="lg" loading={state.loading} className="w-full">{t('password.send_link')}</Button>
            </form>
          </>
        )}
      </Card>
    </div>
  )
}

export function ResetPassword() {
  const { t } = useTranslation()
  usePageTitle(t('password.new_title'))
  const { user } = useAuth()
  const [params] = useSearchParams()
  const [passwords, setPasswords] = useState({ new_password: '', confirm: '' })
  const [state, setState] = useState({ loading: false, error: '', done: false })

  if (user) return <Navigate to="/" replace />
  const missing = !params.get('uid') || !params.get('token')

  const submit = (event) => {
    event.preventDefault()
    if (passwords.new_password !== passwords.confirm) return setState({ loading: false, error: t('password.mismatch'), done: false })
    setState({ loading: true, error: '', done: false })
    return post('/auth/reset-password/', { uid: params.get('uid'), token: params.get('token'), new_password: passwords.new_password })
      .then(() => setState({ loading: false, error: '', done: true }))
      .catch((error) => setState({ loading: false, error: errorMessage(error), done: false }))
  }

  return (
    <div className="mx-auto max-w-md">
      <Card className="p-6 sm:p-8">
        {state.done ? (
          <div className="text-center">
            <KeyRound className="mx-auto mb-3 size-12 text-emerald-600" />
            <h1 className="text-xl font-bold text-slate-900">{t('password.changed')}</h1>
            <Button as={Link} to="/connexion" size="lg" className="mt-5 w-full">{t('auth.sign_in')}</Button>
          </div>
        ) : missing ? (
          <ErrorBox>{t('password.invalid_link')} <Link to="/mot-de-passe-oublie" className="font-bold underline">{t('password.redo')}</Link></ErrorBox>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-slate-900">{t('password.new_title')}</h1>
            <p className="mb-6 mt-1 text-sm text-slate-500">{t('password.new_help')}</p>
            <form onSubmit={submit} className="space-y-4">
              <Field label={t('password.new_title')} required type="password" autoComplete="new-password" minLength={8} value={passwords.new_password} onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })} />
              <Field label={t('password.confirm_label')} required type="password" autoComplete="new-password" minLength={8} value={passwords.confirm} onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })} />
              <ErrorBox>{state.error}</ErrorBox>
              <Button type="submit" size="lg" loading={state.loading} className="w-full">{t('common.save')}</Button>
            </form>
          </>
        )}
      </Card>
    </div>
  )
}
