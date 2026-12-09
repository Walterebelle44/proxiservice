import { Hammer, User } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Card, ErrorBox, Field } from '../components/ui'
import ZonePicker from '../components/ZonePicker'
import { errorMessage, useFetch } from '../lib/api'
import { usePageTitle } from '../lib/usePageTitle'
import { homeFor, useAuth } from '../lib/auth'

const ROLES = [
  ['CLIENT', User, 'role_client'],
  ['ARTISAN', Hammer, 'role_artisan'],
]

export default function Register() {
  const { t } = useTranslation()
  usePageTitle(t('register.title'))
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const categories = useFetch('/categories/')
  const [form, setForm] = useState({
    role: params.get('role') === 'ARTISAN' ? 'ARTISAN' : 'CLIENT',
    first_name: '', last_name: '', phone: '', email: '', password: '', categories: [], consent: false,
  })
  const [loc, setLoc] = useState({})
  const [state, setState] = useState({ loading: false, error: '' })
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value })
  const isArtisan = form.role === 'ARTISAN'

  if (user && !state.loading) return <Navigate to={homeFor(user)} replace />

  const toggleCategory = (id) =>
    setForm({ ...form, categories: form.categories.includes(id) ? form.categories.filter((c) => c !== id) : [...form.categories, id] })

  const submit = (event) => {
    event.preventDefault()
    if (isArtisan && !form.categories.length) return setState({ loading: false, error: t('register.err_trade') })
    if (isArtisan && !(loc.zone_city && loc.zone_district)) return setState({ loading: false, error: t('register.err_zone') })
    const { categories: chosen, ...values } = form
    setState({ loading: true, error: '' })
    return register(isArtisan ? { ...values, categories: chosen, ...loc } : values)
      .then((created) => navigate(created.role === 'ARTISAN' ? '/artisan/profil' : '/', { replace: true }))
      .catch((error) => setState({ loading: false, error: errorMessage(error) }))
  }

  return (
    <div className="mx-auto max-w-lg">
      <Card className="p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">{t('register.title')}</h1>
        <p className="mb-5 mt-1 text-sm text-slate-500">{t('register.sub')}</p>

        <div className="mb-5 grid grid-cols-2 gap-3" role="radiogroup" aria-label={t('register.account_type')}>
          {ROLES.map(([role, Icon, key]) => (
            <button
              key={role}
              type="button"
              role="radio"
              aria-checked={form.role === role}
              onClick={() => setForm({ ...form, role })}
              className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-4 text-sm font-semibold transition ${
                form.role === role ? 'border-emerald-700 bg-emerald-50 text-emerald-900' : 'border-slate-200 text-slate-600 hover:border-slate-300'
              }`}
            >
              <Icon className="size-7" />
              {t(`register.${key}`)}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={t('register.first_name')} required autoComplete="given-name" value={form.first_name} onChange={set('first_name')} />
            <Field label={t('register.last_name')} required autoComplete="family-name" value={form.last_name} onChange={set('last_name')} />
          </div>
          <Field label={t('register.phone')} required type="tel" autoComplete="tel" placeholder="Ex. 97000000" hint={t('register.phone_hint')} value={form.phone} onChange={set('phone')} />
          <Field label={t('register.email')} type="email" autoComplete="email" value={form.email} onChange={set('email')} />
          <Field label={t('register.password')} required type="password" autoComplete="new-password" minLength={8} hint={t('register.password_hint')} value={form.password} onChange={set('password')} />

          {isArtisan && (
            <>
              <fieldset>
                <legend className="mb-1.5 text-sm font-medium text-slate-700">{t('register.trade')}</legend>
                <div className="flex flex-wrap gap-2">
                  {categories.data?.map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      aria-pressed={form.categories.includes(category.id)}
                      onClick={() => toggleCategory(category.id)}
                      className={`rounded-full border px-4 py-2 text-sm font-semibold ${
                        form.categories.includes(category.id) ? 'border-emerald-700 bg-emerald-700 text-white' : 'border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      {category.name}
                    </button>
                  ))}
                </div>
              </fieldset>
              <ZonePicker onChange={setLoc} />
              <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{t('register.artisan_notice')}</p>
            </>
          )}

          <label className="flex items-start gap-2 text-sm text-slate-600">
            <input type="checkbox" required className="mt-0.5 size-4 accent-emerald-700" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} />
            {t('register.consent')}
          </label>

          <ErrorBox>{state.error}</ErrorBox>
          <Button type="submit" size="lg" loading={state.loading} className="w-full">{t('register.submit')}</Button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-600">
          {t('register.already')} <Link to="/connexion" className="font-semibold text-emerald-700 hover:underline">{t('auth.sign_in')}</Link>
        </p>
      </Card>
    </div>
  )
}
