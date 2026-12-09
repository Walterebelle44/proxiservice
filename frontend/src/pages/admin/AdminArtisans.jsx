import { FileText, UserCheck } from 'lucide-react'
import { useState } from 'react'
import { Avatar, Button, Card, Empty, ErrorBox, Field, Loadable, Modal, PageTitle, PhotoGrid, Tabs } from '../../components/ui'
import { errorMessage, post, useFetch } from '../../lib/api'
import { DOCUMENT_KINDS, formatDate } from '../../lib/constants'
import { usePageTitle } from '../../lib/usePageTitle'

const TABS = [['PENDING', 'À valider'], ['VALIDATED', 'Validés'], ['REJECTED', 'Rejetés']]

function RejectModal({ artisan, onClose, onDone }) {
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
    <Modal title={`Rejeter le profil de ${artisan.name}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field as="textarea" rows={3} required label="Motif communiqué à l'artisan" placeholder="Ex. : pièce d'identité illisible" value={reason} onChange={(e) => setReason(e.target.value)} />
        <ErrorBox>{state.error}</ErrorBox>
        <Button type="submit" variant="danger" loading={state.loading} className="w-full">Rejeter le profil</Button>
      </form>
    </Modal>
  )
}

export default function AdminArtisans() {
  usePageTitle('Validation des artisans')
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
      <PageTitle title="Validation des artisans" subtitle="Contrôlez les justificatifs avant de rendre un profil visible des clients." />
      <Tabs tabs={TABS} value={status} onChange={setStatus} />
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
                    <p className="text-sm text-slate-500">{[artisan.zone.district, artisan.zone.city, artisan.zone.country].filter(Boolean).join(', ')} · {artisan.phone}</p>
                    <p className="text-xs text-slate-400">Inscrit le {formatDate(artisan.created_at)} · {artisan.years_experience} ans d'expérience</p>
                  </div>
                </div>
                {artisan.specialties && <p className="mt-3 text-sm text-slate-700">Spécialités : {artisan.specialties}</p>}
                {artisan.description && <p className="mt-1 line-clamp-3 text-sm text-slate-600">{artisan.description}</p>}

                <p className="mb-1.5 mt-4 text-sm font-semibold text-slate-900">Justificatifs</p>
                {artisan.documents.length ? (
                  <ul className="space-y-1.5 text-sm">
                    {artisan.documents.map((document) => (
                      <li key={document.id}>
                        <a href={document.file} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-medium text-emerald-700 hover:underline">
                          <FileText className="size-4" /> {DOCUMENT_KINDS[document.kind]} ({formatDate(document.created_at)})
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">Aucun justificatif fourni.</p>
                )}
                {artisan.portfolio.length > 0 && (
                  <div className="mt-3"><PhotoGrid photos={artisan.portfolio.slice(0, 4).map((item) => item.image)} className="grid-cols-4" /></div>
                )}
                {artisan.rejection_reason && <p className="mt-3 text-sm text-rose-700">Motif du rejet : {artisan.rejection_reason}</p>}

                <div className="mt-4 flex gap-2">
                  {status !== 'VALIDATED' && <Button className="flex-1" onClick={() => validate(artisan)}>Valider</Button>}
                  {status !== 'REJECTED' && <Button variant="secondary" className="flex-1" onClick={() => setRejecting(artisan)}>{status === 'VALIDATED' ? 'Retirer la validation' : 'Rejeter'}</Button>}
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Empty icon={UserCheck} title="Aucun artisan dans cette liste" />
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
