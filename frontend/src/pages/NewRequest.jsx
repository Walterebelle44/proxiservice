import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'
import { Avatar, Button, Card, ErrorBox, Field, FilePicker, Loadable, Rating } from '../components/ui'
import { errorMessage, post, toFormData, useFetch } from '../lib/api'
import { compressImage } from '../lib/constants'
import { usePageTitle } from '../lib/usePageTitle'

export default function NewRequest() {
  const { t } = useTranslation()
  usePageTitle(t('request.new_title'))
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: artisan, loading, error } = useFetch(`/artisans/${id}/`)
  const [form, setForm] = useState({ category: '', description: '', address: '', desired_date: '', urgent: false })
  const [photos, setPhotos] = useState([])
  const [state, setState] = useState({ loading: false, error: '' })
  const [minDate] = useState(() => new Date().toISOString().slice(0, 10))
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value })

  const submit = async (event) => {
    event.preventDefault()
    setState({ loading: true, error: '' })
    try {
      const compressed = await Promise.all(photos.map((file) => compressImage(file)))
      const created = await post('/requests/', toFormData({
        ...form,
        artisan: id,
        category: form.category || artisan.categories[0].id,
        new_photos: compressed,
      }))
      navigate(`/demandes/${created.id}`, { replace: true })
    } catch (failure) {
      setState({ loading: false, error: errorMessage(failure) })
    }
  }

  return (
    <Loadable loading={loading} error={error}>
      {artisan && (
        <div className="mx-auto max-w-xl">
          <h1 className="mb-4 text-2xl font-bold text-slate-900">{t('request.new_title')}</h1>
          <Card className="mb-4 flex items-center gap-3 p-4">
            <Avatar name={artisan.name} src={artisan.photo} />
            <div>
              <p className="font-bold text-slate-900">{artisan.name}</p>
              <Rating value={artisan.rating_avg} count={artisan.review_count} />
            </div>
          </Card>
          <Card>
            <form onSubmit={submit} className="space-y-4">
              {artisan.categories.length > 1 && (
                <Field as="select" label={t('request.trade')} required value={form.category} onChange={set('category')}>
                  <option value="">{t('common.choose')}</option>
                  {artisan.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </Field>
              )}
              <Field as="textarea" rows={4} required label={t('request.describe')} placeholder={t('request.describe_ph')} value={form.description} onChange={set('description')} />
              <FilePicker label={t('request.photos')} files={photos} onChange={setPhotos} />
              <Field required label={t('request.address')} placeholder={t('request.address_ph')} hint={t('request.address_hint')} value={form.address} onChange={set('address')} />
              <Field type="date" label={t('request.date')} min={minDate} value={form.desired_date} onChange={set('desired_date')} />
              <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm">
                <input type="checkbox" className="size-4 accent-rose-600" checked={form.urgent} onChange={(e) => setForm({ ...form, urgent: e.target.checked })} />
                <span><span className="font-semibold text-slate-900">{t('request.urgent_label')}</span> {t('request.urgent_hint')}</span>
              </label>
              <ErrorBox>{state.error}</ErrorBox>
              <Button type="submit" size="lg" loading={state.loading} className="w-full">{t('request.send')}</Button>
              <p className="text-center text-xs text-slate-500">{t('request.expiry_hint')}</p>
            </form>
          </Card>
        </div>
      )}
    </Loadable>
  )
}
