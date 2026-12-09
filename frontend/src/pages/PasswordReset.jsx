import { KeyRound, MailCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { Button, Card, ErrorBox, Field } from '../components/ui'
import { errorMessage, post } from '../lib/api'
import { useAuth } from '../lib/auth'
import { usePageTitle } from '../lib/usePageTitle'

export function ForgotPassword() {
  usePageTitle('Mot de passe oublié')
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
            <h1 className="text-xl font-bold text-slate-900">Vérifiez votre boîte mail</h1>
            <p className="mt-2 text-sm text-slate-600">{state.done.detail}</p>
            {state.done.dev_link && (
              <p className="mt-3 break-all rounded-xl bg-amber-50 p-3 text-left text-xs text-amber-900">
                Mode démonstration — cliquez ici : <Link to={state.done.dev_link.replace(window.location.origin, '')} className="font-bold underline">{state.done.dev_link}</Link>
              </p>
            )}
            <Button as={Link} to="/connexion" variant="secondary" className="mt-5 w-full">Retour à la connexion</Button>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-slate-900">Mot de passe oublié</h1>
            <p className="mb-6 mt-1 text-sm text-slate-500">
              Entrez le numéro de téléphone ou l'e-mail de votre compte. Un lien de réinitialisation sera envoyé à l'e-mail associé.
            </p>
            <form onSubmit={submit} className="space-y-4">
              <Field label="Téléphone ou e-mail" required value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
              <ErrorBox>{state.error}</ErrorBox>
              <Button type="submit" size="lg" loading={state.loading} className="w-full">Envoyer le lien</Button>
            </form>
          </>
        )}
      </Card>
    </div>
  )
}

export function ResetPassword() {
  usePageTitle('Nouveau mot de passe')
  const { user } = useAuth()
  const [params] = useSearchParams()
  const [passwords, setPasswords] = useState({ new_password: '', confirm: '' })
  const [state, setState] = useState({ loading: false, error: '', done: false })

  if (user) return <Navigate to="/" replace />
  const missing = !params.get('uid') || !params.get('token')

  const submit = (event) => {
    event.preventDefault()
    if (passwords.new_password !== passwords.confirm) return setState({ loading: false, error: 'Les deux mots de passe ne correspondent pas.', done: false })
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
            <h1 className="text-xl font-bold text-slate-900">Mot de passe modifié</h1>
            <Button as={Link} to="/connexion" size="lg" className="mt-5 w-full">Se connecter</Button>
          </div>
        ) : missing ? (
          <ErrorBox>Lien incomplet ou invalide. <Link to="/mot-de-passe-oublie" className="font-bold underline">Refaire une demande</Link></ErrorBox>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-slate-900">Nouveau mot de passe</h1>
            <p className="mb-6 mt-1 text-sm text-slate-500">Choisissez un mot de passe de 8 caractères minimum.</p>
            <form onSubmit={submit} className="space-y-4">
              <Field label="Nouveau mot de passe" required type="password" autoComplete="new-password" minLength={8} value={passwords.new_password} onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })} />
              <Field label="Confirmation" required type="password" autoComplete="new-password" minLength={8} value={passwords.confirm} onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })} />
              <ErrorBox>{state.error}</ErrorBox>
              <Button type="submit" size="lg" loading={state.loading} className="w-full">Enregistrer</Button>
            </form>
          </>
        )}
      </Card>
    </div>
  )
}
