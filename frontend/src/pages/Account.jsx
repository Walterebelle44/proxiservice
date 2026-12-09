import { Camera, LogOut } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { Avatar, Button, Card, ErrorBox, Field, Modal, PageTitle } from '../components/ui'
import { del, errorMessage, patch, post, toFormData } from '../lib/api'
import { useAuth } from '../lib/auth'
import { compressImage } from '../lib/constants'
import { usePageTitle } from '../lib/usePageTitle'

const ROLE_KEYS = { CLIENT: 'CLIENT', ARTISAN: 'ARTISAN', ADMIN: 'ADMIN' }

function useSubmit() {
  const [state, setState] = useState({ loading: false, error: '', success: '' })
  const run = (promise, success) => {
    setState({ loading: true, error: '', success: '' })
    return promise
      .then((result) => {
        setState({ loading: false, error: '', success })
        return result
      })
      .catch((error) => setState({ loading: false, error: errorMessage(error), success: '' }))
  }
  return [state, run]
}

function Feedback({ state }) {
  return (
    <>
      <ErrorBox>{state.error}</ErrorBox>
      {state.success && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{state.success}</p>}
    </>
  )
}

export default function Account() {
  const { t } = useTranslation()
  usePageTitle(t('account.title'))
  const { user, setUser, logout } = useAuth()
  const navigate = useNavigate()
  const [profile, setProfile] = useState({ first_name: user.first_name, last_name: user.last_name, email: user.email })
  const [passwords, setPasswords] = useState({ current_password: '', new_password: '' })
  const [profileState, runProfile] = useSubmit()
  const [passwordState, runPassword] = useSubmit()
  const [deleteState, runDelete] = useSubmit()
  const [confirming, setConfirming] = useState(false)

  const saveProfile = (event) => {
    event.preventDefault()
    runProfile(patch('/me/', profile), t('account.profile_saved')).then((updated) => updated && setUser(updated))
  }

  const changePhoto = async (event) => {
    const [file] = event.target.files
    if (!file) return
    const photo = await compressImage(file, 512)
    runProfile(patch('/me/', toFormData({ photo })), t('account.photo_saved')).then((updated) => updated && setUser(updated))
  }

  const changePassword = (event) => {
    event.preventDefault()
    runPassword(post('/auth/password/', passwords), t('account.password_saved')).then((ok) => ok && setPasswords({ current_password: '', new_password: '' }))
  }

  const leave = () => {
    logout()
    navigate('/')
  }

  const deleteAccount = () => runDelete(del('/me/').then(() => true), '').then((ok) => ok && leave())

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <PageTitle title={t('account.title')} />

      <Card className="flex items-center gap-4">
        <label className="relative" aria-label={t('account.change_photo')}>
          <Avatar name={user.full_name} src={user.photo} size="size-20" text="text-2xl" />
          <span className="absolute -bottom-1 -right-1 rounded-full bg-emerald-700 p-1.5 text-white ring-2 ring-white"><Camera className="size-4" /></span>
          <input type="file" accept="image/*" className="sr-only" onChange={changePhoto} />
        </label>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold text-slate-900">{user.full_name}</p>
          <p className="text-sm text-slate-500">{t(`account.roles.${ROLE_KEYS[user.role]}`)} · {user.phone}</p>
        </div>
        <Button variant="secondary" size="sm" onClick={leave}><LogOut className="size-4" /> <span className="hidden sm:inline">{t('nav.logout')}</span></Button>
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-bold text-slate-900">{t('account.info')}</h2>
        <form onSubmit={saveProfile} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={t('auth.first_name')} required value={profile.first_name} onChange={(e) => setProfile({ ...profile, first_name: e.target.value })} />
            <Field label={t('auth.last_name')} required value={profile.last_name} onChange={(e) => setProfile({ ...profile, last_name: e.target.value })} />
          </div>
          <Field label={t('auth.email')} type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
          <Feedback state={profileState} />
          <Button type="submit" loading={profileState.loading}>{t('common.save')}</Button>
        </form>
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-bold text-slate-900">{t('account.password')}</h2>
        <form onSubmit={changePassword} className="space-y-4">
          <Field label={t('account.current_password')} required type="password" autoComplete="current-password" value={passwords.current_password} onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })} />
          <Field label={t('auth.new_password')} required type="password" autoComplete="new-password" minLength={8} value={passwords.new_password} onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })} />
          <Feedback state={passwordState} />
          <Button type="submit" variant="secondary" loading={passwordState.loading}>{t('account.change_password')}</Button>
        </form>
      </Card>

      {user.role !== 'ADMIN' && (
        <Card>
          <h2 className="text-lg font-bold text-slate-900">{t('account.delete')}</h2>
          <p className="mb-4 mt-1 text-sm text-slate-600">
            {t('account.delete_warn')}
          </p>
          <Button variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => setConfirming(true)}>{t('account.delete')}</Button>
        </Card>
      )}

      {confirming && (
        <Modal title={t('account.delete_confirm')} onClose={() => setConfirming(false)}>
          <p className="mb-4 text-sm text-slate-600">{t('account.delete_final')}</p>
          <ErrorBox className="mb-4">{deleteState.error}</ErrorBox>
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setConfirming(false)}>{t('account.keep')}</Button>
            <Button variant="danger" className="flex-1" loading={deleteState.loading} onClick={deleteAccount}>{t('common.delete')}</Button>
          </div>
        </Modal>
      )}
    </div>
  )
}
