import { FileText, UserCheck } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Avatar, Button, Card, Empty, ErrorBox, Field, Loadable, Modal, PageTitle, PhotoGrid, Tabs } from '../../components/ui'
import { errorMessage, post, useFetch } from '../../lib/api'
import { documentKinds, formatDate } from '../../lib/constants'
import { countryName } from '../../lib/countries'
import { usePageTitle } from '../../lib/usePageTitle'

function RejectModal({ artisan, onClose, onDone }) {
  const { t } = useTranslation()
  const [reason, setReason] = useState('')
  const [state, setState] = useState({ loading: false, error: '' })
  const submit = (event) => {
    event.preventDefault()
    setState({ loading: true, error: '' })
    post(`/admin/artisans/${artisan.id}/reject/`, { reason })
      .then(onDone)
      .catch((error) => setState({ loading: false, error: errorMessage(error) }))
  }
  return (
    <Modal title={t('admin.reject_title', { name: artisan.name })} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field as="textarea" rows={3} required label={t('admin.reject_reason')} placeholder={t('admin.reject_reason_ph')} value={reason} onChange={(e) => setReason(e.target.value)} />
        <ErrorBox>{state.error}</ErrorBox>
        <Button type="submit" variant="danger" loading={state.loading} className="w-full">{t('admin.reject_cta')}</Button>
      </form>
    </Modal>
  )
}

export default function AdminArtisans() {
  const { t } = useTranslation()
  usePageTitle(t('admin.artisans_title'))
  const [status, setStatus] = useState('PENDING')
  const artisans = useFetch(`/admin/artisans/?status=${status}`)
  const [rejecting, setRejecting] = useState(null)
  const [error, setError] = useState('')

  const remove = (id) => artisans.setData((list) => list.filter((item) => item.id !== id))
  const validate = (artisan) => {
    setError('')
    post(`/admin/artisans/${artisan.id}/validate/`)
      .then(() => remove(artisan.id))
      .catch((failure) => setError(errorMessage(failure)))
  }

  return (
    <div>
      <PageTitle title={t('admin.artisans_title')} subtitle={t('admin.artisans_subtitle')} />
      <Tabs tabs={[['PENDING', t('admin.tab_pending')], ['VALIDATED', t('admin.tab_validated')], ['REJECTED', t('admin.tab_rejected')]]} value={status} onChange={setStatus} />
      <ErrorBox className="mb-4">{error}</ErrorBox>
      <Loadable loading={artisans.loading} error={artisans.error}>
        {artisans.data?.length ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {artisans.data.map((artisan) => (
              <Card key={artisan.id}>
                <div className="flex items-start gap-3">
                  <Avatar name={artisan.name} src={artisan.photo} />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-900">{artisan.name}</p>
                    <p className="text-sm font-medium text-emerald-800">{artisan.categories.map((c) => c.name).join(' · ')}</p>
                    <p className="text-sm text-slate-500">{[artisan.zone.district, artisan.zone.city, countryName(artisan.zone.country)].filter(Boolean).join(', ')} · {artisan.phone}</p>
                    <p className="text-xs text-slate-400">{t('admin.joined', { date: formatDate(artisan.created_at) })} · {t('detail.years', { count: artisan.years_experience })}</p>
                  </div>
                </div>
                {artisan.specialties && <p className="mt-3 text-sm text-slate-700">{t('detail.specialties', { text: artisan.specialties })}</p>}
                {artisan.description && <p className="mt-1 line-clamp-3 text-sm text-slate-600">{artisan.description}</p>}

                <p className="mb-1.5 mt-4 text-sm font-semibold text-slate-900">{t('edit.documents')}</p>
                {artisan.documents.length ? (
                  <ul className="space-y-1.5 text-sm">
                    {artisan.documents.map((document) => (
                      <li key={document.id}>
                        <a href={document.file} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-medium text-emerald-700 hover:underline">
                          <FileText className="size-4" /> {documentKinds()[document.kind]} ({formatDate(document.created_at)})
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">{t('admin.no_docs')}</p>
                )}
                {artisan.portfolio.length > 0 && (
                  <div className="mt-3"><PhotoGrid photos={artisan.portfolio.slice(0, 4).map((item) => item.image)} className="grid-cols-4" /></div>
                )}
                {artisan.rejection_reason && <p className="mt-3 text-sm text-rose-700">{t('admin.rejected_reason', { reason: artisan.rejection_reason })}</p>}

                <div className="mt-4 flex gap-2">
                  {status !== 'VALIDATED' && <Button className="flex-1" onClick={() => validate(artisan)}>{t('admin.validate')}</Button>}
                  {status !== 'REJECTED' && <Button variant="secondary" className="flex-1" onClick={() => setRejecting(artisan)}>{status === 'VALIDATED' ? t('admin.unvalidate') : t('admin.reject')}</Button>}
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Empty icon={UserCheck} title={t('admin.no_artisans')} />
        )}
      </Loadable>
      {rejecting && (
        <RejectModal
          artisan={rejecting}
          onClose={() => setRejecting(null)}
          onDone={() => {
            remove(rejecting.id)
            setRejecting(null)
          }}
        />
      )}
    </div>
  )
}
