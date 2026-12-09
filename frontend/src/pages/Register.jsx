import { Hammer, User } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Card, ErrorBox, Field } from '../components/ui'
import ZonePicker from '../components/ZonePicker'
import { errorMessage, useFetch } from '../lib/api'
import { usePageTitle } from '../lib/usePageTitle'
import { homeFor, useAuth } from '../lib/auth'

const ROLES = [
  ['CLIENT', User, 'Je cherche un artisan'],
  ['ARTISAN', Hammer, 'Je suis artisan'],
]

export default function Register() {
  usePageTitle('Créer un compte')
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
    if (isArtisan && !form.categories.length) return setState({ loading: false, error: 'Choisissez au moins un métier.' })
    if (isArtisan && !(loc.zone_city && loc.zone_district)) return setState({ loading: false, error: 'Choisissez votre pays, votre ville et votre quartier.' })
    const { categories: chosen, ...values } = form
    setState({ loading: true, error: '' })
    return register(isArtisan ? { ...values, categories: chosen, ...loc } : values)
      .then((created) => navigate(created.role === 'ARTISAN' ? '/artisan/profil' : '/', { replace: true }))
      .catch((error) => setState({ loading: false, error: errorMessage(error) }))
  }

  return (
    <div className="mx-auto max-w-lg">
      <Card className="p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">Créer un compte</h1>
        <p className="mb-5 mt-1 text-sm text-slate-500">L'inscription est gratuite.</p>

        <div className="mb-5 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Type de compte">
          {ROLES.map(([role, Icon, label]) => (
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
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Prénom" required autoComplete="given-name" value={form.first_name} onChange={set('first_name')} />
            <Field label="Nom" required autoComplete="family-name" value={form.last_name} onChange={set('last_name')} />
          </div>
          <Field label="Téléphone" required type="tel" autoComplete="tel" placeholder="Ex. 97000000" hint="Il servira d'identifiant de connexion." value={form.phone} onChange={set('phone')} />
          <Field label="E-mail" type="email" autoComplete="email" value={form.email} onChange={set('email')} />
          <Field label="Mot de passe" required type="password" autoComplete="new-password" minLength={8} hint="8 caractères minimum, pas uniquement des chiffres." value={form.password} onChange={set('password')} />

          {isArtisan && (
            <>
              <fieldset>
                <legend className="mb-1.5 text-sm font-medium text-slate-700">Votre métier</legend>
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
              <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                Après l'inscription, complétez votre profil et ajoutez une pièce d'identité. Votre profil sera visible des clients après validation par l'administrateur.
              </p>
            </>
          )}

          <label className="flex items-start gap-2 text-sm text-slate-600">
            <input type="checkbox" required className="mt-0.5 size-4 accent-emerald-700" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} />
            J'accepte les conditions d'utilisation et le traitement de mes données pour le fonctionnement du service.
          </label>

          <ErrorBox>{state.error}</ErrorBox>
          <Button type="submit" size="lg" loading={state.loading} className="w-full">Créer mon compte</Button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-600">
          Déjà inscrit ? <Link to="/connexion" className="font-semibold text-emerald-700 hover:underline">Se connecter</Link>
        </p>
      </Card>
    </div>
  )
}
